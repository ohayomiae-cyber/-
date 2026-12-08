#!/usr/bin/env python3
"""
사진 전송기 · 산하 프로그램 — 이 기기의 새 사진을 모체(내 탭 등)로 자동으로 보냅니다.
안드로이드 폰(Termux)과 컴퓨터에서 씁니다. 아이폰은 단축어를 쓰세요(모체 페이지에 방법이 나와요).

처음 한 번 (모체 페이지에서 기기를 등록하면 이 명령이 값까지 채워져 나와요):
    python3 photo_sender.py setup --server http://192.168.0.12:8000 --key 기기키 --watch ~/Pictures

그다음부터:
    python3 photo_sender.py            # 켜 두면 30초마다 새 사진 확인
    python3 photo_sender.py --once     # 한 번만 보내고 끝 (Termux 예약 실행용)

파이썬 기본 기능만 씁니다(추가 설치 없음).
"""

import argparse
import hashlib
import json
import os
import socket
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path

CONFIG = Path.home() / ".photo_sender.json"
STATE = Path.home() / ".photo_sender_state.json"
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


# ---------------------------------------------------------------- 모체와 통신

class Parent:
    def __init__(self, cfg):
        self.cfg = cfg

    def url(self, path, **params):
        params["k"] = self.cfg["key"]
        return f"{self.cfg['server']}{path}?{urllib.parse.urlencode(params)}"

    def get_json(self, path, timeout=10, **params):
        with OPENER.open(self.url(path, **params), timeout=timeout) as r:
            return json.loads(r.read())

    def connect(self) -> bool:
        """모체에 닿는지 확인. 안 되면 같은 네트워크에서 모체를 찾아 주소를 고침."""
        try:
            info = self.get_json("/api/info", timeout=5)
            if info.get("role") == "device":
                self.cfg["server_id"] = info["server_id"]
                return True
        except urllib.error.HTTPError as e:
            if e.code == 403:
                log("모체가 이 기기를 모른다고 해요. 등록이 해제됐다면 다시 등록해 주세요.")
                return False
        except (OSError, ValueError):
            pass
        found = self.discover()
        if found and found != self.cfg["server"]:
            log(f"모체 주소가 바뀌어 새로 찾았어요: {found}")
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
    for w in cfg["watch"]:
        root = Path(w)
        if not root.is_dir():
            continue
        for dirpath, dirnames, filenames in os.walk(root):
            dirnames[:] = [d for d in dirnames if not d.startswith(".")]  # .thumbnails 등 건너뜀
            for fn in filenames:
                if fn.startswith(".") or Path(fn).suffix.lower() not in MEDIA_EXT:
                    continue
                yield Path(dirpath) / fn


def push(parent: Parent, cfg, state) -> int:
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
        if not parent.get_json("/api/has", sha=sha)["has"]:
            with open(p, "rb") as f:
                req = urllib.request.Request(
                    parent.url("/upload", name=p.name), data=f, method="POST",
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


def run_once(cfg, state) -> bool:
    parent = Parent(cfg)
    if not parent.connect():
        return False
    try:
        push(parent, cfg, state)
    except (OSError, ValueError) as e:
        log(f"보내는 중 문제가 생겨 다음에 다시 시도해요: {e}")
        return False
    save_json(CONFIG, cfg)
    return True


def cmd_setup(args):
    cfg = {
        "server": args.server.rstrip("/"),
        "key": args.key,
        "watch": [str(Path(w).expanduser().resolve()) for w in args.watch],
    }
    try:
        info = Parent(cfg).get_json("/api/info", timeout=5)
    except urllib.error.HTTPError as e:
        sys.exit(f"모체가 등록을 거절했어요({e.code}). 모체 페이지에 나온 명령을 그대로 복사했는지 확인하세요.")
    except OSError as e:
        sys.exit(f"모체({cfg['server']})에 연결할 수 없어요: {e}\n모체 기기가 켜져 있고 같은 Wi-Fi인지 확인하세요.")
    cfg["server_id"] = info["server_id"]
    for w in cfg["watch"]:
        if not Path(w).is_dir():
            print(f"  ⚠ 지켜볼 폴더가 없어요: {w}")
    # 등록할 때 이미 있던 사진은 '보낸 것'으로 기억해 두고, 이후 새로 생기는 것만 보냄
    sent = {}
    if not args.all:
        for p in iter_media(cfg):
            try:
                st = p.stat()
                sent[str(p.resolve())] = [st.st_size, int(st.st_mtime)]
            except OSError:
                pass
    save_json(CONFIG, cfg)
    save_json(STATE, {"sent": sent})
    print(f"✓ 산하 기기 ‘{info['device']['name']}’(으)로 등록을 마쳤어요.")
    print(f"  보낼 폴더 : {', '.join(cfg['watch'])}")
    print("  " + ("지금 있는 사진도 모두 보내요." if args.all else "지금부터 새로 생기는 사진만 보내요. (전부 보내려면 --all)"))
    print("이제 'python photo_sender.py'로 켜 두거나, '--once'로 한 번씩 실행하세요.")


def main():
    ap = argparse.ArgumentParser(description="사진 전송기 산하 프로그램: 새 사진을 모체로 자동 전송")
    sub = ap.add_subparsers(dest="cmd")
    s = sub.add_parser("setup", help="이 기기를 모체에 연결 (처음 한 번)")
    s.add_argument("--server", required=True, help="모체 주소, 예: http://192.168.0.12:8000")
    s.add_argument("--key", required=True, help="모체 페이지에 나온 기기 키")
    s.add_argument("--watch", action="append", required=True, help="새 사진을 지켜볼 폴더 (여러 번 쓸 수 있음)")
    s.add_argument("--all", action="store_true", help="지금 폴더에 있는 사진도 모두 보냄")
    ap.add_argument("--once", action="store_true", help="한 번만 보내고 끝냄")
    ap.add_argument("--interval", type=int, default=30, help="켜 두었을 때 확인 간격(초), 기본 30")
    args = ap.parse_args()

    if args.cmd == "setup":
        return cmd_setup(args)

    cfg = load_json(CONFIG, None)
    if not cfg:
        sys.exit("아직 등록하지 않았어요. 모체 페이지에 나온 'setup' 명령을 먼저 실행하세요.")
    state = load_json(STATE, {"sent": {}})

    if args.once:
        sys.exit(0 if run_once(cfg, state) else 1)

    log(f"모체로 자동 보내기를 시작해요 ({args.interval}초마다 확인, 끝내려면 Ctrl+C)")
    offline = False
    try:
        while True:
            ok = run_once(cfg, state)
            if not ok and not offline:
                log("모체에 연결되지 않아요. 모체가 켜지면 자동으로 이어서 보내요.")
            elif ok and offline:
                log("모체에 다시 연결됐어요.")
            offline = not ok
            time.sleep(args.interval)
    except KeyboardInterrupt:
        log("종료했어요.")


if __name__ == "__main__":
    main()
