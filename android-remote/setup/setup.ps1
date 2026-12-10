# Link 자동 설정 (Windows, PowerShell)
# USB로 연결한 '조작당할' 안드로이드 폰에 Link 앱을 설치하고, 접근성 권한까지 자동으로 켭니다.
# 끝나면 폰에서 '원격 제어 시작'만 누르면 됩니다.
#
# 쓰기 전에: 폰에서 개발자 옵션 -> USB 디버깅을 켜고 PC에 USB로 연결하세요.
#   (설정 -> 휴대전화 정보 -> 소프트웨어 정보 -> '빌드번호'를 7번 탭 -> 개발자 옵션 등장)
#
# 실행: 이 파일을 마우스 오른쪽 클릭 -> 'PowerShell에서 실행'  (또는 같은 폴더의 setup.bat 더블클릭)

$ErrorActionPreference = "Stop"
$Tag = "link-latest"
$Repo = "ohayomiae-cyber/-"
$Pkg = "com.remotecontrol.link"
$Svc = "$Pkg/$Pkg.ControlService"
$Dir = Split-Path -Parent $MyInvocation.MyCommand.Path
Set-Location $Dir

function Die($m) { Write-Host "`n[오류] $m" -ForegroundColor Red; Read-Host "엔터를 누르면 닫힙니다"; exit 1 }

# 1) adb 찾기
$Adb = (Get-Command adb -ErrorAction SilentlyContinue).Source
if (-not $Adb) {
  foreach ($p in @("$Dir\platform-tools\adb.exe", "$env:LOCALAPPDATA\Android\Sdk\platform-tools\adb.exe")) {
    if (Test-Path $p) { $Adb = $p; break }
  }
}
# adb가 없으면 구글 공식 platform-tools를 자동으로 내려받아 쓴다 (따로 설치할 필요 없음)
if (-not $Adb) {
  Write-Host "adb가 없어 자동으로 내려받습니다..."
  $zip = "$Dir\platform-tools.zip"
  try {
    Invoke-WebRequest -Uri "https://dl.google.com/android/repository/platform-tools-latest-windows.zip" -OutFile $zip
    Expand-Archive -Path $zip -DestinationPath $Dir -Force
    Remove-Item $zip -ErrorAction SilentlyContinue
  } catch { Die "adb 자동 내려받기에 실패했습니다. 인터넷 연결을 확인하거나, https://developer.android.com/tools/releases/platform-tools 에서 받아 platform-tools 폴더를 이 스크립트 옆에 두고 다시 실행하세요." }
  if (Test-Path "$Dir\platform-tools\adb.exe") { $Adb = "$Dir\platform-tools\adb.exe" }
  else { Die "adb를 준비하지 못했습니다. 위 주소에서 직접 받아 이 폴더에 두고 다시 실행하세요." }
}
Write-Host "adb: $Adb"

# 2) APK 준비
function Get-Apk($name) {
  if (Test-Path $name) { Write-Host "$name (이미 있음)"; return }
  Write-Host "$name 내려받는 중..."
  try { Invoke-WebRequest -Uri "https://github.com/$Repo/releases/download/$Tag/$name" -OutFile $name }
  catch { Die "$name 을 내려받지 못했습니다. 인터넷 연결을 확인하거나 릴리스에서 직접 받아 이 폴더에 두세요." }
}
Get-Apk "Link.apk"

# 3) 연결된 기기 모두 찾기 (여러 대를 한 번에 설정)
& $Adb start-server | Out-Null
$lines = & $Adb devices
$devs = @($lines | Select-Object -Skip 1 | Where-Object { $_ -match "\tdevice$" } | ForEach-Object { ($_ -split "\t")[0] })
if ($devs.Count -eq 0) {
  if ($lines -match "unauthorized") { Die "폰 화면에 뜬 'USB 디버깅을 허용하시겠습니까?' 에서 '허용'을 누른 뒤 다시 실행하세요." }
  Die "연결된 폰이 없습니다. USB로 연결하고, 개발자 옵션에서 USB 디버깅을 켰는지 확인하세요."
}
Write-Host "연결된 기기 $($devs.Count)대를 설정합니다."

function Setup-One($dev) {
  $model = (& $Adb -s $dev shell getprop ro.product.model).Trim()
  Write-Host ""
  Write-Host "──> [$dev] $model 설정 중..."

  $out = & $Adb -s $dev install -r -g Link.apk 2>&1
  if ($LASTEXITCODE -ne 0) { Write-Host "   설치 실패: $out"; Write-Host "   (기존 Link를 지운 뒤 다시) — 건너뜀"; return $false }
  Write-Host "   설치 완료."

  $cur = (& $Adb -s $dev shell settings get secure enabled_accessibility_services).Trim()
  if ($cur -eq "" -or $cur -eq "null") { $new = $Svc }
  elseif ($cur -like "*$Svc*") { $new = $cur }
  else { $new = "$cur`:$Svc" }
  & $Adb -s $dev shell settings put secure enabled_accessibility_services $new | Out-Null
  & $Adb -s $dev shell settings put secure accessibility_enabled 1 | Out-Null
  Write-Host "   접근성 권한 켬."

  & $Adb -s $dev shell appops set $Pkg PROJECT_MEDIA allow 2>$null | Out-Null
  & $Adb -s $dev shell am start -n "$Pkg/.MainActivity" 2>$null | Out-Null
  return $true
}

$ok = 0; $fail = 0
foreach ($d in $devs) { if (Setup-One $d) { $ok++ } else { $fail++ } }

Write-Host ""
Write-Host "========================================================"
Write-Host " 설정 완료! (성공 ${ok}대 / 실패 ${fail}대)"
Write-Host " 각 조작당할 폰에서 Link 앱이 열렸습니다."
Write-Host "   -> '원격 제어 시작'을 누르고 '전체 화면'을 고르면 QR이 나옵니다."
Write-Host " 조작할 기기에는 Link2 앱을 설치하고 그 QR을 찍으세요."
Write-Host "========================================================"
Read-Host "엔터를 누르면 닫힙니다"
