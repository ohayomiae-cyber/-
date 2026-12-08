#!/usr/bin/env python3
"""
사진 전송기 (허브) — 같은 Wi-Fi에 있는 내 기기끼리 사진·동영상을 주고받는 프로그램.

이 컴퓨터가 '허브'가 됩니다. 각 기기를 한 번 등록해 두면
  - 아이폰/아이패드 : 단축어 자동화로 새 사진을 알아서 올리고, 다른 기기 사진을 받아 앨범에 저장
  - 안드로이드/갤럭시 탭 : Termux에서 photo_sync.py가 주기적으로 올리고 받음
  - 다른 컴퓨터 : photo_sync.py를 켜 두면 폴더를 지켜보며 올리고 받음
어느 기기에서 찍은 사진이든 허브를 거쳐 나머지 등록 기기로 자동으로 퍼집니다.
브라우저로 열면 지금처럼 직접 골라 보내고 받을 수도 있어요.

파이썬 기본 기능만 씁니다(추가 설치 없음).

사용법:
    python3 photo_transfer.py                 # 받은 파일은 ./받은사진 폴더에 저장
    python3 photo_transfer.py -d ~/Pictures   # 저장·공유할 폴더 지정
    python3 photo_transfer.py -p 9000         # 포트 지정
"""

import argparse
import hashlib
import json
import mimetypes
import os
import secrets
import socket
import sys
import threading
import time
import urllib.parse
from http import HTTPStatus
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

CHUNK = 1024 * 1024  # 1MB씩 읽고 써서 큰 동영상도 메모리를 많이 쓰지 않음
IMAGE_EXT = {".jpg", ".jpeg", ".png", ".gif", ".webp", ".bmp", ".heic", ".heif", ".avif", ".dng"}
VIDEO_EXT = {".mp4", ".mov", ".m4v", ".webm", ".3gp", ".mkv", ".avi"}
DATA_DIRNAME = ".photo-transfer"  # 공유 폴더 안의 숨김 폴더: 등록 기기·전송 기록 저장
DISCOVER_ASK, DISCOVER_REPLY = b"PHOTOSYNC?", b"PHOTOSYNC!"

SHARE_DIR: Path = Path(".")
PORT = 8000
LOCK = threading.RLock()
# owner: 주인 코드(등록·관리용), devices: 기기키 → 기기정보,
# files: 상대경로 → {sha,size,mtime,from,added}, delivered: 기기id → 이미 받은 파일들
STATE: dict = {}
SHA_INDEX: dict = {}


# ---------------------------------------------------------------- 저장 상태

def state_path() -> Path:
    return SHARE_DIR / DATA_DIRNAME / "state.json"


def load_state(token_override=None):
    global STATE
    p = state_path()
    p.parent.mkdir(parents=True, exist_ok=True)
    if p.exists():
        STATE = json.loads(p.read_text(encoding="utf-8"))
    STATE.setdefault("owner", secrets.token_urlsafe(9))
    STATE.setdefault("server_id", secrets.token_hex(4))
    STATE.setdefault("devices", {})
    STATE.setdefault("files", {})
    STATE["delivered"] = {k: set(v) for k, v in STATE.get("delivered", {}).items()}
    if token_override:
        STATE["owner"] = token_override
    rebuild_sha_index()
    save_state()


def save_state():
    with LOCK:
        data = dict(STATE)
        data["delivered"] = {k: sorted(v) for k, v in STATE["delivered"].items()}
        p = state_path()
        tmp = p.with_suffix(".tmp")
        tmp.write_text(json.dumps(data, ensure_ascii=False, indent=1), encoding="utf-8")
        os.replace(tmp, p)


def rebuild_sha_index():
    SHA_INDEX.clear()
    for rel, e in STATE["files"].items():
        SHA_INDEX.setdefault(e["sha"], rel)


def file_sha(p: Path) -> str:
    h = hashlib.sha256()
    with open(p, "rb") as f:
        while data := f.read(CHUNK):
            h.update(data)
    return h.hexdigest()


def scan():
    """공유 폴더를 훑어 기록과 맞춤. 직접 넣은 파일은 '컴퓨터'에서 온 것으로 기록."""
    with LOCK:
        files, seen, changed = STATE["files"], set(), False
        for dirpath, dirnames, filenames in os.walk(SHARE_DIR):
            dirnames[:] = [d for d in dirnames if not d.startswith(".")]
            for fn in filenames:
                if fn.startswith(".") or fn.endswith(".part"):
                    continue
                p = Path(dirpath) / fn
                try:
                    st = p.stat()
                except OSError:
                    continue
                rel = p.relative_to(SHARE_DIR).as_posix()
                seen.add(rel)
                e = files.get(rel)
                if e and e["size"] == st.st_size and e["mtime"] == st.st_mtime:
                    continue
                files[rel] = {
                    "sha": file_sha(p), "size": st.st_size, "mtime": st.st_mtime,
                    "from": e["from"] if e else "computer",
                    "added": e["added"] if e else time.time(),
                }
                changed = True
        for rel in [r for r in files if r not in seen]:
            del files[rel]
            changed = True
        if changed:
            rebuild_sha_index()
            save_state()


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
    if name in ("", ".", "..") or name.startswith("."):
        name = "파일" + name.lstrip(".")
    return name[:200]


def unique_path(folder: Path, name: str) -> Path:
    """같은 이름이 있으면 '사진 (1).jpg'처럼 번호를 붙여 덮어쓰지 않음."""
    p = folder / name
    stem, ext = os.path.splitext(name)
    n = 1
    while p.exists() or p.with_name(p.name + ".part").exists():
        p = folder / f"{stem} ({n}){ext}"
        n += 1
    return p


def resolve_rel(rel: str):
    """URL의 상대경로를 공유 폴더 안의 실제 파일로. 폴더 밖·숨김 폴더는 거부."""
    parts = [x for x in rel.replace("\\", "/").split("/") if x]
    if not parts or any(x in (".", "..") or x.startswith(".") for x in parts):
        return None
    p = (SHARE_DIR / Path(*parts)).resolve()
    if SHARE_DIR not in p.parents or not p.is_file():
        return None
    return p


def guess_ext(head: bytes, ctype: str) -> str:
    """이름 없이 온 파일(아이폰 단축어 등)의 확장자를 내용으로 추측."""
    if head[:3] == b"\xff\xd8\xff":
        return ".jpg"
    if head[:8] == b"\x89PNG\r\n\x1a\n":
        return ".png"
    if head[4:8] == b"ftyp":
        brand = head[8:12]
        if brand in (b"heic", b"heix", b"mif1", b"msf1", b"heim", b"heis"):
            return ".heic"
        if brand == b"qt  ":
            return ".mov"
        return ".mp4"
    if head[:4] == b"GIF8":
        return ".gif"
    return mimetypes.guess_extension((ctype or "").split(";")[0].strip()) or ".bin"


def human_size(n: float) -> str:
    for unit in ("B", "KB", "MB", "GB"):
        if n < 1024:
            return f"{n:.0f}{unit}" if unit == "B" else f"{n:.1f}{unit}"
        n /= 1024
    return f"{n:.1f}TB"


def kind_of(name: str) -> str:
    ext = os.path.splitext(name)[1].lower()
    return "image" if ext in IMAGE_EXT else "video" if ext in VIDEO_EXT else "file"


def device_label(dev_id: str) -> str:
    if dev_id == "computer":
        return "컴퓨터"
    for d in STATE["devices"].values():
        if d["id"] == dev_id:
            return d["name"]
    return "삭제된 기기"


def pending_for(dev: dict):
    """이 기기가 아직 받지 않은, 다른 기기에서 온 파일들(등록한 뒤에 생긴 것만)."""
    scan()
    with LOCK:
        got = STATE["delivered"].get(dev["id"], set())
        items = [(rel, e) for rel, e in STATE["files"].items()
                 if e["from"] != dev["id"] and e["added"] >= dev["registered"] and rel not in got]
    items.sort(key=lambda x: x[1]["added"])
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


def discovery_loop(port: int):
    """photo_sync.py가 허브 IP를 잃어버렸을 때(공유기가 IP를 바꿈) 찾을 수 있게 응답."""
    try:
        s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
        s.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1)
        s.bind(("", port))
    except OSError:
        return
    ask = DISCOVER_ASK + STATE["server_id"].encode()
    while True:
        try:
            data, addr = s.recvfrom(256)
            if data == ask:
                s.sendto(DISCOVER_REPLY + str(PORT).encode(), addr)
        except OSError:
            time.sleep(1)


# ---------------------------------------------------------------- 웹 페이지

PAGE = r"""<!DOCTYPE html>
<html lang="ko"><head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="apple-mobile-web-app-capable" content="yes">
<title>사진 전송기</title>
<style>
  :root { color-scheme: light dark; --accent:#2f6fed; --bg:#f6f7f9; --card:#fff; --line:#e3e6ea; --muted:#6b7280; --code:#f1f3f6; }
  @media (prefers-color-scheme: dark) { :root { --bg:#14161a; --card:#1e2127; --line:#2c3038; --muted:#9aa1ac; --code:#15171b; } }
  * { box-sizing:border-box; }
  body { margin:0; font-family:system-ui,-apple-system,"Apple SD Gothic Neo","Malgun Gothic",sans-serif; background:var(--bg); line-height:1.5; }
  main { max-width:900px; margin:0 auto; padding:20px 16px 60px; }
  h1 { font-size:22px; margin:4px 0 2px; }
  .sub { color:var(--muted); font-size:14px; margin-bottom:18px; }
  .card { background:var(--card); border:1px solid var(--line); border-radius:14px; padding:18px; margin-bottom:16px; }
  h2 { font-size:16px; margin:0 0 12px; }
  h3 { font-size:15px; margin:18px 0 6px; }
  .drop { border:2px dashed var(--line); border-radius:12px; padding:28px 12px; text-align:center; cursor:pointer; }
  .drop.over { border-color:var(--accent); background:color-mix(in srgb, var(--accent) 8%, transparent); }
  .btn { display:inline-block; background:var(--accent); color:#fff; border:0; border-radius:10px; padding:12px 18px; font-size:16px; font-weight:600; cursor:pointer; text-decoration:none; }
  .btn.ghost { background:transparent; color:var(--accent); border:1px solid var(--accent); padding:8px 12px; font-size:14px; }
  .btn.small { padding:4px 10px; font-size:13px; }
  .hint { color:var(--muted); font-size:13px; margin-top:10px; }
  .bar { height:8px; background:var(--line); border-radius:4px; overflow:hidden; margin-top:6px; }
  .bar > i { display:block; height:100%; width:0; background:var(--accent); transition:width .15s; }
  .job { font-size:14px; margin-top:12px; }
  .job .row, .dev { display:flex; justify-content:space-between; align-items:center; gap:8px; }
  .dev { padding:8px 0; border-top:1px solid var(--line); font-size:14px; }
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
  .empty { grid-column:1/-1; color:var(--muted); text-align:center; padding:20px; }
  label { display:block; font-size:14px; margin:10px 0 4px; }
  input[type=text], select { width:100%; font-size:16px; padding:10px; border:1px solid var(--line); border-radius:10px; background:var(--bg); color:inherit; }
  ol { padding-left:22px; margin:6px 0; } li { margin:4px 0; font-size:14px; }
  .code { position:relative; background:var(--code); border:1px solid var(--line); border-radius:8px; padding:10px 64px 10px 12px; margin:6px 0; font:13px/1.5 ui-monospace,Menlo,Consolas,monospace; white-space:pre-wrap; word-break:break-all; }
  .code button { position:absolute; top:6px; right:6px; }
  b.k { background:var(--code); border:1px solid var(--line); border-radius:6px; padding:0 5px; font-weight:600; }
  .hidden { display:none; }
</style></head>
<body><main>
  <h1>📷 사진 전송기</h1>
  <div class="sub" id="who">같은 Wi-Fi에 있는 내 기기끼리 원본 화질 그대로 주고받아요.</div>

  <!-- 주인 화면: 기기 등록 -->
  <section class="card hidden" id="ownerCard">
    <h2>이 기기 등록하기 (한 번만)</h2>
    <div id="already" class="hint hidden"></div>
    <label>기기 이름</label>
    <input type="text" id="devName" placeholder="예: 내 아이폰, 갤럭시 탭, 노트북">
    <label>기기 종류</label>
    <select id="devKind">
      <option value="ios">아이폰 / 아이패드</option>
      <option value="android">안드로이드 폰 / 갤럭시 탭</option>
      <option value="pc">컴퓨터 (Windows / Mac / Linux)</option>
    </select>
    <div style="margin-top:14px"><button class="btn" id="regBtn">등록하기</button></div>
    <div class="hint">등록할 기기에서 이 페이지를 열고 누르세요. 다른 기기에서는 이 주소를 열면 돼요: <b class="k" id="lanUrl"></b></div>
    <h3>등록된 기기</h3>
    <div id="devList"></div>
  </section>

  <!-- 기기 화면: 자동 전송 설정 방법 -->
  <section class="card hidden" id="setupCard">
    <h2>자동 주고받기 설정</h2>
    <div id="setup"></div>
  </section>

  <section class="card">
    <h2>지금 직접 보내기</h2>
    <div class="drop" id="drop">
      <button class="btn" id="pick">사진·파일 고르기</button>
      <div class="hint">여러 장을 한꺼번에 고를 수 있어요. 컴퓨터에서는 여기로 끌어다 놓아도 됩니다.</div>
    </div>
    <input type="file" id="file" multiple hidden>
    <div id="jobs"></div>
  </section>

  <section class="card">
    <div class="toolbar">
      <h2 style="margin:0">허브에 있는 사진</h2>
      <button class="btn ghost" id="refresh">새로고침</button>
    </div>
    <div class="grid" id="grid"></div>
    <div class="hint">휴대폰에서는 사진을 길게 누르거나 열어서 '사진에 저장'을 고르면 갤러리에 들어가요.</div>
  </section>
</main>
<script>
const P = new URLSearchParams(location.search);
const AUTH = P.get('k') ? 'k=' + encodeURIComponent(P.get('k')) : 't=' + encodeURIComponent(P.get('t') || '');
const q = s => document.querySelector(s);
const enc = encodeURIComponent;
const fileUrl = (rel, dl) => '/files/' + rel.split('/').map(enc).join('/') + '?' + AUTH + (dl ? '&dl=1' : '');
function size(n){ for (const u of ['B','KB','MB','GB']) { if (n < 1024) return (u==='B'? n : n.toFixed(1)) + u; n /= 1024; } return n.toFixed(1)+'TB'; }
function esc(s){ return String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }
const api = (path, opt) => fetch(path + (path.includes('?') ? '&' : '?') + AUTH, opt);
const codeBox = t => `<div class="code"><button class="btn ghost small" onclick="navigator.clipboard&&navigator.clipboard.writeText(this.nextElementSibling.textContent).then(()=>this.textContent='복사됨')">복사</button><span>${esc(t)}</span></div>`;

// ---------------- 기기별 설정 안내
function setupHtml(info){
  const base = location.origin, k = info.device.key;
  if (info.device.kind === 'ios') return `
    <p>아이폰 기본 앱인 <b>단축어</b>로, 집 Wi-Fi에 연결되면 새 사진을 알아서 올리고 다른 기기 사진은 받아서 앨범에 넣도록 만들어요.</p>
    <h3>1. 단축어 만들기</h3>
    <ol>
      <li><b>단축어</b> 앱 → 오른쪽 위 <b>＋</b> → 이름을 <b class="k">사진 주고받기</b>로 정해요.</li>
      <li><b>사진 앨범</b> 앱에 <b class="k">사진전송기</b> 앨범을 하나 만들어 두세요. (받은 사진이 들어갈 곳)</li>
      <li><b>[보내기]</b> 동작 <b class="k">사진 찾기</b> 추가 → 필터: <b class="k">촬영일</b> <b class="k">지난 1일 이내</b>, 필터 추가: <b class="k">앨범</b> <b class="k">아님</b> <b class="k">사진전송기</b></li>
      <li><b class="k">각 항목을 반복</b> 추가 → 그 안에 <b class="k">URL 콘텐츠 가져오기</b> 추가 → URL에 아래 주소 붙여넣기, ▸를 눌러 방법 <b class="k">POST</b>, 요청 본문 <b class="k">파일</b> → 파일에 <b class="k">반복 항목</b> 선택.</li>
    </ol>
    ${codeBox(base + '/upload?k=' + k)}
    <ol start="5">
      <li><b>[받기]</b> 반복 밖, 맨 아래에 <b class="k">URL 콘텐츠 가져오기</b> 추가 → 아래 주소.</li>
    </ol>
    ${codeBox(base + '/api/pull?format=text&k=' + k)}
    <ol start="6">
      <li><b class="k">텍스트 분할</b> 추가 → 기준 <b class="k">새로운 줄</b>.</li>
      <li><b class="k">각 항목을 반복</b> 추가 → 그 안에 <b class="k">만약</b>(반복 항목 <b class="k">값이 있음</b>) → 그 안에 <b class="k">URL 콘텐츠 가져오기</b>(URL: 반복 항목) → <b class="k">사진 앨범에 저장</b>(앨범: 사진전송기).</li>
      <li>▶ 버튼으로 한 번 실행해 보세요. 처음엔 사진 접근·네트워크 허용을 물어보면 <b>허용</b>을 누르세요.</li>
    </ol>
    <h3>2. 자동으로 실행되게 하기</h3>
    <ol>
      <li>단축어 앱 아래 <b>자동화</b> → <b>＋</b> → <b class="k">Wi-Fi</b> → 집 Wi-Fi 선택, <b class="k">연결할 때</b> (또는 <b class="k">충전기</b> → 연결될 때, <b class="k">특정 시간</b> → 매일 여러 번)</li>
      <li><b class="k">즉시 실행</b>을 고르고, 실행할 단축어로 <b class="k">사진 주고받기</b>를 선택해요.</li>
    </ol>
    <p class="hint">허브 컴퓨터가 켜져 있고 같은 Wi-Fi일 때만 오가요. 같은 사진을 또 보내도 허브가 알아서 한 장만 남겨요.</p>`;

  const py = info.device.kind === 'android' ? 'python' : 'python3';
  const setupCmd = (watch, save) => `${py} photo_sync.py setup --server ${base} --key ${k} ${watch.map(w => '--watch ' + w).join(' ')} --save-to ${save}`;
  if (info.device.kind === 'android') return `
    <p>안드로이드에는 기본 자동 실행 기능이 없어서, 무료 앱 <b>Termux</b>에서 작은 프로그램이 15분마다 새 사진을 올리고, 다른 기기 사진을 받아 갤러리에 넣게 해요.</p>
    <h3>1. 앱 설치 (한 번)</h3>
    <ol>
      <li><b>F-Droid</b>(f-droid.org)에서 <b class="k">Termux</b>와 <b class="k">Termux:API</b>를 설치하세요. 플레이스토어 판은 오래돼서 동작하지 않아요.</li>
      <li>Termux를 열고 아래를 한 줄씩 붙여넣어 실행하세요. 저장공간 허용을 물으면 <b>허용</b>.</li>
    </ol>
    ${codeBox('pkg install -y python curl termux-api')}
    ${codeBox('termux-setup-storage')}
    <h3>2. 프로그램 받기와 등록 (한 번)</h3>
    ${codeBox(`curl -o photo_sync.py "${base}/client.py?k=${k}"`)}
    ${codeBox(setupCmd(['~/storage/dcim/Camera'], '~/storage/pictures/사진전송기'))}
    <h3>3. 15분마다 자동 실행</h3>
    ${codeBox(`echo 'python ~/photo_sync.py --once' > ~/photo_sync.sh && chmod +x ~/photo_sync.sh && termux-job-scheduler -s ~/photo_sync.sh --period-ms 900000 --persisted true --network unmetered`)}
    <p class="hint">휴대폰 설정 › 애플리케이션 › Termux › 배터리에서 <b>제한 없음</b>으로 두면 더 잘 돌아요. 받은 사진은 갤러리의 <b>사진전송기</b> 앨범에 들어가요. 스크린샷도 보내려면 2번 명령에 <b class="k">--watch ~/storage/dcim/Screenshots</b>를 더하세요.</p>`;

  return `
    <p>이 컴퓨터에서 작은 프로그램을 켜 두면, 지정한 폴더에 새 사진이 생길 때마다 허브로 보내고, 다른 기기 사진은 받아서 폴더에 넣어요.</p>
    <h3>1. 프로그램 받기</h3>
    <p><a class="btn ghost small" href="/client.py?${AUTH}" download="photo_sync.py">photo_sync.py 내려받기</a> → 받은 파일이 있는 폴더에서 터미널(명령 프롬프트)을 여세요.</p>
    <h3>2. 등록 (한 번)</h3>
    <p class="hint">보낼 폴더(--watch)와 받을 폴더(--save-to)는 원하는 곳으로 바꾸세요. Windows에서는 <b class="k">python</b>으로 쓰세요.</p>
    ${codeBox(setupCmd(['~/Pictures'], '~/Pictures/사진전송기'))}
    <h3>3. 켜 두기</h3>
    ${codeBox(`${py} photo_sync.py`)}
    <p class="hint">컴퓨터를 켤 때 자동으로 시작하려면: Windows는 <b class="k">Win+R</b> → <b class="k">shell:startup</b> 폴더에 <b class="k">pythonw 경로\\photo_sync.py</b> 바로가기를 넣고, Mac은 시스템 설정 › 일반 › 로그인 항목에 실행 파일을 추가하세요.</p>`;
}

// ---------------- 시작
async function init(){
  const r = await api('/api/info');
  if (!r.ok) { document.body.innerHTML = '<main><div class="card empty">접속 주소가 올바르지 않거나 등록이 취소된 기기예요. 컴퓨터에 나온 주소를 다시 열어 주세요.</div></main>'; return; }
  const info = await r.json();
  if (info.role === 'owner') {
    q('#ownerCard').classList.remove('hidden');
    q('#lanUrl').textContent = info.owner_url;
    const saved = localStorage.getItem('ps_key');
    if (saved) { q('#already').classList.remove('hidden'); q('#already').innerHTML = `이 기기는 이미 등록돼 있어요. <a href="/?k=${enc(saved)}">내 기기 페이지로 →</a>`; }
    loadDevices();
  } else {
    q('#who').textContent = `‘${info.device.name}’ 기기 페이지 · 이 페이지를 북마크하거나 홈 화면에 추가해 두세요.`;
    localStorage.setItem('ps_key', info.device.key);
    q('#setupCard').classList.remove('hidden');
    q('#setup').innerHTML = setupHtml(info);
  }
  loadList();
}
const KIND = {ios:'아이폰/아이패드', android:'안드로이드', pc:'컴퓨터'};
async function loadDevices(){
  const ds = await (await api('/api/devices')).json();
  q('#devList').innerHTML = ds.length ? ds.map(d => `<div class="dev"><span><b>${esc(d.name)}</b> · ${KIND[d.kind]||''} · 마지막 접속 ${d.last_seen ? new Date(d.last_seen*1000).toLocaleString() : '없음'}</span>
    <button class="btn ghost small" onclick="delDev('${esc(d.id)}', '${esc(d.name)}')">등록 해제</button></div>`).join('') : '<div class="hint">아직 없어요.</div>';
}
async function delDev(id, name){
  if (!confirm(`‘${name}’의 등록을 해제할까요? 그 기기는 더 이상 주고받을 수 없어요.`)) return;
  await api('/api/devices/delete?id=' + enc(id), {method:'POST'});
  loadDevices();
}
q('#regBtn').onclick = async () => {
  const name = q('#devName').value.trim();
  if (!name) { q('#devName').focus(); return; }
  const r = await api('/api/register', {method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify({name, kind: q('#devKind').value})});
  if (!r.ok) { alert('등록하지 못했어요: ' + await r.text()); return; }
  const d = await r.json();
  localStorage.setItem('ps_key', d.key);
  location.href = '/?k=' + enc(d.key);
};

// ---------------- 직접 보내기: 한 파일씩 차례로 보내고 진행률 표시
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
  x.open('POST', `/upload?${AUTH}&name=${enc(f.name)}`);
  if (f.lastModified) x.setRequestHeader('X-File-Mtime', String(f.lastModified / 1000));
  x.upload.onprogress = e => { if (e.lengthComputable) { const p = e.loaded / e.total * 100; bar.style.width = p + '%'; st.textContent = `${p.toFixed(0)}% · ${size(f.size)}`; } };
  x.onload = () => {
    if (x.status === 200) {
      bar.style.width = '100%';
      const res = JSON.parse(x.responseText);
      st.innerHTML = res.status === 'exists' ? '<span class="ok">✓ 이미 있음</span>' : '<span class="ok">✓ 완료</span>';
      loadList();
    } else { st.innerHTML = `<span class="err">실패 (${x.status})</span>`; }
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

// ---------------- 허브에 있는 사진
async function loadList(){
  const r = await api('/api/files');
  if (!r.ok) return;
  const items = await r.json();
  if (!items.length) { q('#grid').innerHTML = '<div class="empty">아직 아무것도 없어요.</div>'; return; }
  q('#grid').innerHTML = items.map(it => {
    const u = fileUrl(it.path);
    const th = it.kind === 'image' ? `<img loading="lazy" src="${u}" alt="" onerror="this.replaceWith('🖼️')">`
             : it.kind === 'video' ? `<video src="${u}#t=0.1" preload="metadata" muted></video>`
             : '📄';
    return `<div class="item"><a class="thumb" href="${u}" target="_blank">${th}</a>
      <div class="meta"><div class="n" title="${esc(it.path)}">${esc(it.name)}</div>
      <div class="s">${esc(it.from)} · ${size(it.size)} · <a href="${fileUrl(it.path, true)}" download="${esc(it.name)}">받기</a></div></div></div>`;
  }).join('');
}
q('#refresh').onclick = loadList;
init();
</script>
</body></html>
"""


# ---------------------------------------------------------------- 서버

class Handler(BaseHTTPRequestHandler):
    server_version = "PhotoTransfer/2.0"

    def log_message(self, fmt, *args):
        pass  # 기본 접속 기록은 생략, 중요한 일만 따로 출력

    # ---- 인증: 주인 코드(t=) 또는 등록된 기기 키(k= / X-Device-Key)
    def _auth(self, qs):
        t = qs.get("t", [""])[0]
        if t and secrets.compare_digest(t, STATE["owner"]):
            return "owner", None
        k = qs.get("k", [""])[0] or self.headers.get("X-Device-Key", "")
        if k:
            with LOCK:
                dev = STATE["devices"].get(k)
            if dev:
                dev["last_seen"] = time.time()
                return "device", dev
        return None, None

    def _send(self, code, body: bytes, ctype="text/plain; charset=utf-8"):
        self.send_response(code)
        self.send_header("Content-Type", ctype)
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(body)

    def _json(self, obj, code=200):
        self._send(code, json.dumps(obj, ensure_ascii=False).encode(), "application/json; charset=utf-8")

    def _base_url(self):
        host = self.headers.get("Host") or f"{lan_ip()}:{PORT}"
        return f"http://{host}"

    # ---- GET
    def do_GET(self):
        url = urllib.parse.urlsplit(self.path)
        qs = urllib.parse.parse_qs(url.query)
        role, dev = self._auth(qs)

        if url.path == "/":
            if not role:
                return self._send(403, "접속 주소의 코드가 맞지 않아요. 컴퓨터에 표시된 주소를 그대로 열어 주세요.".encode())
            return self._send(200, PAGE.encode(), "text/html; charset=utf-8")

        if not role:
            return self._send(403, b"forbidden")

        if url.path == "/api/info":
            info = {"role": role, "server_id": STATE["server_id"]}
            if role == "owner":
                info["owner_url"] = f"http://{lan_ip()}:{PORT}/?t={STATE['owner']}"
            else:
                info["device"] = dev
            return self._json(info)

        if url.path == "/api/files":
            scan()
            with LOCK:
                items = [{"path": rel, "name": rel.split("/")[-1], "size": e["size"], "mtime": e["mtime"],
                          "kind": kind_of(rel), "from": device_label(e["from"])}
                         for rel, e in STATE["files"].items()]
            items.sort(key=lambda x: x["mtime"], reverse=True)
            return self._json(items)

        if url.path == "/api/devices" and role == "owner":
            with LOCK:
                ds = [{k: v for k, v in d.items() if k != "key"} for d in STATE["devices"].values()]
            return self._json(ds)

        if url.path == "/api/has" and dev:
            sha = qs.get("sha", [""])[0]
            with LOCK:
                rel = SHA_INDEX.get(sha)
                if rel:  # 그 기기도 이미 가진 파일이니 되돌려 보내지 않음
                    STATE["delivered"].setdefault(dev["id"], set()).add(rel)
            return self._json({"has": bool(rel)})

        if url.path == "/api/pull" and dev:
            items = pending_for(dev)
            base = self._base_url()
            k = urllib.parse.quote(dev["key"])
            out = [{"path": rel, "name": rel.split("/")[-1], "size": e["size"], "mtime": e["mtime"],
                    "from": device_label(e["from"]),
                    "url": f"{base}/files/{urllib.parse.quote(rel)}?k={k}&ack=1"} for rel, e in items]
            if qs.get("format", [""])[0] == "text":  # 아이폰 단축어용: 한 줄에 주소 하나
                return self._send(200, "\n".join(o["url"] for o in out).encode())
            return self._json(out)

        if url.path == "/client.py":
            p = Path(__file__).with_name("photo_sync.py")
            if not p.exists():
                return self._send(404, "photo_sync.py가 photo_transfer.py 옆에 없어요.".encode())
            return self._serve_file(p, download=True)

        if url.path.startswith("/files/"):
            rel = urllib.parse.unquote(url.path[len("/files/"):])
            path = resolve_rel(rel)
            if not path:
                return self._send(404, b"not found")
            done = self._serve_file(path, download="dl" in qs)
            if done and dev and "ack" in qs:  # 끝까지 받았으면 '받음'으로 기록
                rel = path.relative_to(SHARE_DIR).as_posix()
                with LOCK:
                    STATE["delivered"].setdefault(dev["id"], set()).add(rel)
                    save_state()
                print(f"  → 보냄: {rel} → {dev['name']}")
            return

        self._send(404, b"not found")

    def _serve_file(self, path: Path, download: bool) -> bool:
        """파일을 보냄. 전체를 끝까지 보냈으면 True."""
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
                partial = (start, end) != (0, size - 1)
            except ValueError:
                self.send_response(HTTPStatus.REQUESTED_RANGE_NOT_SATISFIABLE)
                self.send_header("Content-Range", f"bytes */{size}")
                self.end_headers()
                return False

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
            return False  # 받는 쪽이 중간에 닫음
        return remaining == 0 and not partial

    # ---- POST
    def do_POST(self):
        url = urllib.parse.urlsplit(self.path)
        qs = urllib.parse.parse_qs(url.query)
        role, dev = self._auth(qs)
        if not role:
            return self._send(403, b"forbidden")
        if url.path == "/upload":
            return self._upload(qs, dev)
        if url.path == "/api/register" and role == "owner":
            return self._register()
        if url.path == "/api/devices/delete" and role == "owner":
            dev_id = qs.get("id", [""])[0]
            with LOCK:
                for k, d in list(STATE["devices"].items()):
                    if d["id"] == dev_id:
                        del STATE["devices"][k]
                        print(f"  − 등록 해제: {d['name']}")
                STATE["delivered"].pop(dev_id, None)
                save_state()
            return self._json({"ok": True})
        self._send(404, b"not found")

    def _register(self):
        try:
            body = json.loads(self.rfile.read(min(int(self.headers.get("Content-Length", "0")), 10000)) or b"{}")
        except (ValueError, json.JSONDecodeError):
            return self._send(400, b"bad request")
        name = safe_name(str(body.get("name", "")).strip())[:40] or "내 기기"
        kind = body.get("kind") if body.get("kind") in ("ios", "android", "pc") else "pc"
        with LOCK:
            folders = {d["folder"] for d in STATE["devices"].values()}
            folder, n = name, 2
            while folder in folders or folder.lower() == "computer":
                folder = f"{name} {n}"
                n += 1
            dev = {"id": secrets.token_hex(4), "key": secrets.token_urlsafe(16), "name": name, "kind": kind,
                   "folder": folder, "registered": time.time(), "last_seen": time.time()}
            STATE["devices"][dev["key"]] = dev
            save_state()
        print(f"  + 기기 등록: {name}")
        self._json(dev)

    def _upload(self, qs, dev):
        try:
            length = int(self.headers.get("Content-Length", ""))
        except ValueError:
            return self._send(411, b"length required")

        folder = SHARE_DIR / dev["folder"] if dev else SHARE_DIR  # 기기에서 온 건 기기 이름 폴더에
        folder.mkdir(parents=True, exist_ok=True)
        given = qs.get("name", [""])[0]
        tmp = folder / f".upload-{secrets.token_hex(6)}.part"  # 다 받기 전엔 숨김 임시 파일
        h = hashlib.sha256()
        head = b""
        try:
            with open(tmp, "wb") as f:
                remaining = length
                while remaining > 0:
                    data = self.rfile.read(min(CHUNK, remaining))
                    if not data:
                        raise ConnectionError("업로드 중 연결이 끊김")
                    if not head:
                        head = data[:32]
                    h.update(data)
                    f.write(data)
                    remaining -= len(data)
        except (ConnectionError, OSError) as e:
            tmp.unlink(missing_ok=True)
            print(f"  ✗ 받기 실패: {e}")
            try:
                return self._send(500, b"upload failed")
            except OSError:
                return

        sha = h.hexdigest()
        who = dev["name"] if dev else "브라우저"
        with LOCK:
            existing = SHA_INDEX.get(sha)
            if existing:  # 똑같은 파일이 이미 있음 → 하나만 남김
                tmp.unlink(missing_ok=True)
                if dev:
                    STATE["delivered"].setdefault(dev["id"], set()).add(existing)
                    save_state()
                return self._json({"status": "exists", "saved": existing})

            if given:
                name = safe_name(given)
            else:
                name = time.strftime("IMG_%Y%m%d_%H%M%S") + guess_ext(head, self.headers.get("Content-Type", ""))
            target = unique_path(folder, name)
            os.replace(tmp, target)
            try:
                mt = float(self.headers.get("X-File-Mtime", ""))
                if 0 < mt < time.time() + 86400:
                    os.utime(target, (mt, mt))  # 원래 찍은 시각 유지
            except ValueError:
                pass
            st = target.stat()
            rel = target.relative_to(SHARE_DIR).as_posix()
            STATE["files"][rel] = {"sha": sha, "size": st.st_size, "mtime": st.st_mtime,
                                   "from": dev["id"] if dev else "computer", "added": time.time()}
            SHA_INDEX[sha] = rel
            save_state()

        print(f"  ✓ 받음: {rel} ({human_size(length)}) ← {who}")
        self._json({"status": "saved", "saved": rel})


def main():
    global SHARE_DIR, PORT
    ap = argparse.ArgumentParser(description="같은 Wi-Fi의 내 기기끼리 사진·파일 주고받기 (허브)")
    ap.add_argument("-d", "--dir", default="받은사진", help="받은 파일을 저장하고, 다른 기기와 공유할 폴더 (기본: ./받은사진)")
    ap.add_argument("-p", "--port", type=int, default=8000, help="포트 번호 (기본: 8000)")
    ap.add_argument("--token", help="주인 접속 코드를 직접 정함 (기본: 처음 실행할 때 만들어 계속 씀)")
    args = ap.parse_args()

    SHARE_DIR = Path(args.dir).expanduser().resolve()
    SHARE_DIR.mkdir(parents=True, exist_ok=True)
    PORT = args.port
    load_state(args.token)
    # 비정상 종료로 남은 임시 파일 정리
    for p in SHARE_DIR.rglob(".upload-*.part"):
        p.unlink(missing_ok=True)
    scan()

    try:
        server = ThreadingHTTPServer(("0.0.0.0", PORT), Handler)
    except OSError as e:
        sys.exit(f"포트 {PORT}을(를) 열 수 없어요 ({e}). -p 9000 처럼 다른 포트를 써 보세요.")
    threading.Thread(target=discovery_loop, args=(PORT,), daemon=True).start()

    url = f"http://{lan_ip()}:{PORT}/?t={STATE['owner']}"
    print()
    print("  📷 사진 전송기(허브)가 켜졌어요")
    print(f"  공유 폴더 : {SHARE_DIR}")
    print(f"  등록 기기 : {', '.join(d['name'] for d in STATE['devices'].values()) or '아직 없음'}")
    print()
    print("  새 기기를 등록하려면 그 기기(같은 Wi-Fi)의 브라우저에서 아래 주소를 여세요:")
    print(f"    {url}")
    print("  (이 주소는 주인용이라 남에게 알려 주지 마세요)")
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
        save_state()


if __name__ == "__main__":
    main()
