#!/usr/bin/env python3
"""
사진 전송기 자동 동기화 — 다른 컴퓨터, 안드로이드(Termux)에서 쓰는 작은 프로그램.

허브(photo_transfer.py가 켜진 컴퓨터)에 한 번 등록해 두면
  - 지켜보는 폴더(--watch)에 새 사진·동영상이 생기면 허브로 보내고
  - 다른 기기에서 온 사진은 받아서 받을 폴더(--save-to)에 넣습니다.

처음 한 번 (허브의 기기 페이지에 이 명령이 값까지 채워져 나와요):
    python3 photo_sync.py setup --server http://192.168.0.12:8000 --key 기기키 \
        --watch ~/Pictures --save-to ~/Pictures/사진전송기

그다음부터:
    python3 photo_sync.py            # 켜 두면 30초마다 확인
    python3 photo_sync.py --once     # 한 번만 주고받고 끝 (Termux 예약 실행용)

파이썬 기본 기능만 씁니다(추가 설치 없음).
"""

import argparse
import hashlib
import json
import os
import shutil
import socket
import subprocess
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path

CONFIG = Path.home() / ".photo_sync.json"
STATE = Path.home() / ".photo_sync_state.json"
CHUNK = 1024 * 1024
MEDIA_EXT = {".jpg", ".jpeg", ".png", ".gif", ".webp", ".bmp", ".heic", ".heif", ".avif", ".dng",
             ".mp4", ".mov", ".m4v", ".webm", ".3gp", ".mkv", ".avi"}
DISCOVER_ASK, DISCOVER_REPLY = b"PHOTOSYNC?", b"PHOTOSYNC!"

# 집 네트워크로만 연결: 시스템 프록시 설정을 무시
OPENER = urllib.request.build_opener(urllib.request.ProxyHandler({}))


def log(msg):
    print(time.strftime("[%H:%M:%S] ") + msg, flush=True)


def load_json(p: Path, default):
    try:
        return json.loads(p.read_text(encoding="utf-8"))
    except (OSError, ValueError):
        return default


def save_json(p: Path, data):
    tmp = p.with_name(p.name + ".tmp")
    tmp.write_text(json.dumps(data, ensure_ascii=False, indent=1), encoding="utf-8")
    os.replace(tmp, p)


# ---------------------------------------------------------------- 허브와 통신

class Hub:
    def __init__(self, cfg):
        self.cfg = cfg

    def url(self, path, **params):
        params["k"] = self.cfg["key"]
        return f"{self.cfg['server']}{path}?{urllib.parse.urlencode(params)}"

    def get_json(self, path, timeout=10, **params):
        with OPENER.open(self.url(path, **params), timeout=timeout) as r:
            return json.loads(r.read())

    def connect(self) -> bool:
        """허브에 닿는지 확인. 안 되면 같은 네트워크에서 허브를 찾아 주소를 고침."""
        try:
            info = self.get_json("/api/info", timeout=5)
            if info.get("role") == "device":
                self.cfg["server_id"] = info["server_id"]
                return True
        except urllib.error.HTTPError as e:
            if e.code == 403:
                log("허브가 이 기기를 모른다고 해요. 등록이 해제됐다면 다시 등록해 주세요.")
                return False
        except (OSError, ValueError):
            pass
        found = self.discover()
        if found and found != self.cfg["server"]:
            log(f"허브 주소가 바뀌어 새로 찾았어요: {found}")
            self.cfg["server"] = found
            save_json(CONFIG, self.cfg)
            return self.connect()
        return False

    def discover(self):
        sid = self.cfg.get("server_id")
        if not sid:
            return None
        port = urllib.parse.urlsplit(self.cfg["server"]).port or 80
        s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
        try:
            s.setsockopt(socket.SOL_SOCKET, socket.SO_BROADCAST, 1)
            s.settimeout(2)
            s.sendto(DISCOVER_ASK + sid.encode(), ("255.255.255.255", port))
            data, addr = s.recvfrom(256)
            if data.startswith(DISCOVER_REPLY):
                return f"http://{addr[0]}:{int(data[len(DISCOVER_REPLY):])}"
        except (OSError, ValueError):
            return None
        finally:
            s.close()
        return None


# ---------------------------------------------------------------- 보내기

def file_sha(p: Path) -> str:
    h = hashlib.sha256()
    with open(p, "rb") as f:
        while data := f.read(CHUNK):
            h.update(data)
    return h.hexdigest()


def iter_media(cfg):
    save_to = Path(cfg["save_to"]).resolve()
    for w in cfg["watch"]:
        root = Path(w)
        if not root.is_dir():
            continue
        for dirpath, dirnames, filenames in os.walk(root):
            # 숨김 폴더와 받을 폴더는 건너뜀(받은 사진을 다시 보내지 않도록)
            dirnames[:] = [d for d in dirnames
                           if not d.startswith(".") and (Path(dirpath) / d).resolve() != save_to]
            for fn in filenames:
                if fn.startswith(".") or Path(fn).suffix.lower() not in MEDIA_EXT:
                    continue
                yield Path(dirpath) / fn


def push(hub: Hub, cfg, state) -> int:
    sent = state.setdefault("sent", {})
    count = 0
    for p in iter_media(cfg):
        try:
            st = p.stat()
        except OSError:
            continue
        key = str(p.resolve())
        sig = [st.st_size, int(st.st_mtime)]
        if sent.get(key) == sig:
            continue
        if time.time() - st.st_mtime < 5:
            continue  # 아직 저장 중일 수 있으니 다음 차례에
        sha = file_sha(p)
        if not hub.get_json("/api/has", sha=sha)["has"]:
            with open(p, "rb") as f:
                req = urllib.request.Request(
                    hub.url("/upload", name=p.name), data=f, method="POST",
                    headers={"Content-Length": str(st.st_size), "Content-Type": "application/octet-stream",
                             "X-File-Mtime": str(st.st_mtime)})
                with OPENER.open(req, timeout=600) as r:
                    res = json.loads(r.read())
            if res.get("status") == "saved":
                log(f"↑ 보냄: {p.name} ({st.st_size / 1048576:.1f}MB)")
                count += 1
        sent[key] = sig
        save_json(STATE, state)
    return count


# ---------------------------------------------------------------- 받기

def unique_path(folder: Path, name: str) -> Path:
    p = folder / name
    stem, ext = os.path.splitext(name)
    n = 1
    while p.exists():
        p = folder / f"{stem} ({n}){ext}"
        n += 1
    return p


def media_scan(p: Path):
    """안드로이드 갤러리에 바로 보이게 알림 (Termux:API가 있을 때만)."""
    if shutil.which("termux-media-scan"):
        subprocess.run(["termux-media-scan", str(p)], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)


def pull(hub: Hub, cfg) -> int:
    save_to = Path(cfg["save_to"])
    save_to.mkdir(parents=True, exist_ok=True)
    count = 0
    for it in hub.get_json("/api/pull"):
        name = it["name"].replace("/", "_").replace("\\", "_").lstrip(".") or "파일"
        target = unique_path(save_to, name)
        tmp = save_to / f".{target.name}.part"
        try:
            with OPENER.open(it["url"], timeout=600) as r, open(tmp, "wb") as f:
                shutil.copyfileobj(r, f, CHUNK)
            os.replace(tmp, target)
        finally:
            if tmp.exists():
                tmp.unlink()
        try:
            os.utime(target, (it["mtime"], it["mtime"]))  # 원래 찍은 시각 유지
        except (OSError, KeyError):
            pass
        media_scan(target)
        log(f"↓ 받음: {target.name} ← {it.get('from', '')}")
        count += 1
    return count


# ---------------------------------------------------------------- 실행

def run_once(cfg, state) -> bool:
    hub = Hub(cfg)
    if not hub.connect():
        return False
    try:
        push(hub, cfg, state)
        pull(hub, cfg)
    except (OSError, ValueError) as e:
        log(f"주고받는 중 문제가 생겨 다음에 다시 시도해요: {e}")
        return False
    save_json(CONFIG, cfg)
    return True


def cmd_setup(args):
    cfg = {
        "server": args.server.rstrip("/"),
        "key": args.key,
        "watch": [str(Path(w).expanduser().resolve()) for w in args.watch],
        "save_to": str(Path(args.save_to).expanduser().resolve()),
    }
    hub = Hub(cfg)
    try:
        info = hub.get_json("/api/info", timeout=5)
    except urllib.error.HTTPError as e:
        sys.exit(f"허브가 등록을 거절했어요({e.code}). 기기 페이지에 나온 명령을 그대로 복사했는지 확인하세요.")
    except OSError as e:
        sys.exit(f"허브({cfg['server']})에 연결할 수 없어요: {e}\n허브 컴퓨터가 켜져 있고 같은 Wi-Fi인지 확인하세요.")
    cfg["server_id"] = info["server_id"]
    for w in cfg["watch"]:
        if not Path(w).is_dir():
            print(f"  ⚠ 지켜볼 폴더가 없어요: {w}")
    Path(cfg["save_to"]).mkdir(parents=True, exist_ok=True)
    save_json(CONFIG, cfg)
    # 등록할 때 이미 있던 사진은 '보낸 것'으로 기억해 두고, 이후 새로 생기는 것만 보냄
    sent = {}
    if not args.all:
        for p in iter_media(cfg):
            try:
                st = p.stat()
                sent[str(p.resolve())] = [st.st_size, int(st.st_mtime)]
            except OSError:
                pass
    save_json(STATE, {"sent": sent})
    print(f"✓ ‘{info['device']['name']}’(으)로 등록을 마쳤어요.")
    print(f"  보낼 폴더 : {', '.join(cfg['watch'])}")
    print(f"  받을 폴더 : {cfg['save_to']}")
    print("  " + ("지금 있는 사진도 모두 보내요." if args.all else "지금부터 새로 생기는 사진만 보내요. (전부 보내려면 --all)"))
    print("이제 'python photo_sync.py'로 켜 두거나, '--once'로 한 번씩 실행하세요.")


def main():
    ap = argparse.ArgumentParser(description="사진 전송기 자동 동기화")
    sub = ap.add_subparsers(dest="cmd")
    s = sub.add_parser("setup", help="이 기기를 허브에 연결 (처음 한 번)")
    s.add_argument("--server", required=True, help="허브 주소, 예: http://192.168.0.12:8000")
    s.add_argument("--key", required=True, help="허브의 기기 페이지에 나온 기기 키")
    s.add_argument("--watch", action="append", required=True, help="새 사진을 지켜볼 폴더 (여러 번 쓸 수 있음)")
    s.add_argument("--save-to", required=True, help="다른 기기에서 온 사진을 넣을 폴더")
    s.add_argument("--all", action="store_true", help="지금 폴더에 있는 사진도 모두 보냄")
    ap.add_argument("--once", action="store_true", help="한 번만 주고받고 끝냄")
    ap.add_argument("--interval", type=int, default=30, help="켜 두었을 때 확인 간격(초), 기본 30")
    args = ap.parse_args()

    if args.cmd == "setup":
        return cmd_setup(args)

    cfg = load_json(CONFIG, None)
    if not cfg:
        sys.exit("아직 등록하지 않았어요. 허브의 기기 페이지에 나온 'setup' 명령을 먼저 실행하세요.")
    state = load_json(STATE, {"sent": {}})

    if args.once:
        sys.exit(0 if run_once(cfg, state) else 1)

    log(f"자동 주고받기를 시작해요 ({args.interval}초마다 확인, 끝내려면 Ctrl+C)")
    offline = False
    try:
        while True:
            ok = run_once(cfg, state)
            if not ok and not offline:
                log("허브에 연결되지 않아요. 허브가 켜지면 자동으로 이어서 해요.")
            elif ok and offline:
                log("허브에 다시 연결됐어요.")
            offline = not ok
            time.sleep(args.interval)
    except KeyboardInterrupt:
        log("종료했어요.")


if __name__ == "__main__":
    main()
