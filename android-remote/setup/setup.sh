#!/usr/bin/env bash
# Link 자동 설정 (macOS / Linux)
# USB로 연결한 '조작당할' 안드로이드 폰에 Link 앱을 설치하고, 접근성 권한까지 자동으로 켭니다.
# 끝나면 폰에서 '원격 제어 시작'만 누르면 됩니다.
#
# 쓰기 전에: 폰에서 개발자 옵션 → USB 디버깅을 켜고 PC에 USB로 연결하세요.
#   (설정 → 휴대전화 정보 → 소프트웨어 정보 → '빌드번호'를 7번 탭 → 개발자 옵션 등장)

set -u
TAG="link-latest"
REPO="ohayomiae-cyber/-"
PKG="com.remotecontrol.link"
SVC="$PKG/$PKG.ControlService"
DIR="$(cd "$(dirname "$0")" && pwd)"
cd "$DIR"

say() { printf '%s\n' "$*"; }
die() { printf '\n[오류] %s\n' "$*" >&2; exit 1; }

# 1) adb 찾기
ADB="$(command -v adb || true)"
[ -z "$ADB" ] && [ -x "$DIR/platform-tools/adb" ] && ADB="$DIR/platform-tools/adb"
[ -z "$ADB" ] && [ -x "$HOME/Library/Android/sdk/platform-tools/adb" ] && ADB="$HOME/Library/Android/sdk/platform-tools/adb"
[ -z "$ADB" ] && [ -x "$HOME/Android/Sdk/platform-tools/adb" ] && ADB="$HOME/Android/Sdk/platform-tools/adb"
# adb가 없으면 구글 공식 platform-tools를 자동으로 내려받아 쓴다 (따로 설치할 필요 없음)
if [ -z "$ADB" ]; then
  say "adb가 없어 자동으로 내려받습니다…"
  case "$(uname -s)" in
    Darwin) PT="platform-tools-latest-darwin.zip" ;;
    Linux)  PT="platform-tools-latest-linux.zip" ;;
    *)      die "이 운영체제에서는 adb 자동 내려받기를 지원하지 않습니다. https://developer.android.com/tools/releases/platform-tools 에서 직접 받아 이 폴더에 두고 다시 실행하세요." ;;
  esac
  curl -fL -o "$DIR/platform-tools.zip" "https://dl.google.com/android/repository/$PT" \
    || die "adb 자동 내려받기 실패. 인터넷 연결을 확인하거나 위 주소에서 직접 받아 이 폴더에 두세요."
  unzip -oq "$DIR/platform-tools.zip" -d "$DIR" || die "내려받은 adb 압축을 풀지 못했습니다 (unzip 필요)."
  rm -f "$DIR/platform-tools.zip"
  [ -x "$DIR/platform-tools/adb" ] && ADB="$DIR/platform-tools/adb"
  [ -z "$ADB" ] && die "adb를 준비하지 못했습니다. 위 주소에서 직접 받아 이 폴더에 두고 다시 실행하세요."
fi
say "adb: $ADB"

# 2) APK 준비 (옆에 없으면 릴리스에서 내려받음)
get() {
  local name="$1"
  if [ -f "$name" ]; then say "$name (이미 있음)"; return; fi
  say "$name 내려받는 중…"
  curl -fL -o "$name" "https://github.com/$REPO/releases/download/$TAG/$name" \
    || die "$name 을 내려받지 못했습니다. 인터넷 연결을 확인하거나 릴리스에서 직접 받아 이 폴더에 두세요."
}
get Link.apk

# 3) 폰 연결 확인
"$ADB" start-server >/dev/null 2>&1
DEV="$("$ADB" devices | awk 'NR>1 && $2=="device" {print $1}' | head -1)"
if [ -z "$DEV" ]; then
  UNAUTH="$("$ADB" devices | awk 'NR>1 && $2=="unauthorized" {print $1}' | head -1)"
  [ -n "$UNAUTH" ] && die "폰 화면에 뜬 'USB 디버깅을 허용하시겠습니까?' 에서 '허용'을 누른 뒤 다시 실행하세요."
  die "연결된 폰이 없습니다. USB로 연결하고, 개발자 옵션에서 USB 디버깅을 켰는지 확인하세요."
fi
say "연결된 폰: $DEV"

# 4) 설치 (-g: 알림 등 권한 자동 허용, -r: 재설치)
say "Link 설치 중…"
OUT="$("$ADB" -s "$DEV" install -r -g Link.apk 2>&1)" || { say "$OUT"; die "설치 실패. 기존 Link 앱을 지운 뒤 다시 시도하세요."; }
say "설치 완료."

# 5) 접근성 권한 켜기 (기존에 켜둔 다른 접근성 앱은 그대로 두고 우리 것만 추가)
CUR="$("$ADB" -s "$DEV" shell settings get secure enabled_accessibility_services | tr -d '\r')"
case "$CUR" in
  ""|null) NEW="$SVC" ;;
  *"$SVC"*) NEW="$CUR" ;;
  *) NEW="$CUR:$SVC" ;;
esac
"$ADB" -s "$DEV" shell settings put secure enabled_accessibility_services "$NEW" >/dev/null
"$ADB" -s "$DEV" shell settings put secure accessibility_enabled 1 >/dev/null
say "접근성 권한을 켰습니다."

# 6) 화면 공유 확인 창을 가능하면 미리 허용 (안드로이드 버전에 따라 효과가 없을 수 있음)
"$ADB" -s "$DEV" shell appops set "$PKG" PROJECT_MEDIA allow >/dev/null 2>&1 || true

# 7) 앱 실행
"$ADB" -s "$DEV" shell am start -n "$PKG/.MainActivity" >/dev/null 2>&1 || true

cat <<'DONE'

========================================================
 설정 완료!
 조작당할 폰에서 Link 앱이 열렸습니다.
   → '원격 제어 시작'을 누르고 '전체 화면'을 고르면 QR이 나옵니다.
 조작할 기기에는 Link2 앱을 설치하고 그 QR을 찍으세요.
   (이 폴더에서  adb install Link2.apk  로 설치하거나, 그 기기에서 직접 받아도 됩니다.)
========================================================
DONE
