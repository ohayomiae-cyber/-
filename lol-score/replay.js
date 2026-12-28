// 경기 다시보기 분석: Riot 타임라인(1분마다 10명 위치·골드·경험치 + 킬·와드·오브젝트·아이템·스킬 이벤트)으로
// 데스 상황, 한타·오브젝트 참여, 로밍, 아이템 타이밍, 스킬 순서 등을 플레이어마다 계산하고, 시각이 붙은 짚을 점을 만듭니다.
// 엔진(점수 지표)과 화면(다시보기)이 같이 씁니다. 옛 형식(collect-riot.mjs) 타임라인이면 아이템·골드 관련 값은 null입니다.
import { ITEMS } from './items.js';
import { makeStateFn, wpOf } from './wp.js';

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
// 포탑 위치(소유 팀, x, y) — 타임라인 BUILDING_KILL 좌표에서 추출
const TOWERS = [[100,10504,1029],[100,6919,1483],[100,4281,1253],[100,981,10441],[100,1512,6699],[100,1169,4287],[100,5846,6396],[100,5048,4812],[100,3651,3696],[100,1748,2270],[100,2177,1807],
  [200,4318,13875],[200,7943,13411],[200,10481,13650],[200,13866,4505],[200,13327,8226],[200,13624,10572],[200,8955,8510],[200,9767,10113],[200,11134,11207],[200,12611,13084],[200,13052,12612]];
// 킬 기록의 피해 내역(원본 Riot 형식 또는 수집기의 압축 형식): 죽은 사람이 R로 맞힌 상대 수, 나를 때린 상대 수, 포탑 피해 비중
// ultT가 null이면 기록에 스킬 정보가 없음(예전 압축 형식)
const dsum = (d) => (d.physicalDamage || 0) + (d.magicDamage || 0) + (d.trueDamage || 0);
export function dmgInfo(e) {
  const recv = e.victimDamageReceived, full = Array.isArray(recv) && recv.some((x) => x.type);
  if (full) {
    const tot = recv.reduce((a, x) => a + dsum(x), 0) || 1;
    return {
      ultT: new Set((e.victimDamageDealt || []).filter((x) => x.spellSlot === 3 && x.participantId > 0 && x.type === 'OTHER').map((x) => x.participantId)).size,
      hitBy: new Set(recv.filter((x) => x.type === 'OTHER' && x.participantId > 0).map((x) => x.participantId)).size,
      towerSh: recv.filter((x) => x.type === 'TOWER').reduce((a, x) => a + dsum(x), 0) / tot,
    };
  }
  const by = e.dmgBy || {}, tower = e.towerDmg;
  const tot = Object.values(by).reduce((a, x) => a + x, 0) + (tower || 0) || 1;
  return { ultT: e.ultTo ? Object.keys(e.ultTo).length : tower != null ? 0 : null, hitBy: Object.keys(by).filter((k) => +k > 0).length, towerSh: tower != null ? tower / tot : null };
}
const ENEMY_HALF = (pt, team) => pt && (team === 100 ? pt.x + pt.y > MAP + 600 : pt.x + pt.y < MAP - 600);
const MONSTER = { DRAGON: '용', BARON_NASHOR: '바론', RIFTHERALD: '전령', HORDE: '공허 유충', ATAKHAN: '아타칸', ELDER_DRAGON: '장로 용' };

export function analyzeReplay(match, timeline, { nameOf = (p) => p.championName, styleOf = () => 'FLEX' } = {}) {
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
    // 데이터(데스 18만 건): 데스 1회 뒤 2분간 팀 골드 손해는 시간대가 좌우함(14분 전 약 -480 / 14~25분 -860 / 25분 이후 -1,175).
    // '혼자 죽음'·'골드 들고 죽음'은 같은 시간대 다른 데스보다 손해가 크지 않아 그것만으로 경고하지 않음
    const ph = e.timestamp < 14 * 60000 ? 0 : e.timestamp < 25 * 60000 ? 1 : 2;
    bits.push(`이 시간대 데스 1회 평균 팀 손해 약 ${['480', '860', '1,180'][ph]}골드`);
    find(v, e.timestamp, ph === 2 ? 'bad' : 'info', bits.join(' · '));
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
      // 내 맞라인 상대를 잡은 건 로밍이 아님 (강가까지 쫓아가 잡은 경우 등)
      const vsLaner = byId[e.victimId]?.teamPosition === p.teamPosition;
      const away = !vsLaner && (p.teamPosition === 'JUNGLE' ? /라인|미드/.test(area) : lane && area !== lane && !/기지/.test(area));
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
  // 한타 첫 데스: 먼저 죽은 사람이 피해를 얼마나 넣었고(레벨당), 12초 안에 아군 몇 명이 싸움에 들어왔나
  for (const f of bigFights) {
    const e0 = f.k[0], v = e0.victimId;
    if (f.start < 10 * 60000 || !e0.victimDamageDealt) continue;
    const dealt = e0.victimDamageDealt.reduce((s2, d) => s2 + (d.trueDamage || 0) + (d.physicalDamage || 0) + (d.magicDamage || 0), 0);
    const lvl = frameAt(v, e0.timestamp)?.level || 10;
    const inv = (id) => f.k.some((e) => e.timestamp <= e0.timestamp + 12000 && (e.killerId === id || e.assistingParticipantIds?.includes(id) || (e.victimId === id && e !== e0)));
    const follow = parts.filter((q) => q.teamId === teamOf(v) && q.participantId !== v && inv(q.participantId)).length;
    const my = f.score[teamOf(v)], their = f.score[teamOf(v) === 100 ? 200 : 100];
    // 킬 기록의 피해 내역: 먼저 죽은 사람이 궁극기(R)로 피해를 준 상대 수, 자신을 때린 상대 챔피언 수, 포탑 피해 비중
    const { ultT, hitBy, towerSh } = dmgInfo(e0);
    f.first = { v, t: e0.timestamp, dealt, dpl: dealt / lvl, follow, won: my > their ? 1 : my === their ? 0.5 : 0, my, their, ultT, hitBy, towerSh };
    P[v].findings.push({ t: e0.timestamp, tone: 'info', kind: 'firstDeath', first: f.first, text: `한타에서 가장 먼저 사망 · 죽기 전 넣은 피해 ${Math.round(dealt).toLocaleString()} · 12초 안에 합류한 아군 ${follow}명 · 한타 결과 우리 ${my}킬 · 상대 ${their}킬` });
  }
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
        else P[id].findings.push({ t: f.start, tone: my < their ? 'bad' : 'info', kind: 'skipFight', text: txt });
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
      if (!near && m.monsterType !== 'HORDE' && (!ours || m.monsterType === 'BARON_NASHOR')) {
        // 잡히기 15초 전 오브젝트 앞(2,500 안)에 각 팀이 몇 명 있었나, 나는 얼마나 멀었나, 직전에 귀환했나
        const t0 = m.timestamp - 15000;
        const at = (q) => dist(posAt(q.participantId, t0), m.position) < 2500;
        const usN = parts.filter((q) => q.teamId === p.teamId && q.participantId !== id && at(q)).length;
        const themN = parts.filter((q) => q.teamId !== p.teamId && at(q)).length;
        const myD = Math.round(dist(posAt(id, t0), m.position));
        const recalled = evs.some((e) => e.type === 'ITEM_PURCHASED' && e.participantId === id && e.timestamp > m.timestamp - 75000 && e.timestamp < m.timestamp);
        let tone = ours ? 'info' : 'bad', note = '';
        if (!ours && m.timestamp < 14 * 60000) {
          // 라인전 시기(첫 용 4~9분, 약 4,400판): 상대가 먼저 2명 이상 자리 잡고 우리가 0명이면 미드가 가도 뺏는 확률 5%→12%, 팀 2분 이득은 같음(-414 vs -415)
          if (usN === 0 && themN >= 2) { tone = 'info'; note = ` · 용 앞에 상대 ${themN}명·우리 0명이라 혼자 가도 뺏을 확률이 낮은 상황(비슷한 판 데이터: 가면 12%, 안 가면 5% · 팀 이득은 거의 같음)`; }
          else if (usN >= 2 && myD < 6000 && !recalled) note = ` · 우리 ${usN}명이 싸우는데 ${myD.toLocaleString()} 거리에 있었음 — 합류했으면 숫자 싸움이 됐을 상황`;
          else { tone = 'info'; note = ` · 용 앞 상대 ${themN}명·우리 ${usN}명`; }
        }
        if (recalled) { tone = 'info'; note += ' · 직전에 귀환해 정비 중이었음'; }
        P[id].findings.push({ t: m.timestamp, tone, kind: 'objMiss', text: `${ours ? '우리' : '상대'} 팀이 ${what} 획득 — 그때 ${areaOf(posAt(id, m.timestamp), p.teamId)}에 있었음 (${myD.toLocaleString()} 떨어짐)${note}` });
      }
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
  // ── 선택 순간: 14분 이후 한타·큰 오브젝트 때 각자 어디서 무엇을 했나 + 그 뒤 2분 동안 팀이 얻은 것 ──
  // 승리 확률 변화(%p): 선택·상황의 결과를 '그 뒤 승리 확률이 얼마나 바뀌었나'로 잽니다(모델이 없으면 골드 변화를 대략 환산)
  const wst = makeStateFn(match, frames);
  const dwp = (t0, t1, team) => {
    t1 = Math.min(t1, frames[frames.length - 1].timestamp);
    if (t1 <= t0) return null;
    const a = wpOf(wst(t0, team), t0), b = wpOf(wst(t1, team), t1);
    return a == null || b == null ? (wst(t1, team).gold - wst(t0, team).gold) * 1000 / 150 : (b - a) * 100;
  };
  const decisions = analyzeDecisions({ frames, parts, kills, monsters, bigFights, posAt, teamOf, P, styleOf, evs, dwp });
  const situations = rich ? analyzeSituations({ frames, parts, kills, monsters, evs, posAt, teamOf, byId, bigFights, dwp }) : [];
  // 선택 가치 모델 입력: 순간 직전의 승리 확률(%)
  const wpAt = (t, team) => { const v = wpOf(wst(Math.max(0, t), team), t); return v == null ? null : Math.round(v * 1000) / 10; };
  for (const d of decisions) d.wp0 = wpAt(d.kind === 'WIPE' || d.kind === 'WIPEOBJ' ? d.t + 5000 : d.t - 20000, teamOf(d.id));
  for (const x of situations) if (x.wp0 == null) x.wp0 = wpAt(x.t - 5000, teamOf(x.id));
  for (const d of decisions) P[d.id].decisions = (P[d.id].decisions || []).concat(d);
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
  return { rich, frames, parts, P, metrics, fights: bigFights, monsters, kills, end, decisions, situations };
}

// ───────────── 선택 순간 분석 ─────────────
// 한타(킬 3개 이상)나 큰 오브젝트(용·바론·장로·아타칸·전령)가 있었던 순간마다, 살아 있던 각 플레이어가
//   present(그 자리 3,000 안) / side(5,000 넘게 떨어져 탑·바텀 사이드에서 압박) / other(정글 등 다른 곳)
// 중 무엇을 했는지와, 그 순간 상황(오브젝트 종류·골드 상황·우리/상대 진영·나를 뺀 수적 차이·챔피언 성향),
// 그리고 결과(그 뒤 약 2분 동안 팀 골드 차이 변화 + 오브젝트 가치)를 기록합니다.
// 같은 상황에서 다른 선택을 한 수많은 판과 비교해 '그때 어떤 선택이 나았는지'를 판정하는 데 씁니다.
export const OBJ_VALUE = { DRAGON: 450, ELDER_DRAGON: 2200, BARON_NASHOR: 1600, RIFTHERALD: 450, ATAKHAN: 900, HORDE: 120 };
const RESPAWN = [6, 6, 8, 8, 10, 12, 16, 21, 26, 32.5, 35, 37.5, 40, 42.5, 45, 47.5, 50, 52.5];
const BIG = new Set(['BARON_NASHOR', 'ELDER_DRAGON', 'ATAKHAN']);
export function decisionKey(d, level) {
  const k = [d.kind, d.half, d.gs, d.adv, d.style];
  return [k.join('|'), [d.kind, d.gs, d.adv, d.style].join('|'), [d.kind, d.adv, d.style].join('|'), [d.kind, d.adv].join('|'), d.kind][level];
}
export const KIND_KO = { BIG: '바론·장로·아타칸', DRAG: '용·전령', FIGHT: '오브젝트 없는 한타', WIPE: '상대 3명 이상 사망', WIPEOBJ: '상대 3명 이상 사망 + 오브젝트' };
export const CHOICE_KO = { present: '합류', side: '사이드 압박', side2: '사이드에서 상대 2명 이상 묶기', other: '정글·다른 곳', obj: '오브젝트 챙기기', push: '포탑 밀기', enemyside: '상대 진영(라인·정글)', base: '귀환' };

// ── 여러 운영 상황(데이터로 검증용 기록) ──
// LANEKILL: 라인전 중 맞라인을 잡은 뒤 무엇을 했나 / CONCEDE: 상대가 오브젝트를 거의 무혈로 먹을 때 반대편에서 교환했나
// JGTOP: 상대 정글이 위쪽에 보이고 용이 있을 때 용을 쳤나 / CAUGHT: 바론이 살아 있을 때 혼자 잡힘 / LEAD: 이기던 싸움에서 포탑 다이브 데스
export const DRAGON_PIT = { x: 9866, y: 4414 }, BARON_PIT = { x: 5007, y: 10471 };
function analyzeSituations({ frames, parts, kills, monsters, evs, posAt, teamOf, byId, bigFights, dwp }) {
  const out = [];
  const end = frames[frames.length - 1].timestamp;
  const fr = (i) => frames[Math.max(0, Math.min(frames.length - 1, i))];
  const tg = (i, team) => parts.reduce((s, p) => s + (fr(i).participantFrames?.[p.participantId]?.totalGold || 0) * (p.teamId === team ? 1 : -1), 0);
  const swing = (t, team, n = 2) => dwp(t - 5000, t + n * 60000, team); // 승리 확률 변화(%p)
  const tk = evs.filter((e) => e.type === 'BUILDING_KILL' && e.buildingType === 'TOWER_BUILDING');
  const plates = evs.filter((e) => e.type === 'TURRET_PLATE_DESTROYED');
  const standing = (team, t) => TOWERS.filter(([tm, x, y]) => tm === team && !tk.some((g) => g.timestamp < t && Math.abs(g.position.x - x) + Math.abs(g.position.y - y) < 300));
  const nearTower = (pt, team, t, r = 1800) => !!pt && standing(team, t).some(([, x, y]) => dist(pt, { x, y }) < r);
  const dead = {};
  for (const e of kills) {
    const lvl = fr(Math.floor(e.timestamp / 60000)).participantFrames?.[e.victimId]?.level || 10;
    const sec = RESPAWN[Math.min(17, lvl - 1)] * (1 + Math.max(0, e.timestamp / 60000 - 15) * 0.02);
    (dead[e.victimId] ??= []).push([e.timestamp, e.timestamp + sec * 1000]);
  }
  const isDead = (id, t) => (dead[id] || []).some(([a, b]) => t > a - 2000 && t < b);
  const other = (team) => (team === 100 ? 200 : 100);
  const opp = (p) => parts.find((q) => q.teamId !== p.teamId && q.teamPosition && q.teamPosition === p.teamPosition);
  const inv = (e, id) => e.killerId === id || e.assistingParticipantIds?.includes(id);
  const buys = evs.filter((e) => e.type === 'ITEM_PURCHASED');
  const diedIn = (id, a, b) => kills.some((x) => x.victimId === id && x.timestamp > a && x.timestamp < b);
  // 1) 맞라인 킬 뒤
  for (const e of kills) {
    if (e.timestamp < 3 * 60000 || e.timestamp >= 14 * 60000) continue;
    const k = byId[e.killerId], v = byId[e.victimId];
    if (!k || !v || k.teamPosition === 'JUNGLE' || opp(k)?.participantId !== v.participantId) continue;
    const t = e.timestamp, id = k.participantId;
    const plate = plates.some((x) => x.timestamp > t && x.timestamp < t + 90000 && x.teamId !== k.teamId && inv(x, id)) || tk.some((x) => x.timestamp > t && x.timestamp < t + 90000 && x.teamId !== k.teamId && inv(x, id));
    const bought = buys.some((x) => x.participantId === id && x.timestamp > t + 3000 && x.timestamp < t + 90000);
    const pt = posAt(id, t + 45000), lane = LANE_AREA[k.teamPosition];
    // 방패 '획득' 여부만 보면 성공한 경우만 골라지므로, 킬 뒤 30~60초에 살아 있는 상대 포탑에 붙었는지(의도)도 봄
    const pushed = plate || [30000, 45000, 60000].some((dt) => !diedIn(id, t, t + dt) && nearTower(posAt(id, t + dt), v.teamId, t + dt, 1500));
    const choice = pushed ? 'plate' : bought ? 'recall' : areaOf(pt, k.teamId) === lane ? 'stay' : 'roam';
    const i0 = Math.floor(t / 60000), i1 = Math.min(frames.length - 1, i0 + 3);
    const lg = (i) => (fr(i).participantFrames?.[id]?.totalGold || 0) - (fr(i).participantFrames?.[v.participantId]?.totalGold || 0);
    const lx = (i) => (fr(i).participantFrames?.[id]?.xp || 0) - (fr(i).participantFrames?.[v.participantId]?.xp || 0);
    out.push({ sit: 'LANEKILL', id, t, choice, role: k.teamPosition, laneG: lg(i1) - lg(i0), laneX: lx(i1) - lx(i0), swing: swing(t, k.teamId, 3), win: k.win ? 1 : 0, gold: fr(i0).participantFrames?.[id]?.currentGold ?? null });
  }
  // 2) 상대가 오브젝트를 거의 무혈로 먹을 때 (우리 팀이 근처에 1명 이하)
  const seenObj = {};
  for (const m of monsters) {
    const them = m.killerTeamId, us = other(them);
    if (!them || m.timestamp < 5 * 60000) continue;
    if (m.monsterType === 'HORDE') { if (m.timestamp - (seenObj[them] ?? -1e9) < 90000) continue; seenObj[them] = m.timestamp; }
    const t = m.timestamp, alive = parts.filter((q) => q.teamId === us && !isDead(q.participantId, t));
    const nearN = alive.filter((q) => dist(posAt(q.participantId, t), m.position) < 3000).length;
    if (nearN > 1 || alive.length < 3) continue;
    const traded = plates.some((x) => x.teamId === them && Math.abs(x.timestamp - t) < 60000) || tk.some((x) => x.teamId === them && Math.abs(x.timestamp - t) < 60000)
      || monsters.some((x) => x.killerTeamId === us && Math.abs(x.timestamp - t) < 60000);
    const type = m.monsterSubType === 'ELDER_DRAGON' ? 'ELDER_DRAGON' : m.monsterType;
    for (const q of alive) {
      const id = q.participantId, pt = posAt(id, t - 15000), pt2 = posAt(id, t);
      const choice = dist(pt2, m.position) < 3000 ? 'contest' : nearTower(pt, them, t) || nearTower(pt2, them, t) || plates.concat(tk).some((x) => x.teamId === them && Math.abs(x.timestamp - t) < 60000 && inv(x, id)) ? 'trade' : areaOf(pt2, us) === '우리 기지' ? 'base' : 'other';
      out.push({ sit: 'CONCEDE', id, t, obj: type, choice, traded, nearN, swing: swing(t, us), early: t < 14 * 60000 });
    }
  }
  // 3) 라인전 중 상대 정글이 위쪽에서 보이고 용이 살아 있을 때 (1분 단위 기록)
  const drags = monsters.filter((x) => x.monsterType === 'DRAGON').map((x) => x.timestamp);
  const dragUp = (t) => { const last = drags.filter((x) => x < t).pop(); return t >= 5 * 60000 && (last == null || t >= last + 5 * 60000); };
  for (let i = 5; i <= 13 && i < frames.length - 1; i++) {
    const t = i * 60000;
    if (!dragUp(t)) continue;
    for (const us of [100, 200]) {
      const them = other(us), jg = parts.find((q) => q.teamId === them && q.teamPosition === 'JUNGLE'), myJg = parts.find((q) => q.teamId === us && q.teamPosition === 'JUNGLE');
      if (!jg || !myJg) continue;
      const pj = fr(i).participantFrames?.[jg.participantId]?.position;
      if (!pj || isDead(jg.participantId, t)) continue;
      const where = pj.y - pj.x > 2500 ? 'top' : pj.x - pj.y > 2500 ? 'bot' : 'mid';
      const nx = drags.find((x) => x > t && x < t + 120000);
      const taker = nx != null ? monsters.find((x) => x.timestamp === nx)?.killerTeamId : null;
      const went = dist(fr(i + 1).participantFrames?.[myJg.participantId]?.position, DRAGON_PIT) < 3500 || (nx != null && taker === us);
      out.push({ sit: 'JGSPOT', id: myJg.participantId, t, enemyJg: where, choice: went ? 'drag' : 'other', took: taker === us ? 1 : 0, lost: taker === them ? 1 : 0, swing: swing(t, us) });
    }
  }
  // 4) 바론이 살아 있을 때 혼자 잡힘 → 2분 안 상대 바론 / 기준: 같은 조건의 아무 시각
  const barons = monsters.filter((x) => x.monsterType === 'BARON_NASHOR').map((x) => x.timestamp);
  const baronUp = (t) => t >= 25 * 60000 && !barons.some((x) => x < t && x > t - 6 * 60000);
  for (const e of kills) {
    const t = e.timestamp, v = e.victimId, them = other(teamOf(v));
    if (t < 20 * 60000 || kills.some((x) => x !== e && Math.abs(x.timestamp - t) < 20000)) continue;
    const up = baronUp(t) || (t >= 20 * 60000 && t < 25 * 60000 ? false : false);
    const theyBaron = monsters.some((x) => x.monsterType === 'BARON_NASHOR' && x.killerTeamId === them && x.timestamp > t && x.timestamp < t + 120000);
    const theyAny = theyBaron || tk.some((x) => x.teamId !== them && x.timestamp > t && x.timestamp < t + 120000);
    out.push({ sit: 'CAUGHT', id: v, t, up, theyBaron, theyAny, area: areaOf(e.position, teamOf(v)), swing: swing(t, teamOf(v)) });
  }
  for (let i = 20; i < frames.length - 2; i++) {
    const t = i * 60000 + 30000;
    for (const us of [100, 200]) {
      const them = other(us);
      const theyBaron = monsters.some((x) => x.monsterType === 'BARON_NASHOR' && x.killerTeamId === them && x.timestamp > t && x.timestamp < t + 120000);
      out.push({ sit: 'BASE', id: null, team: us, t, up: baronUp(t), theyBaron });
    }
  }
  // 5) 이기던 싸움에서 상대 포탑 아래·기지에서 죽음(다이브·추격)
  for (const f of bigFights) {
    if (f.start < 10 * 60000) continue;
    for (const us of [100, 200]) {
      const them = other(us);
      let sc = 0, lead = false; const dives = [];
      for (const e of f.k) {
        const mine = teamOf(e.victimId) === us;
        const tsh = dmgInfo(e).towerSh; // 포탑 피해 기록이 있으면 그걸로, 없으면 위치로
        if (mine && sc >= 1 && (tsh != null ? tsh >= 0.15 : nearTower(e.position, them, e.timestamp, 1000) || areaOf(e.position, us) === '상대 기지')) dives.push(e.victimId);
        sc += mine ? -1 : 1;
        if (sc >= 1) lead = true;
      }
      if (!lead) continue;
      out.push({ sit: 'LEAD', id: null, team: us, t: f.start, dives, net: f.score[us] - f.score[them], swing: swing(f.start, us) });
      for (const id of dives) out.push({ sit: 'DIVE', id, t: f.start, net: f.score[us] - f.score[them], swing: swing(f.start, us) });
    }
  }
  const pf = (i, id) => fr(i).participantFrames?.[id];
  const hpR = (f) => { const h = f?.hp ?? f?.championStats?.health, m = f?.hpMax ?? f?.championStats?.healthMax; return h != null && m ? h / m : null; };
  const boughtIn = (id, a, b) => buys.some((x) => x.participantId === id && x.timestamp > a && x.timestamp < b);
  const laneDiff = (id, o, i) => (pf(i, id)?.totalGold || 0) - (pf(i, o)?.totalGold || 0);
  const lastHoard = {};
  for (let i = 3; i < frames.length - 3; i++) {
    const t = i * 60000;
    for (const p of parts) {
      const id = p.participantId, f = pf(i, id), o = opp(p), lane = LANE_AREA[p.teamPosition];
      if (!f || isDead(id, t)) continue;
      const area = areaOf(f.position, p.teamId);
      // 7) 라인전 중 체력이 낮은데 라인에 남았나
      const r = hpR(f);
      // 20초 안에 죽은 경우는 이미 싸움 중이던 순간이라 제외(선택이 아님)
      if (i <= 13 && lane && p.teamPosition !== 'JUNGLE' && o && area === lane && r != null && r > 0 && r < 0.35 && !diedIn(id, t - 5000, t + 20000)) {
        const b = buys.find((x) => x.participantId === id && x.timestamp > t && x.timestamp < t + 60000);
        const rec = !!b && !diedIn(id, t, b.timestamp);
        out.push({ sit: 'LOWHP', id, t, choice: rec ? 'recall' : 'stay', hp: r, died: diedIn(id, t, t + 90000) ? 1 : 0, laneG: laneDiff(id, o.participantId, i + 2) - laneDiff(id, o.participantId, i), gold: f.currentGold });
      }
      // 8) 골드를 쌓아 두고 귀환을 미룸
      if (i >= 4 && i <= 25 && area !== '우리 기지' && (f.currentGold ?? 0) >= 1600 && t - (lastHoard[id] ?? -1e9) >= 180000) {
        lastHoard[id] = t;
        const b = buys.find((x) => x.participantId === id && x.timestamp > t && x.timestamp < t + 60000);
        const rec = !!b && !diedIn(id, t, b.timestamp);
        if (!rec && diedIn(id, t, t + 30000)) continue; // 이미 싸움 중이던 순간은 제외
        out.push({ sit: 'HOARD', id, t, choice: rec ? 'recall' : 'hold', gold: f.currentGold, died: diedIn(id, t, t + 120000) ? 1 : 0, laneG: o ? laneDiff(id, o.participantId, i + 3) - laneDiff(id, o.participantId, i) : null, swing: swing(t, p.teamId, 3) });
      }
      // 9) 맞라인 상대가 라인을 비웠을 때(로밍·귀환 외) — 방패·포탑을 쳤나
      if (i >= 4 && i <= 13 && lane && p.teamPosition !== 'JUNGLE' && p.teamPosition !== 'UTILITY' && o && area === lane) {
        const of = pf(i, o.participantId), oa = areaOf(of?.position, o.teamId);
        if (of && !isDead(o.participantId, t) && oa !== lane && oa !== '우리 기지' && !boughtIn(o.participantId, t - 30000, t + 30000)) {
          const took = plates.concat(tk).some((x) => x.teamId === o.teamId && x.timestamp > t && x.timestamp < t + 90000 && inv(x, id))
            || [30000, 60000].some((dt) => !diedIn(id, t, t + dt) && nearTower(posAt(id, t + dt), o.teamId, t + dt, 1500)); // 의도(포탑에 붙음)도 포함
          const followed = dist(pf(i + 1, id)?.position, pf(i + 1, o.participantId)?.position) < 3000 && areaOf(pf(i + 1, id)?.position, p.teamId) !== lane;
          out.push({ sit: 'OPPGONE', id, t, choice: took ? 'plate' : followed ? 'follow' : 'stay', swing: swing(t, p.teamId), laneG: laneDiff(id, o.participantId, i + 2) - laneDiff(id, o.participantId, i) });
        }
      }
    }
  }
  // 10) 정글 첫 동선: 3~4분에 라인 근처(갱킹) / 상대 정글(카정) / 우리 정글(풀캠)
  for (const p of parts.filter((q) => q.teamPosition === 'JUNGLE')) {
    const o = opp(p); if (!o || frames.length < 11) continue;
    const ar = [3, 4].map((i) => areaOf(pf(i, p.participantId)?.position, p.teamId));
    const choice = ar.some((a) => /라인|미드/.test(a)) ? 'gank' : ar.some((a) => a === '상대 정글') ? 'invade' : 'farm';
    out.push({ sit: 'JGPATH', id: p.participantId, t: 180000, choice, g8: tg(8, p.teamId) - tg(3, p.teamId), jg8: laneDiff(p.participantId, o.participantId, 8), win: p.win ? 1 : 0 });
  }
  // 11) 서포터 로밍: 4~12분 중 바텀 쪽(바텀 라인·강·우리 정글 아래)을 떠나 있던 분 수
  for (const p of parts.filter((q) => q.teamPosition === 'UTILITY')) {
    const adc = parts.find((q) => q.teamId === p.teamId && q.teamPosition === 'BOTTOM'), eadc = parts.find((q) => q.teamId !== p.teamId && q.teamPosition === 'BOTTOM');
    if (!adc || !eadc || frames.length < 15) continue;
    let away = 0;
    for (let i = 4; i <= 12; i++) { const q = pf(i, p.participantId)?.position; if (q && q.y - q.x > 1500 && areaOf(q, p.teamId) !== '우리 기지') away++; }
    out.push({ sit: 'SUPROAM', id: p.participantId, t: 240000, choice: away <= 1 ? 'stay' : away <= 3 ? 'some' : 'lots', g14: tg(14, p.teamId) - tg(4, p.teamId), adc14: laneDiff(adc.participantId, eadc.participantId, 14), win: p.win ? 1 : 0 });
  }
  // 12) 상대가 영혼 직전(용 3개)일 때 다음 용 — 우리 팀 몇 명이 막으러 왔나
  const dcount = { 100: 0, 200: 0 };
  for (const m of monsters.filter((x) => x.monsterType === 'DRAGON')) {
    const t = m.timestamp;
    for (const us of [100, 200]) {
      const them = other(us);
      if (dcount[them] === 3) {
        const nearUs = parts.filter((q) => q.teamId === us && !isDead(q.participantId, t) && dist(posAt(q.participantId, t), m.position) < 3500);
        for (const q of parts.filter((x) => x.teamId === us && !isDead(x.participantId, t)))
          out.push({ sit: 'SOUL', id: q.participantId, t, choice: nearUs.includes(q) ? 'present' : 'away', nearN: nearUs.length, took: m.killerTeamId === us ? 1 : 0, win: q.win ? 1 : 0, swing: swing(t, us) });
      }
    }
    if (m.killerTeamId) dcount[m.killerTeamId]++;
  }
  // 13) 오브젝트 전 시야: 14분 이후 용·바론 직전 2분(20초 전까지) 와드 설치
  const wards = evs.filter((e) => e.type === 'WARD_PLACED' && e.creatorId > 0 && e.wardType !== 'UNDEFINED');
  for (const m of monsters.filter((x) => x.timestamp >= 14 * 60000 && (x.monsterType === 'DRAGON' || x.monsterType === 'BARON_NASHOR'))) {
    const t = m.timestamp, w = (team) => wards.filter((x) => x.timestamp > t - 120000 && x.timestamp < t - 20000 && teamOf(x.creatorId) === team).length;
    for (const us of [100, 200]) {
      const d = w(us) - w(other(us));
      out.push({ sit: 'OBJVIS', id: null, team: us, t, obj: m.monsterType, wd: d, took: m.killerTeamId === us ? 1 : 0 });
      for (const q of parts.filter((x) => x.teamId === us && ['UTILITY', 'JUNGLE'].includes(x.teamPosition)))
        out.push({ sit: 'OBJWARD', id: q.participantId, t, obj: m.monsterType, choice: wards.some((x) => x.creatorId === q.participantId && x.timestamp > t - 120000 && x.timestamp < t - 20000) ? 'warded' : 'none', deadMost: isDead(q.participantId, t - 90000) || isDead(q.participantId, t - 45000), role: q.teamPosition, took: m.killerTeamId === us ? 1 : 0, teamW: w(us), themW: w(other(us)) });
    }
  }
  // 14) 첫 포탑(바깥) 파괴 뒤 그 라인 사람: 그 라인에 남음 / 다른 곳으로 이동
  const firstT = {};
  for (const x of tk) {
    if (x.towerType !== 'OUTER_TURRET' || x.timestamp > 20 * 60000) continue;
    const us = other(x.teamId);
    const lp = { TOP_LANE: 'TOP', MID_LANE: 'MIDDLE', BOT_LANE: 'BOTTOM' }[x.laneType];
    for (const q of parts.filter((y) => y.teamId === us && (y.teamPosition === lp || (lp === 'BOTTOM' && y.teamPosition === 'UTILITY')))) {
      if (isDead(q.participantId, x.timestamp)) continue;
      const a = areaOf(posAt(q.participantId, x.timestamp + 90000), us), lane = LANE_AREA[q.teamPosition];
      const choice = a === '우리 기지' ? 'recall' : a === lane ? 'stay' : 'rotate';
      out.push({ sit: 'TOWERDOWN', id: q.participantId, t: x.timestamp, choice, first: !firstT[us], role: q.teamPosition, swing: swing(x.timestamp, us, 3), myG: (pf(Math.floor(x.timestamp / 60000) + 3, q.participantId)?.totalGold || 0) - (pf(Math.floor(x.timestamp / 60000), q.participantId)?.totalGold || 0) });
    }
    firstT[us] = true;
  }
  // 15) 포탑 다이브: 받은 피해의 25% 이상이 포탑 피해인 데스 — 10초 안에 그 자리에서 상대를 잡았나(교환) / 못 잡았나
  const towerShare = (e) => dmgInfo(e).towerSh ?? 0;
  for (const e of kills) {
    if (e.timestamp < 3 * 60000) continue;
    const sh = towerShare(e); if (sh < 0.25) continue;
    const us = teamOf(e.victimId), them = other(us);
    const got = kills.filter((x) => teamOf(x.victimId) === them && Math.abs(x.timestamp - e.timestamp) < 10000 && dist(x.position, e.position) < 2500).length;
    const lost = kills.filter((x) => teamOf(x.victimId) === us && Math.abs(x.timestamp - e.timestamp) < 10000 && dist(x.position, e.position) < 2500).length;
    out.push({ sit: 'TOWERDIVE', id: e.victimId, t: e.timestamp, early: e.timestamp < 14 * 60000, sh, got, lost, choice: got > lost ? 'won' : got === lost ? 'trade' : got ? 'lost' : 'nothing', swing: swing(e.timestamp, us) });
  }
  // ── 세부 행동 3차 ──
  const lvAt = (id, t) => { let l = 1; for (const e of evs) { if (e.timestamp > t) break; if (e.type === 'LEVEL_UP' && e.participantId === id) l = e.level || l + 1; } return l; };
  const aloneAt = (id, t, r = 2500) => !parts.some((q) => q.teamId === teamOf(id) && q.participantId !== id && !isDead(q.participantId, t) && dist(posAt(q.participantId, t), posAt(id, t)) < r);
  const sideLane = (pt) => ['탑 라인', '바텀 라인'].includes(areaOf(pt, 100));
  // 16) 큰 현상금(셧다운) 데스: 셧다운 500골드 이상을 내준 데스 vs 같은 시간대 다른 데스
  for (const e of kills) {
    if (e.timestamp < 8 * 60000) continue;
    const us = teamOf(e.victimId), sb = e.shutdownBounty || 0;
    out.push({ sit: 'SHUTDOWN', id: e.victimId, t: e.timestamp, sb, choice: sb >= 500 ? 'big' : 'normal', alone: aloneAt(e.victimId, e.timestamp - 3000) ? 1 : 0, side: sideLane(e.position) ? 1 : 0, swing: swing(e.timestamp, us) });
  }
  // 17-2) 바론 버프 활용: 우리 팀이 바론을 잡은 뒤 버프 3분 동안 부순 상대 건물 수(팀 단위)
  for (const m of monsters.filter((x) => x.monsterType === 'BARON_NASHOR' && x.killerTeamId)) {
    const us = m.killerTeamId;
    const bld = evs.filter((x) => x.type === 'BUILDING_KILL' && x.teamId === other(us) && x.timestamp > m.timestamp && x.timestamp < m.timestamp + 180000).length;
    const died = kills.filter((x) => teamOf(x.victimId) === us && x.timestamp > m.timestamp + 3000 && x.timestamp < m.timestamp + 180000).length;
    out.push({ sit: 'BARONUSE', id: null, team: us, t: m.timestamp, bld, died, swing: swing(m.timestamp + 5000, us, 3) });
  }
  // 18) 오브젝트 직전 데스: 용·바론·전령·아타칸이 잡히기 90~15초 전에 오브젝트와 먼 곳에서 죽음 → 그 오브젝트를 누가 가져갔나
  for (const m of monsters) {
    if (m.monsterType === 'HORDE' || m.timestamp < 5 * 60000) continue;
    for (const us of [100, 200]) {
      const ds = kills.filter((x) => teamOf(x.victimId) === us && x.timestamp > m.timestamp - 90000 && x.timestamp < m.timestamp - 15000 && dist(x.position, m.position) > 4000);
      const obj = m.monsterSubType === 'ELDER_DRAGON' ? 'ELDER_DRAGON' : m.monsterType;
      if (!ds.length) { out.push({ sit: 'PREOBJ', id: null, team: us, t: m.timestamp, obj, choice: 'none', took: m.killerTeamId === us ? 1 : 0, swing: swing(m.timestamp - 90000, us) }); continue; }
      for (const x of ds) out.push({ sit: 'PREOBJ', id: x.victimId, team: us, t: x.timestamp, objT: m.timestamp, obj, choice: 'died', n: ds.length, alone: aloneAt(x.victimId, x.timestamp - 3000) ? 1 : 0, took: m.killerTeamId === us ? 1 : 0, swing: swing(m.timestamp - 90000, us) });
    }
  }
  // 19) 라인전 레벨 차이: 맞라인끼리의 킬(14분 전)에서 레벨 차이와 6레벨(궁극기) 유무
  for (const e of kills) {
    if (e.timestamp >= 14 * 60000) continue;
    const k = byId[e.killerId], v = byId[e.victimId];
    if (!k || !v || opp(v)?.participantId !== k.participantId) continue;
    const lk = lvAt(k.participantId, e.timestamp), lv = lvAt(v.participantId, e.timestamp);
    out.push({ sit: 'LVLGAP', id: v.participantId, killer: k.participantId, t: e.timestamp, d: lk - lv, ult: (lk >= 6 ? 1 : 0) - (lv >= 6 ? 1 : 0), role: v.teamPosition, choice: lk - lv >= 2 ? 'down2' : lk - lv === 1 ? 'down1' : lk === lv ? 'even' : 'up' });
  }
  // 6) 수적 열세(먼저 아군이 죽어 있는 상태)에서 열린 한타
  for (const f of bigFights) {
    if (f.start < 10 * 60000) continue;
    const t = f.start - 3000;
    for (const us of [100, 200]) {
      const them = other(us);
      const a = parts.filter((q) => q.teamId === us && !isDead(q.participantId, t)).length, b = parts.filter((q) => q.teamId === them && !isDead(q.participantId, t)).length;
      const firstV = f.k[0].victimId, starter = teamOf(firstV) === us ? 'died' : 'killed';
      out.push({ sit: 'OUTNUM', id: null, team: us, t: f.start, n: a - b, starter, firstV, won: f.score[us] > f.score[them] ? 1 : f.score[us] === f.score[them] ? 0.5 : 0, net: f.score[us] - f.score[them], swing: swing(f.start, us) });
    }
  }
  return out;
}
function analyzeDecisions({ frames, parts, kills, monsters, bigFights, posAt, teamOf, P, styleOf, evs, dwp }) {
  const end = frames[frames.length - 1].timestamp;
  const teamGold = (i, team) => parts.filter((p) => p.teamId === team).reduce((a, p) => a + (frames[Math.min(i, frames.length - 1)]?.participantFrames?.[p.participantId]?.totalGold || 0), 0);
  const gdiff = (i, team) => teamGold(i, team) - teamGold(i, team === 100 ? 200 : 100);
  // 죽어 있던 구간 (대략적인 부활 시간)
  const deadUntil = {};
  for (const e of kills) {
    const lvl = frames[Math.floor(e.timestamp / 60000)]?.participantFrames?.[e.victimId]?.level || 10;
    const min = e.timestamp / 60000;
    const sec = RESPAWN[Math.min(17, lvl - 1)] * (1 + Math.max(0, min - 15) * 0.02);
    (deadUntil[e.victimId] ??= []).push([e.timestamp, e.timestamp + sec * 1000]);
  }
  const isDead = (id, t) => (deadUntil[id] || []).some(([a, b]) => t > a - 2000 && t < b);
  const SIDE = (pt) => { const a = areaOf(pt, 100); return a === '탑 라인' || a === '바텀 라인' || a === '상대 기지' || a === '우리 기지' ? a : null; };
  // 순간 모으기: 큰 오브젝트 + 한타 (60초·3,000 안에 겹치면 하나로)
  const moments = [];
  for (const m of monsters) {
    if (m.timestamp < 14 * 60000 || m.monsterType === 'HORDE') continue;
    const type = m.monsterSubType === 'ELDER_DRAGON' ? 'ELDER_DRAGON' : m.monsterType;
    moments.push({ t: m.timestamp - 15000, c: m.position, kind: BIG.has(type) ? 'BIG' : 'DRAG', obj: type, by: m.killerTeamId });
  }
  for (const f of bigFights) {
    if (f.start < 14 * 60000) continue;
    const near = moments.find((x) => Math.abs(x.t + 15000 - f.start) < 60000 && dist(x.c, f.c) < 3500);
    if (near) { near.fight = f; continue; }
    moments.push({ t: f.start, c: f.c, kind: 'FIGHT', fight: f });
  }
  moments.sort((a, b) => a.t - b.t);
  const out = [];
  let last = -1e9;
  for (const m of moments) {
    if (m.t - last < 45000) continue; // 너무 붙은 순간은 하나만
    last = m.t;
    const i0 = Math.floor(m.t / 60000), i1 = Math.min(frames.length - 1, i0 + 2);
    if (i1 <= i0) continue;
    const objIn = monsters.filter((x) => x.timestamp >= m.t - 20000 && x.timestamp <= m.t + 100000);
    const towersIn = evs.filter((e) => e.type === 'BUILDING_KILL' && e.timestamp >= m.t - 20000 && e.timestamp <= m.t + 100000);
    for (const team of [100, 200]) {
      const objV = objIn.reduce((a, x) => a + (OBJ_VALUE[x.monsterSubType === 'ELDER_DRAGON' ? 'ELDER_DRAGON' : x.monsterType] || 0) * (x.killerTeamId === team ? 1 : -1), 0);
      const swing = dwp(m.t - 20000, m.t + 120000, team); // 그 뒤 약 2분간 승리 확률 변화(%p)
      if (swing == null) continue;
      const gs0 = gdiff(i0, team);
      const gs = gs0 <= -1500 ? 'behind' : gs0 >= 1500 ? 'ahead' : 'even';
      const half = (team === 100 ? m.c.x + m.c.y < MAP : m.c.x + m.c.y > MAP) ? 'D' : 'A';
      const alive = parts.filter((p) => !isDead(p.participantId, m.t));
      const near = (p) => dist(posAt(p.participantId, m.t), m.c) < 3000 || m.fight?.k.some((e) => e.killerId === p.participantId || e.victimId === p.participantId || e.assistingParticipantIds?.includes(p.participantId));
      const enemiesNear = alive.filter((p) => p.teamId !== team && near(p)).length;
      // 상대가 3명 이상 죽어 있는 순간은 아래 '상대 사망 구간'으로 따로 판정
      if (parts.filter((q) => q.teamId !== team && isDead(q.participantId, m.t)).length >= 3) continue;
      for (const p of parts.filter((q) => q.teamId === team)) {
        const id = p.participantId;
        if (isDead(id, m.t)) continue;
        const pt = posAt(id, m.t), dd = dist(pt, m.c);
        let choice;
        if (near(p)) choice = 'present';
        else if (dd < 5000) continue; // 오는 중 (판정 애매)
        else {
          const pushed = towersIn.some((e) => e.teamId !== team && (e.killerId === id || e.assistingParticipantIds?.includes(id) || dist(posAt(id, e.timestamp), e.position) < 3000));
          const base = areaOf(pt, team) === '우리 기지';
          if (base) continue; // 귀환·정비 중
          choice = pushed || SIDE(pt) ? 'side' : 'other';
        }
        const alliesNear = alive.filter((q) => q.teamId === team && q.participantId !== id && near(q)).length;
        const adv = Math.max(-2, Math.min(1, alliesNear - enemiesNear));
        const enemiesOnMe = choice === 'present' ? 0 : alive.filter((q) => q.teamId !== team && dist(posAt(q.participantId, m.t), pt) < 3000).length;
        if (choice === 'side' && enemiesOnMe >= 2) choice = 'side2'; // 사이드에서 상대 2명 이상을 묶어 둠
        out.push({ id, t: m.t, kind: m.kind, obj: m.obj || null, objBy: m.by ?? null, c: m.c, choice, dist: Math.round(dd), gs, gs0, half, adv, alliesNear, enemiesNear, enemiesOnMe,
          style: styleOf(p), swing, area: areaOf(pt, team), fight: m.fight ? { us: m.fight.score[team], them: m.fight.score[team === 100 ? 200 : 100] } : null });
      }
    }
  }
  // ── 상대 사망 구간: 상대가 3명 이상 죽어 있게 된 순간(10분 이후)부터 부활 전까지 각자 무엇을 했나 ──
  // 포탑 밀기 / 오브젝트 챙기기 / 상대 진영(라인·정글) / 우리 진영 정글 등 / 귀환
  const lastW = { 100: -1e9, 200: -1e9 };
  for (const e of kills) {
    if (e.timestamp < 10 * 60000) continue;
    const them = teamOf(e.victimId), us = them === 100 ? 200 : 100;
    const deadNow = parts.filter((q) => q.teamId === them && isDead(q.participantId, e.timestamp + 1));
    if (deadNow.length < 3 || e.timestamp - lastW[us] < 60000) continue;
    lastW[us] = e.timestamp;
    const t = e.timestamp + 5000;
    const until = Math.min(...deadNow.map((q) => (deadUntil[q.participantId] || []).filter(([a, b]) => e.timestamp >= a - 2000 && e.timestamp < b).map(([, b]) => b)[0] ?? t + 15000));
    const w1 = Math.max(t + 15000, until) + 10000;
    const towers = evs.filter((x) => x.type === 'BUILDING_KILL' && x.teamId === them && x.timestamp >= t && x.timestamp <= w1);
    const objs = monsters.filter((x) => x.killerTeamId === us && x.timestamp >= t && x.timestamp <= w1);
    const i0 = Math.floor(t / 60000), i1 = Math.min(frames.length - 1, i0 + 2);
    if (i1 <= i0) continue;
    const objV = monsters.filter((x) => x.timestamp >= t - 5000 && x.timestamp <= t + 100000).reduce((a, x) => a + (OBJ_VALUE[x.monsterSubType === 'ELDER_DRAGON' ? 'ELDER_DRAGON' : x.monsterType] || 0) * (x.killerTeamId === us ? 1 : -1), 0);
    const swing = dwp(t, t + 120000, us);
    if (swing == null) continue;
    const gs0 = gdiff(i0, us);
    const gs = gs0 <= -1500 ? 'behind' : gs0 >= 1500 ? 'ahead' : 'even';
    const respawnIn = Math.round((until - e.timestamp) / 1000);
    const gone = evs.filter((x) => x.type === 'BUILDING_KILL' && x.buildingType === 'TOWER_BUILDING' && x.timestamp < t).map((x) => x.position);
    const standing = TOWERS.filter(([tm, x, y]) => tm === them && !gone.some((g) => Math.abs(g.x - x) + Math.abs(g.y - y) < 300));
    for (const p of parts.filter((q) => q.teamId === us && !isDead(q.participantId, t))) {
      const id = p.participantId;
      const atObj = objs.some((o) => o.killerId === id || o.assistingParticipantIds?.includes(id) || dist(posAt(id, o.timestamp), o.position) < 2500);
      // 포탑 밀기: 결과(파괴 여부)가 아니라 '살아 있는 상대 포탑에 붙었는가'로 판단 — 성공한 판만 골라 세는 편향 방지
      let atTower = towers.some((o) => o.killerId === id || o.assistingParticipantIds?.includes(id));
      for (let tt = t; !atTower && tt <= Math.min(w1 - 10000, end); tt += 5000) {
        const q = posAt(id, tt);
        atTower = standing.some(([, x, y]) => dist(q, { x, y }) < 1800);
      }
      const ptEnd = posAt(id, Math.min(w1 - 10000, end)), area = areaOf(ptEnd, us);
      const choice = atObj ? 'obj' : atTower ? 'push' : area === '우리 기지' ? 'base' : ENEMY_HALF(ptEnd, us) ? 'enemyside' : 'other';
      out.push({ id, t: e.timestamp, kind: objs.length ? 'WIPEOBJ' : 'WIPE', obj: objs[0] ? (objs[0].monsterSubType === 'ELDER_DRAGON' ? 'ELDER_DRAGON' : objs[0].monsterType) : null, c: e.position, choice, dist: 0, gs, gs0, half: 'A', adv: 0,
        alliesNear: 0, enemiesNear: 0, enemiesOnMe: 0, style: styleOf(p), swing, area, deadN: deadNow.length, respawnIn, towersN: towers.length, fight: null });
    }
  }
  return out;
}
