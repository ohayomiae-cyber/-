// 승리 확률(Win Probability) 모델: 경기 상태(시간·골드·경험치·포탑·억제기·용·영혼·바론/장로 버프·죽어 있는 인원)로 이길 확률을 추정합니다.
// 계수는 build-wp.mjs가 Riot 기록으로 학습해 wp-model.js에 씁니다. 상황 판단은 '선택 전후 승리 확률 변화'로 비교합니다.
import { WP_MODEL } from './wp-model.js';

export const WP_FEATS = ['gold', 'xp', 'towers', 'inhib', 'drag', 'soul', 'baron', 'elder', 'grubs', 'herald', 'dead'];
const RESPAWN = [6, 6, 8, 8, 10, 12, 16, 21, 26, 32.5, 35, 37.5, 40, 42.5, 45, 47.5, 50, 52.5];
export const WP_BUCKETS = [0, 10, 15, 20, 25, 30, 35, 40];
export const bucketOf = (min) => { let b = 0; for (let i = 0; i < WP_BUCKETS.length; i++) if (min >= WP_BUCKETS[i]) b = i; return b; };

// 시각 t(ms)의 상태: team 관점(우리 - 상대). 골드·경험치는 t 이전 마지막 1분 기록
export function makeStateFn(match, frames) {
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
  return (t, us) => {
    const them = us === 100 ? 200 : 100, sg = (tm) => (tm === us ? 1 : tm === them ? -1 : 0);
    const f = frames[Math.max(0, Math.min(frames.length - 1, Math.floor(t / 60000)))]?.participantFrames || {};
    let gold = 0, xp = 0;
    for (const [id, pf] of Object.entries(f)) { gold += sg(team[id]) * (pf.totalGold || 0); xp += sg(team[id]) * (pf.xp || 0); }
    const s = { gold: gold / 1000, xp: xp / 1000, towers: 0, inhib: 0, drag: 0, soul: 0, baron: 0, elder: 0, grubs: 0, herald: 0, dead: 0 };
    for (const e of B) if (e.timestamp <= t) {
      // BUILDING_KILL의 teamId는 부서진 건물의 팀 → 상대 건물이 부서지면 우리에게 +
      if (e.buildingType === 'TOWER_BUILDING') s.towers -= sg(e.teamId);
      else if (e.buildingType === 'INHIBITOR_BUILDING' && t - e.timestamp < 300000) s.inhib -= sg(e.teamId); // 억제기는 5분 뒤 재생성
    }
    const dc = { [us]: 0, [them]: 0 };
    for (const e of M) if (e.timestamp <= t) {
      const k = killer(e), v = sg(k);
      if (e.monsterType === 'DRAGON' && e.monsterSubType !== 'ELDER_DRAGON') { s.drag += v; dc[k] = (dc[k] || 0) + 1; }
      else if (e.monsterSubType === 'ELDER_DRAGON' && t - e.timestamp < 150000) s.elder += v;
      else if (e.monsterType === 'BARON_NASHOR' && t - e.timestamp < 180000) s.baron += v;
      else if (e.monsterType === 'HORDE') s.grubs += v;
      else if (e.monsterType === 'RIFTHERALD') s.herald += v;
    }
    s.soul = (dc[us] >= 4 ? 1 : 0) - (dc[them] >= 4 ? 1 : 0);
    for (const [tm, a, b] of deadT) if (t >= a && t < b) s.dead -= sg(tm); // 상대가 죽어 있으면 +
    return s;
  };
}
export const wpOf = (s, t, model = WP_MODEL) => {
  if (!model || !s) return null;
  const w = model.w[bucketOf(t / 60000)];
  let z = 0;
  for (let i = 0; i < WP_FEATS.length; i++) z += w[i] * s[WP_FEATS[i]];
  return 1 / (1 + Math.exp(-z));
};
