#!/usr/bin/env node
// Riot API로 최근 경기를 받아 점수를 매깁니다. Node 18 이상.
// 사용법:
//   node cli.mjs --id "닉네임#KR1" --key RGAPI-xxxx [--count 20] [--region asia] [--timeline] [--out ./data]
//   (키는 환경변수 RIOT_API_KEY 로도 줄 수 있습니다. 개발용 키: https://developer.riotgames.com)
// 받은 JSON은 --out 폴더에 저장되어 index.html 에 그대로 올릴 수 있습니다.
import { scoreAll, ROLE_KO } from './engine.js';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

const args = Object.fromEntries(process.argv.slice(2).reduce((acc, a, i, arr) => {
  if (a.startsWith('--')) acc.push([a.slice(2), arr[i + 1] && !arr[i + 1].startsWith('--') ? arr[i + 1] : true]);
  return acc;
}, []));
const key = args.key || process.env.RIOT_API_KEY;
const riotId = args.id;
if (!key || !riotId || !String(riotId).includes('#')) {
  console.error('사용법: node cli.mjs --id "닉네임#태그" --key RGAPI-... [--count 20] [--region asia] [--timeline] [--out ./data]');
  process.exit(1);
}
const region = args.region || 'asia'; // 한국 서버는 asia
const count = Math.min(100, Number(args.count) || 20);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function api(path) {
  for (let attempt = 0; attempt < 5; attempt++) {
    const res = await fetch(`https://${region}.api.riotgames.com${path}`, { headers: { 'X-Riot-Token': key } });
    if (res.status === 429) { await sleep((Number(res.headers.get('retry-after')) || 10) * 1000); continue; }
    if (!res.ok) throw new Error(`${res.status} ${res.statusText} — ${path}`);
    await sleep(1250); // 개발용 키 한도(2분에 100회) 안에서 천천히
    return res.json();
  }
  throw new Error('요청 한도 초과가 계속됩니다');
}

const [name, tag] = String(riotId).split('#');
const acc = await api(`/riot/account/v1/accounts/by-riot-id/${encodeURIComponent(name)}/${encodeURIComponent(tag)}`);
const ids = await api(`/lol/match/v5/matches/by-puuid/${acc.puuid}/ids?start=0&count=${count}${args.queue ? '&queue=' + args.queue : ''}`);
console.error(`${name}#${tag}: 경기 ${ids.length}개를 받는 중…`);
const entries = [];
for (const [i, id] of ids.entries()) {
  const match = await api(`/lol/match/v5/matches/${id}`);
  const timeline = args.timeline ? await api(`/lol/match/v5/matches/${id}/timeline`) : undefined;
  entries.push({ match, timeline });
  process.stderr.write(`\r${i + 1}/${ids.length}`);
}
console.error('');

if (args.out) {
  await mkdir(args.out, { recursive: true });
  for (const { match, timeline } of entries) {
    await writeFile(join(args.out, `${match.metadata.matchId}.json`), JSON.stringify(match));
    if (timeline) await writeFile(join(args.out, `${match.metadata.matchId}_timeline.json`), JSON.stringify(timeline));
  }
  console.error(`JSON 저장: ${args.out}`);
}

const rows = scoreAll(entries).filter((r) => r.p.puuid === acc.puuid);
const pad = (s, n) => String(s).padEnd(n);
console.log(`\n${pad('날짜', 11)}${pad('챔피언', 12)}${pad('역할', 6)}${pad('결과', 5)}${pad('K/D/A', 10)}${pad('점수', 7)}${pad('단계', 8)}비슷한 플레이 승률`);
for (const r of rows) {
  const d = new Date(r.match.info.gameCreation);
  console.log(
    pad(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`, 11) +
    pad(r.p.championName, 12) + pad(ROLE_KO[r.role], 6) + pad(r.win ? '승' : '패', 5) +
    pad(`${r.p.kills}/${r.p.deaths}/${r.p.assists}`, 10) + pad(r.score.toFixed(1), 7) + pad(r.tier.name, 8) +
    `${Math.round(r.sim.p * 100)}%` + (r.flags.length ? `  ⚠ ${r.flags.map((f) => f.text).join(', ')}` : ''),
  );
}
const valid = rows.filter((r) => !r.remake);
if (valid.length) console.log(`\n평균 ${(valid.reduce((s, r) => s + r.score, 0) / valid.length).toFixed(1)}점 (${valid.length}경기)`);
