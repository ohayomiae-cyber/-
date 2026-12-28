// build-guide.mjs(OP.GG)와 build-riot.mjs(Riot API)가 같이 쓰는 통계 함수
import { METRICS } from './metrics.js';
export const r3 = (x) => Math.round(x * 1000) / 1000;
// ── 그룹 통계 ──
export const q = (arr, p) => { if (!arr.length) return null; const i = (arr.length - 1) * p, lo = Math.floor(i); return arr[lo] + (arr[Math.min(arr.length - 1, lo + 1)] - arr[lo]) * (i - lo); };
export function groupStats(list, minN, healer = false) {
  if (list.length < minN) return null;
  const wr = list.reduce((s, x) => s + x.win, 0) / list.length;
  const metrics = {};
  for (const k of Object.keys(METRICS)) {
    const v = list.filter((x) => x.m[k] != null).map((x) => [x.m[k], x.win]).sort((a, b) => a[0] - b[0]);
    if (v.length < minN) continue;
    const vals = v.map((x) => x[0]);
    const cuts = [0.2, 0.4, 0.6, 0.8].map((p) => q(vals, p));
    const bins = [[], [], [], [], []];
    for (const [x, w] of v) { let b = 0; while (b < 4 && x > cuts[b]) b++; bins[b].push(w); }
    const shrink = (b) => (b.reduce((s, w) => s + w, 0) + 10 * wr) / (b.length + 10);
    const wrs = bins.map(shrink);
    const win = v.filter((x) => x[1]).map((x) => x[0]), lose = v.filter((x) => !x[1]).map((x) => x[0]);
    const sw = win.slice().sort((a, b) => a - b), sl = lose.slice().sort((a, b) => a - b);
    const QP = [0.1, 0.25, 0.5, 0.75, 0.9]; // 같은 결과(승/패)끼리 비교용 분위수 → '이겨서 좋아 보이는' 효과 제거
    metrics[k] = { q: cuts.map(r3), wr: wrs.map(r3), mw: r3(q(sw, 0.5) ?? 0), ml: r3(q(sl, 0.5) ?? 0), imp: r3(wrs[4] - wrs[0]),
      qw: sw.length >= 20 ? QP.map((p) => r3(q(sw, p))) : null, ql: sl.length >= 20 ? QP.map((p) => r3(q(sl, p))) : null };
  }
  // 이기는 플레이: 결과가 아니라 플레이에 가까운 지표 중 영향력 큰 순, 같은 계열은 하나만
  const seen = new Set();
  const top = Object.entries(metrics).filter(([k]) => METRICS[k].play || (healer && METRICS[k].healer)).sort((a, b) => Math.abs(b[1].imp) - Math.abs(a[1].imp))
    .filter(([k]) => { const fam = METRICS[k].fam; if (seen.has(fam)) return false; seen.add(fam); return true; }).slice(0, 4).map(([k]) => k);
  return { n: list.length, wr: r3(wr), metrics, top };
}
// ── 포지션별 로지스틱 회귀 (플레이 지표 → 승률) ──
export function fit(list, FEATS) {
  const mean = {}, sd = {};
  for (const k of FEATS) {
    const v = list.map((x) => x.m[k]).filter((x) => x != null);
    mean[k] = v.reduce((a, b) => a + b, 0) / Math.max(1, v.length);
    sd[k] = Math.sqrt(v.reduce((a, b) => a + (b - mean[k]) ** 2, 0) / Math.max(1, v.length)) || 1;
  }
  const X = list.map((x) => FEATS.map((k) => (x.m[k] == null ? 0 : (x.m[k] - mean[k]) / sd[k])));
  const y = list.map((x) => x.win);
  const w = FEATS.map(() => 0); let b = 0;
  const lr = 0.1, l2 = 0.01;
  for (let it = 0; it < 400; it++) {
    const gw = w.map(() => 0); let gb = 0;
    for (let i = 0; i < X.length; i++) {
      const z = b + X[i].reduce((s, v, j) => s + v * w[j], 0);
      const e = 1 / (1 + Math.exp(-z)) - y[i];
      gb += e; for (let j = 0; j < w.length; j++) gw[j] += e * X[i][j];
    }
    b -= (lr * gb) / X.length;
    for (let j = 0; j < w.length; j++) w[j] -= lr * (gw[j] / X.length + l2 * w[j]);
  }
  let ok = 0;
  for (let i = 0; i < X.length; i++) { const z = b + X[i].reduce((s, v, j) => s + v * w[j], 0); if ((z > 0) === (y[i] === 1)) ok++; }
  return { feats: FEATS, mean: Object.fromEntries(FEATS.map((k) => [k, r3(mean[k])])), sd: Object.fromEntries(FEATS.map((k) => [k, r3(sd[k])])), w: w.map(r3), b: r3(b), acc: r3(ok / X.length), n: X.length };
}
