#!/usr/bin/env node
// 승리 확률 모델 학습 → wp-model.js   node build-wp.mjs [티어당 경기 수]
// 시간 구간마다(0~10, 10~15, … 40분+) 로지스틱 회귀. 대칭(우리 - 상대) 특성이라 절편 없음.
import { readFileSync, existsSync, writeFileSync } from 'node:fs';
import { gunzipSync, constants as Z } from 'node:zlib';
import { makeStateFn, WP_FEATS, WP_BUCKETS, bucketOf } from './wp.js';
const TIERS = ['IRON', 'BRONZE', 'SILVER', 'GOLD', 'PLATINUM', 'EMERALD', 'DIAMOND', 'MASTER', 'GRANDMASTER', 'CHALLENGER'];
const dir = new URL('./.cache/riot/', import.meta.url);
const rd = (f) => gunzipSync(readFileSync(f), { finishFlush: Z.Z_SYNC_FLUSH }).toString().split('\n').filter(Boolean).flatMap((l) => { try { return [JSON.parse(l)]; } catch { return []; } });
const perTier = Number(process.argv[2] || 800), trainUpTo = Number(process.argv[3] || perTier);
const X = WP_BUCKETS.map(() => []), Y = WP_BUCKETS.map(() => []), TX = WP_BUCKETS.map(() => []), TY = WP_BUCKETS.map(() => []);
for (const T of TIERS) {
  const f2 = new URL(`${T}.tl2.jsonl.gz`, dir);
  const rich = existsSync(f2) ? new Map(rd(f2).map((x) => [x.id, x.tl])) : new Map();
  rd(new URL(`${T}.jsonl.gz`, dir)).slice(0, perTier).forEach((x, gi) => {
    const tl = rich.get(x.match.metadata.matchId) || x.tl, fr = tl?.info?.frames;
    if (!fr || x.match.info.gameDuration < 900 || x.match.info.participants.some((p) => p.gameEndedInEarlySurrender)) return;
    const st = makeStateFn(x.match, fr), win100 = x.match.info.teams?.find((t) => t.teamId === 100)?.win ? 1 : 0;
    for (let i = 1; i < fr.length; i++) for (const t of [i * 60000, i * 60000 + 30000]) {
      const us = (i + (t % 60000 ? 1 : 0)) % 2 ? 100 : 200; // 한 시각에 한 팀 관점만(대칭)
      const s = st(t, us), b = bucketOf(t / 60000);
      const row = WP_FEATS.map((k) => s[k]), y = us === 100 ? win100 : 1 - win100;
      (gi < trainUpTo ? X : TX)[b].push(row); (gi < trainUpTo ? Y : TY)[b].push(y);
    }
  });
  console.error(T, X.reduce((a, x) => a + x.length, 0));
}
// 뉴턴 방법 로지스틱 회귀(작은 L2)
function fit(X, Y) {
  const d = WP_FEATS.length; let w = new Array(d).fill(0);
  for (let it = 0; it < 25; it++) {
    const g = new Array(d).fill(0), H = Array.from({ length: d }, () => new Array(d).fill(0));
    for (let n = 0; n < X.length; n++) {
      const x = X[n]; let z = 0; for (let i = 0; i < d; i++) z += w[i] * x[i];
      const p = 1 / (1 + Math.exp(-z)), r = p * (1 - p);
      for (let i = 0; i < d; i++) { g[i] += (p - Y[n]) * x[i]; for (let j = 0; j < d; j++) H[i][j] += r * x[i] * x[j]; }
    }
    for (let i = 0; i < d; i++) { g[i] += 1 * w[i]; H[i][i] += 1; }
    // H Δ = g  (가우스 소거)
    const A = H.map((row, i) => [...row, g[i]]);
    for (let i = 0; i < d; i++) { let mx = i; for (let k = i + 1; k < d; k++) if (Math.abs(A[k][i]) > Math.abs(A[mx][i])) mx = k; [A[i], A[mx]] = [A[mx], A[i]];
      for (let k = 0; k < d; k++) if (k !== i) { const c = A[k][i] / A[i][i]; for (let j = i; j <= d; j++) A[k][j] -= c * A[i][j]; } }
    const step = A.map((row, i) => row[d] / row[i]);
    w = w.map((v, i) => v - step[i]);
    if (Math.max(...step.map(Math.abs)) < 1e-6) break;
  }
  return w;
}
const ll = (w, X, Y) => { let s = 0, acc = 0; for (let n = 0; n < X.length; n++) { let z = 0; for (let i = 0; i < w.length; i++) z += w[i] * X[n][i]; const p = 1 / (1 + Math.exp(-z)); s += Y[n] ? Math.log(p) : Math.log(1 - p); acc += (p > 0.5) === !!Y[n]; } return [s / X.length, acc / X.length]; };
// 시간 구간 사이 계수를 이웃과 섞어 매끄럽게, 음수(말이 안 되는 방향)는 0으로
const W0 = X.map((x, b) => fit(x, Y[b]));
const W = W0.map((w, b) => w.map((v, i) => { const nb = [W0[b - 1]?.[i], v, v, W0[b + 1]?.[i]].filter((x) => x != null); return Math.max(0, nb.reduce((a, x) => a + x, 0) / nb.length); }));
// 보정 확인(검증 경기): 예측 구간별 실제 승률
{ const cal = Array.from({ length: 10 }, () => [0, 0]);
  W.forEach((w, b) => TX[b].forEach((x, n) => { let z = 0; for (let i = 0; i < w.length; i++) z += w[i] * x[i]; const p = 1 / (1 + Math.exp(-z)); const k = Math.min(9, Math.floor(p * 10)); cal[k][0]++; cal[k][1] += TY[b][n]; }));
  console.error('보정(예측 → 실제): ' + cal.map(([n, y], k) => n ? `${k * 10}~${k * 10 + 10}%: ${(y / n * 100).toFixed(0)}%` : '').filter(Boolean).join(' · ')); }
W.forEach((w, b) => { const [l, a] = ll(w, X[b], Y[b]); const [tl, ta] = TX[b].length ? ll(w, TX[b], TY[b]) : [NaN, NaN];
  console.error(`${WP_BUCKETS[b]}분~ n=${X[b].length} 정확도 ${(a * 100).toFixed(1)}%${TX[b].length ? ` (검증 ${(ta * 100).toFixed(1)}%)` : ''} · ${WP_FEATS.map((k, i) => `${k} ${w[i].toFixed(2)}`).join(' ')}`); });
writeFileSync(new URL('./wp-model.js', import.meta.url), `// 자동 생성: node build-wp.mjs (Riot API 기록 학습, 시간 구간별 로지스틱 회귀)\nexport const WP_MODEL = ${JSON.stringify({ builtAt: new Date().toISOString().slice(0, 10), feats: WP_FEATS, buckets: WP_BUCKETS, w: W.map((w) => w.map((v) => +v.toFixed(4))) })};\n`);
