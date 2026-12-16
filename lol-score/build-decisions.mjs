#!/usr/bin/env node
// 선택 순간(한타·큰 오브젝트 때 합류 / 사이드 압박 / 다른 곳) 결과표를 만듭니다 → decisions.js
//   node build-decisions.mjs [티어당 경기 수]
// 같은 상황(오브젝트 종류·우리/상대 진영·골드 상황·나를 뺀 수적 차이·챔피언 성향)에서 각 선택을 했을 때
// 그 뒤 약 2분 동안 팀이 얻은 것(골드 차이 변화 + 오브젝트 가치)의 평균. 챔피언마다 그 평균과의 차이(보정값)도 계산.
import { readFileSync, existsSync, writeFileSync } from 'node:fs';
import { gunzipSync, constants as Z } from 'node:zlib';
writeFileSync(new URL('./decisions.js', import.meta.url), 'export const DECISIONS = null;\n');
const { analyzeTimeline, champKeyOf, profileOf, roleOf, fdClass } = await import('./engine.js');
const { decisionKey } = await import('./replay.js');
const { fitCVM } = await import('./cvm-fit.mjs');
const { cvmEst, cvmDiffSE } = await import('./cvm.js');
const PATCH = process.env.PATCH || null, onPatch = (x) => !PATCH || String(x.match?.info?.gameVersion || '').startsWith(PATCH + '.'); // 예: PATCH=16.24 → 그 패치 경기만
const TIERS = ['IRON', 'BRONZE', 'SILVER', 'GOLD', 'PLATINUM', 'EMERALD', 'DIAMOND', 'MASTER', 'GRANDMASTER', 'CHALLENGER'];
const dir = new URL('./.cache/riot/', import.meta.url);
const rd = (f) => gunzipSync(readFileSync(f), { finishFlush: Z.Z_SYNC_FLUSH }).toString().split('\n').filter(Boolean).flatMap((l) => { try { return [JSON.parse(l)]; } catch { return []; } });
const perTier = Number(process.argv[2] || 800);
const D = [], FD = [];
let SIT = [];
let games = 0;
for (const T of TIERS) {
  const f2 = new URL(`${T}.tl2.jsonl.gz`, dir);
  const rich = existsSync(f2) ? new Map(rd(f2).map((x) => [x.id, x.tl])) : new Map();
  for (const [gi, x] of rd(new URL(`${T}.jsonl.gz`, dir)).filter(onPatch).slice(0, perTier).entries()) {
    const tl = rich.get(x.match.metadata.matchId) || x.tl;
    if (!tl || x.match.info.gameDuration < 900) continue;
    const R = analyzeTimeline(tl, x.match).replay;
    if (!R?.decisions) continue;
    games++;
    const byId = Object.fromEntries(x.match.info.participants.map((p) => [p.participantId, p]));
    for (const d of R.decisions) D.push({ ...d, ck: champKeyOf(byId[d.id]), T, gi });
    for (const x2 of R.situations || []) if (x2.sit !== 'BASE' || x2.t % 120000 < 60000) SIT.push({ ...x2, T, gi, role: x2.role ?? byId[x2.id]?.teamPosition });
    for (const f of R.fights) if (f.first) { const p = byId[f.first.v]; FD.push({ ...f.first, arch: profileOf(p, roleOf(p) || 'MIDDLE').arch }); }
  }
  console.error(`${T} 누적 ${games}판 · 선택 순간 ${D.length}`);
}
const CH = ['present', 'side', 'other'];
const LV = 5;
const tables = Array.from({ length: LV }, () => ({}));
for (const d of D) for (let l = 0; l < LV; l++) { const o = (tables[l][decisionKey(d, l)] ??= {}); const a = (o[d.choice] ??= [0, 0]); a[0]++; a[1] += d.swing; }
// 같은 순간 안에서 비교(팀 단위 결과라 같은 팀 다른 선택이 섞임) — 평균으로
const K = 100; // 결과 편차가 커서(표준편차 2,200~3,800골드) 표본 적은 세부 상황은 넓은 상황 쪽으로 강하게 당김
const est = (d, choice) => {
  let e = null;
  for (let l = LV - 1; l >= 0; l--) {
    const a = tables[l][decisionKey(d, l)]?.[choice];
    const m = a ? a[1] / a[0] : null;
    if (e == null) e = m ?? 0;
    else if (a) e = (a[0] * m + K * e) / (a[0] + K);
  }
  return e;
};
// 챔피언 보정: 이 챔피언이 그 선택을 했을 때, 같은 상황 평균보다 팀이 얼마나 더(덜) 얻었나
const champ = {};
for (const d of D) { if (!d.ck) continue; const o = (champ[d.ck] ??= {}); const a = (o[d.choice] ??= [0, 0]); a[0]++; a[1] += d.swing - est(d, d.choice); }
const out = { builtAt: new Date().toISOString().slice(0, 10), games, n: D.length, K, levels: tables.map((t) => Object.fromEntries(Object.entries(t).map(([k, o]) => [k, Object.fromEntries(Object.entries(o).map(([c, [n, s]]) => [c, [n, +(s / n).toFixed(2)]]))]))),
  champ: Object.fromEntries(Object.entries(champ).map(([k, o]) => [k, Object.fromEntries(Object.entries(o).map(([c, [n, s]]) => [c, [n, +(s / n).toFixed(2)]]))])) };
// 티어 구간별 차이: (구간 | 넓은 상황 키) → 선택별 [표본, 평균] — 엔진이 전체 평균과의 차이를 표본만큼 반영
const TG = (T) => (['IRON', 'BRONZE', 'SILVER'].includes(T) ? 'LOW' : ['GOLD', 'PLATINUM', 'EMERALD'].includes(T) ? 'MID' : 'HIGH');
const tierT = {};
for (const d of D) { const k = `${TG(d.T)}|${decisionKey(d, 1)}`; const o = (tierT[k] ??= {}); const a = (o[d.choice] ??= [0, 0]); a[0]++; a[1] += d.swing; }
out.tier = Object.fromEntries(Object.entries(tierT).map(([k, o]) => [k, Object.fromEntries(Object.entries(o).map(([c, [n, s]]) => [c, [n, +(s / n).toFixed(2)]]))]));
// 결과(승리 확률 변화 %p)의 순간 종류별 표준편차 — 표본 오차 계산에 씀
out.sd = {};
for (const k of [...new Set(D.map((d) => d.kind))]) { const v = D.filter((d) => d.kind === k).map((d) => d.swing); const m = v.reduce((a, x) => a + x, 0) / v.length; out.sd[k] = +Math.sqrt(v.reduce((a, x) => a + (x - m) ** 2, 0) / v.length).toFixed(2); }
console.error('결과 표준편차(%p):', JSON.stringify(out.sd));
// 한타 첫 데스: (유형 묶음 | 넣은 피해 | 12초 안 합류한 아군) → [표본, 한타 승률, 팀 2분 이득은 생략]
const grpOf = (a) => (['TANK', 'ENGAGE'].includes(a) ? 'TANK' : ['FIGHTER', 'SLAYER'].includes(a) ? 'BRUISER' : 'CARRY');
const fdT = {};
for (const f of FD) { const c = fdClass(f); for (const g of [grpOf(f.arch), 'ALL']) { const a = (fdT[`${g}|${c.dmg}|${c.fol}`] ??= [0, 0]); a[0]++; a[1] += f.won; } }
out.firstDeath = Object.fromEntries(Object.entries(fdT).map(([k, [n, w]]) => [k, [n, +(w / n).toFixed(3)]]));
// 피해 내역 기반: (묶음 | 합류 | 궁 적중 수) · (묶음 | 합류 | 나를 때린 상대 수)
const uB = (f) => (f.ultT == null ? null : f.ultT >= 3 ? 'u3' : f.ultT >= 1 ? 'u1' : 'u0'), hB = (f) => (f.hitBy >= 4 ? 'h4' : f.hitBy >= 2 ? 'h2' : 'h1');
const fdU = {}, fdH = {};
for (const f of FD) { const c = fdClass(f); for (const g of [grpOf(f.arch), 'ALL']) {
  if (uB(f)) { const a = (fdU[`${g}|${c.fol}|${uB(f)}`] ??= [0, 0]); a[0]++; a[1] += f.won; }
  const b = (fdH[`${g}|${c.fol}|${hB(f)}`] ??= [0, 0]); b[0]++; b[1] += f.won; } }
out.firstDeathUlt = Object.fromEntries(Object.entries(fdU).map(([k, [n, w]]) => [k, [n, +(w / n).toFixed(3)]]));
out.firstDeathHit = Object.fromEntries(Object.entries(fdH).map(([k, [n, w]]) => [k, [n, +(w / n).toFixed(3)]]));
out.firstDeath.base = +(FD.reduce((a, f) => a + f.won, 0) / FD.length).toFixed(3);
console.error(`한타 첫 데스 ${FD.length}건 · 먼저 죽은 팀 한타 승률 ${out.firstDeath.base}`);
// 여러 운영 상황 표
const agg = (rows, kf, vf) => { const o = {}; for (const r of rows) { const k = kf(r); if (k == null) continue; const a = (o[k] ??= [0, 0]); a[0]++; a[1] += vf(r) ?? 0; } return Object.fromEntries(Object.entries(o).map(([k, [n, v]]) => [k, [n, +(v / n).toFixed(3)]])); };
const sitOf = (s) => SIT.filter((r) => r.sit === s);
const mkSit = () => ({
  lanekill: agg(sitOf('LANEKILL'), (r) => r.choice, (r) => r.laneG),
  lanekillRole: agg(sitOf('LANEKILL'), (r) => `${r.role}|${r.choice}`, (r) => r.laneG),
  concede: { ...agg(sitOf('CONCEDE'), (r) => `${r.obj}|${r.choice}`, (r) => r.swing), ...agg(sitOf('CONCEDE'), (r) => `ALL|${r.choice}`, (r) => r.swing) },
  caught: agg(sitOf('CAUGHT'), (r) => `up:${r.up}`, (r) => +r.theyBaron),
  caughtBase: agg(sitOf('BASE'), (r) => `up:${r.up}`, (r) => +r.theyBaron),
  lead: agg(sitOf('LEAD'), (r) => `dives:${Math.min(2, r.dives.length)}`, (r) => r.swing),
  outnum: agg(sitOf('OUTNUM'), (r) => `${Math.max(-2, Math.min(2, r.n))}|${r.starter}`, (r) => r.won),
  outnumAll: agg(sitOf('OUTNUM'), (r) => `${Math.max(-2, Math.min(2, r.n))}`, (r) => r.won),
  lowhpDied: agg(sitOf('LOWHP'), (r) => r.choice, (r) => r.died),
  lowhpLane: agg(sitOf('LOWHP'), (r) => r.choice, (r) => r.laneG),
  hoardDied: agg(sitOf('HOARD'), (r) => `${r.t < 14 * 60000 ? 'early' : 'mid'}|${r.choice}`, (r) => r.died),
  oppgone: agg(sitOf('OPPGONE'), (r) => r.choice, (r) => r.swing),
  suproamAdc: agg(sitOf('SUPROAM'), (r) => r.choice, (r) => r.adc14),
  suproamWin: agg(sitOf('SUPROAM'), (r) => r.choice, (r) => r.win),
  soulTook: agg(sitOf('SOUL'), (r) => r.choice, (r) => r.took),
  soulWin: agg(sitOf('SOUL'), (r) => r.choice, (r) => r.win),
  objward: agg(sitOf('OBJWARD').filter((r) => !r.deadMost), (r) => `${r.obj}|${r.role}|${r.choice}`, (r) => r.took),
  towerdive: agg(sitOf('TOWERDIVE'), (r) => `${r.early ? 'early' : 'late'}|${r.choice}`, (r) => r.swing),
  towerdiveN: agg(sitOf('TOWERDIVE'), (r) => `${r.early ? 'early' : 'late'}`, (r) => +(r.choice === 'nothing')),
  jgpath: agg(sitOf('JGPATH'), (r) => r.choice, (r) => r.win),
  // 세부 행동 3차
  shutdown: agg(sitOf('SHUTDOWN'), (r) => `${r.t < 20 * 60000 ? 'mid' : r.t < 30 * 60000 ? 'late' : 'end'}|${r.sb >= 700 ? '700' : r.sb >= 500 ? '500' : 'n'}`, (r) => r.swing),
  preobj: { ...agg(sitOf('PREOBJ'), (r) => `${r.obj}|${r.choice}`, (r) => r.took), ...agg(sitOf('PREOBJ').filter((r) => r.choice === 'died'), (r) => `${r.obj}|n${Math.min(2, r.n)}`, (r) => r.took) },
  lvlgap: (() => { const L = sitOf('LVLGAP'), lv = L.filter((r) => r.d), ul = L.filter((r) => r.ult); return { n: L.length, upWin: lv.length ? +(lv.filter((r) => r.d > 0).length / lv.length).toFixed(3) : null, ultWin: ul.length ? +(ul.filter((r) => r.ult > 0).length / ul.length).toFixed(3) : null, down2: L.length ? +(L.filter((r) => r.d >= 2).length / L.length).toFixed(3) : null }; })(),
  baronuse: { ...agg(sitOf('BARONUSE'), () => 'all', (r) => r.bld), ...agg(sitOf('BARONUSE'), (r) => `died${Math.min(2, r.died)}`, (r) => r.bld) },
  jgspot: { took: agg(sitOf('JGSPOT'), (r) => `${r.enemyJg}|${r.choice}`, (r) => r.took), lost: agg(sitOf('JGSPOT'), (r) => `${r.enemyJg}|${r.choice}`, (r) => r.lost) },
});
out.sit = mkSit();
// 같은 표를 티어 구간별로도(표본이 충분하면 엔진이 그쪽을 씀)
{ const all = SIT; out.sitTier = {};
  for (const g of ['LOW', 'MID', 'HIGH']) { SIT = all.filter((r) => TG(r.T) === g); out.sitTier[g] = mkSit(); }
  SIT = all; }
console.error(`운영 상황 기록 ${SIT.length}개`);
// ── 선택 가치 모델(CVM): 상태(승리 확률·골드·시간·수적 상황·티어·역할…)를 보정한 선택별 예측 ──
// 순간 종류마다 '표'와 'CVM' 중 처음 보는 경기(티어별 4판 중 1판)에서 좋음/나쁨을 더 잘 가른 쪽을 씀
{
  const CV_SITS = ['LANEKILL', 'CONCEDE', 'JGSPOT', 'OPPGONE', 'HOARD', 'SOUL', 'TOWERDOWN', 'TOWERDIVE'];
  const rows = D.filter((d) => d.wp0 != null).concat(SIT.filter((r) => CV_SITS.includes(r.sit) && r.swing != null && r.wp0 != null));
  const kOf = (r) => (r.sit ? `S:${r.sit}` : r.kind), test = (r) => r.gi % 4 === 3;
  const tr = rows.filter((r) => !test(r)), te = rows.filter(test);
  const Mt = fitCVM(tr, { lv: 1000, minN: 100 });
  const B0 = fitCVM(tr.map((r) => ({ ...r, choice: r.gi % 2 ? 'A' : 'B' })), { minN: 1 });
  const base = (d) => { const a = cvmEst(B0, d, 'A', d.T), b = cvmEst(B0, d, 'B', d.T); return a && b ? (a.e * a.n + b.e * b.n) / (a.n + b.n) : 0; };
  // 비교용 표(학습 쪽만): 결정 순간은 기존 5단계 키 + 티어 보정, 운영 상황은 (상황|오브젝트|초반|선택)
  const tabs = Array.from({ length: LV }, () => ({})), tT = {}, sT = {}, SDk = {};
  for (const d of tr) {
    const a0 = (SDk[kOf(d)] ??= [0, 0, 0]); a0[0]++; a0[1] += d.swing; a0[2] += d.swing ** 2;
    if (d.sit) { const a = ((sT[`${d.sit}|${d.obj || ''}|${d.early ? 1 : 0}`] ??= {})[d.choice] ??= [0, 0]); a[0]++; a[1] += d.swing; continue; }
    for (let l = 0; l < LV; l++) { const a = ((tabs[l][decisionKey(d, l)] ??= {})[d.choice] ??= [0, 0]); a[0]++; a[1] += d.swing; }
    const a = ((tT[`${TG(d.T)}|${decisionKey(d, 1)}`] ??= {})[d.choice] ??= [0, 0]); a[0]++; a[1] += d.swing;
  }
  const sdk = (k) => { const [n, a, q] = SDk[k]; return Math.sqrt(q / n - (a / n) ** 2); };
  const tab = (d, c) => {
    if (d.sit) { const a = sT[`${d.sit}|${d.obj || ''}|${d.early ? 1 : 0}`]?.[c]; return a && a[0] >= 30 ? { e: a[1] / a[0], se: sdk(kOf(d)) / Math.sqrt(a[0]) } : null; }
    let e = null, n = 0;
    for (let l = LV - 1; l >= 0; l--) { const a = tabs[l][decisionKey(d, l)]?.[c]; if (e == null) { if (a) { e = a[1] / a[0]; n = a[0]; } } else if (a) { e = (a[1] + K * e) / (a[0] + K); n = a[0]; } }
    if (e == null) return null;
    const k1 = decisionKey(d, 1), ta = tT[`${TG(d.T)}|${k1}`]?.[c], tb = tabs[1][k1]?.[c];
    return { e: e + (ta && tb ? ((ta[1] / ta[0] - tb[1] / tb[0]) * ta[0]) / (ta[0] + 200) : 0), se: sdk(kOf(d)) / Math.sqrt(n + K) };
  };
  const cv = (d, c) => cvmEst(Mt, d, c, d.T);
  const clear = (a, b) => Math.abs(a.e - b.e) >= Math.max(1, 1.5 * (a.cvm && b.cvm ? cvmDiffSE(Mt, a.cvm.d, a.cvm.choice, b.cvm.choice, a.cvm.tier) : Math.hypot(a.se, b.se)));
  const check = {};
  for (const k of Object.keys(Mt)) {
    const R = te.filter((r) => kOf(r) === k), res = [];
    for (const f of [tab, cv]) {
      const g = [0, 0], b = [0, 0]; let tot = 0;
      for (const d of R) {
        const mine = f(d, d.choice); if (!mine) continue;
        const alts = Mt[k].ch.filter((c) => c !== d.choice).map((c) => ({ c, ...f(d, c) })).filter((a) => a.e != null);
        if (!alts.length) continue;
        tot++;
        const best = alts.sort((x, y) => y.e - x.e)[0];
        if (!clear(mine, best)) continue;
        const o = mine.e > best.e ? g : b; o[0]++; o[1] += d.swing - base(d);
      }
      // 분리값: (좋음 판정의 상태 보정 결과 합 − 나쁨 판정의 합) / 전체 — 판정을 많이, 정확하게 할수록 큼
      res.push([+((g[1] - b[1]) / Math.max(1, tot)).toFixed(3), +(g[0] ? g[1] / g[0] : 0).toFixed(2), +(b[0] ? b[1] / b[0] : 0).toFixed(2), +((g[0] + b[0]) / Math.max(1, tot)).toFixed(2)]);
    }
    check[k] = { table: res[0], cvm: res[1], use: res[1][0] > res[0][0] + 0.02 && res[1][1] > 0 && res[1][2] < 0 ? 'cvm' : 'table', n: R.length };
    console.error(`CVM 검증 ${k.padEnd(12)} 표 분리 ${res[0][0]} (좋음 ${res[0][1]} / 나쁨 ${res[0][2]}, 판정 ${res[0][3]}) · CVM 분리 ${res[1][0]} (좋음 ${res[1][1]} / 나쁨 ${res[1][2]}, 판정 ${res[1][3]}) → ${check[k].use}`);
  }
  const M = fitCVM(rows, { lv: 1000, minN: 100 });
  out.cvmCheck = check;
  out.cvm = Object.fromEntries(Object.entries(M).filter(([k]) => check[k]?.use === 'cvm'));
}
writeFileSync(new URL('./decisions.js', import.meta.url), `// 자동 생성: node build-decisions.mjs (Riot API ${games}판, 선택 순간 ${D.length}개)\nexport const DECISIONS = ${JSON.stringify(out)};\n`);
writeFileSync('/tmp/claude-0/s/276995936556/scratchpad/decisions-raw.json', JSON.stringify(D.map((d) => ({ ...d, c: undefined }))));
console.error(`decisions.js: 상황 ${Object.keys(out.levels[0]).length}개 · 챔피언 ${Object.keys(out.champ).length}명`);
