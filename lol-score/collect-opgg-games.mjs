#!/usr/bin/env node
// OP.GG에서 실제 랭크 게임을 대량으로 모읍니다 (이어받기 가능). 결과는 .cache/ 에 쌓이고,
// build-guide.mjs 가 이것으로 '플레이에 따른 승률'과 챔피언별 기준(opgg-guide.js)을 만듭니다.
//   node collect-opgg-games.mjs [--region KR] [--players 10] [--games 8000] [--conc 4]
// 순서: 챔피언별 랭킹 상위 플레이어 → 그 플레이어들의 최근 랭크 게임 → 게임마다 10명 상세 + 챔피언·포지션별 빌드/룬/카운터
import { httpCaller, parseOpgg } from './opgg.js';
import { OPGG_BENCH } from './opgg-bench.js';
import { mkdir, readFile, writeFile, appendFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';

const args = Object.fromEntries(process.argv.slice(2).reduce((a, x, i, arr) => (x.startsWith('--') && a.push([x.slice(2), arr[i + 1]]), a), []));
const region = (args.region || 'KR').toUpperCase();
const PER_CHAMP = Number(args.players || 10);
const MAX_GAMES = Number(args.games || 8000);
const CONC = Number(args.conc || 4);
const dir = new URL('./.cache/', import.meta.url);
await mkdir(dir, { recursive: true });
const f = (n) => new URL(n, dir);
const call = httpCaller();
const CA = 'lol-score-collector/1.0';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const ask = async (tool, a, tries = 4) => {
  for (let t = 0; ; t++) {
    try { return parseOpgg(await call(tool, { client_app: CA, ...a })); }
    catch (e) { if (t + 1 >= tries || /Invalid|not found|찾을 수/i.test(e.message)) throw e; await sleep(2000 * (t + 1)); }
  }
};
async function pool(items, n, fn, label) {
  let i = 0, done = 0, fail = 0;
  const t0 = Date.now();
  await Promise.all(Array.from({ length: n }, async () => {
    while (i < items.length) {
      const k = i++;
      try { await fn(items[k]); } catch { fail++; }
      done++;
      if (done % 25 === 0 || done === items.length) console.error(`  ${label} ${done}/${items.length} (실패 ${fail}, ${Math.round((Date.now() - t0) / 1000)}초)`);
    }
  }));
}
const readJson = async (n, d) => (existsSync(f(n)) ? JSON.parse(await readFile(f(n), 'utf8')) : d);
const snake = (s) => s.normalize('NFKD').replace(/[^A-Za-z0-9 ]/g, '').trim().replace(/\s+/g, '_').toUpperCase();

// 0) 챔피언 영문 이름 (OP.GG 도구 이름 형식)
const en = (await ask('lol_list_champions', { lang: 'en_US', desired_output_fields: ['data.champions[].{champion_id,name}'] })).data.champions;
const enById = Object.fromEntries(en.map((c) => [c.champion_id, c.name]));
const champs = Object.entries(OPGG_BENCH.champs).map(([key, c]) => ({ key, ko: c.ko, op: snake(enById[c.id] || key), pos: c.pos || {} }));

// 1) 시드 플레이어
let players = await readJson('players.json', null);
if (!players) {
  console.error(`1) 챔피언 ${champs.length}명의 랭킹 상위 ${PER_CHAMP}명`);
  const set = new Map();
  await pool(champs, CONC, async (c) => {
    const d = await ask('lol_list_champion_leaderboard', { region, champion: c.op, desired_output_fields: ['leaderboard[].summoner.{game_name,tagline}'] });
    for (const e of (d?.leaderboard || []).slice(0, PER_CHAMP)) if (e.summoner?.game_name) set.set(`${e.summoner.game_name}#${e.summoner.tagline}`, e.summoner);
  }, '랭킹');
  players = [...set.values()];
  await writeFile(f('players.json'), JSON.stringify(players));
}
console.error(`   플레이어 ${players.length}명`);

// 2) 플레이어별 최근 랭크 게임 목록
let gameIds = await readJson('gameids.json', null);
if (!gameIds) {
  console.error('2) 최근 게임 목록');
  const m = new Map();
  await pool(players, CONC, async (p) => {
    const d = await ask('lol_list_summoner_matches', { game_name: p.game_name, tag_line: p.tagline, region, limit: 20, desired_output_fields: ['data.game_history[].{id,created_at,game_type,game_map,game_length_second}', 'data.game_history[].average_tier_info.tier'] });
    for (const g of d?.data?.game_history || []) {
      if (g.game_map !== 'SUMMONERS_RIFT' || !/RANKED/.test(g.game_type || '') || g.game_length_second < 900) continue;
      m.set(g.id, { id: g.id, at: g.created_at, tier: g.average_tier_info?.tier });
    }
  }, '목록');
  gameIds = [...m.values()];
  await writeFile(f('gameids.json'), JSON.stringify(gameIds));
}
console.error(`   서로 다른 랭크 게임 ${gameIds.length}판`);

// 3) 게임 상세 (10명) → games.jsonl 에 한 줄씩 (이어받기)
const have = new Set();
if (existsSync(f('games.jsonl'))) for (const l of (await readFile(f('games.jsonl'), 'utf8')).split('\n')) if (l) have.add(JSON.parse(l).id);
const todo = gameIds.filter((g) => !have.has(g.id)).slice(0, Math.max(0, MAX_GAMES - have.size));
console.error(`3) 게임 상세: 이미 ${have.size}판, 이번에 ${todo.length}판`);
const T = 'data.game_detail.teams[]', P = T + '.participants[]';
await pool(todo, CONC, async (g) => {
  const d = await ask('lol_get_summoner_game_detail', { region, game_id: g.id, created_at: g.at, desired_output_fields: [
    'data.game_detail.{id,created_at,game_length_second,game_type}', 'data.game_detail.average_tier_info.tier', `${T}.key`,
    `${T}.game_stat.{baron_kill,champion_kill,dragon_kill,horde_kill,is_win,rift_herald_kill,tower_kill}`,
    `${P}.{champion_name,items[],position,spells[],team_key}`, `${P}.rune.{primary_rune_id,secondary_page_id}`,
    `${P}.stats.{assist,death,kill,gold_earned,minion_kill,neutral_minion_kill,op_score,result,time_ccing_others,total_damage_dealt_to_champions,total_damage_taken,total_heal,vision_wards_bought_in_game,ward_place,largest_multi_kill}`] }, 2);
  const gd = d?.data?.game_detail;
  if (!gd?.teams) throw new Error('빈 상세');
  const row = { id: g.id, len: gd.game_length_second, tier: gd.average_tier_info?.tier || g.tier, at: gd.created_at,
    teams: gd.teams.map((t) => ({ key: t.key, s: t.game_stat, p: (t.participants || []).map((q) => ({ c: q.champion_name, pos: q.position, it: q.items, sp: q.spells, ru: q.rune && [q.rune.primary_rune_id, q.rune.secondary_page_id], s: q.stats })) })) };
  await appendFile(f('games.jsonl'), JSON.stringify(row) + '\n');
}, '상세');

// 4) 챔피언·포지션별 빌드·룬·주문·스킬·카운터
const builds = await readJson('builds.json', {});
const opPos = { TOP: 'top', JUNGLE: 'jungle', MIDDLE: 'mid', BOTTOM: 'adc', UTILITY: 'support' };
const pairs = champs.flatMap((c) => Object.entries(c.pos).filter(([, v]) => (v.roleRate || 0) >= 0.05 || (v.play || 0) >= 3000).map(([P]) => ({ c, P }))).filter(({ c, P }) => !builds[`${c.key}|${P}`]);
console.error(`4) 빌드·카운터: ${pairs.length}개 챔피언·포지션`);
await pool(pairs, CONC, async ({ c, P }) => {
  const d = await ask('lol_get_champion_analysis', { game_mode: 'ranked', champion: c.op, position: opPos[P], lang: 'ko_KR', desired_output_fields: [
    'data.core_items.{ids[],ids_names[],pick_rate,play,win}', 'data.fourth_items[].{ids[],ids_names[],pick_rate,play,win}', 'data.boots.{ids[],ids_names[],pick_rate,play,win}',
    'data.starter_items.{ids_names[],pick_rate,play,win}', 'data.runes.{primary_page_name,primary_rune_names[],secondary_page_name,pick_rate,play,win}',
    'data.summoner_spells.{ids[],pick_rate,play,win}', 'data.skills.{order[],pick_rate,play,win}', 'data.skill_masteries.{ids[],pick_rate,play,win}',
    'data.strong_counters', 'data.weak_counters[].{champion_name,play,win_rate,my_win_rate}'] }, 2);
  builds[`${c.key}|${P}`] = d?.data || {};
}, '빌드');
await writeFile(f('builds.json'), JSON.stringify(builds));
console.error('완료. 다음: node build-guide.mjs');
