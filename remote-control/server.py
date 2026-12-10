#!/usr/bin/env python3
"""원격 제어 호스트 서버.

조작당할 기기(호스트)에서 실행하면, 같은 네트워크의 다른 기기(폰, 태블릿, PC)가
웹 브라우저로 접속해 화면을 보고 마우스·키보드를 조작할 수 있습니다.

    python server.py                  # 접속 코드 자동 생성
    python server.py --code 1234abcd  # 접속 코드 직접 지정
    python server.py --view-only      # 화면 보기만 허용
"""

from __future__ import annotations

import argparse
import asyncio
import hashlib
import hmac
import io
import json
import secrets
import socket
import ssl
import sys
import threading
import time
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

try:
    from aiohttp import WSMsgType, web
    import mss
    from PIL import Image, ImageDraw
except ImportError as exc:  # pragma: no cover
    sys.exit(f"필요한 패키지가 없습니다 ({exc.name}). 먼저 실행하세요: pip install -r requirements.txt")

STATIC_DIR = Path(__file__).with_name("static")
MAX_FAILURES = 5          # 이 횟수만큼 틀리면
LOCKOUT_SECONDS = 60      # 이 시간 동안 해당 IP 차단
CODE_ALPHABET = "abcdefghjkmnpqrstuvwxyz23456789"  # 헷갈리는 글자(0/o, 1/l/i) 제외


# ---------------------------------------------------------------- 화면 캡처

class ScreenCapturer:
    """mss 인스턴스는 스레드마다 따로 써야 하므로 캡처 전용 스레드 하나에서만 돌린다."""

    def __init__(self, monitor_index: int):
        self.monitor_index = monitor_index
        self.executor = ThreadPoolExecutor(max_workers=1, thread_name_prefix="capture")
        self._local = threading.local()
        self.monitor = self.executor.submit(self._get_monitor).result()

    def _sct(self):
        if not hasattr(self._local, "sct"):
            self._local.sct = (getattr(mss, "MSS", None) or mss.mss)()
        return self._local.sct

    def _get_monitor(self) -> dict:
        monitors = self._sct().monitors  # [0]은 전체 화면을 합친 영역
        if not 0 <= self.monitor_index < len(monitors):
            raise SystemExit(f"모니터 {self.monitor_index}번이 없습니다. 0~{len(monitors) - 1} 중에서 고르세요.")
        return dict(monitors[self.monitor_index])

    def _grab(self, scale: float, quality: int, cursor: tuple[int, int] | None) -> tuple[bytes, str]:
        shot = self._sct().grab(self.monitor)
        img = Image.frombytes("RGB", shot.size, shot.bgra, "raw", "BGRX")
        # 모니터 좌표(논리 단위)와 이미지 픽셀(레티나 등에서 2배)의 비율
        ratio = img.width / self.monitor["width"]
        if scale < 1.0:
            img = img.resize((max(1, int(img.width * scale)), max(1, int(img.height * scale))), Image.BILINEAR)
            ratio *= scale
        if cursor is not None:
            _draw_cursor(img, (cursor[0] - self.monitor["left"]) * ratio, (cursor[1] - self.monitor["top"]) * ratio)
        buf = io.BytesIO()
        img.save(buf, "JPEG", quality=quality)
        data = buf.getvalue()
        return data, hashlib.blake2b(data, digest_size=16).hexdigest()

    async def grab(self, scale: float, quality: int, cursor: tuple[int, int] | None):
        loop = asyncio.get_running_loop()
        return await loop.run_in_executor(self.executor, self._grab, scale, quality, cursor)


def _draw_cursor(img: Image.Image, x: float, y: float) -> None:
    """화면 캡처에는 마우스 포인터가 안 찍히므로 직접 그려 넣는다."""
    if not (0 <= x < img.width and 0 <= y < img.height):
        return
    s = max(1.0, img.width / 1600)
    pts = [(0, 0), (0, 17), (4, 13), (7, 20), (10, 19), (7, 12), (12, 12)]
    poly = [(x + px * s, y + py * s) for px, py in pts]
    draw = ImageDraw.Draw(img)
    draw.polygon(poly, fill=(255, 255, 255), outline=(0, 0, 0))


# ---------------------------------------------------------------- 입력 주입

class InputInjector:
    def __init__(self, monitor: dict):
        from pynput.keyboard import Controller as KController, Key, KeyCode
        from pynput.mouse import Button, Controller as MController

        self.Key, self.KeyCode, self.Button = Key, KeyCode, Button
        self.mouse = MController()
        self.keyboard = KController()
        self.monitor = monitor
        self.lock = threading.Lock()
        self.held_keys: dict = {}  # code(또는 key) -> 눌러 둔 키
        self.held_buttons: set = set()
        self.special = self._build_special_keys()

    def _build_special_keys(self) -> dict:
        K = self.Key
        table = {
            "Enter": K.enter, "Backspace": K.backspace, "Tab": K.tab, "Escape": K.esc,
            "Delete": K.delete, "Home": K.home, "End": K.end, "PageUp": K.page_up, "PageDown": K.page_down,
            "ArrowUp": K.up, "ArrowDown": K.down, "ArrowLeft": K.left, "ArrowRight": K.right,
            "Shift": K.shift, "Control": K.ctrl, "Alt": K.alt, "Meta": K.cmd, "CapsLock": K.caps_lock,
            " ": K.space, "Space": K.space,
        }
        for i in range(1, 21):
            if hasattr(K, f"f{i}"):
                table[f"F{i}"] = getattr(K, f"f{i}")
        # 플랫폼마다 없을 수 있는 키
        for js, name in [("Insert", "insert"), ("PrintScreen", "print_screen"), ("ScrollLock", "scroll_lock"),
                         ("Pause", "pause"), ("NumLock", "num_lock"), ("ContextMenu", "menu"),
                         ("AudioVolumeUp", "media_volume_up"), ("AudioVolumeDown", "media_volume_down"),
                         ("AudioVolumeMute", "media_volume_mute"), ("MediaPlayPause", "media_play_pause")]:
            if hasattr(K, name):
                table[js] = getattr(K, name)
        # 한/영, 한자 키 (Windows 가상 키 코드)
        if sys.platform == "win32":
            table["HangulMode"] = self.KeyCode.from_vk(0x15)
            table["HanjaMode"] = self.KeyCode.from_vk(0x19)
            table["Lang1"] = table["HangulMode"]
            table["Lang2"] = table["HanjaMode"]
        return table

    # 물리 키 위치(e.code)를 미국식 문자로: 한글 입력 상태여도 단축키(Ctrl+C 등)가 제대로 먹게 한다.
    _CODE_CHARS = {
        "Minus": "-", "Equal": "=", "BracketLeft": "[", "BracketRight": "]", "Backslash": "\\",
        "Semicolon": ";", "Quote": "'", "Backquote": "`", "Comma": ",", "Period": ".", "Slash": "/",
    }

    def _resolve_key(self, key: str, code: str, shortcut: bool = False):
        # 영문·숫자·기호가 그대로 온 경우(대문자, !, @ 포함)는 그 글자를 보낸다.
        # 단, Ctrl/Alt/⌘ 단축키이거나 한글 등 비ASCII 글자면 물리 키 위치(code)를 쓴다.
        if len(key) == 1 and " " < key <= "~" and not shortcut:
            return self.KeyCode.from_char(key)
        if code.startswith("Key") and len(code) == 4:
            return self.KeyCode.from_char(code[3].lower())
        if code.startswith("Digit") and len(code) == 6:
            return self.KeyCode.from_char(code[5])
        if code in self._CODE_CHARS:
            return self.KeyCode.from_char(self._CODE_CHARS[code])
        if code in self.special:
            return self.special[code]
        if key in self.special:
            return self.special[key]
        if len(key) == 1:
            return self.KeyCode.from_char(key)
        return None

    def _to_screen(self, nx: float, ny: float) -> tuple[int, int]:
        m = self.monitor
        nx = min(max(float(nx), 0.0), 1.0)
        ny = min(max(float(ny), 0.0), 1.0)
        return (int(m["left"] + nx * (m["width"] - 1)), int(m["top"] + ny * (m["height"] - 1)))

    def _button(self, name: str):
        return {"left": self.Button.left, "right": self.Button.right, "middle": self.Button.middle}.get(name)

    def cursor(self) -> tuple[int, int] | None:
        try:
            x, y = self.mouse.position
            return int(x), int(y)
        except Exception:
            return None

    def handle(self, ev: dict) -> None:
        t = ev.get("type")
        with self.lock:
            if t == "move":
                self.mouse.position = self._to_screen(ev["x"], ev["y"])
            elif t in ("down", "up"):
                if "x" in ev:
                    self.mouse.position = self._to_screen(ev["x"], ev["y"])
                btn = self._button(ev.get("button", "left"))
                if btn is None:
                    return
                if t == "down":
                    self.mouse.press(btn)
                    self.held_buttons.add(btn)
                else:
                    self.mouse.release(btn)
                    self.held_buttons.discard(btn)
            elif t == "click":
                if "x" in ev:
                    self.mouse.position = self._to_screen(ev["x"], ev["y"])
                btn = self._button(ev.get("button", "left"))
                if btn is not None:
                    self.mouse.click(btn, int(ev.get("count", 1)))
            elif t == "wheel":
                dx = max(-20, min(20, int(ev.get("dx", 0))))
                dy = max(-20, min(20, int(ev.get("dy", 0))))
                self.mouse.scroll(dx, dy)
            elif t in ("keydown", "keyup"):
                key, code = str(ev.get("key", "")), str(ev.get("code", ""))
                ident = code or key
                if t == "keyup":
                    # 누를 때와 뗄 때 글자가 다를 수 있으므로(Shift를 먼저 뗀 경우 등) 눌렀던 키를 그대로 뗀다
                    k = self.held_keys.pop(ident, None) or self._resolve_key(key, code)
                    if k is not None:
                        self.keyboard.release(k)
                    return
                k = self._resolve_key(key, code, shortcut=bool(ev.get("mod")))
                if k is None:
                    return
                self.keyboard.press(k)
                self.held_keys[ident] = k
            elif t == "text":
                text = str(ev.get("text", ""))[:2000]
                if text:
                    self.keyboard.type(text)
            elif t == "combo":  # 예: ["Control", "Alt", "Delete"] — 모바일 단축키 버튼용
                keys = [self._resolve_key(k, "") for k in ev.get("keys", [])][:6]
                keys = [k for k in keys if k is not None]
                for k in keys:
                    self.keyboard.press(k)
                for k in reversed(keys):
                    self.keyboard.release(k)

    def release_all(self) -> None:
        """연결이 끊겼을 때 눌린 채로 남는 키·버튼이 없게 한다."""
        with self.lock:
            for k in list(self.held_keys.values()):
                try:
                    self.keyboard.release(k)
                except Exception:
                    pass
            for b in list(self.held_buttons):
                try:
                    self.mouse.release(b)
                except Exception:
                    pass
            self.held_keys.clear()
            self.held_buttons.clear()


# ---------------------------------------------------------------- 웹 서버

class RemoteServer:
    def __init__(self, args):
        self.args = args
        self.code = args.code or "".join(secrets.choice(CODE_ALPHABET) for _ in range(8))
        self.capturer = ScreenCapturer(args.monitor)
        self.injector = None
        if not args.view_only:
            try:
                self.injector = InputInjector(self.capturer.monitor)
            except Exception as exc:
                print(f"[!] 입력 제어를 켤 수 없어 보기 전용으로 실행합니다: {exc}")
        self.failures: dict[str, tuple[int, float]] = {}
        self.clients = 0

    def _locked(self, ip: str) -> bool:
        count, until = self.failures.get(ip, (0, 0.0))
        return count >= MAX_FAILURES and time.time() < until

    def _fail(self, ip: str) -> None:
        count, until = self.failures.get(ip, (0, 0.0))
        if time.time() >= until and count >= MAX_FAILURES:
            count = 0
        count += 1
        self.failures[ip] = (count, time.time() + LOCKOUT_SECONDS)

    async def index(self, request):
        return web.FileResponse(STATIC_DIR / "index.html", headers={"Cache-Control": "no-store"})

    async def ws(self, request):
        ws = web.WebSocketResponse(heartbeat=20, max_msg_size=64 * 1024)
        await ws.prepare(request)
        ip = request.remote or "?"

        # 1) 인증: 첫 메시지로 접속 코드를 받는다
        try:
            msg = await ws.receive(timeout=30)
            data = json.loads(msg.data) if msg.type == WSMsgType.TEXT else {}
        except Exception:
            data = {}
        if self._locked(ip):
            await ws.send_json({"type": "error", "message": f"시도가 너무 많습니다. {LOCKOUT_SECONDS}초 뒤에 다시 하세요."})
            await ws.close()
            return ws
        given = str(data.get("code", "")).strip().lower()
        if data.get("type") != "auth" or not hmac.compare_digest(given.encode(), self.code.lower().encode()):
            self._fail(ip)
            print(f"[!] {ip} 접속 코드 틀림")
            await ws.send_json({"type": "error", "message": "접속 코드가 틀렸습니다."})
            await ws.close()
            return ws
        self.failures.pop(ip, None)

        self.clients += 1
        print(f"[+] {ip} 접속함 (현재 {self.clients}명) — 이 기기를 원격으로 볼 수 있습니다")
        mon = self.capturer.monitor
        await ws.send_json({
            "type": "hello", "width": mon["width"], "height": mon["height"],
            "control": self.injector is not None, "host": socket.gethostname(),
        })

        settings = {"fps": self.args.fps, "quality": self.args.quality, "scale": self.args.scale}
        acked = asyncio.Event()
        acked.set()
        force = asyncio.Event()
        loop = asyncio.get_running_loop()

        async def stream():
            last_hash = None
            last_sent = 0.0
            while not ws.closed:
                start = time.monotonic()
                cursor = self.injector.cursor() if self.injector else None
                data, h = await self.capturer.grab(settings["scale"], settings["quality"], cursor)
                if h != last_hash or force.is_set() or start - last_sent > 2.0:
                    force.clear()
                    # 받는 쪽이 이전 프레임을 다 그릴 때까지 기다린다 (느린 네트워크에서 지연이 쌓이지 않게)
                    try:
                        await asyncio.wait_for(acked.wait(), timeout=3)
                    except asyncio.TimeoutError:
                        pass
                    if ws.closed:
                        break
                    acked.clear()
                    await ws.send_bytes(data)
                    last_hash, last_sent = h, time.monotonic()
                delay = 1.0 / settings["fps"] - (time.monotonic() - start)
                if delay > 0:
                    await asyncio.sleep(delay)

        streamer = asyncio.create_task(stream())
        try:
            async for msg in ws:
                if msg.type != WSMsgType.TEXT:
                    continue
                try:
                    ev = json.loads(msg.data)
                except ValueError:
                    continue
                t = ev.get("type")
                if t == "ack":
                    acked.set()
                elif t == "settings":
                    settings["fps"] = min(max(float(ev.get("fps", settings["fps"])), 1), 30)
                    settings["quality"] = int(min(max(int(ev.get("quality", settings["quality"])), 10), 95))
                    settings["scale"] = min(max(float(ev.get("scale", settings["scale"])), 0.2), 1.0)
                    force.set()
                elif t == "refresh":
                    force.set()
                elif self.injector is not None:
                    try:
                        await loop.run_in_executor(None, self.injector.handle, ev)
                    except Exception as exc:
                        print(f"[!] 입력 처리 실패 ({t}): {exc}")
        finally:
            streamer.cancel()
            if self.injector:
                self.injector.release_all()
            self.clients -= 1
            print(f"[-] {ip} 연결 끊김 (현재 {self.clients}명)")
        return ws

    def app(self) -> web.Application:
        app = web.Application()
        app.router.add_get("/", self.index)
        app.router.add_get("/ws", self.ws)
        app.router.add_static("/static", STATIC_DIR)
        return app


def local_ips() -> list[str]:
    ips = set()
    try:
        s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
        s.connect(("10.255.255.255", 1))  # 실제로 패킷을 보내지 않음, 기본 경로의 IP만 알아냄
        ips.add(s.getsockname()[0])
        s.close()
    except OSError:
        pass
    try:
        for info in socket.getaddrinfo(socket.gethostname(), None, socket.AF_INET):
            ips.add(info[4][0])
    except OSError:
        pass
    return sorted(ip for ip in ips if not ip.startswith("127.")) or ["127.0.0.1"]


def main():
    p = argparse.ArgumentParser(description="이 기기를 다른 기기의 브라우저에서 원격 제어합니다.")
    p.add_argument("--host", default="0.0.0.0", help="수신할 주소 (기본: 모든 네트워크)")
    p.add_argument("--port", type=int, default=8765)
    p.add_argument("--code", help="접속 코드 (기본: 실행할 때마다 무작위 8자리)")
    p.add_argument("--monitor", type=int, default=1, help="모니터 번호 (1=주 모니터, 0=모든 모니터)")
    p.add_argument("--fps", type=float, default=15)
    p.add_argument("--quality", type=int, default=60, help="JPEG 화질 10~95")
    p.add_argument("--scale", type=float, default=1.0, help="전송 해상도 배율 0.2~1.0")
    p.add_argument("--view-only", action="store_true", help="화면 보기만 허용 (마우스·키보드 조작 막음)")
    p.add_argument("--cert", help="HTTPS 인증서 파일 (선택)")
    p.add_argument("--key", help="HTTPS 개인키 파일 (선택)")
    args = p.parse_args()

    if args.code and len(args.code) < 6:
        sys.exit("접속 코드는 6자 이상으로 정하세요.")

    server = RemoteServer(args)
    ssl_ctx = None
    if args.cert:
        ssl_ctx = ssl.create_default_context(ssl.Purpose.CLIENT_AUTH)
        ssl_ctx.load_cert_chain(args.cert, args.key)
    scheme = "https" if ssl_ctx else "http"

    mon = server.capturer.monitor
    print("=" * 56)
    print(" 원격 제어 호스트 실행 중")
    print(f" 화면: {mon['width']}x{mon['height']}   조작: {'허용' if server.injector else '보기 전용'}")
    print(" 다른 기기의 브라우저에서 아래 주소로 접속하세요:")
    for ip in local_ips():
        print(f"   {scheme}://{ip}:{args.port}")
    print(f" 접속 코드:  {server.code}")
    print(" 끝내려면 Ctrl+C")
    print("=" * 56)
    web.run_app(server.app(), host=args.host, port=args.port, ssl_context=ssl_ctx, print=None)


if __name__ == "__main__":
    main()
