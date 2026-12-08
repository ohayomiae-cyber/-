#!/usr/bin/env python3
"""
사진 전송기 — 같은 Wi-Fi에 있는 내 기기끼리 사진·동영상·파일을 주고받는 프로그램.

컴퓨터에서 실행하면 주소(와 QR 코드)가 나옵니다.
휴대폰·태블릿·다른 컴퓨터의 브라우저로 그 주소를 열면
  - 그 기기의 사진을 골라 이 컴퓨터로 보내고,
  - 이 컴퓨터의 공유 폴더에 있는 파일을 그 기기로 받을 수 있습니다.

앱 설치가 필요 없고, 파이썬 기본 기능만 씁니다(추가 설치 없음).
인터넷이 아니라 집 안 네트워크로만 오가므로 빠르고, 원본 화질 그대로 옮겨집니다.

사용법:
    python3 photo_transfer.py                 # 받은 파일은 ./받은사진 폴더에 저장
    python3 photo_transfer.py -d ~/Pictures   # 저장·공유할 폴더 지정
    python3 photo_transfer.py -p 9000         # 포트 지정
"""

import argparse
import json
import mimetypes
import os
import secrets
import socket
import sys
import urllib.parse
from http import HTTPStatus
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

CHUNK = 1024 * 1024  # 1MB씩 읽고 써서 큰 동영상도 메모리를 많이 쓰지 않음
IMAGE_EXT = {".jpg", ".jpeg", ".png", ".gif", ".webp", ".bmp", ".heic", ".heif", ".avif"}
VIDEO_EXT = {".mp4", ".mov", ".m4v", ".webm", ".3gp", ".mkv", ".avi"}

SHARE_DIR: Path = Path(".")
TOKEN: str = ""


# ---------------------------------------------------------------- 도우미

def lan_ip() -> str:
    """같은 네트워크의 다른 기기가 접속할 수 있는 이 컴퓨터의 IP."""
    s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
    try:
        s.connect(("10.255.255.255", 1))  # 실제로 보내지는 않음, 어느 랜카드를 쓰는지만 알아냄
        return s.getsockname()[0]
    except OSError:
        return "127.0.0.1"
    finally:
        s.close()


def safe_name(name: str) -> str:
    """경로 조작(../ 등)을 막고 파일 이름만 남김."""
    name = name.replace("\\", "/").split("/")[-1].strip()
    name = "".join(c for c in name if c not in '<>:"|?*' and ord(c) >= 32)
    if name in ("", ".", ".."):
        name = "파일"
    return name[:200]


def unique_path(folder: Path, name: str) -> Path:
    """같은 이름이 있으면 '사진 (1).jpg'처럼 번호를 붙여 덮어쓰지 않음."""
    p = folder / name
    stem, ext = os.path.splitext(name)
    n = 1
    while p.exists():
        p = folder / f"{stem} ({n}){ext}"
        n += 1
    return p


def human_size(n: float) -> str:
    for unit in ("B", "KB", "MB", "GB"):
        if n < 1024:
            return f"{n:.0f}{unit}" if unit == "B" else f"{n:.1f}{unit}"
        n /= 1024
    return f"{n:.1f}TB"


def list_files():
    items = []
    for p in SHARE_DIR.iterdir():
        if p.is_file() and not p.name.startswith(".") and not p.name.endswith(".part"):
            st = p.stat()
            ext = p.suffix.lower()
            kind = "image" if ext in IMAGE_EXT else "video" if ext in VIDEO_EXT else "file"
            items.append({"name": p.name, "size": st.st_size, "mtime": st.st_mtime, "kind": kind})
    items.sort(key=lambda x: x["mtime"], reverse=True)
    return items


def print_qr(url: str):
    """qrcode 패키지가 있으면 터미널에 QR 코드를 그림(없어도 동작에는 지장 없음)."""
    try:
        import qrcode  # type: ignore
    except ImportError:
        print("  (QR 코드를 보려면: pip install qrcode)")
        return
    qr = qrcode.QRCode(border=1)
    qr.add_data(url)
    qr.make(fit=True)
    qr.print_ascii(invert=True)


# ---------------------------------------------------------------- 웹 페이지

PAGE = r"""<!DOCTYPE html>
<html lang="ko"><head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>사진 전송기</title>
<style>
  :root { color-scheme: light dark; --accent:#2f6fed; --bg:#f6f7f9; --card:#fff; --line:#e3e6ea; --muted:#6b7280; }
  @media (prefers-color-scheme: dark) { :root { --bg:#14161a; --card:#1e2127; --line:#2c3038; --muted:#9aa1ac; } }
  * { box-sizing:border-box; }
  body { margin:0; font-family:system-ui,-apple-system,"Apple SD Gothic Neo","Malgun Gothic",sans-serif; background:var(--bg); }
  main { max-width:900px; margin:0 auto; padding:20px 16px 60px; }
  h1 { font-size:22px; margin:4px 0 2px; }
  .sub { color:var(--muted); font-size:14px; margin-bottom:18px; }
  .card { background:var(--card); border:1px solid var(--line); border-radius:14px; padding:18px; margin-bottom:16px; }
  h2 { font-size:16px; margin:0 0 12px; }
  .drop { border:2px dashed var(--line); border-radius:12px; padding:28px 12px; text-align:center; cursor:pointer; }
  .drop.over { border-color:var(--accent); background:color-mix(in srgb, var(--accent) 8%, transparent); }
  .btn { display:inline-block; background:var(--accent); color:#fff; border:0; border-radius:10px; padding:12px 18px; font-size:16px; font-weight:600; cursor:pointer; text-decoration:none; }
  .btn.ghost { background:transparent; color:var(--accent); border:1px solid var(--accent); padding:8px 12px; font-size:14px; }
  .hint { color:var(--muted); font-size:13px; margin-top:10px; }
  .bar { height:8px; background:var(--line); border-radius:4px; overflow:hidden; margin-top:6px; }
  .bar > i { display:block; height:100%; width:0; background:var(--accent); transition:width .15s; }
  .job { font-size:14px; margin-top:12px; }
  .job .row { display:flex; justify-content:space-between; gap:8px; }
  .job .name { overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
  .ok { color:#16a34a; } .err { color:#dc2626; }
  .toolbar { display:flex; justify-content:space-between; align-items:center; margin-bottom:12px; gap:8px; flex-wrap:wrap; }
  .grid { display:grid; grid-template-columns:repeat(auto-fill, minmax(140px, 1fr)); gap:10px; }
  .item { border:1px solid var(--line); border-radius:10px; overflow:hidden; display:flex; flex-direction:column; }
  .thumb { text-decoration:none; aspect-ratio:1; background:var(--line); display:flex; align-items:center; justify-content:center; font-size:34px; overflow:hidden; }
  .thumb img, .thumb video { width:100%; height:100%; object-fit:cover; }
  .meta { padding:6px 8px; font-size:12px; }
  .meta .n { overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
  .meta .s { color:var(--muted); }
  .meta a { color:var(--accent); font-weight:600; text-decoration:none; }
  .empty { color:var(--muted); text-align:center; padding:20px; }
</style></head>
<body><main>
  <h1>📷 사진 전송기</h1>
  <div class="sub">같은 Wi-Fi에 있는 내 기기끼리 원본 화질 그대로 주고받아요.</div>

  <section class="card">
    <h2>이 기기 → 컴퓨터로 보내기</h2>
    <div class="drop" id="drop">
      <button class="btn" id="pick">사진·파일 고르기</button>
      <div class="hint">여러 장을 한꺼번에 고를 수 있어요. 컴퓨터에서는 여기로 끌어다 놓아도 됩니다.</div>
    </div>
    <input type="file" id="file" multiple hidden>
    <div id="jobs"></div>
  </section>

  <section class="card">
    <div class="toolbar">
      <h2 style="margin:0">컴퓨터 → 이 기기로 받기</h2>
      <button class="btn ghost" id="refresh">새로고침</button>
    </div>
    <div class="grid" id="grid"></div>
    <div class="hint">휴대폰에서는 사진을 길게 누르거나 열어서 '사진에 저장'을 고르면 갤러리에 들어가요.</div>
  </section>
</main>
<script>
const TOKEN = new URLSearchParams(location.search).get('t') || '';
const q = s => document.querySelector(s);
const enc = encodeURIComponent;
const fileUrl = (n, dl) => `/files/${enc(n)}?t=${enc(TOKEN)}${dl ? '&dl=1' : ''}`;
function size(n){ for (const u of ['B','KB','MB','GB']) { if (n < 1024) return (u==='B'? n : n.toFixed(1)) + u; n /= 1024; } return n.toFixed(1)+'TB'; }
function esc(s){ return s.replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }

// ---- 보내기: 한 파일씩 차례로 보내고 진행률 표시
const queue = []; let busy = false;
function addFiles(list){
  for (const f of list) {
    const el = document.createElement('div');
    el.className = 'job';
    el.innerHTML = `<div class="row"><span class="name">${esc(f.name)}</span><span class="st">대기 중 · ${size(f.size)}</span></div><div class="bar"><i></i></div>`;
    q('#jobs').prepend(el);
    queue.push({f, el});
  }
  next();
}
function next(){
  if (busy || !queue.length) return;
  busy = true;
  const {f, el} = queue.shift();
  const st = el.querySelector('.st'), bar = el.querySelector('i');
  const x = new XMLHttpRequest();
  x.open('POST', `/upload?t=${enc(TOKEN)}&name=${enc(f.name)}`);
  x.upload.onprogress = e => { if (e.lengthComputable) { const p = e.loaded / e.total * 100; bar.style.width = p + '%'; st.textContent = `${p.toFixed(0)}% · ${size(f.size)}`; } };
  x.onload = () => {
    if (x.status === 200) { bar.style.width = '100%'; st.innerHTML = '<span class="ok">✓ 완료</span>'; loadList(); }
    else { st.innerHTML = `<span class="err">실패 (${x.status})</span>`; }
    busy = false; next();
  };
  x.onerror = () => { st.innerHTML = '<span class="err">연결 끊김</span>'; busy = false; next(); };
  x.send(f);
}
q('#pick').onclick = e => { e.stopPropagation(); q('#file').click(); };
q('#drop').onclick = () => q('#file').click();
q('#file').onchange = e => { addFiles(e.target.files); e.target.value = ''; };
const drop = q('#drop');
['dragenter','dragover'].forEach(t => drop.addEventListener(t, e => { e.preventDefault(); drop.classList.add('over'); }));
['dragleave','drop'].forEach(t => drop.addEventListener(t, e => { e.preventDefault(); drop.classList.remove('over'); }));
drop.addEventListener('drop', e => addFiles(e.dataTransfer.files));

// ---- 받기: 컴퓨터 공유 폴더 목록
async function loadList(){
  const r = await fetch(`/api/files?t=${enc(TOKEN)}`);
  if (!r.ok) { q('#grid').innerHTML = '<div class="empty">접속 주소가 올바르지 않아요. 컴퓨터에 나온 주소를 그대로 열어 주세요.</div>'; return; }
  const items = await r.json();
  if (!items.length) { q('#grid').innerHTML = '<div class="empty">공유 폴더가 비어 있어요.</div>'; return; }
  q('#grid').innerHTML = items.map(it => {
    const u = fileUrl(it.name);
    const th = it.kind === 'image' ? `<img loading="lazy" src="${u}" alt="" onerror="this.replaceWith('🖼️')">`
             : it.kind === 'video' ? `<video src="${u}#t=0.1" preload="metadata" muted></video>`
             : '📄';
    return `<div class="item"><a class="thumb" href="${u}" target="_blank">${th}</a>
      <div class="meta"><div class="n" title="${esc(it.name)}">${esc(it.name)}</div>
      <div class="s">${size(it.size)} · <a href="${fileUrl(it.name, true)}" download="${esc(it.name)}">받기</a></div></div></div>`;
  }).join('');
}
q('#refresh').onclick = loadList;
loadList();
</script>
</body></html>
"""


# ---------------------------------------------------------------- 서버

class Handler(BaseHTTPRequestHandler):
    server_version = "PhotoTransfer/1.0"

    def log_message(self, fmt, *args):
        pass  # 기본 접속 기록은 생략, 중요한 일만 따로 출력

    # 주소에 들어 있는 비밀 코드(t=...)가 맞아야만 접근 허용 → 같은 Wi-Fi의 다른 사람이 엿볼 수 없음
    def _authorized(self, qs) -> bool:
        return secrets.compare_digest(qs.get("t", [""])[0], TOKEN)

    def _send(self, code, body: bytes, ctype="text/plain; charset=utf-8"):
        self.send_response(code)
        self.send_header("Content-Type", ctype)
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        url = urllib.parse.urlsplit(self.path)
        qs = urllib.parse.parse_qs(url.query)

        if url.path == "/":
            if not self._authorized(qs):
                return self._send(403, "접속 주소의 코드가 맞지 않아요. 컴퓨터에 표시된 주소를 그대로 열어 주세요.".encode())
            return self._send(200, PAGE.encode(), "text/html; charset=utf-8")

        if not self._authorized(qs):
            return self._send(403, b"forbidden")

        if url.path == "/api/files":
            return self._send(200, json.dumps(list_files()).encode(), "application/json")

        if url.path.startswith("/files/"):
            name = safe_name(urllib.parse.unquote(url.path[len("/files/"):]))
            path = SHARE_DIR / name
            if not path.is_file():
                return self._send(404, b"not found")
            return self._serve_file(path, download="dl" in qs)

        self._send(404, b"not found")

    def _serve_file(self, path: Path, download: bool):
        size = path.stat().st_size
        ctype = mimetypes.guess_type(path.name)[0] or "application/octet-stream"
        start, end = 0, size - 1

        # 동영상 미리보기·이어받기를 위한 Range 요청 지원
        rng = self.headers.get("Range")
        partial = False
        if rng and rng.startswith("bytes=") and size > 0:
            try:
                a, b = rng[6:].split(",")[0].split("-")
                if a:
                    start = int(a)
                    end = int(b) if b else size - 1
                else:
                    start = max(0, size - int(b))
                end = min(end, size - 1)
                if start > end:
                    raise ValueError
                partial = True
            except ValueError:
                self.send_response(HTTPStatus.REQUESTED_RANGE_NOT_SATISFIABLE)
                self.send_header("Content-Range", f"bytes */{size}")
                self.end_headers()
                return

        self.send_response(206 if partial else 200)
        self.send_header("Content-Type", ctype)
        self.send_header("Accept-Ranges", "bytes")
        self.send_header("Content-Length", str(end - start + 1 if size else 0))
        if partial:
            self.send_header("Content-Range", f"bytes {start}-{end}/{size}")
        disp = "attachment" if download else "inline"
        self.send_header("Content-Disposition", f"{disp}; filename*=UTF-8''{urllib.parse.quote(path.name)}")
        self.end_headers()

        remaining = end - start + 1 if size else 0
        try:
            with open(path, "rb") as f:
                f.seek(start)
                while remaining > 0:
                    data = f.read(min(CHUNK, remaining))
                    if not data:
                        break
                    self.wfile.write(data)
                    remaining -= len(data)
        except (BrokenPipeError, ConnectionResetError):
            pass  # 받는 쪽이 중간에 닫음

    def do_POST(self):
        url = urllib.parse.urlsplit(self.path)
        qs = urllib.parse.parse_qs(url.query)
        if url.path != "/upload":
            return self._send(404, b"not found")
        if not self._authorized(qs):
            return self._send(403, b"forbidden")

        try:
            length = int(self.headers.get("Content-Length", ""))
        except ValueError:
            return self._send(411, b"length required")

        name = safe_name(qs.get("name", ["파일"])[0])
        target = unique_path(SHARE_DIR, name)
        tmp = target.with_name(target.name + ".part")  # 다 받기 전엔 .part로 두어 반쪽짜리 파일이 남지 않게 함

        try:
            with open(tmp, "wb") as f:
                remaining = length
                while remaining > 0:
                    data = self.rfile.read(min(CHUNK, remaining))
                    if not data:
                        raise ConnectionError("업로드 중 연결이 끊김")
                    f.write(data)
                    remaining -= len(data)
            target = unique_path(SHARE_DIR, name)  # 받는 동안 같은 이름이 생겼을 수도 있음
            os.replace(tmp, target)
        except (ConnectionError, OSError) as e:
            tmp.unlink(missing_ok=True)
            print(f"  ✗ {name} 받기 실패: {e}")
            try:
                return self._send(500, b"upload failed")
            except OSError:
                return

        print(f"  ✓ 받음: {target.name} ({human_size(length)}) ← {self.client_address[0]}")
        self._send(200, json.dumps({"saved": target.name}).encode(), "application/json")


def main():
    global SHARE_DIR, TOKEN
    ap = argparse.ArgumentParser(description="같은 Wi-Fi의 내 기기끼리 사진·파일 주고받기")
    ap.add_argument("-d", "--dir", default="받은사진", help="받은 파일을 저장하고, 다른 기기와 공유할 폴더 (기본: ./받은사진)")
    ap.add_argument("-p", "--port", type=int, default=8000, help="포트 번호 (기본: 8000)")
    ap.add_argument("--token", help="접속 코드를 직접 정함 (기본: 실행할 때마다 새로 만듦)")
    args = ap.parse_args()

    SHARE_DIR = Path(args.dir).expanduser().resolve()
    SHARE_DIR.mkdir(parents=True, exist_ok=True)
    TOKEN = args.token or secrets.token_urlsafe(6)

    try:
        server = ThreadingHTTPServer(("0.0.0.0", args.port), Handler)
    except OSError as e:
        sys.exit(f"포트 {args.port}을(를) 열 수 없어요 ({e}). -p 9000 처럼 다른 포트를 써 보세요.")

    url = f"http://{lan_ip()}:{args.port}/?t={TOKEN}"
    print()
    print("  📷 사진 전송기가 켜졌어요")
    print(f"  공유 폴더 : {SHARE_DIR}")
    print()
    print("  다른 기기(같은 Wi-Fi)의 브라우저에서 아래 주소를 여세요:")
    print(f"    {url}")
    print()
    print_qr(url)
    print("  끝내려면 Ctrl+C")
    print()
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\n  종료했어요.")
    finally:
        server.server_close()
        # 비정상 종료로 남은 임시 파일 정리
        for p in SHARE_DIR.glob("*.part"):
            p.unlink(missing_ok=True)


if __name__ == "__main__":
    main()
