// 선택 가치 모델(CVM): "이 상태에서 이 선택을 하면 2분 뒤 승리 확률이 얼마나 바뀌나"를 상태 변수로 예측
// 표(상황 칸별 평균)와 달리 승리 확률·골드 차이·시간·수적 상황·티어 등을 연속값으로 함께 보정하고,
// 같은 상태에서 다른 선택을 했을 때의 예측(반사실)과 비교합니다.
// 형태(순간 종류별): 예측 = b[선택] + x·w + x·v[선택]  (w: 모든 선택 공통 효과, v: 선택별 차이 — v를 더 강하게 줄임)
export const CVM_OBJS = ['BARON_NASHOR', 'ELDER_DRAGON', 'ATAKHAN', 'RIFTHERALD'];
export const CVM_FEATS = ['wp', 'wp2', 'gold', 'min', 'adv', 'allies', 'enemies', 'onMe', 'ourHalf', 'split', 'team', 'low', 'high', ...CVM_OBJS.map((o) => `obj_${o}`), 'deadN', 'respawn'];
const TG = (T) => (!T ? null : ['IRON', 'BRONZE', 'SILVER'].includes(T) ? 'LOW' : ['GOLD', 'PLATINUM', 'EMERALD'].includes(T) ? 'MID' : 'HIGH');
const cl = (v, a, b) => Math.max(a, Math.min(b, v));

// 운영 상황(라인 킬 후·오브젝트 양보·귀환 등)용 상태 변수
const ROLES = ['TOP', 'JUNGLE', 'MIDDLE', 'BOTTOM'], SOBJ = ['DRAGON', 'BARON_NASHOR', 'RIFTHERALD', 'HORDE', 'ATAKHAN'];
function sitX(d, tier) {
  const wp = d.wp0 ?? 50, g = TG(tier), w = (wp - 50) / 25;
  return [
    w, w * w - 0.5, cl((d.t / 60000 - 20) / 10, -2, 2.5), g === 'LOW' ? 1 : 0, g === 'HIGH' ? 1 : 0,
    ...ROLES.map((r) => (d.role === r ? 1 : 0)),
    d.early ? 1 : 0, (d.nearN || 0) / 5, cl((d.gold || 0) / 1000, 0, 4), d.first ? 1 : 0,
    ...SOBJ.map((o) => (d.obj === o ? 1 : 0)),
  ];
}
export function cvmX(d, tier) {
  if (d.sit) return sitX(d, tier);
  const wp = d.wp0 ?? 50, g = TG(tier), w = (wp - 50) / 25;
  return [
    w, w * w - 0.5,
    cl((d.gs0 || 0) / 3000, -3, 3),
    cl((d.t / 60000 - 25) / 10, -1.5, 2.5),
    d.adv || 0, (d.alliesNear || 0) / 4, (d.enemiesNear || 0) / 5, (d.enemiesOnMe || 0) / 2,
    d.half === 'D' ? 1 : 0,
    d.style === 'SPLIT' ? 1 : 0, d.style === 'TEAM' ? 1 : 0,
    g === 'LOW' ? 1 : 0, g === 'HIGH' ? 1 : 0,
    ...CVM_OBJS.map((o) => (d.obj === o ? 1 : 0)),
    d.deadN ? d.deadN - 3 : 0, d.respawnIn ? cl((d.respawnIn - 30) / 20, -1.5, 3) : 0
  ];
}

// m: 순간 종류별 모델 { ch: [선택…], b, w, v: {선택: […]}, sd, pair: {'a|b': 상삼각 차이 공분산(σ² 포함)}, n: {선택: 표본} }
const modelOf = (M, d) => M?.[d.sit ? `S:${d.sit}` : d.kind];
export function cvmEst(M, d, choice, tier) {
  const m = modelOf(M, d);
  if (!m || d.wp0 == null || !m.v[choice]) return null;
  const x = cvmX(d, tier);
  let e = m.b[choice];
  for (let i = 0; i < x.length; i++) e += x[i] * (m.w[i] + m.v[choice][i]);
  return { e, n: m.n[choice], se: m.sd / Math.sqrt(m.n[choice]), cvm: { M, d, choice, tier } };
}
// 같은 상태에서 두 선택의 예측 차이의 표준오차
export function cvmDiffSE(M, d, a, b, tier) {
  const m = modelOf(M, d);
  const Q = m?.pair[`${a}|${b}`] || m?.pair[`${b}|${a}`];
  if (!Q) return null;
  const z = [1, ...cvmX(d, tier)], k = z.length;
  let v = 0, p = 0;
  for (let i = 0; i < k; i++) for (let j = i; j < k; j++, p++) v += (i === j ? 1 : 2) * z[i] * z[j] * Q[p];
  return Math.sqrt(Math.max(v, 0));
}
