// 승리 확률(Win Probability) 모델: 경기 상태(시간·골드·경험치·포탑·억제기·용·영혼·바론/장로 버프·죽어 있는 인원)로 이길 확률을 추정합니다.
// 계수는 build-wp.mjs가 Riot 기록으로 학습해 wp-model.js에 씁니다. 상황 판단은 '선택 전후 승리 확률 변화'로 비교합니다.
import { WP_MODEL } from './wp-model.js';
import { ITEMS } from './items.js';

export const WP_FEATS_V1 = ['gold', 'xp', 'towers', 'inhib', 'drag', 'soul', 'baron', 'elder', 'grubs', 'herald', 'dead'];
// v2: 포탑 위치별(바깥·안쪽·억제기/쌍둥이), 용 종류별, 아타칸, 쓰지 않은 골드, 남은 부활 시간, 조합의 후반 성장성(챔피언별 값은 학습 데이터에서)
export const DRAG_TYPES = ['FIRE', 'EARTH', 'WATER', 'AIR', 'HEXTECH', 'CHEMTECH'];
export const WP_FEATS = ['gold', 'xp', 'unspent', 'towOuter', 'towInner', 'towBase', 'inhib', ...DRAG_TYPES.map((d) => `drag${d}`), 'soul', 'baron', 'elder', 'atakhan', 'grubs', 'herald', 'dead', 'deadTime', 'scale', 'draft', 'goldT', 'goldBig',
  // v3: 레벨·CS·완성 아이템·체력·준 피해·킬·최근 흐름·바론/장로 버프 남은 시간·쌍둥이 포탑·와드
  'cs', 'lvl', 'maxLvl', 'legend', 'hp', 'dmgDone', 'kills', 'kills2m', 'mom2', 'mom5', 'baronLeft', 'elderLeft', 'towNexus', 'wards3', 'wardKills3'];
export const WP_FREE = ['unspent', 'scale', 'goldT', 'goldBig', 'cs', 'lvl', 'maxLvl', 'legend', 'hp', 'dmgDone', 'kills', 'kills2m', 'mom2', 'mom5', 'wards3', 'wardKills3', 'xp']; // 부호를 정하지 않는 특성(나머지는 '우리에게 유리'면 +)
const RESPAWN = [6, 6, 8, 8, 10, 12, 16, 21, 26, 32.5, 35, 37.5, 40, 42.5, 45, 47.5, 50, 52.5];
export const WP_BUCKETS = [0, 10, 15, 20, 25, 30, 35, 40];
export const bucketOf = (min) => { let b = 0; for (let i = 0; i < WP_BUCKETS.length; i++) if (min >= WP_BUCKETS[i]) b = i; return b; };

// 시각 t(ms)의 상태: team 관점(우리 - 상대). 골드·경험치는 t 이전 마지막 1분 기록
export function makeStateFn(match, frames, model = WP_MODEL) {
  const parts = match.info.participants;
  const team = Object.fromEntries(parts.map((p) => [p.participantId, p.teamId]));
  const evs = frames.flatMap((f) => f.events || []).sort((a, b) => a.timestamp - b.timestamp);
  const B = evs.filter((e) => e.type === 'BUILDING_KILL');
  const M = evs.filter((e) => e.type === 'ELITE_MONSTER_KILL');
  const K = evs.filter((e) => e.type === 'CHAMPION_KILL');
  const deadT = K.map((e) => {
    const lvl = frames[Math.floor(e.timestamp / 60000)]?.participantFrames?.[e.victimId]?.level || 10;
    const sec = RESPAWN[Math.min(17, lvl - 1)] * (1 + Math.max(0, e.timestamp / 60000 - 15) * 0.02);
    return [team[e.victimId], e.timestamp, e.timestamp + sec * 1000];
  });
  const killer = (e) => e.killerTeamId || team[e.killerId];
  const SC = model?.scale || {}, scaleOf = (tm) => parts.reduce((a, p) => a + (p.teamId === tm ? SC[p.championName] || 0 : 0), 0);
  const scale = { 100: scaleOf(100), 200: scaleOf(200) };
  const DR = model?.draft || {}, draftOf = (tm) => parts.reduce((a, p) => a + (p.teamId === tm ? DR[p.championName] || 0 : 0), 0);
  const draft = { 100: draftOf(100), 200: draftOf(200) };
  // v3(나무 모델)용 추가 기록: 완성 아이템 수 변화, 와드, 킬
  const LEG = (id) => ITEMS[id]?.[2] === 1;
  const itemEv = evs.filter((e) => (e.type === 'ITEM_PURCHASED' || e.type === 'ITEM_SOLD' || e.type === 'ITEM_UNDO') && team[e.participantId]);
  const wardEv = evs.filter((e) => e.type === 'WARD_PLACED' && team[e.creatorId]);
  const wardKillEv = evs.filter((e) => e.type === 'WARD_KILL' && team[e.killerId]);
  const fr = (i) => frames[Math.max(0, Math.min(frames.length - 1, i))]?.participantFrames || {};
  const tgold = (i, us) => Object.entries(fr(i)).reduce((a, [id, pf]) => a + (team[id] === us ? 1 : -1) * (pf.totalGold || 0), 0);
  return (t, us) => {
    const them = us === 100 ? 200 : 100, sg = (tm) => (tm === us ? 1 : tm === them ? -1 : 0);
    const f = frames[Math.max(0, Math.min(frames.length - 1, Math.floor(t / 60000)))]?.participantFrames || {};
    let gold = 0, xp = 0, un = 0;
    for (const [id, pf] of Object.entries(f)) { gold += sg(team[id]) * (pf.totalGold || 0); xp += sg(team[id]) * (pf.xp || 0); un += sg(team[id]) * (pf.currentGold || 0); }
    const s = { gold: gold / 1000, xp: xp / 1000, unspent: un / 1000, towers: 0, towOuter: 0, towInner: 0, towBase: 0, inhib: 0, drag: 0, soul: 0, baron: 0, elder: 0, atakhan: 0, grubs: 0, herald: 0, dead: 0, deadTime: 0,
      scale: (scale[us] - scale[them]) || 0, draft: (draft[us] - draft[them]) || 0 };
    // 구간 안에서의 시간 변화(골드 가치가 시간이 갈수록 줄어듦)와 큰 골드 차이의 비선형성
    const b = bucketOf(t / 60000), b0 = WP_BUCKETS[b], b1 = WP_BUCKETS[b + 1] ?? b0 + 10;
    s.goldT = s.gold * Math.min(1, Math.max(0, (t / 60000 - b0) / (b1 - b0)));
    s.goldBig = Math.sign(s.gold) * Math.max(0, Math.abs(s.gold) - 5);
    for (const d of DRAG_TYPES) s[`drag${d}`] = 0;
    for (const e of B) if (e.timestamp <= t) {
      // BUILDING_KILL의 teamId는 부서진 건물의 팀 → 상대 건물이 부서지면 우리에게 +
      if (e.buildingType === 'TOWER_BUILDING') { s.towers -= sg(e.teamId); s[e.towerType === 'OUTER_TURRET' ? 'towOuter' : e.towerType === 'INNER_TURRET' ? 'towInner' : 'towBase'] -= sg(e.teamId); }
      else if (e.buildingType === 'INHIBITOR_BUILDING' && t - e.timestamp < 300000) s.inhib -= sg(e.teamId); // 억제기는 5분 뒤 재생성
    }
    const dc = { [us]: 0, [them]: 0 };
    for (const e of M) if (e.timestamp <= t) {
      const k = killer(e), v = sg(k);
      if (e.monsterType === 'DRAGON' && e.monsterSubType !== 'ELDER_DRAGON') { s.drag += v; dc[k] = (dc[k] || 0) + 1; const dt = `drag${(e.monsterSubType || '').replace('_DRAGON', '')}`; if (dt in s) s[dt] += v; }
      else if (e.monsterType === 'ATAKHAN') s.atakhan += v;
      else if (e.monsterSubType === 'ELDER_DRAGON' && t - e.timestamp < 150000) s.elder += v;
      else if (e.monsterType === 'BARON_NASHOR' && t - e.timestamp < 180000) s.baron += v;
      else if (e.monsterType === 'HORDE') s.grubs += v;
      else if (e.monsterType === 'RIFTHERALD') s.herald += v;
    }
    s.soul = (dc[us] >= 4 ? 1 : 0) - (dc[them] >= 4 ? 1 : 0);
    for (const [tm, a, b] of deadT) if (t >= a && t < b) { s.dead -= sg(tm); s.deadTime -= sg(tm) * (b - t) / 30000; } // 상대가 죽어 있으면 +
    // ── v3 추가 특성 ──
    const i = Math.floor(t / 60000);
    s.min = t / 60000;
    let cs = 0, lvl = 0, dmg = 0, hpU = 0, hpT = 0, nU = 0, nT = 0, mxU = 0, mxT = 0;
    const deadIds = new Set(K.filter((e, k) => t >= deadT[k][1] && t < deadT[k][2]).map((e) => String(e.victimId)));
    for (const [id, pf] of Object.entries(f)) {
      const v = sg(team[id]);
      cs += v * ((pf.minionsKilled || 0) + (pf.jungleMinionsKilled || 0)); lvl += v * (pf.level || 0); dmg += v * (pf.dmg || 0);
      if (v > 0) mxU = Math.max(mxU, pf.level || 0); else mxT = Math.max(mxT, pf.level || 0);
      if (!deadIds.has(id) && pf.hpMax) { if (v > 0) { hpU += pf.hp / pf.hpMax; nU++; } else { hpT += pf.hp / pf.hpMax; nT++; } }
    }
    s.cs = cs / 100; s.lvl = lvl; s.maxLvl = mxU - mxT; s.dmgDone = dmg / 10000;
    s.hp = (nU ? hpU / nU : 1) - (nT ? hpT / nT : 1);
    s.aliveUs = 5 - deadT.filter(([tm, a, b]) => tm === us && t >= a && t < b).length; s.aliveThem = 5 - deadT.filter(([tm, a, b]) => tm === them && t >= a && t < b).length;
    let leg = 0; for (const e of itemEv) { if (e.timestamp > t) break; const id = e.type === 'ITEM_UNDO' ? e.beforeId : e.itemId; if (LEG(id)) leg += sg(team[e.participantId]) * (e.type === 'ITEM_PURCHASED' ? 1 : -1); }
    s.legend = leg;
    let wd = 0, wk = 0; for (const e of wardEv) { if (e.timestamp > t) break; if (t - e.timestamp < 180000) wd += sg(team[e.creatorId]); }
    for (const e of wardKillEv) { if (e.timestamp > t) break; if (t - e.timestamp < 180000) wk += sg(team[e.killerId]); }
    s.wards3 = wd; s.wardKills3 = wk;
    let kd = 0, kd2 = 0; for (const e of K) { if (e.timestamp > t) break; const v = -sg(team[e.victimId]); kd += v; if (t - e.timestamp < 120000) kd2 += v; }
    s.kills = kd; s.kills2m = kd2;
    s.mom2 = (tgold(i, us) - tgold(i - 2, us)) / 1000; s.mom5 = (tgold(i, us) - tgold(i - 5, us)) / 1000;
    let bl = 0, el = 0; for (const e of M) { if (e.timestamp > t) break; const v = sg(killer(e));
      if (e.monsterType === 'BARON_NASHOR') bl += v * Math.max(0, 180000 - (t - e.timestamp)) / 180000; if (e.monsterSubType === 'ELDER_DRAGON') el += v * Math.max(0, 150000 - (t - e.timestamp)) / 150000; }
    s.baronLeft = bl; s.elderLeft = el; s.dragUs = dc[us] || 0; s.dragThem = dc[them] || 0;
    let nx = 0, inhAll = 0; for (const e of B) { if (e.timestamp > t) break; if (e.towerType === 'NEXUS_TURRET') nx -= sg(e.teamId); if (e.buildingType === 'INHIBITOR_BUILDING') inhAll -= sg(e.teamId); }
    s.towNexus = nx; s.inhibEver = inhAll;
    return s;
  };
}
export const wpOf = (s, t, model = WP_MODEL) => {
  if (!model || !s) return null;
  const w = model.w[bucketOf(t / 60000)], F = model.feats || WP_FEATS_V1;
  let z = 0;
  for (let i = 0; i < F.length; i++) z += w[i] * (s[F[i]] || 0);
  return 1 / (1 + Math.exp(-z));
};
