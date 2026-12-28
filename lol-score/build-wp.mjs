#!/usr/bin/env node
// 승리 확률 모델 학습 → wp-model.js   node build-wp.mjs [티어당 경기 수] [학습에 쓸 경기 번호 상한(나머지는 검증)]
// 시간 구간마다(0~10, 10~15, … 40분+) 로지스틱 회귀. 대칭(우리 - 상대) 특성이라 절편 없음.
// v2 특성(포탑 위치·용 종류·아타칸·쓰지 않은 골드·남은 부활 시간·조합 성장성)과 v1을 같은 검증 경기로 비교해 출력합니다.
import { readFileSync, existsSync, writeFileSync } from 'node:fs';
import { gunzipSync, constants as Z } from 'node:zlib';
import { makeStateFn, WP_FEATS, WP_FEATS_V1, WP_FREE, WP_BUCKETS, bucketOf } from './wp.js';
const PATCH = process.env.PATCH || null, onPatch = (x) => !PATCH || String(x.match?.info?.gameVersion || '').startsWith(PATCH + '.'); // 예: PATCH=16.24 → 그 패치 경기만
const TIERS = ['IRON', 'BRONZE', 'SILVER', 'GOLD', 'PLATINUM', 'EMERALD', 'DIAMOND', 'MASTER', 'GRANDMASTER', 'CHALLENGER'];
const dir = new URL('./.cache/riot/', import.meta.url);
const rd = (f) => gunzipSync(readFileSync(f), { finishFlush: Z.Z_SYNC_FLUSH }).toString().split('\n').filter(Boolean).flatMap((l) => { try { return [JSON.parse(l)]; } catch { return []; } });
const perTier = Number(process.argv[2] || 800), trainUpTo = Number(process.argv[3] || perTier);
const G = [];
for (const T of TIERS) {
  const f2 = new URL(`${T}.tl2.jsonl.gz`, dir);
  const rich = existsSync(f2) ? new Map(rd(f2).map((x) => [x.id, x.tl])) : new Map();
  rd(new URL(`${T}.jsonl.gz`, dir)).filter(onPatch).slice(0, perTier).forEach((x, gi) => {
    const tl = rich.get(x.match.metadata.matchId) || x.tl, fr = tl?.info?.frames;
    if (!fr || x.match.info.gameDuration < 900 || x.match.info.participants.some((p) => p.gameEndedInEarlySurrender)) return;
    G.push({ match: x.match, fr, train: gi < trainUpTo });
  });
  console.error(T, G.length);
}
// 조합 성장성: 챔피언별 (30분 이상 경기 승률 − 25분 미만 경기 승률), 표본으로 줄임 — 학습 경기만 사용
// 조합 성장성(30분 이상 승률 − 25분 미만 승률)과 기본 세기(승률 − 50%): 챔피언별, 표본으로 줄임
// 자기 경기 결과가 섞이면 과적합되므로, 학습 경기는 5묶음으로 나눠 '다른 묶음' 통계를 씀(검증 경기는 학습 전체 통계)
function champStats(games) {
  const SC = {}, DR = {};
  for (const g of games) {
    const m = g.match.info.gameDuration / 60;
    for (const p of g.match.info.participants) {
      const d = (DR[p.championName] ??= [0, 0]); d[0]++; d[1] += p.win ? 1 : 0;
      if (m >= 25 && m < 30) continue;
      const a = (SC[p.championName] ??= [0, 0, 0, 0]); if (m >= 30) { a[0]++; a[1] += p.win ? 1 : 0; } else { a[2]++; a[3] += p.win ? 1 : 0; }
    }
  }
  const scale = Object.fromEntries(Object.entries(SC).filter(([, a]) => a[0] >= 20 && a[2] >= 20).map(([k, [nl, wl, ns, ws]]) => { const n = (nl * ns) / (nl + ns); return [k, +(((wl / nl - ws / ns) * n) / (n + 150)).toFixed(3)]; }));
  const draft = Object.fromEntries(Object.entries(DR).filter(([, a]) => a[0] >= 20).map(([k, [n, w]]) => [k, +(((w / n - 0.5) * n) / (n + 200)).toFixed(3)]));
  return { scale, draft };
}
G.forEach((g, i) => { g.fold = i % 5; });
const TRAIN = G.filter((g) => g.train), ALL = champStats(TRAIN);
const FOLD = [0, 1, 2, 3, 4].map((f) => champStats(TRAIN.filter((g) => g.fold !== f)));
const { scale, draft } = ALL;
console.error('후반 성장성 상위:', Object.entries(scale).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([k, v]) => `${k} ${v}`).join(', '), '/ 하위:', Object.entries(scale).sort((a, b) => a[1] - b[1]).slice(0, 8).map(([k, v]) => `${k} ${v}`).join(', '));

const B = () => WP_BUCKETS.map(() => []);
const X = B(), Y = B(), TX = B(), TY = B();
for (const g of G) {
  const st = makeStateFn(g.match, g.fr, g.train ? FOLD[g.fold] : ALL), win100 = g.match.info.teams?.find((t) => t.teamId === 100)?.win ? 1 : 0;
  for (let i = 1; i < g.fr.length; i++) for (const t of [i * 60000, i * 60000 + 30000]) {
    const us = (i + (t % 60000 ? 1 : 0)) % 2 ? 100 : 200; // 한 시각에 한 팀 관점만(대칭)
    const s = st(t, us), b = bucketOf(t / 60000);
    (g.train ? X : TX)[b].push(s); (g.train ? Y : TY)[b].push(us === 100 ? win100 : 1 - win100);
  }
}
// 뉴턴 방법 로지스틱 회귀(작은 L2)
function fit(X, Y) {
  const d = X[0].length, lam = 2 + 300000 / X.length; let w = new Array(d).fill(0);
  for (let it = 0; it < 25; it++) {
    const g = new Array(d).fill(0), H = Array.from({ length: d }, () => new Array(d).fill(0));
    for (let n = 0; n < X.length; n++) {
      const x = X[n]; let z = 0; for (let i = 0; i < d; i++) z += w[i] * x[i];
      const p = 1 / (1 + Math.exp(-z)), r = p * (1 - p);
      for (let i = 0; i < d; i++) { if (!x[i]) continue; g[i] += (p - Y[n]) * x[i]; for (let j = 0; j < d; j++) H[i][j] += r * x[i] * x[j]; }
    }
    for (let i = 0; i < d; i++) { g[i] += lam * w[i]; H[i][i] += lam; }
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
function train(F) {
  const rows = (S) => S.map((b) => b.map((s) => F.map((k) => s[k] || 0)));
  const RX = rows(X), RT = rows(TX);
  const W0 = RX.map((x, b) => fit(x, Y[b]));
  // 시간 구간 사이 계수를 이웃과 섞어 매끄럽게, 음수(말이 안 되는 방향)는 0으로 — 부호를 정하지 않는 특성은 그대로
  const W = W0.map((w, b) => w.map((v, i) => { const nb = [W0[b - 1]?.[i], v, v, W0[b + 1]?.[i]].filter((x) => x != null); const m = nb.reduce((a, x) => a + x, 0) / nb.length; return WP_FREE.includes(F[i]) ? m : Math.max(0, m); }));
  return { W, RX, RT };
}
const V1 = train(WP_FEATS_V1), V2 = train(WP_FEATS);
const summary = [];
WP_BUCKETS.forEach((bk, b) => {
  const [, a] = ll(V2.W[b], V2.RX[b], Y[b]);
  const t1 = TX[b].length ? ll(V1.W[b], V1.RT[b], TY[b]) : null, t2 = TX[b].length ? ll(V2.W[b], V2.RT[b], TY[b]) : null;
  summary.push(t2 ? { b: bk, n: TX[b].length, acc1: t1[1], acc2: t2[1], ll1: t1[0], ll2: t2[0] } : null);
  console.error(`${bk}분~ n=${X[b].length} 정확도 ${(a * 100).toFixed(1)}%${t2 ? ` · 검증 v1 ${(t1[1] * 100).toFixed(1)}% → v2 ${(t2[1] * 100).toFixed(1)}% (로그손실 ${(-t1[0]).toFixed(4)} → ${(-t2[0]).toFixed(4)})` : ''}`);
  console.error('   ' + WP_FEATS.map((k, i) => `${k} ${V2.W[b][i].toFixed(2)}`).join(' '));
});
// 확신 구간: 예측이 80% 이상(또는 20% 이하)일 때 맞힌 비율과 그런 순간의 비율
if (TX.some((b) => b.length)) { let n = 0, c = 0, all = 0;
  V2.W.forEach((w, b) => V2.RT[b].forEach((x, k) => { let z = 0; for (let i = 0; i < w.length; i++) z += w[i] * x[i]; const p = 1 / (1 + Math.exp(-z)); all++; if (Math.abs(p - 0.5) >= 0.3) { n++; c += (p > 0.5) === !!TY[b][k] ? 1 : 0; } }));
  console.error(`확신 80%+ 예측: 전체 순간의 ${(n / all * 100).toFixed(0)}% · 그때 정확도 ${(c / n * 100).toFixed(1)}%`); }
// 보정 확인(검증 경기): 예측 구간별 실제 승률
if (TX.some((b) => b.length)) { const cal = Array.from({ length: 10 }, () => [0, 0]);
  V2.W.forEach((w, b) => V2.RT[b].forEach((x, n) => { let z = 0; for (let i = 0; i < w.length; i++) z += w[i] * x[i]; const p = 1 / (1 + Math.exp(-z)); const k = Math.min(9, Math.floor(p * 10)); cal[k][0]++; cal[k][1] += TY[b][n]; }));
  console.error('보정 v2(예측 → 실제): ' + cal.map(([n, y], k) => n ? `${k * 10}~${k * 10 + 10}%: ${(y / n * 100).toFixed(0)}%` : '').filter(Boolean).join(' · ')); }
const out = { builtAt: new Date().toISOString().slice(0, 10), feats: WP_FEATS, buckets: WP_BUCKETS, w: V2.W.map((w) => w.map((v) => +v.toFixed(4))), scale, draft };
if (summary.some(Boolean)) out.check = summary.filter(Boolean).map((r) => ({ ...r, acc1: +r.acc1.toFixed(4), acc2: +r.acc2.toFixed(4), ll1: +r.ll1.toFixed(4), ll2: +r.ll2.toFixed(4) }));
writeFileSync(new URL('./wp-model.js', import.meta.url), `// 자동 생성: node build-wp.mjs (Riot API 기록 학습, 시간 구간별 로지스틱 회귀)\nexport const WP_MODEL = ${JSON.stringify(out)};\n`);
