// 상황 판단(선택) · 운영 상황 판정. 엔진(engine.js)의 scoreAll이 플레이어마다 부릅니다.
import { DECISIONS } from './decisions.js';
import { decisionKey, CHOICE_KO, mmss as mmssE } from './replay.js';
import { styleOf } from './champ-style.js';
import { cvmEst, cvmDiffSE } from './cvm.js';
import { CHAMPS as CH, champKeyOf } from './engine.js';

const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
export const tierGroup = (T) => (!T ? null : ['IRON', 'BRONZE', 'SILVER'].includes(T) ? 'LOW' : ['GOLD', 'PLATINUM', 'EMERALD'].includes(T) ? 'MID' : 'HIGH');
export function decisionEst(d, choice, ckey, tier = null) {
  d = { half: 'D', ...d };
  const X = DECISIONS;
  if (!X) return null;
  let e = null, n = 0;
  for (let l = X.levels.length - 1; l >= 0; l--) {
    const a = X.levels[l][decisionKey({ ...d }, l)]?.[choice];
    if (e == null) { if (a) { e = a[1]; n = a[0]; } }
    else if (a) { e = (a[0] * a[1] + X.K * e) / (a[0] + X.K); n = a[0]; }
  }
  if (e == null) return null;
  // 선택 가치 모델: 이 순간 종류에서 처음 보는 경기 검증을 통과했으면 상태(승리 확률·골드·시간·수적 상황·티어)를 보정한 예측을 씀
  const cv = d.wp0 != null && X.cvm?.[d.kind] ? cvmEst(X.cvm, d, choice, tier) : null;
  if (cv) {
    const c = ckey && X.champ?.[ckey]?.[choice];
    const adj = c ? (c[1] * c[0]) / (c[0] + 300) : 0;
    return { ...cv, e: cv.e + adj, adj, tadj: 0 };
  }
  const c = ckey && X.champ?.[ckey]?.[choice];
  const adj = c ? (c[1] * c[0]) / (c[0] + 300) : 0;
  // 티어 구간 보정: 그 구간의 넓은 상황 평균이 전체와 다르면 표본만큼 반영
  const g = tierGroup(tier), k1 = decisionKey({ ...d }, 1), ta = g && X.tier?.[`${g}|${k1}`]?.[choice], tb = X.levels[1][k1]?.[choice];
  const tadj = ta && tb ? ((ta[1] - tb[1]) * ta[0]) / (ta[0] + 200) : 0;
  // 표준오차: 결과 편차 / √(가장 세부 상황 표본 + 넓은 상황에서 빌린 몫)
  const se = (X.sd?.[d.kind] ?? SWING_SD[d.kind]) / Math.sqrt(n + X.K);
  return { e: e + adj + tadj, n, adj, tadj, se };
}
const SWING_SD = { BIG: 25, DRAG: 15, FIGHT: 17, WIPE: 20, WIPEOBJ: 25 }; // 승리 확률 변화(%p)의 표준편차 — 데이터 값(DECISIONS.sd)이 있으면 그걸 씀
const G2P = 1 / 150; // 맞라인 골드 → 승리 확률 %p 대략 환산(20분 전후 1,000골드 ≈ 6~7%p)
const pp = (v) => `${v >= 0 ? '+' : ''}${(Math.round(v * 10) / 10).toFixed(1)}%p`;
// 두 선택의 차이가 표본 오차보다 확실히 큰가 (1.5 표준오차 이상, 최소 1%p)
const clearDiff = (a, b) => {
  const se = a.cvm && b.cvm ? cvmDiffSE(a.cvm.M, a.cvm.d, a.cvm.choice, b.cvm.choice, a.cvm.tier) : null;
  return Math.abs(a.e - b.e) >= Math.max(1, 1.5 * (se ?? Math.hypot(a.se, b.se)));
};
// 운영 상황용 CVM 예측(그 상황 종류가 검증을 통과했을 때만): [{ c, e, se, cvm }]
const sitCvm = (st, choices, tier) => (DECISIONS?.cvm?.[`S:${st.sit}`] && st.wp0 != null ? choices.map((c) => ({ c, ...cvmEst(DECISIONS.cvm, st, c, tier) })).filter((x) => x.e != null) : null);
// 공략 화면용: 이 챔피언의 대표 상황별 선택 결과
export function champDecisionTable(ckey, arch, styleOverride = null) {
  if (!DECISIONS) return null;
  const style = styleOverride || styleOf(ckey, arch);
  const rows = [];
  for (const kind of ['BIG', 'DRAG', 'FIGHT']) for (const [gs, adv] of [['behind', 0], ['even', 0], ['ahead', 0], ['even', -2], ['even', 1]]) {
    const d = { kind, gs, adv, style, half: 'D' };
    const est = Object.fromEntries(['present', 'side', 'other'].map((c) => [c, decisionEst(d, c, ckey)]).filter(([, v]) => v));
    const srt = Object.entries(est).sort((a, b) => b[1].e - a[1].e);
    const best = srt[0]?.[0];
    const sure = srt.length >= 2 && clearDiff(srt[0][1], srt[1][1]); // 2등보다 확실히 나은가
    rows.push({ kind, gs, adv, est, best, sure, close: sure ? null : srt[1]?.[0] });
  }
  const c = DECISIONS.champ?.[ckey] || {};
  return { style, rows, champ: c, games: DECISIONS.games };
}
const OBJ_KO = { DRAGON: '용', ELDER_DRAGON: '장로 용', BARON_NASHOR: '바론', RIFTHERALD: '전령', ATAKHAN: '아타칸' };
const GS_KO = { behind: '우리 팀 골드 열세', even: '골드 비슷', ahead: '우리 팀 골드 우세' };
const ALTS = { present: ['side', 'other'], side: ['present', 'other'], side2: ['present', 'other'], other: ['present', 'side'] };
const iga = (w) => { const c = w.charCodeAt(w.length - 1); return w + (c >= 0xac00 && c <= 0xd7a3 && (c - 0xac00) % 28 ? '이' : '가'); };
const gwa = (w) => { const c = w.charCodeAt(w.length - 1); return w + (c >= 0xac00 && c <= 0xd7a3 && (c - 0xac00) % 28 ? '과' : '와'); };
const eul = (w) => { const c = w.charCodeAt(w.length - 1); return w + (c >= 0xac00 && c <= 0xd7a3 && (c - 0xac00) % 28 ? '을' : '를'); };
const LK_KO = { plate: '방패·포탑 챙김', recall: '바로 귀환', stay: '라인에 남음', roam: '다른 라인으로 이동' };
const CC_KO = { trade: '반대편 포탑·방패 교환', contest: '혼자·둘이 막으러 감', other: '정글·다른 곳', base: '기지' };
const WIPE_CH = ['push', 'obj', 'enemyside', 'other', 'base'];
const altsOf = (d) => (d.kind.startsWith('WIPE') ? WIPE_CH.filter((c) => c !== d.choice && (d.kind === 'WIPEOBJ' || c !== 'obj')) : ALTS[d.choice]);
// 한타 첫 데스 분류
const archGroup = (a) => (['TANK', 'ENGAGE'].includes(a) ? 'TANK' : ['FIGHTER', 'SLAYER'].includes(a) ? 'BRUISER' : 'CARRY');
export const fdClass = (f) => ({ dmg: f.dpl < 60 ? 'none' : f.dpl < 180 ? 'some' : 'lots', fol: f.follow >= 3 ? 'f3' : f.follow >= 1 ? 'f1' : 'f0' });
function firstDeathJudge(f, arch) {
  const T = DECISIONS?.firstDeath;
  if (!T) return null;
  const g = archGroup(arch), c = fdClass(f);
  const get = (dmg, fol) => T[`${g}|${dmg}|${fol}`] || T[`ALL|${dmg}|${fol}`];
  const me = get(c.dmg, c.fol), base = T.base;
  if (!me || me[0] < 40) return null;
  const withTeam = get(c.dmg, 'f3');
  const engaged = c.fol === 'f3' && (g === 'TANK' || c.dmg !== 'none');
  const tone = engaged ? 'good' : c.fol !== 'f3' ? 'bad' : 'info';
  const pct = (x) => `${Math.round(x * 100)}%`;
  const text = engaged
    ? `진입 후 아군 ${f.follow}명이 12초 안에 따라와 싸움이 됨 — 이렇게 먼저 죽어도 아군이 따라온 한타는 승률 ${pct(me[1])} (먼저 죽은 한타 평균 ${pct(base)})`
    : c.fol !== 'f3'
      ? `${c.dmg === 'none' ? '피해를 거의 못 넣고 ' : ''}아군이 합류하기 전에 먼저 죽음(12초 안 합류 ${f.follow}명) — 이런 한타 승률 ${pct(me[1])}, 아군 3명 이상이 따라왔다면 ${withTeam ? pct(withTeam[1]) : '-'} · 이니시는 아군이 따라올 거리에서 거는 게 원칙`
      : `먼저 죽었지만 피해를 거의 못 넣음 — 아군은 따라옴, 이런 한타 승률 ${pct(me[1])}`;
  // 킬 기록 피해 내역: 나를 때린 상대 수 · 궁극기로 맞힌 상대 수
  const H = DECISIONS.firstDeathHit, U = DECISIONS.firstDeathUlt, hb = f.hitBy >= 4 ? 'h4' : f.hitBy >= 2 ? 'h2' : 'h1';
  const hGet = (fol) => H?.[`${g}|${fol}|${hb}`] || H?.[`ALL|${fol}|${hb}`];
  let extra = '';
  if (f.hitBy >= 4) { const a = hGet(c.fol), b = hGet('f3'), w = hGet('f1');
    extra += c.fol === 'f3' ? ` · 상대 ${f.hitBy}명의 공격을 받아내는 사이 아군이 들어옴(이런 한타 승률 ${a ? pct(a[1]) : '-'}, 아군이 안 따라왔다면 ${w ? pct(w[1]) : '-'})` : ` · 혼자 상대 ${f.hitBy}명에게 집중 공격당함 — 이런 한타 승률 ${a ? pct(a[1]) : '-'}(아군 3명 이상이 따라왔다면 ${b ? pct(b[1]) : '-'})`; }
  if (f.ultT != null && U) { const ub = f.ultT >= 3 ? 'u3' : f.ultT >= 1 ? 'u1' : 'u0', a = U[`${g}|${c.fol}|${ub}`] || U[`ALL|${c.fol}|${ub}`];
    const a0 = U[`${g}|${c.fol}|u0`] || U[`ALL|${c.fol}|u0`];
    if (f.ultT >= 1) extra += ` · 궁극기로 상대 ${f.ultT}명 적중${a && a[0] >= 40 ? `(이런 한타 승률 ${pct(a[1])}${a0 ? `, 궁 적중 없이 먼저 죽은 경우 ${pct(a0[1])} — 결과를 가르는 건 궁 적중 수보다 아군이 따라왔는지` : ''})` : ''}`; }
  return { tone, text: text + extra, wr: me[1], base };
}
const sgn = (v) => `${v >= 0 ? '+' : ''}${Math.round(v).toLocaleString()}`;
// 운영 상황 표: 티어 구간 표본이 300 이상인 칸은 그 구간 값을 씀
const sitCache = {};
function sitFor(tier) {
  const g = tierGroup(tier), base = DECISIONS?.sit;
  if (!g || !base || !DECISIONS.sitTier?.[g]) return base;
  if (sitCache[g]) return sitCache[g];
  const T = DECISIONS.sitTier[g], pick = (a, b) => Object.fromEntries(Object.entries(a).map(([k, v]) => [k, Array.isArray(v) ? (b?.[k]?.[0] >= 300 ? b[k] : v) : v && typeof v === 'object' ? pick(v, b?.[k]) : v]));
  return (sitCache[g] = pick(base, T));
}
export function judgeDecisions(R, ev, p) {
  const X = R?.P?.[p.participantId];
  if (!X || !DECISIONS) return null;
  const ck = champKeyOf(p), ko = CH[ck]?.ko || p.championName;
  const list = [];
  for (const d of X.decisions || []) {
    const mine = decisionEst(d, d.choice, ck, ev.tier);
    if (!mine) continue;
    const alts = altsOf(d).map((c) => ({ c, ...decisionEst(d, c, ck, ev.tier) })).filter((a) => a.e != null);
    if (!alts.length) continue;
    const best = alts.sort((a, b) => b.e - a.e)[0];
    const diff = mine.e - best.e;
    const sure = clearDiff(mine, best);
    let tone = sure && diff > 0 ? 'good' : sure && diff < 0 ? 'bad' : 'info';
    const wipe = d.kind.startsWith('WIPE');
    // 오브젝트는 누군가 쳐야 함 — 오브젝트를 챙긴 사람은 감점하지 않음(처치에 필요 없는 인원이 라인을 미는 것이 데이터상 이득)
    const objTaker = d.kind === 'WIPEOBJ' && d.choice === 'obj';
    if (objTaker && tone === 'bad') tone = 'info';
    // 처음 보는 경기 검증에서 표·모델 모두 좋음/나쁨을 가르지 못한 순간 종류는 판정 대신 정보로만
    const chk = DECISIONS.cvmCheck?.[d.kind];
    if (chk && Math.max(chk.table[0], chk.cvm[0]) <= 0) tone = 'info';
    const what = wipe ? `상대 ${d.deadN}명 사망(부활까지 약 ${d.respawnIn}초)${d.obj ? ` · 그 사이 우리 팀 ${OBJ_KO[d.obj] || '오브젝트'} 획득` : ''}` : d.kind === 'FIGHT' ? `한타(${d.fight ? `우리 ${d.fight.us}킬 · 상대 ${d.fight.them}킬` : ''})` : `${OBJ_KO[d.obj] || '오브젝트'} 싸움`;
    const where = wipe ? `${CHOICE_KO[d.choice]}${d.choice === 'push' ? '' : ` (${d.area})`}` : d.choice === 'present' ? '합류함' : `${d.area}에 있었음(${d.dist.toLocaleString()} 떨어짐)${d.choice === 'side2' ? ` · 상대 ${d.enemiesOnMe}명을 사이드에 묶음` : d.enemiesOnMe ? ` · 상대 ${d.enemiesOnMe}명과 대치` : ''}`;
    // 전문가 원칙: 데이터가 같은 방향일 때만 붙임
    const tip = [];
    const est = (c) => decisionEst(d, c, ck, ev.tier)?.e;
    if (d.kind === 'BIG' && d.gs === 'behind' && est('present') > (est('side') ?? -1e9) + 2) tip.push('뒤처질 때 바론·장로 같은 큰 오브젝트는 합류해서 막는 게 우선');
    if (d.choice === 'side2' && diff > 0) tip.push('사이드에서 둘 이상을 끌면 나머지 4명이 수적 우위를 가짐');
    if (d.adv <= -2 && d.choice === 'present' && diff < 0) tip.push('나 없이 2명 이상 열세인 싸움은 합류해도 뒤집기 어려움 — 반대편 포탑·오브젝트로 교환');
    if (d.gs === 'ahead' && d.choice === 'side' && diff > -0.7) tip.push('앞설 때 사이드 압박은 합류만큼 가치 있음');
    if (d.choice === 'other' && diff < 0 && !wipe) tip.push('한타·오브젝트 순간의 정글 파밍은 대체로 손해');
    if (wipe && !objTaker && best.c === 'push' && d.choice !== 'push' && diff < 0) tip.push('상대가 죽어 있는 시간은 포탑을 밀 때(파워 플레이) — 상대가 부활하기 시작하면 빠질 것');
    if (wipe && d.choice === 'push' && diff >= 0) tip.push('상대가 죽어 있는 동안 포탑을 민 좋은 운영');
    if (objTaker && best.c === 'push' && diff < 0) tip.push('오브젝트를 친 건 필요한 역할 — 다만 처치에 꼭 필요하지 않은 인원은 그 사이 라인·포탑을 미는 편이 더 이득');
    if (wipe && d.choice === 'base' && diff < 0) tip.push('상대 부활 전에 귀환하면 이득을 덜 챙김');
    const text = `[선택] ${what} · ${GS_KO[d.gs]}${wipe ? '' : ` · 나 빼고 ${d.alliesNear}대${d.enemiesNear}`} — ${where}. ${mine.cvm ? '이 상황 예측(승리 확률·골드·시간·인원·티어 보정, 2분 뒤 승리 확률 변화)' : '같은 상황 데이터(2분 뒤 승리 확률 변화)'}: ${CHOICE_KO[d.choice]} ${pp(mine.e)} / ${alts.map((a) => `${CHOICE_KO[a.c]} ${pp(a.e)}`).join(' / ')} → ${tone === 'good' ? `좋은 선택(${pp(diff)})` : tone === 'bad' ? `${iga(CHOICE_KO[best.c])} 나았음(${pp(diff)})` : `비슷한 선택(차이 ${pp(diff)}, 표본 오차 안)`}${mine.adj && Math.abs(mine.adj) >= 0.4 ? ` · ${ko} 보정 ${pp(mine.adj)}` : ''}${tip.length ? ` · ${tip.join(' · ')}` : ''}`;
    list.push({ ...d, mine: mine.e, best: best.c, bestE: best.e, diff, tone, text });
  }
  // 한타 첫 데스 판정 (이니시 후 아군이 따라왔나 / 아군 합류 전에 먼저 죽었나)
  for (const f of X.findings.filter((x) => x.kind === 'firstDeath' && x.first && !x.judged)) {
    const j = firstDeathJudge(f.first, ev.arch);
    f.judged = true;
    if (!j) continue;
    f.tone = j.tone;
    f.text = `${f.text} → ${j.text}`;
    list.push({ kind: 'FIRST', t: f.t, choice: 'first', diff: (j.wr - j.base) * 25, tone: j.tone, text: f.text, noFinding: true });
  }
  // 여러 운영 상황 (데이터 표: DECISIONS.sit)
  const ST = sitFor(ev.tier);
  const pct = (x) => `${Math.round(x * 100)}%`;
  const nm = (id) => { const q = R.parts.find((x) => x.participantId === id); return q ? CH[champKeyOf(q)]?.ko || q.championName : '?'; };
  for (const st of (ST && R.situations) || []) {
    if (st.id !== p.participantId || st.judged) continue;
    st.judged = true;
    if (st.sit === 'LANEKILL') {
      const L = ['plate', 'recall', 'stay', 'roam'].map((c) => ({ c, a: ST.lanekillRole[`${st.role}|${c}`] || ST.lanekill[c] })).filter((x) => x.a && x.a[0] >= 50);
      const mine = L.find((x) => x.c === st.choice); if (!mine) continue;
      const best = L.filter((x) => x.c !== st.choice).sort((a, b) => b.a[1] - a.a[1])[0];
      const diff = (mine.a[1] - best.a[1]) * 0.7 * G2P; // 방패 골드 자체가 섞여 있어 일부만 반영
      const tone = st.choice === 'plate' ? 'good' : 'info';
      const text = `[상황] 맞라인 처치 뒤 — ${LK_KO[st.choice]}. 같은 상황 데이터(3분 뒤 맞라인 골드 차이 변화): ${L.map((x) => `${LK_KO[x.c]} ${sgn(x.a[1])}`).join(' / ')}${st.choice === 'plate' ? ' · 킬 뒤 웨이브를 밀고 방패를 챙긴 정석 운영' : ' · 킬을 내면 상대가 없는 동안 웨이브를 밀어 넣고 방패를 챙긴 뒤 귀환하는 게 정석(웨이브 상황에 따라 바로 귀환이 맞을 때도 있음)'}`;
      list.push({ kind: 'LANEKILL', t: st.t, choice: st.choice, diff, tone, text, lab: '맞라인 킬 뒤', cl: LK_KO[st.choice] });
    } else if (st.sit === 'CONCEDE') {
      const C = ['trade', 'contest', 'other', 'base'].map((c) => ({ c, a: ST.concede[`${st.obj}|${c}`]?.[0] >= 100 ? ST.concede[`${st.obj}|${c}`] : ST.concede[`ALL|${c}`] })).filter((x) => x.a);
      // CVM이 있으면 이 상태(승리 확률·시간·역할·티어…)에 맞춘 예측으로 바꿈
      const CV = sitCvm(st, ['trade', 'contest', 'other', 'base'], ev.tier);
      if (CV) for (const x of C) { const y = CV.find((q) => q.c === x.c); if (y) { x.a = [x.a[0], y.e]; x.cv = y; } }
      const mine = C.find((x) => x.c === st.choice); if (!mine) continue;
      const best = C.filter((x) => x.c !== st.choice).sort((a, b) => b.a[1] - a.a[1])[0];
      const diff = mine.a[1] - best.a[1];
      const sure = mine.cv && best.cv ? clearDiff(mine.cv, best.cv) : Math.abs(diff) >= 1.5;
      // 라인전(14분 전)엔 자기 라인을 지키는 게 기본이고 공허 유충은 차이가 작아, 이때는 '손해'로 단정하지 않음
      const tone = sure && diff > 0 ? 'good' : sure && diff < 0 && !st.early && st.obj !== 'HORDE' ? 'bad' : 'info';
      const ob = OBJ_KO[st.obj] || (st.obj === 'HORDE' ? '공허 유충' : '오브젝트');
      const text = `[상황] 상대가 ${eul(ob)} 거의 싸움 없이 가져감(우리 팀 근처 ${st.nearN}명) — ${CC_KO[st.choice]}. ${C.some((x) => x.cv) ? '이 상황(승리 확률·시간·역할·티어 보정) 예측' : '같은 상황 데이터'}(2분 뒤 승리 확률 변화): ${C.map((x) => `${CC_KO[x.c]} ${pp(x.a[1])}`).join(' / ')}${tone === 'good' ? ' · 내줄 수밖에 없는 오브젝트는 반대편 포탑·방패로 교환하는 게 원칙' : st.choice === 'contest' ? ' · 수가 모자란 채 혼자 들어가기보다 반대편에서 교환하는 편이 이득' : diff < 0 ? ' · 오브젝트를 못 막을 때는 반대편 포탑·방패를 쳐서 교환' : ''}`;
      list.push({ kind: 'CONCEDE', t: st.t, choice: st.choice, diff, tone, text, lab: `상대 ${ob} 때`, cl: CC_KO[st.choice] });
    } else if (st.sit === 'DIVE') {
      const a0 = ST.lead['dives:0'], a1 = ST.lead['dives:1'], a2 = ST.lead['dives:2'];
      if (a0 && a1) { const c = a1[1] - a0[1], big = c <= -2;
        X.findings.push({ t: st.t, tone: big ? 'bad' : 'info', kind: 'sit', text: `[상황] 이기던 싸움에서 상대 포탑 아래·기지까지 쫓다 사망 — 이긴 한타에서 다이브 데스가 없던 경우와 비교하면 2분 뒤 승리 확률 ${pp(c)}${a2 ? `(2회 이상 ${pp(a2[1] - a0[1])})` : ''}${big ? ' · 이긴 한타의 이득을 크게 깎아 먹음 — 체력이 낮으면 포탑 다이브 대신 빠져서 포탑·오브젝트로 마무리하는 게 원칙' : ' · 큰 손해는 아니지만 체력이 낮을 때 포탑 다이브는 피하는 게 원칙'}` });
        if (big) list.push({ kind: 'DIVE', t: st.t, diff: c * 0.5, tone: 'bad', lab: '이긴 한타 뒤', cl: '포탑 다이브 사망', noFinding: true }); }
    } else if (st.sit === 'CAUGHT' && st.up) {
      const a = ST.caught['up:true'], b = ST.caughtBase['up:true'];
      if (a && b) X.findings.push({ t: st.t, tone: st.theyBaron ? 'bad' : 'info', kind: 'sit', text: `[상황] 바론이 살아 있을 때 혼자 잡힘 — 이럴 때 2분 안에 상대가 바론을 가져간 비율 ${pct(a[1])} (평소 ${pct(b[1])})${st.theyBaron ? ' · 실제로 상대가 바론을 가져감' : ''} · 바론이 있을 때 시야 없는 곳 혼자 이동은 피할 것` });
    }
  }
  for (const st of (ST && R.situations) || []) {
    if (st.id !== p.participantId || st.judged3 || !ST.lowhpDied) continue;
    st.judged3 = true;
    if (st.sit === 'LOWHP') {
      const dS = ST.lowhpDied.stay[1], dR = ST.lowhpDied.recall[1], gS = ST.lowhpLane.stay[1], gR = ST.lowhpLane.recall[1];
      const hp = `체력 ${Math.round(st.hp * 100)}%`;
      if (st.choice === 'recall') list.push({ kind: 'LOWHP', t: st.t, diff: (gR - gS) * 0.5 * G2P, tone: 'good', lab: '낮은 체력', cl: '귀환', text: `[상황] 라인전 중 ${hp} — 귀환함. 이럴 때 라인에 남으면 90초 안에 ${pct(dS)}가 죽음(귀환 시 ${pct(dR)}) · 2분 뒤 맞라인 골드 차이 남음 ${sgn(gS)} vs 귀환 ${sgn(gR)}` });
      else list.push({ kind: 'LOWHP', t: st.t, diff: (gS - gR) * (st.died ? 1.5 : 0.5) * G2P, tone: st.died ? 'bad' : 'info', lab: '낮은 체력', cl: st.died ? '남았다가 사망' : '남아서 버팀', text: `[상황] 라인전 중 ${hp}로 라인에 남음${st.died ? ' → 90초 안에 사망' : ''}. 이럴 때 라인에 남으면 ${pct(dS)}가 죽음(귀환 시 ${pct(dR)}) · 2분 뒤 맞라인 골드 차이 남음 ${sgn(gS)} vs 귀환 ${sgn(gR)} · 웨이브를 밀어 두고 귀환하는 게 원칙` });
    } else if (st.sit === 'HOARD' && st.choice === 'hold') {
      const ph = st.t < 14 * 60000 ? 'early' : 'mid', a = ST.hoardDied[`${ph}|hold`], b = ST.hoardDied[`${ph}|recall`];
      const CV = sitCvm(st, ['hold', 'recall'], ev.tier), h = CV?.find((x) => x.c === 'hold'), r = CV?.find((x) => x.c === 'recall');
      const cvTxt = h && r ? ` · 이 상황 예측(3분 뒤 승리 확률 변화): 미룸 ${pp(h.e)} / 귀환 ${pp(r.e)}` : '';
      if (a && b) X.findings.push({ t: st.t, tone: st.died || (h && r && r.e > h.e && clearDiff(h, r)) ? 'bad' : 'info', kind: 'sit', text: `[상황] 골드 ${st.gold.toLocaleString()}을 들고 귀환을 미룸${st.died ? ' → 2분 안에 사망' : ''} — 이럴 때 2분 안 사망 ${pct(a[1])} (1분 안에 귀환하면 ${pct(b[1])})${cvTxt} · 아이템을 살 골드가 모이면 웨이브를 밀고 귀환하는 게 원칙` });
    } else if (st.sit === 'OPPGONE') {
      const T2 = ST.oppgone; if (!T2.plate || !T2.stay) continue;
      const mine = T2[st.choice]?.[1], best = T2.plate[1];
      list.push({ kind: 'OPPGONE', t: st.t, diff: st.choice === 'plate' ? (best - T2.stay[1]) * 0.6 : (mine - best) * 0.3, tone: st.choice === 'plate' ? 'good' : 'info', lab: '맞라인 상대가 라인 비움', cl: { plate: '방패·포탑 침', follow: '따라감', stay: '라인에 있음' }[st.choice],
        text: `[상황] 맞라인 상대가 라인을 비움(로밍 등) — ${{ plate: '그 사이 방패·포탑을 침', follow: '따라감', stay: '라인에 남아 있었음' }[st.choice]}. 같은 상황 데이터(2분 뒤 승리 확률 변화): 방패·포탑 ${pp(T2.plate[1])} / 라인에 있음 ${pp(T2.stay[1])}${T2.follow ? ` / 따라감 ${pp(T2.follow[1])}` : ''} · 상대가 로밍 가면 핑을 찍고 그 사이 포탑을 치는 게 원칙` });
    } else if (st.sit === 'TOWERDIVE' && ST.towerdive) {
      const ph = st.early ? 'early' : 'late', T2 = ST.towerdive, a = T2[`${ph}|${st.choice}`], tr = T2[`${ph}|trade`], wn = T2[`${ph}|won`];
      if (!a || a[0] < 50) continue;
      const lab = { nothing: '아무도 못 잡고 포탑에 죽음', lost: '더 많이 잃음', trade: '1:1 교환', won: '더 많이 잡음' }[st.choice];
      const tone = st.choice === 'nothing' || st.choice === 'lost' ? 'bad' : st.choice === 'won' ? 'good' : 'info';
      list.push({ kind: 'TOWERDIVE', t: st.t, diff: tr ? (a[1] - tr[1]) * 0.5 : 0, tone, lab: '포탑 다이브', cl: lab,
        text: `[상황] 상대 포탑 아래에서 사망(받은 피해의 ${Math.round(st.sh * 100)}%가 포탑) — ${lab}. 같은 상황 데이터(2분 뒤 승리 확률 변화): 이번 경우 ${pp(a[1])}${tr ? ` / 1:1 교환 ${pp(tr[1])}` : ''}${wn ? ` / 더 많이 잡음 ${pp(wn[1])}` : ''}${tone === 'bad' ? ' · 포탑 다이브는 포탑 어그로를 받아 줄 아군·확실한 킬각이 있을 때만' : ''}` });
    } else if (st.sit === 'SUPROAM' && st.choice === 'lots') {
      const a = ST.suproamAdc.lots, b = ST.suproamAdc.stay, w = ST.suproamWin.lots;
      if (a && b) X.findings.push({ t: st.t, tone: 'info', kind: 'sit', text: `[상황] 4~12분 중 4분 이상 바텀을 떠나 있음 — 이렇게 많이 로밍한 서포터 판은 14분 원딜 골드 차이 ${sgn(a[1])} (바텀에 있던 판 ${sgn(b[1])}), 승률 ${pct(w[1])} · 로밍은 웨이브를 밀어 둔 뒤 짧게` });
    } else if (st.sit === 'SOUL') {
      const tk2 = ST.soulTook, wn = ST.soulWin; if (!tk2.present || !tk2.away) continue;
      const pres = st.choice === 'present';
      list.push({ kind: 'SOUL', t: st.t, diff: (wn.present[1] - wn.away[1]) * 50 * (pres ? 1 : -1), tone: pres ? 'good' : 'bad', lab: '상대 영혼 용 직전', cl: pres ? '막으러 감' : '안 감',
        text: `[상황] 상대가 용 3개(영혼 직전)인 상태의 용 — ${pres ? '막으러 감' : '근처에 없었음'}. 데이터: 막으러 간 사람이 있던 경우 우리 팀이 용을 가져간 비율 ${pct(tk2.present[1])}·승률 ${pct(wn.present[1])} / 안 간 경우 ${pct(tk2.away[1])}·${pct(wn.away[1])} · 영혼은 그냥 내주면 안 되는 오브젝트` });
    } else if (st.sit === 'OBJWARD' && !st.deadMost) {
      const a = ST.objward[`${st.obj}|${st.role}|warded`], b = ST.objward[`${st.obj}|${st.role}|none`];
      if (!a || !b) continue;
      const ob = OBJ_KO[st.obj], sup = st.role === 'UTILITY', w = st.choice === 'warded';
      list.push({ kind: 'OBJWARD', t: st.t - 60000, diff: (a[1] - b[1]) * 50 * (w ? 1 : -1) * (sup ? 1 : 0.5), tone: a[1] - b[1] < 0.03 ? 'info' : w ? 'good' : sup ? 'bad' : 'info', lab: `${ob} 전 시야`, cl: w ? '와드 설치' : '설치 안 함',
        text: `[상황] ${ob} 2분 전부터 와드를 ${w ? '설치함' : '하나도 안 설치함'} — ${sup ? '서포터가' : '정글이'} 미리 와드를 깐 경우 우리 팀이 ${eul(ob)} 가져간 비율 ${pct(a[1])}, 안 깐 경우 ${pct(b[1])} · 오브젝트 1분 전부터 시야를 먼저 잡는 게 원칙` });
    }
  }
  for (const st of (ST && R.situations) || []) {
    if (st.sit !== 'OUTNUM' || st.n > -1 || st.starter !== 'died' || st.firstV !== p.participantId || st.judged2) continue;
    st.judged2 = true;
    const a = ST.outnum[`${Math.max(-2, st.n)}|died`], b = ST.outnum['0|died'], c = ST.outnum[`${Math.max(-2, st.n)}|killed`];
    if (a && b && c) X.findings.push({ t: st.t, tone: 'info', kind: 'sit', text: `[상황] 아군이 ${-st.n}명 적은 상태에서 열린 한타에서 먼저 사망 — 이런 한타 승률 ${pct(a[1])} (같은 수에서 먼저 죽으면 ${pct(b[1])}, 수가 적어도 먼저 잡으면 ${pct(c[1])}) · 수적 열세일 땐 먼저 잡히지 않게 물러나 아군 부활을 기다리는 게 원칙` });
  }
  // 세부 행동 3차: 셧다운 데스 · 오브젝트 직전 데스 · 라인전 레벨 열세 싸움 · 바론 버프 활용
  for (const st of (ST && R.situations) || []) {
    if (st.judged4 === p.participantId) continue;
    if (st.sit === 'BARONUSE') {
      if (st.team !== p.teamId || !ST.baronuse?.all) continue;
      st.judged4 = p.participantId;
      const B2 = ST.baronuse, d2 = B2.died2;
      X.findings.push({ t: st.t, tone: st.bld >= 3 ? 'good' : st.bld === 0 && st.died >= 2 ? 'bad' : 'info', kind: 'sit', text: `[상황] 우리 팀 바론 — 버프 3분 동안 상대 건물 ${st.bld}개 파괴${st.died ? `, 그 사이 아군 ${st.died}명 사망` : ''}. 데이터: 바론 뒤 평균 ${B2.all[1].toFixed(1)}개${d2 ? ` (버프 중 2명 이상 죽으면 ${d2[1].toFixed(1)}개)` : ''} · 버프는 웨이브를 모아 억제기까지 밀 때 가장 값어치가 큼` });
      continue;
    }
    if (st.id !== p.participantId) continue;
    st.judged4 = p.participantId;
    if (st.sit === 'SHUTDOWN' && st.choice === 'big' && ST.shutdown) {
      const ph = st.t < 20 * 60000 ? 'mid' : st.t < 30 * 60000 ? 'late' : 'end', a = ST.shutdown[`${ph}|${st.sb >= 700 ? '700' : '500'}`], b = ST.shutdown[`${ph}|n`];
      if (!a || !b || a[0] < 100) continue;
      const diff = a[1] - b[1];
      list.push({ kind: 'SHUTDOWN', t: st.t, diff, tone: diff <= -0.8 ? 'bad' : 'info', lab: '큰 현상금 데스', cl: `셧다운 ${st.sb}골드`,
        text: `[상황] 셧다운 ${st.sb.toLocaleString()}골드를 내주고 사망${st.alone ? '(주변에 아군 없음)' : ''} — 같은 시간대 데이터(2분 뒤 승리 확률 변화): 이런 데스 ${pp(a[1])} / 보통 데스 ${pp(b[1])} → ${pp(diff)} 더 손해 · 현상금이 클 때는 시야 없는 곳·혼자 사이드에서 무리하지 않기` });
    } else if (st.sit === 'PREOBJ' && st.choice === 'died' && ST.preobj) {
      const a = ST.preobj[`${st.obj}|n${Math.min(2, st.n)}`], b = ST.preobj[`${st.obj}|none`];
      if (!a || !b || a[0] < 50) continue;
      const ob = OBJ_KO[st.obj] || '오브젝트', gap = b[1] - a[1];
      list.push({ kind: 'PREOBJ', t: st.t, diff: -gap * 10, tone: gap >= 0.08 ? 'bad' : 'info', lab: `${ob} 직전 데스`, cl: `${Math.round((st.objT - st.t) / 1000)}초 전 사망`,
        text: `[상황] ${iga(ob)} 잡히기 ${Math.round((st.objT - st.t) / 1000)}초 전, ${gwa(ob)} 먼 곳에서 사망${st.n >= 2 ? `(그 사이 아군 ${st.n}명 사망)` : ''} — 이렇게 오브젝트 직전에 아군이 ${st.n >= 2 ? '2명 이상 ' : ''}죽은 경우 우리 팀이 ${eul(ob)} 가져간 비율 ${pct(a[1])} (아무도 안 죽었을 때 ${pct(b[1])}) · 오브젝트 1분 30초 전부터는 사이드·정글에서 무리하지 말고 미리 모이기` });
    } else if (st.sit === 'LVLGAP' && st.d >= 1 && ST.lvlgap?.upWin) {
      const L = ST.lvlgap, bad = st.d >= 2 || st.ult > 0;
      list.push({ kind: 'LVLGAP', t: st.t, diff: -(st.d + (st.ult > 0 ? 1 : 0)), tone: bad ? 'bad' : 'info', lab: '레벨 열세 교전', cl: `상대가 ${st.d}레벨 높음`,
        text: `[상황] 맞라인 상대보다 ${st.d}레벨 낮은 상태에서 싸우다 사망${st.ult > 0 ? '(상대만 6레벨 궁극기 있음)' : ''} — 데이터: 레벨이 다른 맞라인끼리의 킬은 ${pct(L.upWin)}를 레벨 높은 쪽이 가져감${L.ultWin ? `, 한쪽만 궁극기가 있으면 ${pct(L.ultWin)}가 궁극기 있는 쪽` : ''} · 레벨이 밀리면 교전을 피하고 경험치를 먼저 맞추기(2·6레벨을 먼저 찍은 쪽이 싸움을 걸 차례)` });
    }
  }
  if (!list.length) { X.findings.sort((a, b) => a.t - b.t); return null; }
  // 같은 순간의 단순 '불참/오브젝트 놓침' 기록은 선택 판정으로 바꿈
  X.findings = X.findings.filter((f) => !((f.kind === 'skipFight' || f.kind === 'objMiss' || f.kind === 'sideTrade') && list.some((d) => !d.noFinding && ['BIG', 'DRAG', 'FIGHT', 'WIPE', 'WIPEOBJ', 'CONCEDE'].includes(d.kind) && Math.abs(d.t - f.t) < 75000)));
  for (const d of list) if (!d.noFinding) X.findings.push({ t: d.t, tone: d.tone, kind: 'decision', text: d.text, imp: Math.abs(d.diff) });
  X.findings.sort((a, b) => a.t - b.t);
  const W = { BIG: 2, DRAG: 1.3, FIGHT: 1, WIPE: 1.3, WIPEOBJ: 1.5, FIRST: 1.2, LANEKILL: 0.6, CONCEDE: 1, LOWHP: 0.8, OPPGONE: 0.5, SOUL: 1.3, OBJWARD: 0.6, DIVE: 0.8, TOWERDIVE: 0.8, SHUTDOWN: 0.6, PREOBJ: 1, LVLGAP: 0.5 };
  let s = 0, w = 0;
  for (const d of list) { s += clamp(0.5 + d.diff / 8, 0, 1) * W[d.kind]; w += W[d.kind]; }
  const q = s / w;
  return { list, q, score: list.length >= 2 ? clamp(0.6 + (q - 0.5) * 1.4, 0.05, 1) : null,
    good: list.filter((d) => d.tone === 'good').length, bad: list.filter((d) => d.tone === 'bad').length };
}

// 결과 카드의 '상황 판단' 표 행
export const decisionRows = (dec) => dec.list.map((x) => x.lab ? [`${mmssE(x.t)} ${x.lab}`, `${x.cl} (${x.tone === 'good' ? '좋음' : x.tone === 'bad' ? '손해' : '보통'})`, `차이 ${pp(x.diff)}`] : [`${mmssE(x.t)} ${x.kind === 'FIRST' ? '한타 첫 데스' : x.kind.startsWith('WIPE') ? '상대 다수 사망' : x.kind === 'FIGHT' ? '한타' : OBJ_KO[x.obj] || '오브젝트'}`, x.kind === 'FIRST' ? (x.tone === 'good' ? '이니시 후 아군 합류' : x.tone === 'bad' ? '아군 합류 전 사망' : '보통') : `${CHOICE_KO[x.choice]} (${x.tone === 'good' ? '좋음' : x.tone === 'bad' ? `${iga(CHOICE_KO[x.best])} 나았음` : '비슷'})`, x.kind === 'FIRST' ? `한타 승률 차이 ${sgn(x.diff * 4)}%p` : `차이 ${pp(x.diff)}`]);
