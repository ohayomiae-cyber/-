#!/usr/bin/env node
// 승리 확률 나무 모델(v3) 학습용 행 만들기 → .cache/wp-rows.csv  (python3 wp-train.py 가 읽음)
//   node wp-dump.mjs [티어당 경기 수]   (PATCH=16.24 처럼 패치 지정 가능)
// 한 경기의 30초마다 상태를 양 팀 관점으로 모두 넣음(대칭). 조합 세기·성장성은 5묶음 교차(자기 경기 결과 제외)
import { readFileSync, existsSync, writeFileSync } from 'node:fs';
import { gunzipSync, constants as Z } from 'node:zlib';
import { makeStateFn } from './wp.js';
const PATCH = process.env.PATCH || null, onPatch = (x) => !PATCH || String(x.match?.info?.gameVersion || '').startsWith(PATCH + '.');
const TIERS = ['IRON', 'BRONZE', 'SILVER', 'GOLD', 'PLATINUM', 'EMERALD', 'DIAMOND', 'MASTER', 'GRANDMASTER', 'CHALLENGER'];
const dir = new URL('./.cache/riot/', import.meta.url);
const rd = (f) => gunzipSync(readFileSync(f), { finishFlush: Z.Z_SYNC_FLUSH }).toString().split('\n').filter(Boolean).flatMap((l) => { try { return [JSON.parse(l)]; } catch { return []; } });
const perTier = Number(process.argv[2] || 800);
export const WP3_FEATS = ['min', 'gold', 'xp', 'unspent', 'cs', 'lvl', 'maxLvl', 'legend', 'dmgDone', 'hp', 'aliveUs', 'aliveThem', 'dead', 'deadTime', 'kills', 'kills2m', 'mom2', 'mom5',
  'towOuter', 'towInner', 'towBase', 'towNexus', 'inhib', 'inhibEver', 'dragUs', 'dragThem', 'dragFIRE', 'dragEARTH', 'dragWATER', 'dragAIR', 'dragHEXTECH', 'dragCHEMTECH', 'soul',
  'baronLeft', 'elderLeft', 'atakhan', 'grubs', 'herald', 'wards3', 'wardKills3', 'draft', 'scale'];
const G = [];
TIERS.forEach((T, ti) => {
  const f2 = new URL(`${T}.tl2.jsonl.gz`, dir);
  const rich = existsSync(f2) ? new Map(rd(f2).map((x) => [x.id, x.tl])) : new Map();
  rd(new URL(`${T}.jsonl.gz`, dir)).filter(onPatch).slice(0, perTier).forEach((x) => {
    const tl = rich.get(x.match.metadata.matchId), fr = tl?.info?.frames;
    if (!fr || x.match.info.gameDuration < 900 || x.match.info.participants.some((p) => p.gameEndedInEarlySurrender)) return;
    G.push({ match: x.match, fr, ti });
  });
  console.error(T, G.length);
});
// 챔피언 통계(5묶음 교차)
function champStats(games) {
  const SC = {}, DR = {};
  for (const g of games) { const m = g.match.info.gameDuration / 60;
    for (const p of g.match.info.participants) { const d = (DR[p.championName] ??= [0, 0]); d[0]++; d[1] += p.win ? 1 : 0;
      if (m >= 25 && m < 30) continue; const a = (SC[p.championName] ??= [0, 0, 0, 0]); if (m >= 30) { a[0]++; a[1] += p.win ? 1 : 0; } else { a[2]++; a[3] += p.win ? 1 : 0; } } }
  return { scale: Object.fromEntries(Object.entries(SC).filter(([, a]) => a[0] >= 20 && a[2] >= 20).map(([k, [nl, wl, ns, ws]]) => { const n = (nl * ns) / (nl + ns); return [k, +(((wl / nl - ws / ns) * n) / (n + 150)).toFixed(3)]; })),
    draft: Object.fromEntries(Object.entries(DR).filter(([, a]) => a[0] >= 20).map(([k, [n, w]]) => [k, +(((w / n - 0.5) * n) / (n + 200)).toFixed(3)])) };
}
G.forEach((g, i) => { g.fold = i % 5; });
const ALL = champStats(G), FOLD = [0, 1, 2, 3, 4].map((f) => champStats(G.filter((g) => g.fold !== f)));
writeFileSync(new URL('./.cache/wp-champ.json', import.meta.url), JSON.stringify(ALL));
const lines = ['game,fold,tier,y,' + WP3_FEATS.join(',')];
G.forEach((g, gi) => {
  const st = makeStateFn(g.match, g.fr, FOLD[g.fold]), win100 = g.match.info.teams?.find((t) => t.teamId === 100)?.win ? 1 : 0;
  const end = g.fr[g.fr.length - 1].timestamp;
  for (let t = 60000; t < end; t += 30000) for (const us of [100, 200]) {
    const s = st(t, us);
    lines.push(`${gi},${g.fold},${g.ti},${us === 100 ? win100 : 1 - win100},` + WP3_FEATS.map((k) => { const v = s[k] ?? 0; return Number.isInteger(v) ? v : v.toFixed(4); }).join(','));
  }
});
writeFileSync(new URL('./.cache/wp-rows.csv', import.meta.url), lines.join('\n'));
console.error(`행 ${lines.length - 1}개 · 경기 ${G.length}판`);
