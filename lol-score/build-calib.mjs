// 점수 보정표 만들기: OP.GG 랭크 표본에 점수를 매겨 포지션별 원점수 분포(백분위 0~100)를 저장
// 이긴 판·진 판을 따로 저장해, 같은 결과끼리 비교합니다 (이겨서 좋아 보이는 효과 제거)
// 사용: node build-calib.mjs [게임 수=2500]   (먼저 collect-opgg-games.mjs로 .cache/games.jsonl 수집)
import { readFileSync, writeFileSync } from 'node:fs';
import { toMatch } from './opgg.js';

writeFileSync(new URL('./score-calib.js', import.meta.url), 'export const SCORE_CALIB = null;\n'); // 보정 없이 원점수 계산
const { scoreAll } = await import('./engine.js');
const N = +process.argv[2] || 2500;
const all = readFileSync(new URL('./.cache/games.jsonl', import.meta.url), 'utf8').split('\n').filter(Boolean);
const step = Math.max(1, Math.floor(all.length / N));
const lines = all.filter((_, i) => i % step === 0).slice(0, N);
const entries = lines.map((l) => {
  const g = JSON.parse(l);
  return { match: toMatch({ id: g.id, game_length_second: g.len, created_at: g.at, game_map: 'SUMMONERS_RIFT',
    teams: g.teams.map((t) => ({ key: t.key, game_stat: t.s, participants: t.p.map((q) => ({ team_key: t.key, champion_name: q.c, position: q.pos, items: q.it, spells: q.sp, stats: q.s })) })) }) };
});
const rows = scoreAll(entries).filter((r) => !r.remake && r.role);
const qs = (v) => { v = v.slice().sort((a, b) => a - b); return Array.from({ length: 101 }, (_, i) => { const x = (v.length - 1) * i / 100, lo = Math.floor(x); return +(v[lo] + ((v[Math.min(v.length - 1, lo + 1)] - v[lo]) * (x - lo))).toFixed(2); }); };
const pos = {};
for (const P of ['TOP', 'JUNGLE', 'MIDDLE', 'BOTTOM', 'UTILITY']) {
  const L = rows.filter((r) => r.role === P);
  pos[P] = qs(L.map((r) => r.raw));
  pos[`${P}|W`] = qs(L.filter((r) => r.win).map((r) => r.raw)); // 이긴 판끼리
  pos[`${P}|L`] = qs(L.filter((r) => !r.win).map((r) => r.raw)); // 진 판끼리
}
const out = { builtAt: new Date().toISOString(), games: lines.length, n: rows.length, pos, all: qs(rows.map((r) => r.raw)) };
writeFileSync(new URL('./score-calib.js', import.meta.url), `// 자동 생성: node build-calib.mjs (OP.GG 랭크 ${lines.length}판, ${rows.length}명)\nexport const SCORE_CALIB = ${JSON.stringify(out)};\n`);
console.log(`보정표: ${lines.length}판 ${rows.length}명`, Object.fromEntries(Object.entries(pos).filter(([k]) => !k.includes('|')).map(([k, v]) => [k, `p50 ${v[50]} p90 ${v[90]} p97 ${v[97]}`])));
