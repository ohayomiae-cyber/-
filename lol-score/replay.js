// 경기 다시보기 분석: Riot 타임라인(1분마다 10명 위치·골드·경험치 + 킬·와드·오브젝트·아이템·스킬 이벤트)으로
// 데스 상황, 한타·오브젝트 참여, 로밍, 아이템 타이밍, 스킬 순서 등을 플레이어마다 계산하고, 시각이 붙은 짚을 점을 만듭니다.
// 엔진(점수 지표)과 화면(다시보기)이 같이 씁니다. 옛 형식(collect-riot.mjs) 타임라인이면 아이템·골드 관련 값은 null입니다.
import { ITEMS } from './items.js';

export const MAP = 14870;
const BASE = { 100: { x: 400, y: 400 }, 200: { x: 14400, y: 14400 } };
const dist = (a, b) => (a && b ? Math.hypot(a.x - b.x, a.y - b.y) : Infinity);
const mmss = (t) => `${Math.floor(t / 60000)}:${String(Math.floor((t % 60000) / 1000)).padStart(2, '0')}`;
export { mmss };

// 지도 구역 (대략): 기지 / 라인 / 강 / 정글
export function areaOf(pt, team) {
  if (!pt) return '알 수 없음';
  const { x, y } = pt;
  if (dist(pt, BASE[team]) < 4200) return '우리 기지';
  if (dist(pt, BASE[team === 100 ? 200 : 100]) < 4200) return '상대 기지';
  if ((x < 2600 && y > 4000) || (y > 12300 && x < 10800)) return '탑 라인';
  if ((y < 2600 && x > 4000) || (x > 12300 && y < 10800)) return '바텀 라인';
  if (Math.abs(x - y) < 1700) return '미드';
  if (Math.abs(x + y - MAP) < 1500) return '강가';
  const blueSide = x + y < MAP;
  return (blueSide ? 100 : 200) === team ? '우리 정글' : '상대 정글';
}
const LANE_AREA = { TOP: '탑 라인', MIDDLE: '미드', BOTTOM: '바텀 라인', UTILITY: '바텀 라인' };
const ENEMY_HALF = (pt, team) => pt && (team === 100 ? pt.x + pt.y > MAP + 600 : pt.x + pt.y < MAP - 600);
const MONSTER = { DRAGON: '용', BARON_NASHOR: '바론', RIFTHERALD: '전령', HORDE: '공허 유충', ATAKHAN: '아타칸', ELDER_DRAGON: '장로 용' };

export function analyzeReplay(match, timeline, { nameOf = (p) => p.championName } = {}) {
  const frames = timeline?.info?.frames;
  if (!frames?.length) return null;
  const parts = match.info.participants;
  const byId = Object.fromEntries(parts.map((p) => [p.participantId, p]));
  const teamOf = (id) => byId[id]?.teamId;
  const posAt = (id, t) => {
    const i = Math.floor(t / 60000), a = frames[i]?.participantFrames?.[id]?.position, b = frames[i + 1]?.participantFrames?.[id]?.position;
    if (!a) return b || null;
    if (!b) return a;
    const r = (t - i * 60000) / 60000;
    return { x: a.x + (b.x - a.x) * r, y: a.y + (b.y - a.y) * r };
  };
  const frameAt = (id, t) => frames[Math.max(0, Math.min(frames.length - 1, Math.floor(t / 60000)))]?.participantFrames?.[id];
  const rich = frames.some((f) => (f.events || []).some((e) => e.type === 'ITEM_PURCHASED'));
  const evs = frames.flatMap((f) => f.events || []).sort((a, b) => a.timestamp - b.timestamp);
  const kills = evs.filter((e) => e.type === 'CHAMPION_KILL' && byId[e.victimId]);
  const monsters = evs.filter((e) => e.type === 'ELITE_MONSTER_KILL');
  const end = frames[frames.length - 1].timestamp;
  const P = {};
  for (const p of parts) P[p.participantId] = { deaths: [], findings: [], fights: 0, fightsIn: 0, obj: 0, objIn: 0, roam: 0, solo: 0, isoD: 0, lateIsoD: 0, deathGold: [], half: 0, halfN: 0, side: 0, group: 0, lateN: 0, plates: 0, towers: 0, towersIn: 0, firstCore: null, cores: [], skills: [], ctrlPlaced: 0 };
  const name = (id) => (byId[id] ? nameOf(byId[id]) : '?');
  const find = (id, t, tone, text) => P[id]?.findings.push({ t, tone, text });

  // ── 데스 상황 ──
  for (const e of kills) {
    const v = e.victimId, T = teamOf(v), pt = e.position || posAt(v, e.timestamp);
    const allies = parts.filter((q) => q.teamId === T && q.participantId !== v && dist(posAt(q.participantId, e.timestamp), pt) < 2000).length;
    const enemies = 1 + (e.assistingParticipantIds?.length || 0);
    const area = areaOf(pt, T);
    const fr = frameAt(v, e.timestamp - 1000);
    const gold = fr?.currentGold ?? null;
    const dealt = e.victimDamageDealt ? e.victimDamageDealt.reduce((s, d) => s + (d.physicalDamage || 0) + (d.magicDamage || 0) + (d.trueDamage || 0), 0) : null;
    // 라인전(14분 전) 자기 라인에서 1:1로 죽는 건 '혼자 잡힘'으로 치지 않음
    const ownLane = LANE_AREA[byId[v]?.teamPosition];
    const iso = allies === 0 && !(ownLane && area === ownLane && e.timestamp < 14 * 60000);
    const d = { t: e.timestamp, area, allies, enemies, gold, dealt, iso, by: [e.killerId, ...(e.assistingParticipantIds || [])].filter((x) => byId[x]), pos: pt, bounty: e.shutdownBounty || 0 };
    P[v].deaths.push(d);
    if (gold != null) P[v].deathGold.push(gold);
    if (iso) { P[v].isoD++; if (e.timestamp > 20 * 60000) P[v].lateIsoD++; }
    const who = d.by.map(name).join('·');
    const bits = [`${area}에서 사망`, iso ? '근처 아군 없음' : `근처 아군 ${allies}명`, `상대 ${enemies}명(${who})`];
    if (gold != null && gold >= 1300) bits.push(`골드 ${gold.toLocaleString()} 들고 있었음`);
    if (dealt === 0) bits.push('피해를 못 넣고 죽음');
    if (d.bounty >= 300) bits.push(`현상금 ${d.bounty} 내줌`);
    const bad = iso && (area === '상대 정글' || area === '강가' || e.timestamp > 20 * 60000 || enemies >= 2);
    find(v, e.timestamp, bad || (gold ?? 0) >= 1800 ? 'bad' : 'info', bits.join(' · '));
    // 킬
    if (byId[e.killerId] && !(e.assistingParticipantIds?.length)) { P[e.killerId].solo++; find(e.killerId, e.timestamp, 'good', `${name(v)} 솔로 킬 (${areaOf(pt, teamOf(e.killerId))})`); }
  }
  // ── 로밍·갱킹: 14분 전, 내 라인이 아닌 곳에서 킬 관여 ──
  for (const e of kills) {
    if (e.timestamp > 14 * 60000) break;
    for (const id of [e.killerId, ...(e.assistingParticipantIds || [])]) {
      const p = byId[id]; if (!p) continue;
      const lane = LANE_AREA[p.teamPosition];
      const area = areaOf(e.position, p.teamId);
      const away = p.teamPosition === 'JUNGLE' ? /라인|미드/.test(area) : lane && area !== lane && !/기지/.test(area);
      if (away) { P[id].roam++; find(id, e.timestamp, 'good', `${p.teamPosition === 'JUNGLE' ? '갱킹' : '로밍'} 성공: ${area}에서 ${name(e.victimId)} 처치 관여`); }
    }
  }
  // ── 포탑: 내가 부수거나(막타·어시스트) 근처(3,000 안)에 있었던 상대 포탑 / 포탑 방패 막타 ──
  const builds = evs.filter((e) => e.type === 'BUILDING_KILL' && e.buildingType === 'TOWER_BUILDING');
  const pushAt = {}; // 참가자별 포탑·방패 기록 시각 (한타 불참 때 사이드 압박 중이었는지 보려고)
  for (const e of evs.filter((x) => x.type === 'TURRET_PLATE_DESTROYED')) {
    for (const id of [e.killerId, ...(e.assistingParticipantIds || [])]) if (P[id] && teamOf(id) !== e.teamId) { if (id === e.killerId) P[id].plates++; (pushAt[id] ??= []).push({ t: e.timestamp, what: '포탑 방패' }); }
  }
  for (const e of builds) {
    for (const p of parts) {
      if (p.teamId === e.teamId) continue; // 부서진 건 상대 포탑만
      const id = p.participantId;
      const by = e.killerId === id || e.assistingParticipantIds?.includes(id);
      const near = by || dist(posAt(id, e.timestamp), e.position) < 3000;
      P[id].towers++;
      if (near) { P[id].towersIn++; (pushAt[id] ??= []).push({ t: e.timestamp, what: `${areaOf(e.position, p.teamId).replace(/ 라인$/, '')} 포탑` }); }
    }
  }
  // ── 14분 이후 위치: 혼자 사이드(탑·바텀 라인, 상대 진영 쪽)에 있었나 / 아군 2명 이상과 뭉쳐 있었나 ──
  for (let i = 14; i < frames.length; i++) for (const p of parts) {
    const pf = frames[i].participantFrames || {}, pt = pf[p.participantId]?.position;
    if (!pt) continue;
    const near = parts.filter((q) => q.teamId === p.teamId && q.participantId !== p.participantId).map((q) => dist(pf[q.participantId]?.position, pt));
    const x = P[p.participantId];
    x.lateN++;
    if (near.filter((d) => d < 2500).length >= 2) x.group++;
    const area = areaOf(pt, p.teamId);
    if (/탑 라인|바텀 라인/.test(area) && Math.min(...near) > 3500 && (p.teamId === 100 ? pt.x + pt.y > MAP - 2500 : pt.x + pt.y < MAP + 2500)) x.side++;
  }
  // ── 한타: 15초 안·3,000 거리 안에서 이어진 킬이 3개 이상 ──
  const fights = [];
  for (const e of kills) {
    const last = fights[fights.length - 1];
    if (last && e.timestamp - last.end <= 15000 && dist(e.position, last.c) < 3000) { last.k.push(e); last.end = e.timestamp; last.c = { x: (last.c.x * (last.k.length - 1) + e.position.x) / last.k.length, y: (last.c.y * (last.k.length - 1) + e.position.y) / last.k.length }; }
    else fights.push({ start: e.timestamp, end: e.timestamp, c: { ...(e.position || { x: 0, y: 0 }) }, k: [e] });
  }
  const bigFights = fights.filter((f) => f.k.length >= 3).map((f) => {
    const score = { 100: 0, 200: 0 };
    for (const e of f.k) score[teamOf(e.killerId) || (teamOf(e.victimId) === 100 ? 200 : 100)]++;
    return { ...f, score, area: areaOf(f.c, 100) };
  });
  for (const f of bigFights) {
    for (const p of parts) {
      const id = p.participantId;
      const involved = f.k.some((e) => e.killerId === id || e.victimId === id || e.assistingParticipantIds?.includes(id));
      const near = dist(posAt(id, f.start), f.c) < 2500;
      P[id].fights++;
      if (involved || near) P[id].fightsIn++;
      const my = f.score[p.teamId], their = f.score[p.teamId === 100 ? 200 : 100];
      if (!(involved || near) && f.start > 10 * 60000) {
        const push = (pushAt[id] || []).find((b) => b.t >= f.start - 45000 && b.t <= f.end + 60000);
        const txt = `한타(우리 ${my}킬 · 상대 ${their}킬, ${areaOf(f.c, p.teamId)}) 불참 — ${Math.round(dist(posAt(id, f.start), f.c)).toLocaleString()} 떨어져 있었음`;
        // 그 사이 다른 곳에서 포탑을 밀었으면 '사이드 압박' 장면으로 따로 표시 (챔피언마다 한타와 포탑 중 뭐가 중요한지에 따라 엔진이 판정)
        if (push) P[id].findings.push({ t: f.start, tone: 'info', kind: 'sideTrade', fightLost: my < their, text: `${txt} · 대신 ${push.what} 공략 (${mmss(push.t)})` });
        else find(id, f.start, my < their ? 'bad' : 'info', txt);
      }
      else if (involved && my > their && f.k.filter((e) => e.killerId === id || e.assistingParticipantIds?.includes(id)).length >= 2) find(id, f.start, 'good', `한타 승리에 크게 기여 (우리 ${my}킬 · 상대 ${their}킬)`);
    }
  }
  // ── 오브젝트: 잡힐 때 근처(4,000 안)에 있었나 ──
  for (const m of monsters) {
    const what = MONSTER[m.monsterSubType === 'ELDER_DRAGON' ? 'ELDER_DRAGON' : m.monsterType] || m.monsterType;
    for (const p of parts) {
      const id = p.participantId;
      const near = dist(posAt(id, m.timestamp), m.position) < 4000 || m.killerId === id || m.assistingParticipantIds?.includes(id);
      P[id].obj++;
      if (near) P[id].objIn++;
      const ours = m.killerTeamId === p.teamId;
      // 20분 전엔 반대쪽 라인은 오브젝트에 안 가는 게 보통 (용: 탑 / 전령·유충: 바텀·서폿)
      const early = m.timestamp < 20 * 60000;
      const offSide = early && ((m.monsterType === 'DRAGON' && p.teamPosition === 'TOP') || (['RIFTHERALD', 'HORDE'].includes(m.monsterType) && ['BOTTOM', 'UTILITY'].includes(p.teamPosition)));
      if (offSide) { P[id].obj--; continue; }
      if (!near && m.monsterType !== 'HORDE' && (!ours || m.monsterType === 'BARON_NASHOR')) find(id, m.timestamp, ours ? 'info' : 'bad', `${ours ? '우리' : '상대'} 팀이 ${what} 획득 — 그때 ${areaOf(posAt(id, m.timestamp), p.teamId)}에 있었음`);
    }
  }
  // ── 위치: 라인전 시기(3~14분) 상대 진영에 있던 비율 — 그 뒤는 이기는 팀이 자연히 밀고 들어가 결과 효과가 큼 ──
  for (let i = 3; i < Math.min(frames.length, 15); i++) for (const p of parts) {
    const pt = frames[i].participantFrames?.[p.participantId]?.position;
    if (!pt) continue;
    P[p.participantId].halfN++;
    if (ENEMY_HALF(pt, p.teamId)) P[p.participantId].half++;
  }
  // ── 아이템·스킬·와드 ──
  for (const e of evs) {
    const id = e.participantId ?? e.creatorId;
    if (!P[id]) continue;
    if (e.type === 'ITEM_PURCHASED' && ITEMS[e.itemId]?.[2] === 1) {
      P[id].cores.push({ t: e.timestamp, item: e.itemId });
      if (P[id].firstCore == null) { P[id].firstCore = e.timestamp; find(id, e.timestamp, 'info', `첫 핵심 아이템 ${ITEMS[e.itemId][0]} 완성`); }
    } else if (e.type === 'SKILL_LEVEL_UP' && e.levelUpType === 'NORMAL') P[id].skills.push(e.skillSlot);
    else if (e.type === 'WARD_PLACED' && e.wardType === 'CONTROL_WARD') P[id].ctrlPlaced++;
  }
  // ── 라인전: 10·15분 맞라인 차이 ──
  const at = (i) => frames[Math.min(i, frames.length - 1)]?.participantFrames || {};
  for (const p of parts) {
    const opp = parts.find((q) => q.teamId !== p.teamId && q.teamPosition && q.teamPosition === p.teamPosition);
    for (const m of [10, 15]) {
      if (!opp || frames.length <= m + 1) continue;
      const a = at(m)[p.participantId], b = at(m)[opp.participantId];
      if (!a || !b) continue;
      const gd = (a.totalGold || 0) - (b.totalGold || 0);
      P[p.participantId][`gd${m}`] = gd;
      if (m === 10 && Math.abs(gd) >= 700) find(p.participantId, m * 60000, gd > 0 ? 'good' : 'bad', `10분 맞라인(${name(opp.participantId)}) 대비 골드 ${gd > 0 ? '+' : ''}${gd.toLocaleString()}`);
    }
    const j5 = at(5)[p.participantId];
    if (p.teamPosition === 'JUNGLE' && j5) P[p.participantId].jg5 = j5.jungleMinionsKilled ?? null;
  }
  // ── 스킬 선마: 처음 5레벨을 찍은 기본 스킬 ──
  for (const id in P) {
    const c = { 1: 0, 2: 0, 3: 0 };
    for (const s of P[id].skills) if (s <= 3 && ++c[s] === 5) { P[id].maxFirst = s; break; }
    P[id].findings.sort((a, b) => a.t - b.t);
  }
  // 점수 지표로 쓸 값
  const metrics = {};
  for (const p of parts) {
    const x = P[p.participantId], min = Math.max(10, end / 60000);
    metrics[p.participantId] = {
      isoD10: (x.isoD / min) * 10,
      lateIsoD: end > 20 * 60000 ? x.lateIsoD : null,
      fightPart: x.fights >= 2 ? x.fightsIn / x.fights : null,
      objPresence: x.obj >= 2 ? x.objIn / x.obj : null,
      roam: ['TOP', 'MIDDLE', 'JUNGLE'].includes(p.teamPosition) ? x.roam : null,
      enemyHalf: x.halfN >= 8 ? x.half / x.halfN : null, // 3~14분
      soloKills: x.solo,
      deathGold: rich && x.deathGold.length ? x.deathGold.reduce((a, b) => a + b, 0) / x.deathGold.length : null,
      firstCore: rich && x.firstCore != null ? x.firstCore / 60000 : null,
      jg5: x.jg5 ?? null,
      towerPart: x.towers >= 2 ? x.towersIn / x.towers : null,
      plates: p.teamPosition !== 'UTILITY' ? x.plates : null,
      sidePush: x.lateN >= 4 ? x.side / x.lateN : null, // 14분 이후
      groupUp: x.lateN >= 4 ? x.group / x.lateN : null,
      gd10: x.gd10 ?? null,
      maxFirst: x.maxFirst ?? null,
    };
  }
  return { rich, frames, parts, P, metrics, fights: bigFights, monsters, kills, end };
}
