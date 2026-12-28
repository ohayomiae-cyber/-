#!/usr/bin/env bash
# 기준 전체 다시 만들기 (패치가 바뀌었거나 데이터를 새로 모았을 때)
#   1) (선택) 새 경기 모으기: node collect-riot.mjs … / node collect-riot-tl.mjs …  (Riot 키 필요)
#   2) 이 스크립트: 승리 확률 모델 → 상황 판단 표 → 공략 기준·점수 보정 → 테스트
set -euo pipefail
cd "$(dirname "$0")"
N=${1:-800}
export NODE_USE_ENV_PROXY=${NODE_USE_ENV_PROXY:-1}
node --max-old-space-size=12000 build-wp.mjs "$N" "$N"
node --max-old-space-size=12000 build-decisions.mjs "$N"
node --max-old-space-size=12000 build-riot.mjs guide "$N"
UPDATE=1 node --test test/*.test.mjs
echo "완료: wp-model.js · decisions.js · riot-guide.js · riot-calib.js 갱신"
