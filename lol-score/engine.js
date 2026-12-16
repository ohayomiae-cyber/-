// 리그 오브 레전드 경기 기록 종합 평가 엔진 (Riot match-v5 / timeline-v5 형식)
// 브라우저(index.html)와 Node(cli.mjs)에서 같이 씁니다.

import { OPGG_BENCH } from './opgg-bench.js';
import { OPGG_GUIDE } from './opgg-guide.js';
import { METRICS, THEMES, metricsFor, fmtMetric } from './metrics.js';
import { SCORE_CALIB } from './score-calib.js';
import { RIOT_GUIDE } from './riot-guide.js';
import { RIOT_CALIB } from './riot-calib.js';
import { analyzeReplay, decisionKey, KIND_KO, CHOICE_KO, mmss as mmssE } from './replay.js';
import { styleOf, STYLE_KO } from './champ-style.js';
import { DECISIONS } from './decisions.js';

export const ROLE_KO = { TOP: '탑', JUNGLE: '정글', MIDDLE: '미드', BOTTOM: '원딜', UTILITY: '서포터' };
export const TIER_LIST = ['IRON', 'BRONZE', 'SILVER', 'GOLD', 'PLATINUM', 'EMERALD', 'DIAMOND', 'MASTER', 'GRANDMASTER', 'CHALLENGER'];
export const TIER_KO = { IRON: '아이언', BRONZE: '브론즈', SILVER: '실버', GOLD: '골드', PLATINUM: '플래티넘', EMERALD: '에메랄드', DIAMOND: '다이아', MASTER: '마스터', GRANDMASTER: '그랜드마스터', CHALLENGER: '챌린저' };
// 비교 티어: 'AUTO'(경기 평균 티어 → 없으면 전체) · 'ALL'(전체 티어) · 티어 이름
let TIER_MODE = 'AUTO';
export const setCompareTier = (t) => { TIER_MODE = t || 'AUTO'; };
export const tierOfMatch = (match) => {
  if (TIER_MODE === 'ALL') return null;
  if (TIER_MODE !== 'AUTO') return TIER_LIST.includes(TIER_MODE) ? TIER_MODE : null;
  const t = String(match?.info?._tier || '').toUpperCase();
  return TIER_LIST.includes(t) ? t : null;
};
// Riot API 상세 기록(시야 점수 등)이 있으면 'riot', OP.GG 요약·직접 입력이면 'opgg'
export const sourceOf = (match) => (match?.metadata?.source === 'OP.GG' || match?.info?.participants?.some((q) => q._manual || q._source === 'OP.GG') || !match?.info?.participants?.some((q) => typeof q.visionScore === 'number') ? 'opgg' : 'riot');

// 역할별 평균 기준치 (분당 값 / 비율). 대략 골드~다이아 구간의 평균 수준.
const BENCH = {
  TOP:     { wpm: 0.35, cs: 7.2, gpm: 420, vspm: 0.65, dpm: 750, kda: 2.6, kp: 0.45, dmgShare: 0.22, takenShare: 0.25, wardKill: 0.08, ctrl: 0.06, util: 30,  cc: 0.9, objDpm: 380, objPart: 0.40, imm: 0.5 },
  JUNGLE:  { wpm: 0.45, cs: 6.0, gpm: 400, vspm: 1.00, dpm: 600, kda: 3.1, kp: 0.60, dmgShare: 0.17, takenShare: 0.24, wardKill: 0.15, ctrl: 0.12, util: 40,  cc: 0.9, objDpm: 520, objPart: 0.65, imm: 0.5 },
  MIDDLE:  { wpm: 0.38, cs: 7.6, gpm: 430, vspm: 0.70, dpm: 850, kda: 3.0, kp: 0.53, dmgShare: 0.26, takenShare: 0.17, wardKill: 0.10, ctrl: 0.07, util: 30,  cc: 0.9, objDpm: 300, objPart: 0.38, imm: 0.6 },
  BOTTOM:  { wpm: 0.40, cs: 8.0, gpm: 440, vspm: 0.60, dpm: 850, kda: 3.0, kp: 0.52, dmgShare: 0.27, takenShare: 0.15, wardKill: 0.08, ctrl: 0.06, util: 25,  cc: 0.5, objDpm: 420, objPart: 0.45, imm: 0.3 },
  UTILITY: { wpm: 1.10, cs: 1.0, gpm: 290, vspm: 2.30, dpm: 350, kda: 3.3, kp: 0.60, dmgShare: 0.10, takenShare: 0.15, wardKill: 0.22, ctrl: 0.18, util: 250, cc: 1.6, objDpm: 90,  objPart: 0.45, imm: 1.1 },
};

// 소환사 주문 재사용 대기시간(초, 대략)
const SPELL = {
  1: ['정화', 210], 3: ['탈진', 210], 4: ['점멸', 300], 6: ['유체화', 210], 7: ['회복', 240],
  11: ['강타', 90], 12: ['순간이동', 330], 13: ['총명', 240], 14: ['점화', 180], 21: ['방어막', 180], 32: ['표식', 80],
};

export const COMPONENTS = [
  { key: 'combat',   name: 'KDA·교전',        w: 16 },
  { key: 'team',     name: '팀을 위한 플레이', w: 14 },
  { key: 'champ',    name: '챔피언 승리 요건', w: 18 },
  { key: 'goal',     name: '주요 목적 달성',   w: 10 },
  { key: 'decision', name: '상황 판단(선택)',  w: 9 },
  { key: 'similar',  name: '비슷한 플레이 승률', w: 10 },
  { key: 'vision',   name: '시야 점수',        w: 9 },
  { key: 'useful',   name: '유용한 시야',      w: 6 },
  { key: 'obj',      name: '오브젝트',         w: 10 },
  { key: 'cs',       name: 'CS',               w: 9 },
  { key: 'gold',     name: '골드',             w: 8 },
  { key: 'item',     name: '아이템',           w: 6 },
  { key: 'spell',    name: '스펠 사용 효율',   w: 6 },
  { key: 'survival', name: '생존',             w: 6 },
];

// 역할별 가중치 보정 (서포터는 CS 대신 시야·팀플레이, 정글은 오브젝트 비중 ↑)
const ROLE_W = {
  UTILITY: { cs: 1, vision: 13, useful: 9, team: 18, gold: 5 },
  JUNGLE: { cs: 6, obj: 14, vision: 10 },
};

export const TIERS = [
  { min: 90, name: '최고',     tone: 'top' },
  { min: 80, name: '높음',     tone: 'high' },
  { min: 68, name: '준수',     tone: 'good' },
  { min: 52, name: '보통',     tone: 'mid' },
  { min: 40, name: '경계',     tone: 'warn' },
  { min: 28, name: '트롤 의심', tone: 'sus' },
  { min: 15, name: '트롤',     tone: 'troll' },
  { min: 0,  name: '징계 필요', tone: 'ban' },
];

const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const num = (x) => (typeof x === 'number' && isFinite(x) ? x : 0);
const has = (o, k) => o && typeof o[k] === 'number' && isFinite(o[k]);
// 기준 대비 비율 → 0~1 점수. 기준치(1.0)에서 약 0.60, 1.5배에서 약 0.88, 0.5배에서 약 0.23.
export const curve = (r) => 1 / (1 + Math.exp(-3.2 * (clamp(r, 0, 3) - 0.87)));
const ratio = (v, b) => (b > 0 ? v / b : 1);
const sig = (x) => 1 / (1 + Math.exp(-x));
const mix = (parts) => {
  let s = 0, w = 0;
  for (const [v, wt] of parts) if (v != null && isFinite(v)) { s += v * wt; w += wt; }
  return w ? s / w : null;
};
const r1 = (x, d = 1) => Number(x.toFixed(d));

export function roleOf(p) {
  const r = p.teamPosition || p.individualPosition;
  return BENCH[r] ? r : 'MIDDLE';
}

export function tierOf(score) {
  return TIERS.find((t) => score >= t.min);
}

function weightsFor(role, info, arch, ckey) {
  const w = {};
  for (const c of COMPONENTS) w[c.key] = c.w;
  Object.assign(w, ROLE_W[role] || {});
  for (const [k, m] of Object.entries(ARCH[arch]?.w || {})) w[k] *= m;
  // 챔피언별 요소 비중: Riot 표본에서 그 요소가 이 챔피언의 승패를 평균 챔피언보다 얼마나 더(덜) 갈랐는지
  for (const [k, m] of Object.entries((ckey && RIOT_GUIDE?.champW?.[ckey]) || {})) if (w[k] != null) w[k] *= m;
  if (info && info.mapId && info.mapId !== 11) { // 협곡이 아닌 맵: 시야·오브젝트 비중 축소
    w.vision *= 0.2; w.useful *= 0.2; w.obj *= 0.4; w.cs *= 0.5; w.champ *= 0.3; // 챔피언 표본은 솔로 랭크(협곡)
  }
  const sum = Object.values(w).reduce((a, b) => a + b, 0);
  for (const k in w) w[k] = (w[k] * 100) / sum;
  return w;
}

// ───────────── 챔피언·유형별 주요 목적 (OP.GG 수집 데이터 기반) ─────────────
// 유형은 OP.GG가 매긴 '그 포지션에서의 역할 비율'(TANK/FIGHTER/SLAYER/MAGE/MARKSMAN/CONTROLLER)로 정합니다.
// 서포터는 탱·이니시 / 힐·보호 / 딜러형으로 한 번 더 나눕니다.
export const ARCH = {
  TANK: { name: '탱커', aim: '앞에서 피해를 받아내고 적을 묶어 한타를 연다', w: { combat: 0.55, team: 1.4, survival: 0.5, cs: 0.9 },
    goals: [['takenShare', 3, 1.15], ['cc', 3, 1.3], ['kp', 2, 1]] },
  FIGHTER: { name: '전사', aim: '버티면서 피해를 넣고 라인·포탑을 압박한다', w: { survival: 0.8 },
    goals: [['dmgShare', 2, 1], ['takenShare', 2, 1], ['objDpm', 2, 1], ['kp', 1, 1]] },
  SLAYER: { name: '암살자', aim: '핵심 딜러를 끊어 킬을 만든다', w: { combat: 1.25, team: 0.85 },
    goals: [['killShare', 3, 1], ['dpm', 2, 1], ['kp', 2, 1], ['solo', 1, 1]] },
  MAGE: { name: '마법사', aim: '광역 피해와 CC로 한타를 이긴다', w: {},
    goals: [['dmgShare', 3, 1], ['kp', 2, 1], ['cc', 1, 1], ['cs', 1, 1]] },
  MARKSMAN: { name: '원거리 딜러', aim: '성장해서 죽지 않고 꾸준히 피해를 넣는다', w: { cs: 1.2, gold: 1.15, survival: 1.3 },
    goals: [['dmgShare', 3, 1], ['cs', 2, 1], ['fewDeaths', 2, 1], ['gpm', 1, 1]] },
  ENGAGE: { name: '탱·이니시 서포터', aim: '먼저 걸고 앞에서 맞아 주며 시야를 잡는다', w: { combat: 0.6, team: 1.25, survival: 0.6 },
    goals: [['cc', 3, 1.2], ['kp', 3, 1], ['takenShare', 2, 1.4], ['vision', 2, 1]] },
  ENCHANTER: { name: '힐·보호 서포터', aim: '아군을 살리고 강화하며 시야를 잡는다', w: { combat: 0.7, team: 1.2, survival: 1.15 },
    goals: [['util', 3, 1], ['kp', 3, 1], ['vision', 2, 1], ['fewDeaths', 1, 1]] },
  POKE: { name: '딜러형 서포터', aim: '견제와 피해로 라인과 한타를 이끈다', w: {},
    goals: [['dmgShare', 3, 1.5], ['kp', 2, 1], ['vision', 2, 1], ['cc', 1, 1]] },
};
export const GOAL = { // 목적 이름
  takenShare: '팀 피해 받아내기', cc: '적 묶기(CC 시간)', kp: '한타·교전 참여(킬 관여)', dmgShare: '팀 내 피해 비중', objDpm: '포탑·오브젝트 압박',
  killShare: '팀 킬 중 내 킬', dpm: '분당 챔피언 피해', solo: '솔로킬', cs: '성장(분당 CS)', fewDeaths: '적게 죽기', gpm: '분당 골드',
  util: '아군 회복·보호막', vision: '시야 장악', obj: '정글 오브젝트 장악',
};
const ROLE_DEFAULT_ARCH = { TOP: 'FIGHTER', JUNGLE: 'FIGHTER', MIDDLE: 'MAGE', BOTTOM: 'MARKSMAN', UTILITY: 'ENCHANTER' };
const TAG_ROLE = { Tank: 'TANK', Fighter: 'FIGHTER', Assassin: 'SLAYER', Mage: 'MAGE', Marksman: 'MARKSMAN', Support: 'CONTROLLER' };
const CH = OPGG_BENCH.champs;
const KO2KEY = Object.fromEntries(Object.entries(CH).map(([k, c]) => [c.ko, k]));
const ID2KEY = Object.fromEntries(Object.entries(CH).map(([k, c]) => [c.id, k]));
const normName = (x) => String(x || '').normalize('NFKD').replace(/[^A-Za-z0-9가-힣]/g, '').toLowerCase();
const NORM2KEY = Object.fromEntries(Object.keys(CH).map((k) => [normName(k), k]));
Object.assign(NORM2KEY, { wukong: 'MonkeyKing', nunuwillump: 'Nunu', renataglasc: 'Renata' });
export const champKeyOf = (p) => (CH[p.championName] ? p.championName : KO2KEY[p.championName] || NORM2KEY[normName(p.championName)] || ID2KEY[p.championId] || null);
export const champOf = (p) => CH[champKeyOf(p)] || null;

export function profileOf(p, role) {
  const c = champOf(p);
  const pos = c?.pos?.[role];
  let roles = pos?.roles;
  if (!roles && c?.pos) { // 그 포지션 기록이 없으면 다른 포지션 역할을 합침
    roles = {};
    for (const q of Object.values(c.pos)) for (const [r, v] of Object.entries(q.roles || {})) roles[r] = (roles[r] || 0) + v;
  }
  const norm = {};
  for (const [r, v] of Object.entries(roles || {})) { const k = r.split('|')[0]; norm[k] = (norm[k] || 0) + v; }
  let dom = Object.entries(norm).sort((a, b) => b[1] - a[1])[0]?.[0];
  if (!dom && c?.tags?.length) dom = TAG_ROLE[c.tags[0]];
  const tags = c?.tags || [];
  let arch = p._arch && ARCH[p._arch] ? p._arch : null;
  if (!arch && dom) {
    if (role === 'UTILITY') {
      if (dom === 'CONTROLLER' || dom === 'TANK' || dom === 'FIGHTER') arch = dom === 'TANK' || dom === 'FIGHTER' || (norm.TANK || 0) >= 0.15 || tags.includes('Tank') ? 'ENGAGE' : 'ENCHANTER';
      else arch = 'POKE';
    } else arch = dom === 'CONTROLLER' ? 'MAGE' : ARCH[dom] ? dom : null;
  }
  arch ||= ROLE_DEFAULT_ARCH[role];
  // 챔피언 프로필 보정: 상위 장인 기록의 분당 값 ÷ 같은 포지션 평균 (주 포지션이 아니면 절반만 반영)
  const B0 = BENCH[role], pa = OPGG_BENCH.posAvg[role], lb = c?.lb;
  const mainPos = c?.pos && Object.entries(c.pos).sort((a, b) => (b[1].play || 0) - (a[1].play || 0))[0]?.[0];
  const damp = mainPos === role ? 1 : 0.5;
  const mult = (k) => (lb && pa?.[k] ? clamp(1 + (lb[k] / pa[k] - 1) * damp, 0.6, 1.6) : 1);
  const B = { ...B0, dpm: B0.dpm * mult('dpm'), dmgShare: B0.dmgShare * mult('dpm'), takenShare: B0.takenShare * mult('tpm'),
    cs: B0.cs * mult('cspm'), gpm: B0.gpm * mult('gpm'), ctrl: B0.ctrl * mult('cwpm'),
    kda: pos?.kda || pa?.metaKda || B0.kda };
  const src = pos?.roles ? Object.entries(pos.roles).sort((a, b) => b[1] - a[1]).slice(0, 2).map(([r, v]) => `${r.split('|')[0]} ${Math.round(v * 100)}%`).join(' · ') : '';
  return { c, arch, B, winRate: pos?.win, src, mult: { dpm: mult('dpm'), tpm: mult('tpm'), cs: mult('cspm') } };
}

// ───────────── 타임라인 분석 (선택) ─────────────
export function analyzeTimeline(timeline, match) {
  if (!timeline?.info?.frames) return null;
  const frames = timeline.info.frames;
  const out = {};
  const parts = match.info.participants;
  for (const p of parts) out[p.participantId] = { idle: 0, sold: 0, soldLate: 0, noResistDeaths: 0, deathTimes: [], wardsBeforeObj: 0, laneGoldDiff: null };
  const elite = [];
  const wards = [];
  for (let i = 0; i < frames.length; i++) {
    const f = frames[i];
    for (const e of f.events || []) {
      if (e.type === 'ITEM_SOLD' && out[e.participantId]) {
        out[e.participantId].sold++;
        if (e.timestamp > 10 * 60000) out[e.participantId].soldLate++;
      } else if (e.type === 'CHAMPION_KILL' && out[e.victimId]) {
        out[e.victimId].deathTimes.push(e.timestamp);
        const dealt = (e.victimDamageDealt || []).reduce((s, d) => s + num(d.physicalDamage) + num(d.magicDamage) + num(d.trueDamage), 0);
        if (dealt === 0) out[e.victimId].noResistDeaths++;
      } else if (e.type === 'ELITE_MONSTER_KILL') {
        elite.push({ t: e.timestamp, team: e.killerTeamId });
      } else if (e.type === 'WARD_PLACED' && out[e.creatorId] && e.wardType !== 'UNDEFINED') {
        wards.push({ t: e.timestamp, id: e.creatorId });
      }
    }
    if (i >= 3) { // 2분 이후 1분 단위로 위치·경험치·CS가 전혀 안 변하면 잠수로 판단
      const prev = frames[i - 1].participantFrames || {}, cur = f.participantFrames || {};
      for (const id in out) {
        const a = prev[id], b = cur[id];
        if (!a || !b || !a.position || !b.position) continue;
        const moved = Math.hypot(a.position.x - b.position.x, a.position.y - b.position.y);
        if (moved < 150 && a.xp === b.xp && a.minionsKilled === b.minionsKilled && a.jungleMinionsKilled === b.jungleMinionsKilled) out[id].idle++;
      }
    }
  }
  for (const w of wards) if (elite.some((m) => m.t - w.t > 0 && m.t - w.t <= 120000)) out[w.id].wardsBeforeObj++;
  const at = frames[Math.min(14, frames.length - 1)]?.participantFrames || {};
  for (const p of parts) {
    const opp = parts.find((q) => q.teamId !== p.teamId && q.teamPosition && q.teamPosition === p.teamPosition);
    const a = at[p.participantId], b = opp && at[opp.participantId];
    if (a && b && frames.length > 15) {
      out[p.participantId].laneGoldDiff = num(a.totalGold) - num(b.totalGold);
      out[p.participantId].laneCsDiff = num(a.minionsKilled) + num(a.jungleMinionsKilled) - num(b.minionsKilled) - num(b.jungleMinionsKilled);
      out[p.participantId].laneXpDiff = num(a.xp) - num(b.xp);
    }
  }
  for (const id in out) {
    const t = out[id].deathTimes.sort((a, b) => a - b);
    let burst = 0;
    for (let i = 0; i < t.length; i++) { let j = i; while (j < t.length && t[j] - t[i] <= 8 * 60000) j++; burst = Math.max(burst, j - i); }
    out[id].deathBurst = burst;
    out[id].objCount = elite.length;
  }
  // 다시보기 분석 (데스 상황·한타·오브젝트·로밍·아이템 타이밍 등)
  const R = analyzeReplay(match, timeline, { nameOf: (q) => CH[champKeyOf(q)]?.ko || q.championName, styleOf: (q) => styleOf(champKeyOf(q), profileOf(q, roleOf(q)).arch) });
  if (R) for (const p of parts) out[p.participantId].rp = R.metrics[p.participantId];
  Object.defineProperty(out, 'replay', { value: R, enumerable: false });
  return out;
}

// ───────────── 요소별 점수 ─────────────
// 데이터가 없는 지표는 빼고, 요소 전체에 데이터가 없으면 null(가중치에서 제외)을 돌려줍니다.
// 플레이 지표 (엔진·build-guide·build-riot 공통)
export function playerMetrics(p, match, tl) {
  const info = match.info;
  const min = Math.max(1, num(p.timePlayed || info.gameDuration) / 60);
  const k = (key) => has(p, key);
  const mates = info.participants.filter((q) => q.teamId === p.teamId);
  const fullTeam = mates.length >= 5 && !p._partial;
  const teamSum = (key) => mates.reduce((s, q) => s + num(q[key]), 0);
  const team = (info.teams || []).find((t) => t.teamId === p.teamId);
  const teamKills = p._teamKills ?? (fullTeam ? teamSum('kills') : team?.objectives?.champion?.kills);
  const laneOpp = info.participants.find((q) => q.teamId !== p.teamId && q.teamPosition && q.teamPosition === p.teamPosition);
  return metricsFor({
    min, k: num(p.kills), d: num(p.deaths), a: num(p.assists),
    cs: k('totalMinionsKilled') ? p.totalMinionsKilled + num(p.neutralMinionsKilled) : null, gold: k('goldEarned') ? p.goldEarned : null,
    dmg: k('totalDamageDealtToChampions') ? p.totalDamageDealtToChampions : null, taken: k('totalDamageTaken') ? p.totalDamageTaken : null,
    heal: k('totalHeal') ? p.totalHeal : null, cc: k('timeCCingOthers') ? p.timeCCingOthers : null,
    wards: k('wardsPlaced') ? p.wardsPlaced : null, ctrl: k('visionWardsBoughtInGame') ? p.visionWardsBoughtInGame : null,
    teamKills, teamDmg: fullTeam ? teamSum('totalDamageDealtToChampions') : p._teamDamage, teamTaken: fullTeam ? teamSum('totalDamageTaken') : p._teamTaken,
    oppCs: laneOpp && has(laneOpp, 'totalMinionsKilled') ? laneOpp.totalMinionsKilled + num(laneOpp.neutralMinionsKilled) : null,
    oppDmg: laneOpp && has(laneOpp, 'totalDamageDealtToChampions') ? laneOpp.totalDamageDealtToChampions : null,
    ...riotInputs(p, info),
    gd15: tl?.laneGoldDiff ?? null, csd15: tl?.laneCsDiff ?? null, xpd15: tl?.laneXpDiff ?? null, rp: tl?.rp,
  });
}

// Riot API 기록에만 있는 값 (build-riot.mjs 와 같은 방식)
export function riotInputs(p, info) {
  const ch = p.challenges || {};
  const team = (info.teams || []).find((t) => t.teamId === p.teamId)?.objectives || {};
  const teamObj = ['dragon', 'baron', 'riftHerald', 'horde'].reduce((s, k) => s + num(team[k]?.kills), 0);
  const objTake = has(ch, 'dragonTakedowns') ? num(ch.dragonTakedowns) + num(ch.baronTakedowns) + num(ch.riftHeraldTakedowns) + num(ch.voidMonsterKill) : null;
  return {
    vision: has(p, 'visionScore') ? p.visionScore : null,
    wardsKilled: has(p, 'wardsKilled') ? p.wardsKilled : null,
    objTake, teamObj: objTake == null ? null : teamObj,
    bldg: has(p, 'damageDealtToBuildings') ? p.damageDealtToBuildings : null,
    util: has(p, 'totalHealsOnTeammates') ? num(p.totalHealsOnTeammates) + num(p.totalDamageShieldedOnTeammates) : null,
  };
}

// ───────────── 챔피언 승리 요건 (OP.GG 24,000판 + Riot API 티어별 8,000판에서 학습) ─────────────
// 1) 지표마다 '그 챔피언·포지션에서 상위 20%와 하위 20%의 승률 차이'(imp)를 중요도로 씀
//    표본이 적으면 같은 유형(→ 포지션) 값 쪽으로 당겨 씀: (n·챔피언 + K·유형) / (n + K)
// 2) 플레이어 값을 같은 챔피언·같은 결과(이긴 판끼리/진 판끼리) 분포에서의 백분위로 바꿈
//    비교 티어를 알면 Riot 티어별 포지션 중앙값 차이만큼 분포를 옮김
// 3) 같은 계열 지표(피해 비중·분당 피해 등)는 계열 중요도를 나눠 가져 두 번 세지 않음
const REQ_K = 400, REQ_MIN_IMP = 0.04, QP5 = [0.1, 0.25, 0.5, 0.75, 0.9];
const signedFmt = (k) => /^s/.test(METRICS[k]?.fmt || '');
function pctFromQ(v, qs, pp) {
  if (v <= qs[0]) return pp[0] * (qs[0] > 0 && v > 0 ? clamp(v / qs[0], 0, 1) : 0.5);
  if (v >= qs[qs.length - 1]) return 1 - (1 - pp[pp.length - 1]) * 0.5;
  let i = 1; while (qs[i] < v) i++;
  return pp[i - 1] + (pp[i] - pp[i - 1]) * (qs[i] === qs[i - 1] ? 1 : (v - qs[i - 1]) / (qs[i] - qs[i - 1]));
}
// 티어 보정: 기준 분포(ref)의 중앙값 → 비교 티어(tgt)의 중앙값으로 옮김
function tierShift(qs, k, refM, tgtM) {
  if (!qs || refM == null || tgtM == null) return qs;
  if (signedFmt(k)) return qs.map((x) => x + (tgtM - refM));
  if (refM <= 0) return qs;
  const r = clamp(tgtM / refM, 0.6, 1.6);
  return qs.map((x) => x * r);
}
export function champRequirements({ p, pm, role, arch, ckey, source, tier, mf = null }) {
  const RG = RIOT_GUIDE;
  const riot = source === 'riot' && RG;
  const healer = arch === 'ENCHANTER';
  // 챔피언 표본 후보: 이 기록 출처의 표본 + (Riot 기록이면) OP.GG 표본도
  const champs = [];
  if (ckey) {
    // 챔피언 기준: 이 포지션 표본이 충분하면 그걸, 아니면 챔피언 전체(포지션 합산) 표본
    if (riot && RG.champ?.[`${ckey}|${role}`]) champs.push({ g: RG.champ[`${ckey}|${role}`], src: 'Riot API', pop: 'riot', pref: 1.5 });
    if (RG?.champAll?.[ckey] && (riot || true)) champs.push({ g: RG.champAll[ckey], src: 'Riot API 전 포지션', pop: 'riot', pref: RG.champAll[ckey].main === role ? 1.2 : 0.6 });
    if (OPGG_GUIDE.champ?.[`${ckey}|${role}`]) champs.push({ g: OPGG_GUIDE.champ[`${ckey}|${role}`], src: 'OP.GG', pop: 'opgg', pref: 1.5 });
  }
  const archG = (riot && RG.arch?.[`${role}|${arch}`]) || OPGG_GUIDE.arch?.[`${role}|${arch}`];
  const archR = riot ? RG.arch?.[`${role}|${arch}`] : null;
  const posG = (riot ? RG.pos?.[role] : null) || OPGG_GUIDE.pos?.[role];
  const tierPos = tier && RG?.tiers?.[tier]?.pos?.[role];
  // 기준 분포가 어느 티어대 표본인지: Riot 표본은 전체 티어, OP.GG 표본은 대부분 마스터·다이아
  const refPos = (pop) => (pop === 'riot' ? RG?.pos?.[role] : RG?.tiers?.MASTER?.pos?.[role]);
  const items = [];
  const ranks = {}; // 지표별 '같은 챔피언·같은 결과' 백분위 (방향 보정 전) — 주요 목적 점수에 씀
  for (const [k, M] of Object.entries(METRICS)) {
    if (!(M.play || M.healer)) continue;
    const v = pm[k];
    if (v == null) continue;
    // 챔피언 통계: 이 지표가 있는 표본 중 가장 큰 것
    const c = champs.filter((x) => x.g.metrics?.[k] && (x.pop === 'opgg' || riot || !M.riot)).sort((a, b) => b.g.n * b.pref - a.g.n * a.pref)[0];
    const a = archR?.metrics?.[k] ? { st: archR.metrics[k], n: archR.n, pop: 'riot' } : archG?.metrics?.[k] ? { st: archG.metrics[k], n: archG.n, pop: riot && archG === RG.arch?.[`${role}|${arch}`] ? 'riot' : 'opgg' } : null;
    const base = c ? { st: c.g.metrics[k], n: c.g.n, pop: c.pop, src: c.src } : a ? { ...a, src: riot && a.pop === 'riot' ? 'Riot API' : 'OP.GG' } : posG?.metrics?.[k] ? { st: posG.metrics[k], n: posG.n, pop: riot ? 'riot' : 'opgg', src: riot ? 'Riot API' : 'OP.GG' } : null;
    if (!base) continue;
    const prior = a?.st?.imp ?? posG?.metrics?.[k]?.imp ?? 0;
    const imp = c ? (c.g.n * base.st.imp + REQ_K * prior) / (c.g.n + REQ_K) : prior;
    // 같은 결과끼리의 분포 (없으면 전체 5분위)
    let qs = p.win === true ? base.st.qw : p.win === false ? base.st.ql : null;
    let pp = QP5;
    if (!qs) { qs = base.st.q; pp = [0.2, 0.4, 0.6, 0.8]; }
    if (!qs) continue;
    const skip = !(M.play || (healer && M.healer)) || Math.abs(imp) < REQ_MIN_IMP
      // 챔피언과 유형의 방향이 엇갈리는데 영향도 약하면 잡음으로 보고 뺌
      || (c && Math.sign(base.st.imp) !== Math.sign(prior) && Math.abs(imp) < 0.08);
    // 티어 보정
    let tierNote = null;
    if (tierPos?.metrics?.[k]) {
      const key2 = p.win === true ? 'mw' : p.win === false ? 'ml' : null;
      const ref = refPos(base.pop)?.metrics?.[k];
      if (key2 && ref) { const shifted = tierShift(qs, k, ref[key2], tierPos.metrics[k][key2]); if (shifted !== qs) { qs = shifted; tierNote = tier; } }
    }
    const pct = pctFromQ(v, qs, pp);
    ranks[k] = pct;
    if (skip) continue;
    const up = imp >= 0;
    const dp = up ? pct : 1 - pct;
    const mid = pp.length === 5 ? qs[2] : (qs[1] + qs[2]) / 2;
    items.push({ key: k, name: M.name, fam: M.fam, imp, up, value: fmtMetric(k, v), ref: fmtMetric(k, mid), rank: dp, src: base.src, champ: !!c, n: c ? c.g.n : base.n,
      same: p.win === true ? '이긴 판' : p.win === false ? '진 판' : null, tierNote,
      score: clamp(0.6 + (dp - 0.5) * 0.8, 0.05, 1), label: dp >= 0.65 ? '잘함' : dp <= 0.35 ? '부족' : '평균' });
  }
  // 스킬 선마: 이 챔피언에서 어떤 스킬을 먼저 5레벨 찍었을 때 승률이 가장 높았는지
  const sk = ckey && RG?.skill?.[ckey];
  if (sk && mf) {
    const ok = Object.entries(sk).filter(([, [n]]) => n >= 30);
    if (ok.length >= 2) {
      const best = ok.sort((a, b) => b[1][1] - a[1][1])[0], mine = sk[mf];
      const spread = best[1][1] - Math.min(...ok.map(([, v]) => v[1]));
      const KEYS = { 1: 'Q', 2: 'W', 3: 'E' };
      if (spread >= 0.03) {
        const diff = mine ? best[1][1] - mine[1] : spread;
        const dp = clamp(1 - diff / spread, 0, 1);
        items.push({ key: 'skill', name: '스킬 선마(먼저 올린 스킬)', fam: 'skill', imp: spread, up: true, value: `${KEYS[mf]} 먼저`, ref: `${KEYS[best[0]]} 먼저 (승률 ${Math.round(best[1][1] * 100)}%)`,
          rank: dp, src: 'Riot API', champ: true, n: ok.reduce((a, [, v]) => a + v[0], 0), same: null, tierNote: null,
          score: clamp(0.6 + (dp - 0.5) * 0.8, 0.05, 1), label: diff <= 0.01 ? '잘함' : diff >= 0.03 ? '부족' : '평균' });
      }
    }
  }
  if (!items.length) return Object.keys(ranks).length ? { score: null, items: [], ranks } : null;
  // 계열별로 중요도를 나눠 가짐 (계열 중요도 = 계열 안 최댓값)
  const fams = {};
  for (const it of items) (fams[it.fam] ??= []).push(it);
  for (const list of Object.values(fams)) {
    // 중요도^0.7: 데스처럼 원래 강한 지표 하나가 요건 전체를 좌우하지 않게 완만하게
    const tot = list.reduce((s, x) => s + Math.abs(x.imp), 0), top = Math.max(...list.map((x) => Math.abs(x.imp))) ** 0.7;
    for (const it of list) it.w = top * Math.abs(it.imp) / tot;
  }
  const W = items.reduce((s, x) => s + x.w, 0);
  for (const it of items) it.share = it.w / W;
  items.sort((x, y) => y.w - x.w);
  const avg = items.reduce((s, x) => s + x.rank * x.w, 0) / W;
  // 가중 평균은 개별 백분위보다 퍼짐이 작아서 다시 펴 줌
  const score = clamp(0.6 + (avg - 0.5) * 1.3, 0.03, 1);
  const main = champs.find((x) => items.some((it) => it.champ && it.src === x.src)) || null;
  return {
    score, avg, items, ranks, champ: !!main, n: main ? main.g.n : archG?.n ?? posG?.n ?? 0, wr: main ? main.g.wr : archG?.wr ?? posG?.wr ?? 0.5,
    src: main ? `${main.src} 챔피언` : '유형', tier: items.some((x) => x.tierNote) ? tier : null,
  };
}

// ───────────── 챔피언별 주요 목적 (Riot 표본 데이터) ─────────────
// 목적 축(THEMES)마다 이 챔피언에서 '그 축을 잘한 판과 못한 판의 승률 차이'(15분 골드 상황이 비슷한 판끼리 비교)를 보고,
// 승패를 크게 가른 축을 주요 목적으로 삼습니다. 표본이 적으면 같은 유형·포지션 값 쪽으로 당깁니다.
const GOAL_K = 250;
export function champGoalImp(ckey, role, arch) {
  const G = RIOT_GUIDE?.goal;
  if (!G) return null;
  const prior = G.arch?.[`${role}|${arch}`] || G.pos?.[role];
  if (!prior) return null;
  const posAvg = G.pos?.[role] || prior;
  const own = ckey && G.champ?.[`${ckey}|${role}`];
  const all = ckey && G.champAll?.[ckey];
  const out = [];
  for (const [t, D] of Object.entries(THEMES)) {
    if (D.healer && arch !== 'ENCHANTER') continue;
    const pr = prior[t]?.[0];
    if (pr == null) continue;
    // 챔피언·포지션 표본, 없으면 챔피언 전체(포지션 합산) 표본을 절반 무게로
    const c = own?.[t] ? [own[t][0], own[t][1]] : all?.[t] ? [all[t][0], all[t][1] * 0.5] : null;
    const imp = c ? (c[1] * c[0] + GOAL_K * pr) / (c[1] + GOAL_K) : pr;
    const pa = posAvg[t]?.[0] ?? pr;
    // 비중: 승률 영향 × (포지션 평균 대비 이 챔피언에서 더 중요한 정도)^0.5 — 모든 챔피언에 공통인 축보다 챔피언 특색을 살림
    const rel = imp > 0 ? clamp(imp / Math.max(0.03, pa), 0.5, 2) : 0;
    out.push({ t, name: D.name, aim: D.aim, imp, prior: pr, posAvg: pa, rel, w: Math.max(0, imp) * Math.sqrt(rel), n: c ? Math.round(c[1]) : 0, champ: !!c });
  }
  return out.sort((a, b) => b.w - a.w);
}
function champGoals({ ckey, role, arch, ranks }) {
  const list = champGoalImp(ckey, role, arch);
  if (!list || !ranks) return null;
  let goals = [];
  for (const g of list) {
    if (g.imp < 0.03) continue;
    const keys = THEMES[g.t].keys.filter((k) => ranks[k] != null);
    if (!keys.length) continue;
    const rank = keys.reduce((a, k) => a + (METRICS[k].lower ? 1 - ranks[k] : ranks[k]), 0) / keys.length;
    goals.push({ ...g, keys, rank, w: g.w, rel: g.rel, score: clamp(0.6 + (rank - 0.5) * 1.1, 0.05, 1),
      done: rank >= 0.6 ? '달성' : rank >= 0.4 ? '부분 달성' : '미달' });
  }
  goals = goals.sort((a, b) => b.w - a.w).slice(0, 5);
  if (goals.length < 2) return null;
  const W = goals.reduce((a, g) => a + g.w, 0);
  for (const g of goals) g.share = g.w / W;
  return { goals, score: goals.reduce((a, g) => a + g.score * g.w, 0) / W, all: list };
}

function evaluate(p, match, tl) {
  const info = match.info;
  const role = roleOf(p);
  const prof = profileOf(p, role);
  const tier = tierOfMatch(match);
  const B = { ...prof.B };
  // 티어별 기준 보정: Riot API로 모은 티어별 중앙값 ÷ 전체 티어 중앙값만큼 기준치를 움직임
  const tb = tier && RIOT_GUIDE?.tiers?.[tier]?.bench?.[role], ab = RIOT_GUIDE?.bench?.[role];
  if (tb && ab) for (const [bk, mk] of Object.entries({ vspm: 'vspm', wardKill: 'wkpm', ctrl: 'cwpm', cs: 'cspm', gpm: 'gpm', dpm: 'dpm', kp: 'kp', util: 'utilpm', cc: 'ccpm' })) {
    if (B[bk] != null && tb[mk] > 0 && ab[mk] > 0) B[bk] = B[bk] * clamp(tb[mk] / ab[mk], 0.5, 1.7);
  }
  const min = Math.max(1, num(p.timePlayed || info.gameDuration) / 60);
  const ch = p.challenges || {};
  const k = (key) => has(p, key);
  const c = (key) => has(ch, key);
  const mates = info.participants.filter((q) => q.teamId === p.teamId);
  const fullTeam = mates.length >= 5 && !p._partial;
  const teamSum = (key) => mates.reduce((s, q) => s + num(q[key]), 0);
  const team = (info.teams || []).find((t) => t.teamId === p.teamId);
  const teamKills = p._teamKills ?? (fullTeam ? teamSum('kills') : team?.objectives?.champion?.kills);
  const d = {};
  const S = {};

  // 1) KDA·교전
  const kda = (num(p.kills) + num(p.assists)) / Math.max(1, num(p.deaths));
  const dpm = k('totalDamageDealtToChampions') ? p.totalDamageDealtToChampions / min : null;
  S.combat = mix([[curve(ratio(kda, B.kda)), 0.55], [dpm == null ? null : curve(ratio(dpm, B.dpm)), 0.45]]);
  d.combat = [['KDA', r1(kda, 2), B.kda], ['분당 챔피언 피해', dpm == null ? '-' : Math.round(dpm), B.dpm]];

  // 2) 팀을 위한 플레이
  const kp = c('killParticipation') ? ch.killParticipation : teamKills ? (num(p.kills) + num(p.assists)) / Math.max(1, teamKills) : null;
  const dmgShare = c('teamDamagePercentage') ? ch.teamDamagePercentage
    : k('totalDamageDealtToChampions') && (p._teamDamage || fullTeam) ? p.totalDamageDealtToChampions / Math.max(1, p._teamDamage ?? teamSum('totalDamageDealtToChampions')) : null;
  const takenShare = c('damageTakenOnTeamPercentage') ? ch.damageTakenOnTeamPercentage
    : k('totalDamageTaken') && (p._teamTaken || fullTeam) ? p.totalDamageTaken / Math.max(1, p._teamTaken ?? teamSum('totalDamageTaken')) : null;
  const util = k('totalHealsOnTeammates') || k('totalDamageShieldedOnTeammates') ? (num(p.totalHealsOnTeammates) + num(p.totalDamageShieldedOnTeammates)) / min : null;
  const cc = k('timeCCingOthers') ? p.timeCCingOthers / min : null;
  const share = dmgShare == null && takenShare == null ? null : Math.max(dmgShare == null ? 0 : ratio(dmgShare, B.dmgShare), takenShare == null ? 0 : ratio(takenShare, B.takenShare) * 0.95);
  const saves = num(ch.saveAllyFromDeath) + num(ch.immobilizeAndKillWithAlly) * 0.15;
  const sup = mix([[util == null ? null : curve(ratio(util, B.util)), 1], [cc == null ? null : curve(ratio(cc, B.cc)), 1]]);
  const tm = mix([[kp == null ? null : curve(ratio(kp, B.kp)), 0.4], [share == null ? null : curve(share), 0.3], [sup, 0.3]]);
  S.team = tm == null ? null : clamp(tm + Math.min(0.06, saves * 0.02), 0, 1);
  d.team = [['킬 관여율', kp == null ? '-' : pct(kp), pct(B.kp)], ['팀 내 피해 비중', dmgShare == null ? '-' : pct(dmgShare), pct(B.dmgShare)],
    ['팀 내 받은 피해 비중', takenShare == null ? '-' : pct(takenShare), pct(B.takenShare)], ['분당 아군 회복·보호막', util == null ? '-' : Math.round(util), B.util], ['분당 CC 시간(초)', cc == null ? '-' : r1(cc, 2), B.cc]];

  // 3) 시야 (시야 점수가 없으면 와드 설치로 추정)
  if (k('visionScore')) {
    const vspm = p.visionScore / min;
    S.vision = curve(ratio(vspm, B.vspm));
    d.vision = [['분당 시야 점수', r1(vspm, 2), B.vspm], ['와드 설치', k('wardsPlaced') ? p.wardsPlaced : '-', null], ['시야 점수', p.visionScore, null]];
  } else if (k('wardsPlaced')) {
    const wpm = p.wardsPlaced / min;
    S.vision = curve(ratio(wpm, B.wpm));
    d.vision = [['분당 와드 설치 (시야 점수 대신)', r1(wpm, 2), B.wpm], ['와드 설치', p.wardsPlaced, null]];
  } else { S.vision = null; d.vision = [['시야 데이터 없음', '-', null]]; }

  // 4) 유용한 시야
  const uParts = [];
  d.useful = [];
  if (k('wardsKilled')) {
    const wk = p.wardsKilled / min;
    uParts.push([curve(ratio(wk, B.wardKill)), 0.35]);
    d.useful.push(['분당 와드 제거', r1(wk, 2), B.wardKill]);
  }
  const ctrlN = k('detectorWardsPlaced') ? p.detectorWardsPlaced : c('controlWardsPlaced') ? ch.controlWardsPlaced : k('visionWardsBoughtInGame') ? p.visionWardsBoughtInGame : null;
  if (ctrlN != null) {
    uParts.push([curve(ratio(ctrlN / min, B.ctrl)), 0.25]);
    d.useful.push([k('detectorWardsPlaced') || c('controlWardsPlaced') ? '분당 제어 와드 설치' : '분당 제어 와드 구매', r1(ctrlN / min, 2), B.ctrl]);
  }
  if (c('controlWardTimeCoverageInRiverOrEnemyHalf')) {
    uParts.push([curve(ratio(ch.controlWardTimeCoverageInRiverOrEnemyHalf, 0.45)), 0.2]);
    d.useful.push(['강가·적 진영 제어와드 유지율', pct(ch.controlWardTimeCoverageInRiverOrEnemyHalf), '45%']);
  }
  if (c('visionScoreAdvantageLaneOpponent')) {
    uParts.push([sig(ch.visionScoreAdvantageLaneOpponent * 2.5 + 0.4), 0.2]);
    d.useful.push(['맞라인 대비 시야 우위', pct(ch.visionScoreAdvantageLaneOpponent), '0%']);
  }
  if (tl && tl.objCount > 0) {
    const per = tl.wardsBeforeObj / tl.objCount, b = role === 'UTILITY' || role === 'JUNGLE' ? 1 : 0.4;
    uParts.push([curve(ratio(per, b)), 0.25]);
    d.useful.push(['대형 오브젝트 2분 전 와드(개/회)', r1(per, 2), b]);
  }
  S.useful = mix(uParts);

  // 5) 오브젝트
  const o = team?.objectives || {};
  const teamObj = num(o.dragon?.kills) + num(o.baron?.kills) * 1.5 + num(o.riftHerald?.kills) + num(o.horde?.kills) * 0.2 + num(o.tower?.kills) * 0.5;
  const knowsTake = c('dragonTakedowns') || k('turretTakedowns');
  const take = num(ch.dragonTakedowns) + num(ch.baronTakedowns) * 1.5 + num(ch.riftHeraldTakedowns) + num(ch.voidMonsterKill) * 0.2 + num(p.turretTakedowns) * 0.5;
  const objDpm = k('damageDealtToObjectives') ? p.damageDealtToObjectives / min : null;
  const steals = num(ch.epicMonsterSteals) + num(p.objectivesStolen);
  const ob = mix([[objDpm == null ? null : curve(ratio(objDpm, B.objDpm)), 0.45], [knowsTake && teamObj > 0 ? curve(ratio(take / teamObj, B.objPart)) : null, 0.55]]);
  S.obj = ob == null ? null : clamp(ob + Math.min(0.12, steals * 0.06), 0, 1);
  d.obj = [['분당 오브젝트 피해', objDpm == null ? '-' : Math.round(objDpm), B.objDpm], ['팀 오브젝트 관여율', knowsTake && teamObj > 0 ? pct(take / teamObj) : '-', pct(B.objPart)],
    ['팀이 잡은 용·바론·전령', `${num(o.dragon?.kills)}·${num(o.baron?.kills)}·${num(o.riftHerald?.kills)}`, null], ['포탑 관여', k('turretTakedowns') ? p.turretTakedowns : '-', null]];

  // 6) CS
  if (k('totalMinionsKilled')) {
    const cspm = (p.totalMinionsKilled + num(p.neutralMinionsKilled)) / min;
    S.cs = role === 'UTILITY' ? 0.6 : curve(ratio(cspm, B.cs));
    d.cs = [['분당 CS', r1(cspm, 2), role === 'UTILITY' ? '(서포터 제외)' : B.cs]];
    if (c('maxCsAdvantageOnLaneOpponent') && role !== 'UTILITY') {
      S.cs = mix([[S.cs, 0.8], [sig(ch.maxCsAdvantageOnLaneOpponent / 20), 0.2]]);
      d.cs.push(['맞라인 최대 CS 차이', Math.round(ch.maxCsAdvantageOnLaneOpponent), 0]);
    }
  } else { S.cs = null; d.cs = [['CS 데이터 없음', '-', null]]; }

  // 7) 골드
  const gpm = k('goldEarned') ? p.goldEarned / min : null;
  const gParts = [[gpm == null ? null : curve(ratio(gpm, B.gpm)), 0.7]];
  d.gold = [['분당 골드', gpm == null ? '-' : Math.round(gpm), B.gpm]];
  if (tl && tl.laneGoldDiff != null) {
    gParts.push([sig(tl.laneGoldDiff / 900), 0.3]);
    d.gold.push(['14분 맞라인 골드 차이', Math.round(tl.laneGoldDiff), 0]);
  } else if (c('laningPhaseGoldExpAdvantage')) {
    gParts.push([0.35 + 0.4 * clamp(ch.laningPhaseGoldExpAdvantage, 0, 1), 0.3]);
    d.gold.push(['라인전 골드·경험치 우위', ch.laningPhaseGoldExpAdvantage ? '예' : '아니오', null]);
  }
  S.gold = mix(gParts);

  // 8) 아이템
  const items = [p.item0, p.item1, p.item2, p.item3, p.item4, p.item5].filter((x) => num(x) > 0).length;
  const knowsItems = [0, 1, 2, 3, 4, 5].some((i) => 'item' + i in p);
  const expSlots = Math.min(6, 1 + min / 6.5);
  const spend = k('goldSpent') && k('goldEarned') ? p.goldSpent / Math.max(1, p.goldEarned) : null;
  const iParts = [[spend == null ? null : curve(ratio(spend, 0.9)), 0.45], [knowsItems ? curve(ratio(items, expSlots)) : null, 0.3],
    [k('visionWardsBoughtInGame') ? curve(ratio(p.visionWardsBoughtInGame / min, B.ctrl)) : null, 0.25]];
  d.item = [['골드 사용률', spend == null ? '-' : pct(spend), '90%'], ['아이템 칸', knowsItems ? items : '-', r1(expSlots)], ['제어 와드 구매', k('visionWardsBoughtInGame') ? p.visionWardsBoughtInGame : '-', null]];
  if (Array.isArray(ch.legendaryItemUsed)) {
    const exp = Math.min(6, min / 9);
    iParts.push([curve(ratio(ch.legendaryItemUsed.length, exp)), 0.35]);
    d.item.push(['전설 아이템 완성', ch.legendaryItemUsed.length, r1(exp)]);
  }
  S.item = mix(iParts);

  // 9) 스펠 사용 효율
  const spells = [[p.summoner1Id, p.summoner1Casts], [p.summoner2Id, p.summoner2Casts]].filter(([id, casts]) => SPELL[id] && typeof casts === 'number');
  const sq = spells.map(([id, casts]) => {
    const u = casts / Math.max(1, (min * 60) / SPELL[id][1]);
    return u < 0.08 ? 0.3 : u < 0.2 ? 0.55 : u < 0.3 ? 0.75 : 0.92; // 한 번도 안 쓰고 묵히는 것도 비효율
  });
  const spParts = [[sq.length ? sq.reduce((a, b) => a + b, 0) / sq.length : null, 0.45]];
  d.spell = spells.map(([id, casts]) => [`${SPELL[id][0]} 사용`, `${casts}회`, `최대 약 ${Math.floor((min * 60) / SPELL[id][1]) + 1}회`]);
  if (c('enemyChampionImmobilizations')) {
    spParts.push([curve(ratio(ch.enemyChampionImmobilizations / min, B.imm)), 0.2]);
    d.spell.push(['분당 적 묶기', r1(ch.enemyChampionImmobilizations / min, 2), B.imm]);
  }
  if (c('skillshotsHit') || c('skillShotsHit')) {
    const hit = num(ch.skillshotsHit ?? ch.skillShotsHit) / min;
    spParts.push([curve(ratio(hit, 1.6)), 0.2]);
    d.spell.push(['분당 스킬샷 적중', r1(hit, 2), 1.6]);
  }
  if (c('skillshotsDodged')) {
    spParts.push([curve(ratio(ch.skillshotsDodged / min, 0.9)), 0.15]);
    d.spell.push(['분당 스킬샷 회피', r1(ch.skillshotsDodged / min, 2), 0.9]);
  }
  const spm = mix(spParts);
  S.spell = spm == null ? null : clamp(spm + Math.min(0.08, num(ch.multikillsAfterAggressiveFlash) * 0.04 + num(ch.saveAllyFromDeath) * 0.02), 0, 1);
  if (!d.spell.length) d.spell = [['주문 사용 기록 없음', '-', null]];

  // 10) 생존
  const deadShare = k('totalTimeSpentDead') ? p.totalTimeSpentDead / Math.max(60, num(info.gameDuration)) : null;
  const dpmDeaths = num(p.deaths) / min;
  S.survival = mix([[deadShare == null ? null : curve(ratio(0.085, Math.max(0.01, deadShare))), 0.5], [curve(ratio(0.18, Math.max(0.03, dpmDeaths))), 0.5]]);
  d.survival = [['데스', num(p.deaths), null], ['죽어 있던 시간 비율', deadShare == null ? '-' : pct(deadShare), '8.5%'], ['분당 데스', r1(dpmDeaths, 2), 0.18]];

  // 11) 주요 목적 달성 (챔피언·유형별)
  const A = ARCH[prof.arch];
  const cspm2 = k('totalMinionsKilled') ? (p.totalMinionsKilled + num(p.neutralMinionsKilled)) / min : null;
  const visR = k('visionScore') ? [p.visionScore / min, B.vspm, '분당 시야 점수'] : k('wardsPlaced') ? [p.wardsPlaced / min, B.wpm, '분당 와드 설치'] : null;
  const val = {
    takenShare: takenShare == null ? null : [takenShare, B.takenShare, 'pct'], cc: cc == null ? null : [cc, B.cc, 's'], kp: kp == null ? null : [kp, B.kp, 'pct'],
    dmgShare: dmgShare == null ? null : [dmgShare, B.dmgShare, 'pct'], objDpm: objDpm == null ? null : [objDpm, B.objDpm, 'n'],
    killShare: teamKills ? [num(p.kills) / Math.max(1, teamKills), role === 'JUNGLE' ? 0.2 : 0.24, 'pct'] : null, dpm: dpm == null ? null : [dpm, B.dpm, 'n'],
    solo: c('soloKills') ? [ch.soloKills, 1.2, 'n'] : null, cs: cspm2 == null || role === 'UTILITY' ? null : [cspm2, B.cs, 'f'],
    fewDeaths: [num(p.deaths) / min, role === 'UTILITY' ? 0.17 : 0.19, 'inv'], gpm: gpm == null ? null : [gpm, B.gpm, 'n'],
    util: util == null ? null : [util, B.util, 'n'], vision: visR ? [visR[0], visR[1], 'f'] : null,
    obj: knowsTake && teamObj > 0 ? [take / teamObj, B.objPart, 'pct'] : objDpm == null ? null : [objDpm, B.objDpm, 'n'],
  };
  const goalList = [...A.goals];
  if (role === 'JUNGLE' && !goalList.some((g) => g[0] === 'objDpm')) goalList.push(['obj', 2, 1]);
  if (role === 'UTILITY' && !goalList.some((g) => g[0] === 'vision')) goalList.push(['vision', 2, 1]);
  const fmt = (v, t) => (t === 'pct' ? pct(v) : t === 's' ? `${r1(v, 2)}초/분` : t === 'f' || t === 'inv' ? r1(v, 2) : Math.round(v));
  let goals = goalList.map(([key, w, scale]) => {
    const g = val[key];
    if (!g) return { key, name: GOAL[key], w, score: null };
    const bench = g[1] * scale;
    const r = g[2] === 'inv' ? bench / Math.max(0.03, g[0]) : ratio(g[0], bench);
    return { key, name: GOAL[key], w, value: fmt(g[0], g[2]), bench: fmt(bench, g[2] === 'inv' ? 'f' : g[2]), ratio: r, score: curve(r), done: r >= 0.9 ? '달성' : r >= 0.7 ? '부분 달성' : '미달' };
  });
  S.goal = mix(goals.filter((g) => g.score != null).map((g) => [g.score, g.w]));
  d.goal = goals.map((g) => [g.name, g.score == null ? '-' : `${g.value} (${g.done})`, g.bench ?? null]);

  // 12) OP.GG 실제 랭크 게임으로 본 '이기는 플레이' (챔피언·포지션 → 유형 → 포지션 순으로 표본이 있는 기준)
  // Riot 상세 기록이면 Riot API 티어별 표본, 아니면 OP.GG 표본. 티어를 알면 그 티어·포지션 기준을 먼저 씀
  const source = sourceOf(match);
  const G = source === 'riot' && RIOT_GUIDE ? RIOT_GUIDE : OPGG_GUIDE;
  const ckey = champKeyOf(p);
  const pm = playerMetrics(p, match, tl);
  const cg = ckey && G.champ?.[`${ckey}|${role}`];
  const tg = tier && RIOT_GUIDE?.tiers?.[tier]?.pos?.[role];
  const usable = (g) => g?.top?.some((k2) => pm[k2] != null);
  const tgv = tg && (source === 'riot' ? tg : { ...tg, top: tg.topBasic || [] }); // OP.GG 기록이면 Riot 전용 지표는 빼고
  // 챔피언 승리 요건: 그 챔피언·포지션 표본에서 승패를 가른 모든 플레이 지표로 세세하게 평가
  const req = champRequirements({ p, pm, role, arch: prof.arch, ckey, source, tier, mf: tl?.rp?.maxFirst ?? null });
  let dataGoals = null;
  // 챔피언별 주요 목적 (데이터): 있으면 유형 기본 목적 대신 씀
  const cgoal = champGoals({ ckey, role, arch: prof.arch, ranks: req?.ranks });
  if (cgoal) {
    goals = cgoal.goals.map((g) => ({ key: g.t, name: g.name, aim: g.aim, w: g.w, share: g.share, score: g.score, rank: g.rank, imp: g.imp, rel: g.rel, champ: g.champ, n: g.n,
      value: `같은 챔피언 ${p.win === true ? '이긴' : p.win === false ? '진' : ''} 판 중 ${g.rank >= 0.5 ? `상위 ${Math.max(1, Math.round((1 - g.rank) * 100))}%` : `하위 ${Math.max(1, Math.round(g.rank * 100))}%`}`,
      bench: `승률 영향 +${Math.round(g.imp * 100)}%p${Math.abs(g.rel - 1) >= 0.15 ? ` (포지션 평균의 ${g.rel.toFixed(1)}배)` : ''}`, done: g.done,
      parts: g.keys.map((k) => `${METRICS[k].name} ${fmtMetric(k, pm[k])}`) }));
    S.goal = cgoal.score;
    d.goal = goals.map((g) => [g.name, `${g.value} (${g.done})`, g.bench]);
  }
  if (req?.items?.length) {
    S.champ = req.score;
    dataGoals = req;
  } else if (usable(tgv)) {
    // 챔피언 표본이 전혀 없으면 티어·포지션 기준의 핵심 지표만
    const r2 = champRequirements({ p, pm, role, arch: prof.arch, ckey: null, source, tier });
    if (r2) { S.champ = r2.score; dataGoals = r2; }
  }
  // 플레이 기반 예상 승률 (포지션별 로지스틱 모델 + 챔피언 승률)
  const tierModel = source === 'riot' && tier && RIOT_GUIDE?.tiers?.[tier]?.pos?.[role]?.model;
  const model = tierModel || G.pos?.[role]?.model;
  const modelSrc = tierModel ? `Riot API ${TIER_KO[tier]} 랭크` : G === RIOT_GUIDE ? 'Riot API 랭크' : 'OP.GG 랭크';
  let modelP = null;
  if (model) {
    let z = model.b, used = 0;
    model.feats.forEach((f, j) => { const v = pm[f]; if (v != null) { z += model.w[j] * (v - model.mean[f]) / (model.sd[f] || 1); used++; } });
    const cw = prof.winRate;
    if (cw) z += Math.log(cw / (1 - cw));
    if (used >= 4) modelP = sig(z);
  }
  // 추천 빌드 일치
  const build = ckey && OPGG_GUIDE.champ?.[`${ckey}|${role}`]?.build;
  if (build?.core?.ids?.length && knowsItems) {
    const mine = new Set([p.item0, p.item1, p.item2, p.item3, p.item4, p.item5].filter(Boolean));
    const hit = build.core.ids.filter((id) => mine.has(id)).length;
    const frac = hit / build.core.ids.length;
    S.item = mix([[S.item, 0.7], [curve(ratio(frac, 0.67)), 0.3]]);
    d.item.push(['OP.GG 추천 핵심템 일치', `${hit}/${build.core.ids.length}`, (build.core.names || []).join(', ')]);
  }

  // KDA가 낮아도 팀을 위한 플레이·주요 목적이 높으면 상쇄 (탱커·이니시는 데스도 일부 상쇄)
  const support = mix([[S.team, 0.6], [S.goal, 0.4]]);
  const offset = { combat: 0, survival: 0, support };
  if (support != null && support >= 0.62) {
    const strength = clamp((support - 0.55) / 0.25, 0, 1);
    if (S.combat != null && support > S.combat) { offset.combat = (support - S.combat) * 0.85 * strength; S.combat += offset.combat; }
    if (['TANK', 'ENGAGE', 'FIGHTER'].includes(prof.arch) && S.survival != null && support > S.survival) { offset.survival = (support - S.survival) * 0.6 * strength; S.survival += offset.survival; }
  }

  return { role, min, S, d, kda, kp, dmgShare, prof, arch: prof.arch, goals, goalData: cgoal, offset, dataGoals, modelP, modelSrc, build, pm, tier, source, B };
}

const pct = (x) => `${(num(x) * 100).toFixed(1)}%`;

// ───────────── 트롤·비매너 신호 ─────────────
function detectFlags(p, match, ev, tl) {
  const info = match.info;
  const f = [];
  const add = (level, text) => f.push({ level, text, penalty: level === 'severe' ? 18 : 6 });
  const min = ev.min;
  const dur = num(info.gameDuration);
  if (dur && num(p.timePlayed) && p.timePlayed / dur < 0.85) add('severe', `게임 시간의 ${Math.round((1 - p.timePlayed / dur) * 100)}% 동안 접속하지 않음 (탈주)`);
  if (tl) {
    if (tl.idle >= 3) add('severe', `${tl.idle}분 동안 움직임·경험치·CS 변화 없음 (잠수)`);
    else if (tl.idle === 2) add('warn', '2분 동안 움직임 없음');
    if (tl.soldLate >= 4) add('severe', `10분 이후 아이템 ${tl.soldLate}회 판매 (아이템 처분 의심)`);
    if (tl.noResistDeaths >= 7) add('severe', `피해를 한 번도 주지 못한 데스 ${tl.noResistDeaths}회 (고의 죽음 의심)`);
    else if (tl.noResistDeaths >= 4) add('warn', `저항 없는 데스 ${tl.noResistDeaths}회`);
    if (tl.deathBurst >= 5) add('warn', `8분 안에 ${tl.deathBurst}번 사망`);
  }
  const d = num(p.deaths), ka = num(p.kills) + num(p.assists);
  const lowShare = ev.dmgShare != null ? ev.dmgShare < 0.12 : has(p, 'totalDamageDealtToChampions') && p.totalDamageDealtToChampions / min < 250;
  if (d >= 10 && d / (ka + 1) >= 2.5 && lowShare && !((ev.S.team ?? 0) >= 0.6)) add('severe', `${d}데스에 비해 기여가 거의 없음 (고의 트롤 의심)`);
  else if (d / min > 0.45 && d >= 8) add('warn', `분당 ${(d / min).toFixed(2)}회 사망 (과도한 데스)`);
  if (min > 15 && ev.role !== 'UTILITY' && has(p, 'totalDamageDealtToChampions') && p.totalDamageDealtToChampions / min < 120) add('warn', '챔피언에게 준 피해가 극히 적음');
  if (min > 15 && has(p, 'goldSpent') && p.goldSpent / Math.max(1, num(p.goldEarned)) < 0.5) add('severe', '번 골드의 절반 이상을 쓰지 않음');
  if (min > 20 && has(p, 'visionScore') && p.visionScore < 3 && info.mapId === 11) add('warn', '시야 점수 3 미만');
  if (has(p, 'totalTimeSpentDead') && p.totalTimeSpentDead / Math.max(60, dur) > 0.35) add('warn', '게임의 35% 이상을 죽어 있음');
  return f;
}

// ───────────── 비슷한 플레이 승률 대조 (kNN) ─────────────
const FEAT = ['combat', 'team', 'goal', 'vision', 'useful', 'obj', 'cs', 'gold', 'item', 'spell', 'survival'];
function similarWinRate(sample, pool, w) {
  const others = pool.filter((s) => s.matchId !== sample.matchId); // 같은 판 선수는 결과를 공유하므로 제외
  // 같은 챔피언 기록이 충분하면 그것끼리, 아니면 같은 포지션끼리 비교
  const sameChamp = sample.ckey ? others.filter((s) => s.ckey === sample.ckey) : [];
  const sameRole = others.filter((s) => s.role === sample.role);
  const cand = sameChamp.length >= 15 ? sameChamp : sameRole.length >= 15 ? sameRole : others;
  const feats = FEAT.filter((k) => sample.S[k] != null);
  // 사전 확률: 다른 요소들의 가중 평균으로 만든 로지스틱 모델
  let ws = 0, wt = 0;
  for (const k of feats) { ws += sample.S[k] * w[k]; wt += w[k]; }
  const wr = sample.winRate ?? 0.5; // OP.GG 챔피언·포지션 승률로 사전 확률 보정
  const prior = sample.modelP ?? (wt ? sig(9 * (ws / wt - 0.58) + 4 * (wr - 0.5)) : 0.5);
  if (!cand.length || !wt) return { p: prior, n: 0, knn: null, prior };
  const dist = cand.map((s) => {
    let d2 = 0, used = 0;
    for (const k of feats) if (s.S[k] != null) { d2 += w[k] * (s.S[k] - sample.S[k]) ** 2; used += w[k]; }
    return { s, d: used ? Math.sqrt((10 * d2) / used) : 9 };
  }).sort((a, b) => a.d - b.d);
  const k = Math.min(25, dist.length);
  const near = dist.slice(0, k);
  let num_ = 0, den = 0;
  for (const { s, d } of near) { const wgt = 1 / (d + 0.05); num_ += wgt * (s.win ? 1 : 0); den += wgt; }
  const knn = num_ / den;
  const meanD = near.reduce((a, x) => a + x.d, 0) / k;
  const m = 12 * (1 + meanD / 0.25); // 표본이 적거나 비슷한 기록이 멀수록 사전 확률 쪽으로
  const p = (k * knn + m * prior) / (k + m);
  return { p, n: k, knn, prior };
}

// ───────────── 전체 실행 ─────────────
// entries: [{ match, timeline? }] → 모든 참가자 평가 결과
// OP.GG 데이터엔 시야 점수가 없어 와드 설치 수로 대신함 → 캐리 포지션에 불리하므로 비중을 줄임
function visionAdjusted(w, p, role) {
  if (has(p, 'visionScore') || role === 'UTILITY' || role === 'JUNGLE') return w;
  const o = { ...w, vision: w.vision * 0.35, useful: w.useful * 0.6 };
  const sum = Object.values(o).reduce((a, b) => a + b, 0);
  for (const k in o) o[k] = (o[k] * 100) / sum;
  return o;
}

// 원점수(요소 합계+가산점) → 같은 포지션 표본에서의 백분위 → 단계 비율에 맞춘 점수
// 이긴 판·진 판 각각에서 상위 3% ≥ 90(최고), 다음 10% ≥ 80(높음), 22% ≥ 68(준수), 35% ≥ 52(보통), 22% ≥ 40(경계)
export const CALIB_TARGET = { p: [0, 0.02, 0.08, 0.30, 0.65, 0.87, 0.97, 0.995, 1], s: [10, 28, 40, 52, 68, 80, 90, 96, 100] };
const lerpTable = (x, xs, ys) => {
  if (x <= xs[0]) return ys[0];
  if (x >= xs[xs.length - 1]) return ys[ys.length - 1];
  let i = 1; while (xs[i] < x) i++;
  const t = xs[i] === xs[i - 1] ? 1 : (x - xs[i - 1]) / (xs[i] - xs[i - 1]);
  return ys[i - 1] + (ys[i] - ys[i - 1]) * t;
};
const pctIn = (raw, q) => (raw < q[0] ? 0 : raw > q[q.length - 1] ? 1 : lerpTable(raw, q, q.map((_, i) => i / (q.length - 1))));
// win을 주면 같은 결과(이긴 판끼리 / 진 판끼리) 안의 백분위 70% + 승패 섞은 백분위 30%
// → 이겨서 좋아 보이는 효과는 대부분 빼되, 이긴 판이 조금은 유리하게 남김
export const SAME_RESULT_WEIGHT = 0.7;
export function calibrate(raw, role, win, source = 'opgg', tier = null) {
  // Riot API로 모은 티어별 보정표(출처별) → 없으면 OP.GG 보정표
  const R = RIOT_CALIB?.[source];
  const ok = (t) => t && (t.pos?.[role] || t.all?.[0] != null);
  const C = [tier && R?.[tier], R?.ALL].find(ok) || SCORE_CALIB;
  const qAll = C?.pos?.[role] || C?.all;
  if (!qAll) return { score: clamp(raw, 0, 100), pct: null, pctAll: null, same: null };
  const qSame = win == null ? null : C.pos?.[`${role}|${win ? 'W' : 'L'}`];
  const pctAll = pctIn(raw, qAll);
  const pctSame = qSame ? pctIn(raw, qSame) : null;
  const w = qSame ? SAME_RESULT_WEIGHT : 0;
  const pct = w * (pctSame ?? 0) + (1 - w) * pctAll;
  let score = lerpTable(pct, CALIB_TARGET.p, CALIB_TARGET.s);
  const floor = qSame ? Math.max(qSame[0], qAll[0]) : qAll[0];
  if (raw < floor) score = Math.min(score, Math.max(0, 10 - (floor - raw)));
  const basis = C === SCORE_CALIB ? 'OP.GG 상위권 랭크' : `${tier && C === R?.[tier] ? TIER_KO[tier] : '전체 티어'} 랭크`;
  return { score, pct, pctAll, pctSame, same: qSame ? (win ? '이긴 판' : '진 판') : null, basis };
}

// ───────────── 상황 판단: 한타·큰 오브젝트 순간의 선택 ─────────────
// 같은 상황(오브젝트 종류·우리/상대 진영·골드 상황·나를 뺀 수적 차이·챔피언 성향)에서 각 선택을 한 수많은 판의
// '그 뒤 약 2분 동안 팀이 얻은 것' 평균(DECISIONS)으로, 이 선택이 다른 선택보다 나았는지 판정합니다.
// 표본이 적은 세부 상황은 더 넓은 상황 평균으로 당기고, 챔피언별 보정값을 더합니다.
export function decisionEst(d, choice, ckey) {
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
  const c = ckey && X.champ?.[ckey]?.[choice];
  const adj = c ? (c[1] * c[0]) / (c[0] + 300) : 0;
  // 표준오차: 결과 편차 / √(가장 세부 상황 표본 + 넓은 상황에서 빌린 몫)
  const se = SWING_SD[d.kind] / Math.sqrt(n + X.K);
  return { e: e + adj, n, adj, se };
}
const SWING_SD = { BIG: 3800, DRAG: 2200, FIGHT: 2500, WIPE: 3200, WIPEOBJ: 4000 };
// 두 선택의 차이가 표본 오차보다 확실히 큰가 (1.5 표준오차 이상, 최소 150골드)
const clearDiff = (a, b) => Math.abs(a.e - b.e) >= Math.max(150, 1.5 * Math.hypot(a.se, b.se));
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
  return { tone, text, wr: me[1], base };
}
const sgn = (v) => `${v >= 0 ? '+' : ''}${Math.round(v).toLocaleString()}`;
function judgeDecisions(R, ev, p) {
  const X = R?.P?.[p.participantId];
  if (!X || !DECISIONS) return null;
  const ck = champKeyOf(p), ko = CH[ck]?.ko || p.championName;
  const list = [];
  for (const d of X.decisions || []) {
    const mine = decisionEst(d, d.choice, ck);
    if (!mine) continue;
    const alts = altsOf(d).map((c) => ({ c, ...decisionEst(d, c, ck) })).filter((a) => a.e != null);
    if (!alts.length) continue;
    const best = alts.sort((a, b) => b.e - a.e)[0];
    const diff = mine.e - best.e;
    const sure = clearDiff(mine, best);
    let tone = sure && diff > 0 ? 'good' : sure && diff < 0 ? 'bad' : 'info';
    const wipe = d.kind.startsWith('WIPE');
    // 오브젝트는 누군가 쳐야 함 — 오브젝트를 챙긴 사람은 감점하지 않음(처치에 필요 없는 인원이 라인을 미는 것이 데이터상 이득)
    const objTaker = d.kind === 'WIPEOBJ' && d.choice === 'obj';
    if (objTaker && tone === 'bad') tone = 'info';
    const what = wipe ? `상대 ${d.deadN}명 사망(부활까지 약 ${d.respawnIn}초)${d.obj ? ` · 그 사이 우리 팀 ${OBJ_KO[d.obj] || '오브젝트'} 획득` : ''}` : d.kind === 'FIGHT' ? `한타(${d.fight ? `우리 ${d.fight.us}킬 · 상대 ${d.fight.them}킬` : ''})` : `${OBJ_KO[d.obj] || '오브젝트'} 싸움`;
    const where = wipe ? `${CHOICE_KO[d.choice]}${d.choice === 'push' ? '' : ` (${d.area})`}` : d.choice === 'present' ? '합류함' : `${d.area}에 있었음(${d.dist.toLocaleString()} 떨어짐)${d.choice === 'side2' ? ` · 상대 ${d.enemiesOnMe}명을 사이드에 묶음` : d.enemiesOnMe ? ` · 상대 ${d.enemiesOnMe}명과 대치` : ''}`;
    // 전문가 원칙: 데이터가 같은 방향일 때만 붙임
    const tip = [];
    const est = (c) => decisionEst(d, c, ck)?.e;
    if (d.kind === 'BIG' && d.gs === 'behind' && est('present') > (est('side') ?? -1e9) + 300) tip.push('뒤처질 때 바론·장로 같은 큰 오브젝트는 합류해서 막는 게 우선');
    if (d.choice === 'side2' && diff > 0) tip.push('사이드에서 둘 이상을 끌면 나머지 4명이 수적 우위를 가짐');
    if (d.adv <= -2 && d.choice === 'present' && diff < 0) tip.push('나 없이 2명 이상 열세인 싸움은 합류해도 뒤집기 어려움 — 반대편 포탑·오브젝트로 교환');
    if (d.gs === 'ahead' && d.choice === 'side' && diff > -100) tip.push('앞설 때 사이드 압박은 합류만큼 가치 있음');
    if (d.choice === 'other' && diff < 0 && !wipe) tip.push('한타·오브젝트 순간의 정글 파밍은 대체로 손해');
    if (wipe && !objTaker && best.c === 'push' && d.choice !== 'push' && diff < 0) tip.push('상대가 죽어 있는 시간은 포탑을 밀 때(파워 플레이) — 상대가 부활하기 시작하면 빠질 것');
    if (wipe && d.choice === 'push' && diff >= 0) tip.push('상대가 죽어 있는 동안 포탑을 민 좋은 운영');
    if (objTaker && best.c === 'push' && diff < 0) tip.push('오브젝트를 친 건 필요한 역할 — 다만 처치에 꼭 필요하지 않은 인원은 그 사이 라인·포탑을 미는 편이 더 이득');
    if (wipe && d.choice === 'base' && diff < 0) tip.push('상대 부활 전에 귀환하면 이득을 덜 챙김');
    const text = `[선택] ${what} · ${GS_KO[d.gs]}${wipe ? '' : ` · 나 빼고 ${d.alliesNear}대${d.enemiesNear}`} — ${where}. 같은 상황 데이터(팀이 2분간 얻은 골드): ${CHOICE_KO[d.choice]} ${sgn(mine.e)} / ${alts.map((a) => `${CHOICE_KO[a.c]} ${sgn(a.e)}`).join(' / ')} → ${tone === 'good' ? `좋은 선택(+${Math.round(diff)})` : tone === 'bad' ? `${iga(CHOICE_KO[best.c])} 나았음(${Math.round(diff)})` : `비슷한 선택(차이 ${sgn(diff)}, 표본 오차 안)`}${mine.adj && Math.abs(mine.adj) >= 60 ? ` · ${ko} 보정 ${sgn(mine.adj)}` : ''}${tip.length ? ` · ${tip.join(' · ')}` : ''}`;
    list.push({ ...d, mine: mine.e, best: best.c, bestE: best.e, diff, tone, text });
  }
  // 한타 첫 데스 판정 (이니시 후 아군이 따라왔나 / 아군 합류 전에 먼저 죽었나)
  for (const f of X.findings.filter((x) => x.kind === 'firstDeath' && x.first && !x.judged)) {
    const j = firstDeathJudge(f.first, ev.arch);
    f.judged = true;
    if (!j) continue;
    f.tone = j.tone;
    f.text = `${f.text} → ${j.text}`;
    list.push({ kind: 'FIRST', t: f.t, choice: 'first', diff: (j.wr - j.base) * 3000, tone: j.tone, text: f.text, noFinding: true });
  }
  // 여러 운영 상황 (데이터 표: DECISIONS.sit)
  const ST = DECISIONS.sit;
  const pct = (x) => `${Math.round(x * 100)}%`;
  const nm = (id) => { const q = R.parts.find((x) => x.participantId === id); return q ? CH[champKeyOf(q)]?.ko || q.championName : '?'; };
  for (const st of (ST && R.situations) || []) {
    if (st.id !== p.participantId || st.judged) continue;
    st.judged = true;
    if (st.sit === 'LANEKILL') {
      const L = ['plate', 'recall', 'stay', 'roam'].map((c) => ({ c, a: ST.lanekillRole[`${st.role}|${c}`] || ST.lanekill[c] })).filter((x) => x.a && x.a[0] >= 50);
      const mine = L.find((x) => x.c === st.choice); if (!mine) continue;
      const best = L.filter((x) => x.c !== st.choice).sort((a, b) => b.a[1] - a.a[1])[0];
      const diff = (mine.a[1] - best.a[1]) * 0.7; // 방패 골드 자체가 섞여 있어 일부만 반영
      const tone = st.choice === 'plate' ? 'good' : 'info';
      const text = `[상황] 맞라인 처치 뒤 — ${LK_KO[st.choice]}. 같은 상황 데이터(3분 뒤 맞라인 골드 차이 변화): ${L.map((x) => `${LK_KO[x.c]} ${sgn(x.a[1])}`).join(' / ')}${st.choice === 'plate' ? ' · 킬 뒤 웨이브를 밀고 방패를 챙긴 정석 운영' : ' · 킬을 내면 상대가 없는 동안 웨이브를 밀어 넣고 방패를 챙긴 뒤 귀환하는 게 정석(웨이브 상황에 따라 바로 귀환이 맞을 때도 있음)'}`;
      list.push({ kind: 'LANEKILL', t: st.t, choice: st.choice, diff, tone, text, lab: '맞라인 킬 뒤', cl: LK_KO[st.choice] });
    } else if (st.sit === 'CONCEDE') {
      const C = ['trade', 'contest', 'other', 'base'].map((c) => ({ c, a: ST.concede[`${st.obj}|${c}`]?.[0] >= 100 ? ST.concede[`${st.obj}|${c}`] : ST.concede[`ALL|${c}`] })).filter((x) => x.a);
      const mine = C.find((x) => x.c === st.choice); if (!mine) continue;
      const best = C.filter((x) => x.c !== st.choice).sort((a, b) => b.a[1] - a.a[1])[0];
      const diff = mine.a[1] - best.a[1];
      // 라인전(14분 전)엔 자기 라인을 지키는 게 기본이고 공허 유충은 차이가 작아, 이때는 '손해'로 단정하지 않음
      const tone = diff >= 250 ? 'good' : diff <= -250 && !st.early && st.obj !== 'HORDE' ? 'bad' : 'info';
      const ob = OBJ_KO[st.obj] || (st.obj === 'HORDE' ? '공허 유충' : '오브젝트');
      const text = `[상황] 상대가 ${eul(ob)} 거의 싸움 없이 가져감(우리 팀 근처 ${st.nearN}명) — ${CC_KO[st.choice]}. 같은 상황 데이터(팀 2분 이득): ${C.map((x) => `${CC_KO[x.c]} ${sgn(x.a[1])}`).join(' / ')}${tone === 'good' ? ' · 내줄 수밖에 없는 오브젝트는 반대편 포탑·방패로 교환하는 게 원칙' : st.choice === 'contest' ? ' · 수가 모자란 채 혼자 들어가기보다 반대편에서 교환하는 편이 이득' : diff < 0 ? ' · 오브젝트를 못 막을 때는 반대편 포탑·방패를 쳐서 교환' : ''}`;
      list.push({ kind: 'CONCEDE', t: st.t, choice: st.choice, diff, tone, text, lab: `상대 ${ob} 때`, cl: CC_KO[st.choice] });
    } else if (st.sit === 'DIVE') {
      const a0 = ST.lead['dives:0'], a1 = ST.lead['dives:1'], a2 = ST.lead['dives:2'];
      if (a0 && a1) X.findings.push({ t: st.t, tone: 'info', kind: 'sit', text: `[상황] 이기던 싸움에서 상대 포탑 아래·기지까지 쫓다 사망 — 데이터상 이긴 한타 뒤 다이브 데스 1회는 팀 2분 이득 ${sgn(a1[1] - a0[1])}${a2 ? `, 2회 이상은 ${sgn(a2[1] - a0[1])}` : ''} 정도로 큰 손해는 아님. 다만 체력이 낮을 때 포탑 다이브는 피하는 게 원칙` });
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
      if (st.choice === 'recall') list.push({ kind: 'LOWHP', t: st.t, diff: (gR - gS) * 0.5, tone: 'good', lab: '낮은 체력', cl: '귀환', text: `[상황] 라인전 중 ${hp} — 귀환함. 이럴 때 라인에 남으면 90초 안에 ${pct(dS)}가 죽음(귀환 시 ${pct(dR)}) · 2분 뒤 맞라인 골드 차이 남음 ${sgn(gS)} vs 귀환 ${sgn(gR)}` });
      else list.push({ kind: 'LOWHP', t: st.t, diff: (gS - gR) * (st.died ? 1.5 : 0.5), tone: st.died ? 'bad' : 'info', lab: '낮은 체력', cl: st.died ? '남았다가 사망' : '남아서 버팀', text: `[상황] 라인전 중 ${hp}로 라인에 남음${st.died ? ' → 90초 안에 사망' : ''}. 이럴 때 라인에 남으면 ${pct(dS)}가 죽음(귀환 시 ${pct(dR)}) · 2분 뒤 맞라인 골드 차이 남음 ${sgn(gS)} vs 귀환 ${sgn(gR)} · 웨이브를 밀어 두고 귀환하는 게 원칙` });
    } else if (st.sit === 'HOARD' && st.choice === 'hold') {
      const ph = st.t < 14 * 60000 ? 'early' : 'mid', a = ST.hoardDied[`${ph}|hold`], b = ST.hoardDied[`${ph}|recall`];
      if (a && b) X.findings.push({ t: st.t, tone: st.died ? 'bad' : 'info', kind: 'sit', text: `[상황] 골드 ${st.gold.toLocaleString()}을 들고 귀환을 미룸${st.died ? ' → 2분 안에 사망' : ''} — 이럴 때 2분 안 사망 ${pct(a[1])} (1분 안에 귀환하면 ${pct(b[1])}) · 아이템을 살 골드가 모이면 웨이브를 밀고 귀환하는 게 원칙` });
    } else if (st.sit === 'OPPGONE') {
      const T2 = ST.oppgone; if (!T2.plate || !T2.stay) continue;
      const mine = T2[st.choice]?.[1], best = T2.plate[1];
      list.push({ kind: 'OPPGONE', t: st.t, diff: st.choice === 'plate' ? (best - T2.stay[1]) * 0.6 : (mine - best) * 0.3, tone: st.choice === 'plate' ? 'good' : 'info', lab: '맞라인 상대가 라인 비움', cl: { plate: '방패·포탑 침', follow: '따라감', stay: '라인에 있음' }[st.choice],
        text: `[상황] 맞라인 상대가 라인을 비움(로밍 등) — ${{ plate: '그 사이 방패·포탑을 침', follow: '따라감', stay: '라인에 남아 있었음' }[st.choice]}. 같은 상황 데이터(팀 2분 이득): 방패·포탑 ${sgn(T2.plate[1])} / 라인에 있음 ${sgn(T2.stay[1])}${T2.follow ? ` / 따라감 ${sgn(T2.follow[1])}` : ''} · 상대가 로밍 가면 핑을 찍고 그 사이 포탑을 치는 게 원칙` });
    } else if (st.sit === 'SUPROAM' && st.choice === 'lots') {
      const a = ST.suproamAdc.lots, b = ST.suproamAdc.stay, w = ST.suproamWin.lots;
      if (a && b) X.findings.push({ t: st.t, tone: 'info', kind: 'sit', text: `[상황] 4~12분 중 4분 이상 바텀을 떠나 있음 — 이렇게 많이 로밍한 서포터 판은 14분 원딜 골드 차이 ${sgn(a[1])} (바텀에 있던 판 ${sgn(b[1])}), 승률 ${pct(w[1])} · 로밍은 웨이브를 밀어 둔 뒤 짧게` });
    } else if (st.sit === 'SOUL') {
      const tk2 = ST.soulTook, wn = ST.soulWin; if (!tk2.present || !tk2.away) continue;
      const pres = st.choice === 'present';
      list.push({ kind: 'SOUL', t: st.t, diff: (wn.present[1] - wn.away[1]) * 3000 * (pres ? 1 : -1), tone: pres ? 'good' : 'bad', lab: '상대 영혼 용 직전', cl: pres ? '막으러 감' : '안 감',
        text: `[상황] 상대가 용 3개(영혼 직전)인 상태의 용 — ${pres ? '막으러 감' : '근처에 없었음'}. 데이터: 막으러 간 사람이 있던 경우 우리 팀이 용을 가져간 비율 ${pct(tk2.present[1])}·승률 ${pct(wn.present[1])} / 안 간 경우 ${pct(tk2.away[1])}·${pct(wn.away[1])} · 영혼은 그냥 내주면 안 되는 오브젝트` });
    } else if (st.sit === 'OBJWARD' && !st.deadMost) {
      const a = ST.objward[`${st.obj}|${st.role}|warded`], b = ST.objward[`${st.obj}|${st.role}|none`];
      if (!a || !b) continue;
      const ob = OBJ_KO[st.obj], sup = st.role === 'UTILITY', w = st.choice === 'warded';
      list.push({ kind: 'OBJWARD', t: st.t - 60000, diff: (a[1] - b[1]) * 3000 * (w ? 1 : -1) * (sup ? 1 : 0.5), tone: a[1] - b[1] < 0.03 ? 'info' : w ? 'good' : sup ? 'bad' : 'info', lab: `${ob} 전 시야`, cl: w ? '와드 설치' : '설치 안 함',
        text: `[상황] ${ob} 2분 전부터 와드를 ${w ? '설치함' : '하나도 안 설치함'} — ${sup ? '서포터가' : '정글이'} 미리 와드를 깐 경우 우리 팀이 ${eul(ob)} 가져간 비율 ${pct(a[1])}, 안 깐 경우 ${pct(b[1])} · 오브젝트 1분 전부터 시야를 먼저 잡는 게 원칙` });
    }
  }
  for (const st of (ST && R.situations) || []) {
    if (st.sit !== 'OUTNUM' || st.n > -1 || st.starter !== 'died' || st.firstV !== p.participantId || st.judged2) continue;
    st.judged2 = true;
    const a = ST.outnum[`${Math.max(-2, st.n)}|died`], b = ST.outnum['0|died'], c = ST.outnum[`${Math.max(-2, st.n)}|killed`];
    if (a && b && c) X.findings.push({ t: st.t, tone: 'info', kind: 'sit', text: `[상황] 아군이 ${-st.n}명 적은 상태에서 열린 한타에서 먼저 사망 — 이런 한타 승률 ${pct(a[1])} (같은 수에서 먼저 죽으면 ${pct(b[1])}, 수가 적어도 먼저 잡으면 ${pct(c[1])}) · 수적 열세일 땐 먼저 잡히지 않게 물러나 아군 부활을 기다리는 게 원칙` });
  }
  if (!list.length) { X.findings.sort((a, b) => a.t - b.t); return null; }
  // 같은 순간의 단순 '불참/오브젝트 놓침' 기록은 선택 판정으로 바꿈
  X.findings = X.findings.filter((f) => !((f.kind === 'skipFight' || f.kind === 'objMiss' || f.kind === 'sideTrade') && list.some((d) => !d.noFinding && ['BIG', 'DRAG', 'FIGHT', 'WIPE', 'WIPEOBJ', 'CONCEDE'].includes(d.kind) && Math.abs(d.t - f.t) < 75000)));
  for (const d of list) if (!d.noFinding) X.findings.push({ t: d.t, tone: d.tone, kind: 'decision', text: d.text });
  X.findings.sort((a, b) => a.t - b.t);
  const W = { BIG: 2, DRAG: 1.3, FIGHT: 1, WIPE: 1.3, WIPEOBJ: 1.5, FIRST: 1.2, LANEKILL: 0.6, CONCEDE: 1, LOWHP: 0.8, OPPGONE: 0.5, SOUL: 1.3, OBJWARD: 0.6 };
  let s = 0, w = 0;
  for (const d of list) { s += clamp(0.5 + d.diff / 1200, 0, 1) * W[d.kind]; w += W[d.kind]; }
  const q = s / w;
  return { list, q, score: list.length >= 2 ? clamp(0.6 + (q - 0.5) * 1.4, 0.05, 1) : null,
    good: list.filter((d) => d.tone === 'good').length, bad: list.filter((d) => d.tone === 'bad').length };
}

export function scoreAll(entries) {
  const rows = [];
  for (const { match, timeline } of entries) {
    const info = match?.info;
    if (!info?.participants) continue;
    const remake = num(info.gameDuration) < 300 || info.participants.some((p) => p.gameEndedInEarlySurrender);
    const tla = timeline ? analyzeTimeline(timeline, match) : null;
    for (const p of info.participants) {
      const ev = evaluate(p, match, tla?.[p.participantId]);
      const dec = judgeDecisions(tla?.replay, ev, p);
      if (dec) { ev.decision = dec; ev.S.decision = dec.score; ev.d.decision = dec.list.map((x) => x.lab ? [`${mmssE(x.t)} ${x.lab}`, `${x.cl} (${x.tone === 'good' ? '좋음' : x.tone === 'bad' ? '손해' : '보통'})`, `차이 ${sgn(x.diff)}`] : [`${mmssE(x.t)} ${x.kind === 'FIRST' ? '한타 첫 데스' : x.kind.startsWith('WIPE') ? '상대 다수 사망' : x.kind === 'FIGHT' ? '한타' : OBJ_KO[x.obj] || '오브젝트'}`, x.kind === 'FIRST' ? (x.tone === 'good' ? '이니시 후 아군 합류' : x.tone === 'bad' ? '아군 합류 전 사망' : '보통') : `${CHOICE_KO[x.choice]} (${x.tone === 'good' ? '좋음' : x.tone === 'bad' ? `${iga(CHOICE_KO[x.best])} 나았음` : '비슷'})`, x.kind === 'FIRST' ? `승률 차이 ${sgn(x.diff / 30)}%p` : `차이 ${sgn(x.diff)}`]); }
      rows.push({
        matchId: match.metadata?.matchId || String(info.gameId || Math.random()),
        match, p, ev, remake, tl: tla?.[p.participantId] || null, replay: tla?.replay || null,
        role: ev.role, S: ev.S, win: !!p.win,
        w: visionAdjusted(weightsFor(ev.role, info, ev.arch, champKeyOf(p)), p, ev.role),
      });
    }
  }
  const pool = rows.filter((r) => !r.remake && !r.p._manual).map((r) => ({ matchId: r.matchId, role: r.role, ckey: champKeyOf(r.p), S: r.S, win: r.win }));
  for (const r of rows) {
    const sim = similarWinRate({ ...r, ckey: champKeyOf(r.p), winRate: r.ev.prof.winRate, modelP: r.ev.modelP }, pool, r.w);
    r.S.similar = sim.p;
    r.sim = sim;
    r.flags = detectFlags(r.p, r.match, r.ev, r.tl);
    // 데이터가 없는 요소는 빼고 나머지 비중을 100으로 다시 맞춤
    const present = COMPONENTS.filter((c) => r.S[c.key] != null);
    const wsum = present.reduce((s, c) => s + r.w[c.key], 0);
    r.wEff = {};
    for (const c of COMPONENTS) r.wEff[c.key] = r.S[c.key] != null ? (r.w[c.key] * 100) / wsum : 0;
    r.missing = COMPONENTS.filter((c) => r.S[c.key] == null).map((c) => c.name);
    let base = 0;
    for (const c of present) base += r.S[c.key] * r.wEff[c.key];
    const penalty = Math.min(45, r.flags.reduce((s, x) => s + x.penalty, 0));
    r.base = base;
    // 가장 잘한 요소 3개가 0.70을 넘은 만큼 가산점 (최대 9점): 평균에 묻히는 '튀는 활약'을 살림
    const best = present.map((c) => [c, r.S[c.key]]).sort((a, b) => b[1] - a[1]).slice(0, 3);
    r.bonus = r1(best.reduce((s, [, v]) => s + Math.max(0, v - 0.7) * 10, 0));
    r.bonusFrom = best.filter(([, v]) => v > 0.7).map(([c]) => c.name);
    r.raw = base + r.bonus;
    const cal = calibrate(r.raw, r.role, r.remake ? null : r.win, r.ev.source, r.ev.tier);
    r.basis = cal.basis;
    r.pctile = cal.pct; // 같은 포지션·같은 결과 OP.GG 랭크 표본 중 백분위 (0~1, 높을수록 잘함)
    r.pctileAll = cal.pctAll; // 승패 구분 없이
    r.pctileSame = cal.pctSame; // 같은 결과끼리
    r.pctSame = cal.same;
    r.calScore = cal.score;
    r.penalty = penalty;
    r.score = r1(clamp(cal.score - penalty, 0, 100));
    let tier = tierOf(r.score);
    r.tierNote = '';
    const severe = r.flags.some((x) => x.level === 'severe');
    if (tier.name === '징계 필요' && !severe) { tier = TIERS.find((t) => t.name === '트롤'); r.tierNote = '심각한 비매너 근거가 없어 한 단계 완화'; }
    if (['트롤 의심', '트롤'].includes(tier.name) && !r.flags.length) { tier = TIERS.find((t) => t.name === '경계'); r.tierNote = '점수는 낮지만 트롤 신호(잠수·탈주·고의 데스 등)가 없어 경계로 표시'; }
    if (r.remake) r.tierNote = '다시하기/조기 항복 경기라 평가에서 제외 권장';
    r.tier = tier;
  }
  return rows;
}

// 직접 입력값 → match-v5 모양의 객체
export function manualMatch(v) {
  const min = Math.max(5, num(v.minutes));
  const p = {
    participantId: 1, teamId: 100, _manual: true,
    riotIdGameName: v.name || '직접 입력', riotIdTagline: '', championName: v.champion || '챔피언', _arch: v.arch || undefined,
    teamPosition: v.role, win: !!v.win, timePlayed: min * 60,
    kills: num(v.kills), deaths: num(v.deaths), assists: num(v.assists),
    totalMinionsKilled: num(v.cs), neutralMinionsKilled: 0, goldEarned: num(v.gold), goldSpent: num(v.goldSpent ?? v.gold),
    visionScore: num(v.vision), wardsPlaced: num(v.wardsPlaced), wardsKilled: num(v.wardsKilled),
    detectorWardsPlaced: num(v.controlWards), visionWardsBoughtInGame: num(v.controlWards),
    totalDamageDealtToChampions: num(v.damage), totalDamageTaken: num(v.taken),
    damageDealtToObjectives: num(v.objDamage), turretTakedowns: num(v.turrets),
    totalHealsOnTeammates: num(v.heal), totalDamageShieldedOnTeammates: 0, timeCCingOthers: num(v.cc),
    totalTimeSpentDead: num(v.deaths) * (10 + min * 0.6),
    summoner1Id: 4, summoner1Casts: num(v.flash), summoner2Id: num(v.spell2Id) || 14, summoner2Casts: num(v.spell2),
    item0: 1, item1: 0, item2: 0, item3: 0, item4: 0, item5: 0,
    challenges: { dragonTakedowns: num(v.dragons), baronTakedowns: num(v.barons), riftHeraldTakedowns: 0 },
    _teamKills: Math.max(1, num(v.teamKills)), _teamDamage: Math.max(1, num(v.teamDamage) || num(v.damage) * 5),
    _teamTaken: Math.max(1, num(v.teamTaken) || num(v.taken) * 5),
  };
  for (let i = 0; i < Math.min(6, num(v.items)); i++) p['item' + i] = 1000 + i;
  return {
    metadata: { matchId: 'MANUAL_' + Date.now() },
    info: {
      gameDuration: min * 60, mapId: 11, queueId: 420, gameCreation: Date.now(), participants: [p],
      teams: [{ teamId: 100, win: !!v.win, objectives: { dragon: { kills: num(v.teamDragons) }, baron: { kills: num(v.teamBarons) }, tower: { kills: num(v.teamTowers) } } }],
    },
  };
}

// ───────────── 체험용 가상 경기 생성기 ─────────────
export function sampleMatches(n = 24, seed = 7, focus = { name: '협곡의수호자', tag: 'KR1' }) {
  let s = seed;
  const rnd = () => ((s = (s * 1103515245 + 12345) % 2147483648) / 2147483648);
  const gauss = () => Math.sqrt(-2 * Math.log(rnd() + 1e-9)) * Math.cos(2 * Math.PI * rnd());
  const champs = { TOP: ['가렌', '다리우스', '오른', '카밀', '말파이트'], JUNGLE: ['리 신', '바이', '자르반 4세', '그레이브즈', '엘리스'], MIDDLE: ['아리', '아칼리', '오리아나', '빅토르', '요네'], BOTTOM: ['징크스', '카이사', '이즈리얼', '애쉬', '케이틀린'], UTILITY: ['쓰레쉬', '룰루', '레오나', '나미', '노틸러스'] };
  const roles = Object.keys(champs);
  const names = ['바론사냥꾼', '은빛화살', '라인지킴이', '새벽늑대', '정글의별', '미드장인', '와드요정', '포탑철거반', '한타의신', '용사냥꾼', '드래곤둥지', '강가의등불', '불꽃주먹', '고요한검', '푸른부엉이', '탑솔로', '수풀속그림자', '마지막한발', '은신탐지기', '협곡순례자'];
  const out = [];
  for (let g = 0; g < n; g++) {
    const minutes = 22 + rnd() * 16;
    const dur = Math.round(minutes * 60);
    const edge = gauss() * 0.9;
    const blueWin = edge + gauss() * 0.6 > 0;
    const parts = [];
    let id = 1;
    for (const teamId of [100, 200]) {
      const tEdge = teamId === 100 ? edge : -edge;
      for (const role of roles) {
        const isFocus = teamId === 100 && role === 'MIDDLE';
        let skill = 1 + gauss() * 0.22 + tEdge * 0.12 + (isFocus ? 0.12 : 0);
        let troll = !isFocus && rnd() < 0.025;
        if (isFocus && g === 5) troll = true; // 체험용: 한 판은 망한 판
        if (troll) skill = 0.35;
        const B = BENCH[role];
        const j = (x, v = 0.18) => Math.max(0, x * skill * (1 + gauss() * v));
        const k = Math.round(j(role === 'UTILITY' ? 1.5 : 5.5, 0.5)), dth = Math.round(Math.max(0, (troll ? 13 : 5.5 / skill) * (1 + gauss() * 0.35)));
        const a = Math.round(j(role === 'UTILITY' ? 13 : 7, 0.4));
        const gold = Math.round(j(B.gpm) * minutes);
        const sp = [role === 'JUNGLE' ? 11 : role === 'TOP' ? 12 : role === 'UTILITY' ? 14 : 7];
        parts.push({
          participantId: id++, teamId, win: teamId === 100 ? blueWin : !blueWin, teamPosition: role, championName: champs[role][Math.floor(rnd() * 5)],
          riotIdGameName: isFocus ? focus.name : names[Math.floor(rnd() * names.length)], riotIdTagline: isFocus ? focus.tag : 'KR' + (1 + Math.floor(rnd() * 9)),
          puuid: isFocus ? 'SAMPLE-FOCUS' : 'SAMPLE-' + g + '-' + id,
          timePlayed: troll && rnd() < 0.5 ? Math.round(dur * 0.6) : dur,
          kills: k, deaths: dth, assists: a,
          totalMinionsKilled: Math.round(j(role === 'JUNGLE' ? 1 : B.cs) * minutes), neutralMinionsKilled: role === 'JUNGLE' ? Math.round(j(5) * minutes) : 0,
          goldEarned: gold, goldSpent: Math.round(gold * (troll ? 0.4 : 0.88 + rnd() * 0.1)),
          visionScore: Math.round(j(B.vspm) * minutes), wardsPlaced: Math.round(j(B.vspm * 0.5) * minutes), wardsKilled: Math.round(j(B.wardKill) * minutes),
          detectorWardsPlaced: Math.round(j(B.ctrl) * minutes), visionWardsBoughtInGame: Math.round(j(B.ctrl) * minutes),
          totalDamageDealtToChampions: Math.round(j(B.dpm) * minutes), totalDamageTaken: Math.round(j(B.takenShare * 4000) * minutes),
          damageDealtToObjectives: Math.round(j(B.objDpm) * minutes), turretTakedowns: Math.round(j(1.6, 0.6)),
          totalHealsOnTeammates: Math.round(j(B.util * 0.6) * minutes), totalDamageShieldedOnTeammates: Math.round(j(B.util * 0.4) * minutes),
          timeCCingOthers: Math.round(j(B.cc) * minutes), totalTimeSpentDead: Math.round(dth * (12 + minutes * 0.7)),
          summoner1Id: 4, summoner1Casts: Math.round(j(minutes / 9, 0.5)), summoner2Id: sp[0], summoner2Casts: Math.round(j(minutes / (role === 'JUNGLE' ? 2.5 : 6), 0.5)),
          item0: 3001, item1: 3002, item2: minutes > 20 ? 3003 : 0, item3: minutes > 25 ? 3004 : 0, item4: troll ? 0 : 3005, item5: minutes > 32 ? 3006 : 0,
          challenges: {
            dragonTakedowns: Math.round(j(role === 'JUNGLE' ? 2.4 : 1.4, 0.4)), baronTakedowns: rnd() < 0.4 ? 1 : 0, riftHeraldTakedowns: role === 'JUNGLE' ? 1 : 0,
            enemyChampionImmobilizations: Math.round(j(B.imm) * minutes), skillshotsHit: Math.round(j(1.6) * minutes), skillshotsDodged: Math.round(j(0.9) * minutes),
            controlWardTimeCoverageInRiverOrEnemyHalf: Math.min(1, j(0.45)), saveAllyFromDeath: role === 'UTILITY' && rnd() < 0.3 ? 1 : 0,
          },
        });
      }
    }
    for (const p of parts) {
      const team = parts.filter((q) => q.teamId === p.teamId);
      const tk = team.reduce((x, q) => x + q.kills, 0) || 1;
      p.assists = Math.min(p.assists, tk - p.kills);
      p.challenges.killParticipation = (p.kills + p.assists) / tk;
    }
    const tObj = (win) => ({ dragon: { kills: win ? 3 : 1 }, baron: { kills: win ? 1 : 0 }, riftHerald: { kills: 1 }, tower: { kills: win ? 8 : 3 } });
    out.push({
      match: {
        metadata: { matchId: 'KR_SAMPLE_' + (7100000 + g) },
        info: { gameDuration: dur, gameCreation: Date.UTC(2026, 11, 14) - g * 3.6e6 * 7, mapId: 11, queueId: 420, participants: parts,
          teams: [{ teamId: 100, win: blueWin, objectives: tObj(blueWin) }, { teamId: 200, win: !blueWin, objectives: tObj(!blueWin) }] },
      },
    });
  }
  return out;
}
