#!/usr/bin/env bash
# 레전드 소드 엔드 오스 - 리눅스/맥에서 RPG Maker 없이 돌리는 검증
#   사용법: tests/run_tests.sh <Essentials v21.1 폴더(Data/Scripts, PBS 포함)>
#   Essentials 소스: git clone --depth 1 --branch v21.1 https://github.com/Maruno17/pokemon-essentials
# 1) 실제 Essentials 컴파일러로 기본 PBS + PBS/*_sao*.txt 컴파일
# 2) Essentials 스크립트 위에 플러그인 로드, alias 대상 확인
# 3) 화면 없는 배틀(DebugSceneNoVisuals)로 거다이맥스·플라엣테·무한다이노 실행
# 4) 수용 테스트(스타팅 분기·메리온 상점·HP 배율 등)
# 5) 맵 설치기 논리 (가짜 샘플 맵)
set -e
ESS="$(cd "$1" && pwd)"
HERE="$(cd "$(dirname "$0")" && pwd)"
ROOT="$(dirname "$HERE")"
PLUGIN="$ROOT/Plugins/Sword and Oath"
WORK="$(mktemp -d)"
mkdir -p "$WORK/game/Data"
cp -r "$ESS/PBS" "$WORK/game/"
cp "$ROOT"/PBS/*.txt "$WORK/game/PBS/"
export LANG=C.UTF-8
cd "$WORK"
cp "$HERE"/*.rb .
echo "== 1. PBS 컴파일";      ruby -E UTF-8 compile_check.rb "$ESS" "$WORK/game" | grep -v "^  compiling\|  key"
ruby -e 'File.open(ARGV[0],"wb"){|f| Marshal.dump([],f)}' "$WORK/game/Data/regional_dexes.dat"
echo "== 2. 플러그인 로드";    ruby -E UTF-8 plugin_load_check.rb "$ESS" "$PLUGIN" 2>/dev/null | tail -30
echo "== 3. 배틀 실행";        ruby -E UTF-8 battle_test.rb "$ESS" "$PLUGIN" "$WORK/game" 2>/dev/null | grep -E "^\[|결과|진정 횟수|넘쳐|거다이맥스했다|무한다이맥스|칸이 바닥|파편"
echo "== 4. 수용 테스트";      ruby -E UTF-8 acceptance_test.rb "$ESS" "$PLUGIN" "$WORK/game" 2>/dev/null | grep -E "^(PASS|FAIL|ALL|[0-9]+ FAIL)"
echo "== 5. 맵 설치기";        ruby -E UTF-8 installer_test.rb "$ESS" "$PLUGIN" "$WORK/game" 2>/dev/null | grep -v "^Essentials"
rm -rf "$WORK"
