// 리그 오브 레전드 경기 기록 종합 평가 엔진 (Riot match-v5 / timeline-v5 형식)
// 브라우저(index.html)와 Node(cli.mjs)에서 같이 씁니다.

export const ROLE_KO = { TOP: '탑', JUNGLE: '정글', MIDDLE: '미드', BOTTOM: '원딜', UTILITY: '서포터' };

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

function weightsFor(role, info) {
  const w = {};
  for (const c of COMPONENTS) w[c.key] = c.w;
  Object.assign(w, ROLE_W[role] || {});
  if (info && info.mapId && info.mapId !== 11) { // 협곡이 아닌 맵: 시야·오브젝트 비중 축소
    w.vision *= 0.2; w.useful *= 0.2; w.obj *= 0.4; w.cs *= 0.5;
  }
  const sum = Object.values(w).reduce((a, b) => a + b, 0);
  for (const k in w) w[k] = (w[k] * 100) / sum;
  return w;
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
    if (opp && at[p.participantId] && at[opp.participantId]) out[p.participantId].laneGoldDiff = num(at[p.participantId].totalGold) - num(at[opp.participantId].totalGold);
  }
  for (const id in out) {
    const t = out[id].deathTimes.sort((a, b) => a - b);
    let burst = 0;
    for (let i = 0; i < t.length; i++) { let j = i; while (j < t.length && t[j] - t[i] <= 8 * 60000) j++; burst = Math.max(burst, j - i); }
    out[id].deathBurst = burst;
    out[id].objCount = elite.length;
  }
  return out;
}

// ───────────── 요소별 점수 ─────────────
// 데이터가 없는 지표는 빼고, 요소 전체에 데이터가 없으면 null(가중치에서 제외)을 돌려줍니다.
function evaluate(p, match, tl) {
  const info = match.info;
  const role = roleOf(p);
  const B = BENCH[role];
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

  return { role, min, S, d, kda, kp, dmgShare };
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
  if (d >= 10 && d / (ka + 1) >= 2.5 && lowShare) add('severe', `${d}데스에 비해 기여가 거의 없음 (고의 트롤 의심)`);
  else if (d / min > 0.45 && d >= 8) add('warn', `분당 ${(d / min).toFixed(2)}회 사망 (과도한 데스)`);
  if (min > 15 && ev.role !== 'UTILITY' && has(p, 'totalDamageDealtToChampions') && p.totalDamageDealtToChampions / min < 120) add('warn', '챔피언에게 준 피해가 극히 적음');
  if (min > 15 && has(p, 'goldSpent') && p.goldSpent / Math.max(1, num(p.goldEarned)) < 0.5) add('severe', '번 골드의 절반 이상을 쓰지 않음');
  if (min > 20 && has(p, 'visionScore') && p.visionScore < 3 && info.mapId === 11) add('warn', '시야 점수 3 미만');
  if (has(p, 'totalTimeSpentDead') && p.totalTimeSpentDead / Math.max(60, dur) > 0.35) add('warn', '게임의 35% 이상을 죽어 있음');
  return f;
}

// ───────────── 비슷한 플레이 승률 대조 (kNN) ─────────────
const FEAT = ['combat', 'team', 'vision', 'useful', 'obj', 'cs', 'gold', 'item', 'spell', 'survival'];
function similarWinRate(sample, pool, w) {
  const others = pool.filter((s) => s.matchId !== sample.matchId); // 같은 판 선수는 결과를 공유하므로 제외
  const sameRole = others.filter((s) => s.role === sample.role);
  const cand = sameRole.length >= 15 ? sameRole : others;
  const feats = FEAT.filter((k) => sample.S[k] != null);
  // 사전 확률: 다른 요소들의 가중 평균으로 만든 로지스틱 모델
  let ws = 0, wt = 0;
  for (const k of feats) { ws += sample.S[k] * w[k]; wt += w[k]; }
  const prior = wt ? sig(9 * (ws / wt - 0.58)) : 0.5;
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
export function scoreAll(entries) {
  const rows = [];
  for (const { match, timeline } of entries) {
    const info = match?.info;
    if (!info?.participants) continue;
    const remake = num(info.gameDuration) < 300 || info.participants.some((p) => p.gameEndedInEarlySurrender);
    const tla = timeline ? analyzeTimeline(timeline, match) : null;
    for (const p of info.participants) {
      const ev = evaluate(p, match, tla?.[p.participantId]);
      rows.push({
        matchId: match.metadata?.matchId || String(info.gameId || Math.random()),
        match, p, ev, remake, tl: tla?.[p.participantId] || null,
        role: ev.role, S: ev.S, win: !!p.win,
        w: weightsFor(ev.role, info),
      });
    }
  }
  const pool = rows.filter((r) => !r.remake && !r.p._manual).map((r) => ({ matchId: r.matchId, role: r.role, S: r.S, win: r.win }));
  for (const r of rows) {
    const sim = similarWinRate(r, pool, r.w);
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
    r.penalty = penalty;
    r.score = r1(clamp(base - penalty, 0, 100));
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
    riotIdGameName: v.name || '직접 입력', riotIdTagline: '', championName: v.champion || '챔피언',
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
