// 선택 가치 모델 학습(노드 전용): 순간 종류별 릿지 회귀
import { cvmX } from './cvm.js';

function solve(A, b) { // 대칭 양정치 — 촐레스키
  const n = b.length, L = A.map((r) => r.slice());
  for (let j = 0; j < n; j++) {
    let s = L[j][j];
    for (let k = 0; k < j; k++) s -= L[j][k] * L[j][k];
    L[j][j] = Math.sqrt(Math.max(s, 1e-9));
    for (let i = j + 1; i < n; i++) { let t = L[i][j]; for (let k = 0; k < j; k++) t -= L[i][k] * L[j][k]; L[i][j] = t / L[j][j]; }
  }
  const fw = (y) => { const z = y.slice(); for (let i = 0; i < n; i++) { for (let k = 0; k < i; k++) z[i] -= L[i][k] * z[k]; z[i] /= L[i][i]; } return z; };
  const bw = (z) => { const x = z.slice(); for (let i = n - 1; i >= 0; i--) { for (let k = i + 1; k < n; k++) x[i] -= L[k][i] * x[k]; x[i] /= L[i][i]; } return x; };
  return { x: bw(fw(b)), inv: (e) => bw(fw(e)) };
}

// rows: { kind, choice, swing, T, ...결정 기록 }
export function fitCVM(rows, { lw = 30, lv = 300, minN = 150 } = {}) {
  const out = {};
  const kk = (r) => (r.sit ? `S:${r.sit}` : r.kind);
  const kinds = [...new Set(rows.map(kk))];
  for (const kind of kinds) {
    const R = rows.filter((r) => kk(r) === kind && r.wp0 != null && r.swing != null);
    const cnt = {};
    for (const r of R) cnt[r.choice] = (cnt[r.choice] || 0) + 1;
    const ch = Object.keys(cnt).filter((c) => cnt[c] >= minN).sort();
    if (ch.length < 2) continue;
    const use = R.filter((r) => ch.includes(r.choice));
    const p = cvmX(use[0], use[0].T).length, nc = ch.length, D = nc + p + nc * p;
    const A = Array.from({ length: D }, () => new Float64Array(D)), y = new Float64Array(D);
    const idx = (r, x) => { const c = ch.indexOf(r.choice), z = [[c, 1]]; x.forEach((v, i) => { if (v) { z.push([nc + i, v]); z.push([nc + p + c * p + i, v]); } }); return z; };
    let yy = 0;
    for (const r of use) {
      const z = idx(r, cvmX(r, r.T));
      for (const [i, a] of z) { y[i] += a * r.swing; for (const [j, b] of z) A[i][j] += a * b; }
      yy += r.swing * r.swing;
    }
    for (let i = 0; i < D; i++) A[i][i] += i < nc ? 1e-3 : i < nc + p ? lw : lv;
    const S = solve(A.map((r) => Array.from(r)), Array.from(y)), th = S.x;
    // 잔차 분산
    let sse = 0;
    for (const r of use) { const z = idx(r, cvmX(r, r.T)); let e = 0; for (const [i, a] of z) e += a * th[i]; sse += (r.swing - e) ** 2; }
    const s2 = sse / Math.max(1, use.length - D);
    const b = {}, v = {}, n = {}, pair = {};
    const ids = (c) => [c, ...Array.from({ length: p }, (_, i) => nc + p + c * p + i)];
    const inv = {}; // 필요한 역행렬 열
    for (let c = 0; c < nc; c++) for (const k of ids(c)) { const e = new Array(D).fill(0); e[k] = 1; inv[k] = S.inv(e); }
    for (let c = 0; c < nc; c++) {
      b[ch[c]] = +th[c].toFixed(3);
      v[ch[c]] = Array.from({ length: p }, (_, i) => +th[nc + p + c * p + i].toFixed(3));
      n[ch[c]] = cnt[ch[c]];
    }
    // 두 선택의 예측 차이 분산: z=[1,x] 에 대해 zᵀ Q z  (공통 효과 w는 차이에서 상쇄)
    for (let a = 0; a < nc; a++) for (let c2 = a + 1; c2 < nc; c2++) {
      const ia = ids(a), ib = ids(c2), tri = [];
      for (let i = 0; i <= p; i++) for (let j = i; j <= p; j++) tri.push(+(s2 * (inv[ia[j]][ia[i]] - inv[ib[j]][ia[i]] - inv[ia[j]][ib[i]] + inv[ib[j]][ib[i]])).toPrecision(3));
      pair[`${ch[a]}|${ch[c2]}`] = tri;
    }
    out[kind] = { ch, b, w: Array.from({ length: p }, (_, i) => +th[nc + i].toFixed(3)), v, sd: +Math.sqrt(s2).toFixed(2), pair, n, N: use.length };
  }
  return out;
}
