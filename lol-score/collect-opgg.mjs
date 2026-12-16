#!/usr/bin/env node
// OP.GG 공식 MCP 서버에서 챔피언·포지션별 기준 데이터를 모아 opgg-bench.js 로 저장합니다.
//   node collect-opgg.mjs [--region KR] [--out opgg-bench.js]
// 모으는 것:
//  - 포지션별 챔피언 메타(lol_list_lane_meta_champions): 평균 KDA, 승률, 픽률, 포지션 비율, 티어
//  - 챔피언 분석(lol_get_champion_analysis): 포지션마다 OP.GG 역할 비율(TANK/FIGHTER/SLAYER/MAGE/MARKSMAN/CONTROLLER), 피해 유형
//  - 챔피언 정보(lol_list_champion_details): 태그, 공격·방어·마법 성향
//  - 챔피언 랭킹(lol_list_champion_leaderboard): 상위 장인들의 누적 기록 → 분당 피해·받은 피해·CS·골드·제어 와드 프로필
import { httpCaller, parseOpgg } from './opgg.js';
import { writeFile } from 'node:fs/promises';

const args = Object.fromEntries(process.argv.slice(2).reduce((a, x, i, arr) => (x.startsWith('--') && a.push([x.slice(2), arr[i + 1]]), a), []));
const region = (args.region || 'KR').toUpperCase();
const out = args.out || new URL('./opgg-bench.js', import.meta.url);
const call = httpCaller();
const CA = 'lol-score-collector/1.0';
const ask = async (tool, a, tries = 3) => {
  for (let t = 0; ; t++) {
    try { return parseOpgg(await call(tool, { client_app: CA, ...a })); }
    catch (e) { if (t + 1 >= tries) throw e; await new Promise((r) => setTimeout(r, 1500 * (t + 1))); }
  }
};
async function pool(items, n, fn) {
  const res = new Array(items.length); let i = 0, done = 0;
  await Promise.all(Array.from({ length: n }, async () => {
    while (i < items.length) { const k = i++; try { res[k] = await fn(items[k]); } catch (e) { res[k] = { error: String(e.message || e) }; } done++; process.stderr.write(`\r  ${done}/${items.length}`); }
  }));
  process.stderr.write('\n');
  return res;
}
const POS = { top: 'TOP', jungle: 'JUNGLE', mid: 'MIDDLE', adc: 'BOTTOM', support: 'UTILITY', TOP: 'TOP', JUNGLE: 'JUNGLE', MID: 'MIDDLE', ADC: 'BOTTOM', SUPPORT: 'UTILITY' };
const snake = (en) => en.normalize('NFKD').replace(/[^A-Za-z0-9 ]/g, '').trim().replace(/\s+/g, '_').toUpperCase();
const r3 = (x) => Math.round(x * 1000) / 1000;

console.error('1) 챔피언 목록');
const ko = (await ask('lol_list_champions', { lang: 'ko_KR', desired_output_fields: ['data.champions[].{champion_id,key,name}'] })).data.champions;
const en = (await ask('lol_list_champions', { lang: 'en_US', desired_output_fields: ['data.champions[].{champion_id,key,name}'] })).data.champions;
const enName = Object.fromEntries(en.map((c) => [c.champion_id, c.name]));
const champs = ko.filter((c) => !c.key.includes('_')).map((c) => ({ id: c.champion_id, key: c.key, ko: c.name, op: snake(enName[c.champion_id] || c.key) }));
console.error(`   ${champs.length}명`);

console.error('2) 포지션별 메타');
const metaF = ['top', 'jungle', 'mid', 'adc', 'support'].map((p) => `data.positions.${p}[].{champion,play,kill,win_rate,pick_rate,role_rate,kda,tier}`);
const meta = (await ask('lol_list_lane_meta_champions', { position: 'all', lang: 'ko_KR', desired_output_fields: metaF })).data.positions;
const byKo = Object.fromEntries(champs.map((c) => [c.ko, c]));
for (const [p, list] of Object.entries(meta)) {
  for (const m of list || []) {
    const c = byKo[m.champion];
    if (!c) continue;
    (c.pos ??= {})[POS[p]] = { play: m.play, kda: m.kda, win: m.win_rate, pick: m.pick_rate, roleRate: m.role_rate, tier: m.tier };
  }
}

console.error('3) 챔피언 정보 (태그·성향)');
const batches = [];
for (let i = 0; i < champs.length; i += 10) batches.push(champs.slice(i, i + 10));
await pool(batches, 3, async (b) => {
  let d;
  try { d = await ask('lol_list_champion_details', { champions: b.map((c) => c.op), desired_output_fields: ['data.champions[].{id,key,tags[]}', 'data.champions[].info.{attack,defense,magic,difficulty}'] }); }
  catch { // 이름 하나가 틀리면 한 명씩
    for (const c of b) { try { const x = await ask('lol_list_champion_details', { champions: [c.op], desired_output_fields: ['data.champions[].{id,key,tags[]}', 'data.champions[].info.{attack,defense,magic,difficulty}'] }, 1); setInfo(x); } catch { c.opBad = true; } }
    return;
  }
  setInfo(d);
});
function setInfo(d) {
  for (const x of d?.data?.champions || []) {
    const c = champs.find((q) => q.id === Number(x.id) || q.key === x.key);
    if (c) { c.tags = x.tags; c.info = x.info && [x.info.attack, x.info.defense, x.info.magic, x.info.difficulty]; }
  }
}

console.error('4) 챔피언 분석 (포지션별 역할 비율·피해 유형)');
const main = (c) => Object.entries(c.pos || {}).sort((a, b) => b[1].play - a[1].play)[0]?.[0];
const opPos = { TOP: 'top', JUNGLE: 'jungle', MIDDLE: 'mid', BOTTOM: 'adc', UTILITY: 'support' };
const withPos = champs.filter((c) => c.pos && !c.opBad);
await pool(withPos, 4, async (c) => {
  const d = await ask('lol_get_champion_analysis', { game_mode: 'ranked', champion: c.op, position: opPos[main(c)], desired_output_fields: ['data.summary.positions[].name', 'data.summary.positions[].roles[].name', 'data.summary.positions[].roles[].stats.{role_rate,play}', 'data.damage_type'] });
  c.dmg = d?.data?.damage_type;
  for (const p of d?.data?.summary?.positions || []) {
    const P = POS[p.name];
    if (!P) continue;
    (c.pos[P] ??= {}).roles = Object.fromEntries((p.roles || []).filter((r) => r.stats?.role_rate > 0).map((r) => [r.name, r3(r.stats.role_rate)]));
  }
});

console.error(`5) 챔피언 랭킹 상위 장인 기록 (${region})`);
await pool(withPos, 4, async (c) => {
  const d = await ask('lol_list_champion_leaderboard', { region, champion: c.op, desired_output_fields: ['leaderboard[].most_champion_stat.{play,win,game_length_second,kill,death,assist,gold_earned,minion_kill,neutral_minion_kill,damage_taken,damage_dealt_to_champions,vision_wards_bought_in_game}'] });
  const s = { play: 0, win: 0, sec: 0, k: 0, d: 0, a: 0, g: 0, cs: 0, tk: 0, dm: 0, cw: 0 };
  for (const e of d?.leaderboard || []) {
    const m = e.most_champion_stat;
    if (!m?.game_length_second) continue;
    s.play += m.play; s.win += m.win; s.sec += m.game_length_second; s.k += m.kill; s.d += m.death; s.a += m.assist;
    s.g += m.gold_earned; s.cs += m.minion_kill + m.neutral_minion_kill; s.tk += m.damage_taken; s.dm += m.damage_dealt_to_champions; s.cw += m.vision_wards_bought_in_game;
  }
  if (s.play < 50) return;
  const min = s.sec / 60;
  c.lb = { games: s.play, win: r3(s.win / s.play), kda: r3((s.k + s.a) / Math.max(1, s.d)), dpm: Math.round(s.dm / min), tpm: Math.round(s.tk / min), cspm: r3(s.cs / min), gpm: Math.round(s.g / min), cwpm: r3(s.cw / min), kpm: r3(s.k / min), dthpm: r3(s.d / min) };
});

// 포지션 평균 프로필: 그 포지션이 주 포지션인 챔피언들의 상위 장인 기록을 판 수로 가중 평균
const posAvg = {};
for (const P of Object.keys(opPos)) {
  const keys = ['kda', 'dpm', 'tpm', 'cspm', 'gpm', 'cwpm', 'kpm', 'dthpm'];
  const acc = Object.fromEntries(keys.map((k) => [k, 0]));
  let w = 0;
  for (const c of champs) if (c.lb && main(c) === P) { const ww = c.pos[P].play; w += ww; for (const k of keys) acc[k] += c.lb[k] * ww; }
  posAvg[P] = Object.fromEntries(keys.map((k) => [k, r3(acc[k] / Math.max(1, w))]));
  // 전체 티어 평균 KDA (메타 데이터)
  let kw = 0, ks = 0;
  for (const c of champs) if (c.pos?.[P]?.kda && c.pos[P].play) { ks += c.pos[P].kda * c.pos[P].play; kw += c.pos[P].play; }
  posAvg[P].metaKda = r3(ks / Math.max(1, kw));
}

const data = { collectedAt: new Date().toISOString().slice(0, 10), region, source: 'OP.GG MCP (mcp-api.op.gg)', posAvg, champs: {} };
for (const c of champs) {
  if (!c.pos && !c.tags) continue;
  data.champs[c.key] = { id: c.id, ko: c.ko, tags: c.tags, info: c.info, dmg: c.dmg, pos: c.pos, lb: c.lb };
}
const n = Object.keys(data.champs).length, withLb = Object.values(data.champs).filter((c) => c.lb).length, withRoles = Object.values(data.champs).filter((c) => Object.values(c.pos || {}).some((p) => p.roles)).length;
await writeFile(out, `// 자동 생성: node collect-opgg.mjs (${data.collectedAt}, 출처 ${data.source})\n// 챔피언 ${n}명 · 역할 비율 ${withRoles}명 · 장인 프로필 ${withLb}명\nexport const OPGG_BENCH = ${JSON.stringify(data)};\n`);
console.error(`완료: 챔피언 ${n}명, 역할 비율 ${withRoles}명, 장인 프로필 ${withLb}명 → ${out}`);
console.error('포지션 평균:', JSON.stringify(posAvg));
