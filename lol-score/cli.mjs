#!/usr/bin/env node
// 최근 경기를 받아 점수를 매깁니다. Node 18 이상.
//
// OP.GG에서 받기 (키 필요 없음, 최근 최대 20판):
//   node cli.mjs --id "닉네임#KR1" [--region KR] [--count 20] [--out ./data]
//
// Riot API에서 받기 (개발용 키 필요, 타임라인 분석까지 가능):
//   node cli.mjs --id "닉네임#KR1" --key RGAPI-xxxx [--count 20] [--timeline] [--out ./data]
//   (키는 환경변수 RIOT_API_KEY 로도 줄 수 있습니다. https://developer.riotgames.com)
//
// --out 폴더에 저장된 JSON은 index.html 에 그대로 올릴 수 있습니다.
import { scoreAll, ROLE_KO, setCompareTier } from './engine.js';
import { fetchOpgg, httpCaller } from './opgg.js';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

const args = Object.fromEntries(process.argv.slice(2).reduce((acc, a, i, arr) => {
  if (a.startsWith('--')) acc.push([a.slice(2), arr[i + 1] && !arr[i + 1].startsWith('--') ? arr[i + 1] : true]);
  return acc;
}, []));
const riotId = args.id;
if (!riotId || !String(riotId).includes('#')) {
  console.error('사용법: node cli.mjs --id "닉네임#태그" [--region KR] [--count 20] [--out ./data]   (OP.GG)');
  console.error('        node cli.mjs --id "닉네임#태그" --key RGAPI-... [--timeline] [--out ./data]   (Riot API)');
  console.error('        옵션: --riot (키를 프록시가 넣어 주는 환경) · --tier GOLD|ALL (비교 티어, 기본은 경기 평균 티어/내 티어)');
  process.exit(1);
}
const [name, tag] = String(riotId).split('#');
const key = args.key || process.env.RIOT_API_KEY || (args.riot ? 'proxy-injected' : null); // --riot: 프록시가 키를 넣어 주는 환경
const count = Number(args.count) || 20;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const progress = (i, n) => process.stderr.write(`\r${i}/${n}`);

let entries, focus;
if (key && args.source !== 'opgg') {
  const region = args.region && args.region.length > 3 ? args.region : 'asia'; // 한국 서버는 asia
  const api = async (path, host = region) => {
    for (let attempt = 0; attempt < 5; attempt++) {
      const res = await fetch(`https://${host}.api.riotgames.com${path}`, { headers: { 'X-Riot-Token': key } });
      if (res.status === 429) { await sleep((Number(res.headers.get('retry-after')) || 10) * 1000); continue; }
      if (!res.ok) throw new Error(`${res.status} ${res.statusText} — ${path}`);
      await sleep(1250); // 개발용 키 한도(2분에 100회) 안에서 천천히
      return res.json();
    }
    throw new Error('요청 한도 초과가 계속됩니다');
  };
  const acc = await api(`/riot/account/v1/accounts/by-riot-id/${encodeURIComponent(name)}/${encodeURIComponent(tag)}`);
  const ids = await api(`/lol/match/v5/matches/by-puuid/${acc.puuid}/ids?start=0&count=${Math.min(100, count)}${args.queue ? '&queue=' + args.queue : ''}`);
  console.error(`Riot API · ${name}#${tag}: 경기 ${ids.length}개를 받는 중…`);
  entries = [];
  for (const [i, id] of ids.entries()) {
    const match = await api(`/lol/match/v5/matches/${id}`);
    const timeline = args.timeline ? await api(`/lol/match/v5/matches/${id}/timeline`) : undefined;
    entries.push({ match, timeline });
    progress(i + 1, ids.length);
  }
  focus = (p) => p.puuid === acc.puuid;
  // 내 솔로 랭크 티어 → 그 티어 기준으로 비교
  const league = await api(`/lol/league/v4/entries/by-puuid/${acc.puuid}`, args.platform || 'kr').catch(() => null);
  const solo = (league || []).find((e) => e.queueType === 'RANKED_SOLO_5x5');
  if (solo) { for (const e of entries) e.match.info._tier = solo.tier; console.error(`\n솔로 랭크: ${solo.tier} ${solo.rank || ''}`); }
} else {
  const region = String(args.region || 'KR').toUpperCase();
  console.error(`OP.GG · ${name}#${tag} (${region}): 최근 경기를 받는 중…`);
  const res = await fetchOpgg(httpCaller(), { gameName: name, tagLine: tag, region, limit: count, onProgress: progress });
  entries = res.entries;
  if (!entries.length) { console.error('\n경기를 찾지 못했습니다. 닉네임·태그·서버를 확인하세요.'); process.exit(1); }
  if (res.partial) console.error(`\n${res.partial}판은 상세 정보를 못 받아 본인 기록만으로 계산했습니다.`);
  console.error(`\nOP.GG 페이지: ${res.opggUrl}`);
  const lower = (s) => String(s || '').toLowerCase().replace(/\s/g, '');
  focus = (p) => p._target || (lower(p.riotIdGameName) === lower(name) && lower(p.riotIdTagline) === lower(tag));
}
console.error('');

if (args.out) {
  await mkdir(args.out, { recursive: true });
  for (const { match, timeline } of entries) {
    const file = String(match.metadata.matchId).replace(/[^\w.-]/g, '_');
    await writeFile(join(args.out, `${file}.json`), JSON.stringify(match));
    if (timeline) await writeFile(join(args.out, `${file}_timeline.json`), JSON.stringify(timeline));
  }
  console.error(`JSON 저장: ${args.out}`);
}

if (args.tier) setCompareTier(String(args.tier).toUpperCase()); // --tier GOLD / ALL
const rows = scoreAll(entries).filter((r) => focus(r.p));
const pad = (s, n) => String(s).padEnd(n);
console.log(`\n${pad('날짜', 11)}${pad('챔피언', 10)}${pad('역할', 6)}${pad('결과', 5)}${pad('K/D/A', 10)}${pad('점수', 7)}${pad('단계', 8)}${pad('상위', 7)}${pad('비슷한 플레이 승률', 12)}OP.GG`);
for (const r of rows) {
  const d = new Date(r.match.info.gameCreation);
  console.log(
    pad(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`, 11) +
    pad(r.p.championName, 10) + pad(ROLE_KO[r.role], 6) + pad(r.remake ? '-' : r.win ? '승' : '패', 5) +
    pad(`${r.p.kills}/${r.p.deaths}/${r.p.assists}`, 10) + pad(r.score.toFixed(1), 7) + pad(r.tier.name, 8) + pad(r.pctile != null ? `${Math.max(0.1, (1 - r.pctile) * 100).toFixed(1)}%` : '-', 7) +
    pad(`${Math.round(r.sim.p * 100)}%`, 12) + (r.p._opScore != null ? r.p._opScore.toFixed(1) : '') +
    (r.flags.length ? `  ⚠ ${r.flags.map((f) => f.text).join(', ')}` : ''),
  );
}
const valid = rows.filter((r) => !r.remake);
if (valid.length) console.log(`\n평균 ${(valid.reduce((s, r) => s + r.score, 0) / valid.length).toFixed(1)}점 (${valid.length}경기)`);
if (valid[0]) console.log(`비교 기준: ${valid[0].basis} · ${valid[0].ev.source === 'riot' ? 'Riot 상세 기록' : 'OP.GG 요약 기록'}${valid[0].pctSame ? ' · 같은 결과 70% + 승패 섞어 30%' : ''}`);
if (rows[0]?.missing?.length) console.log(`OP.GG에 없는 항목(${rows[0].missing.join(', ')})은 빼고 나머지 비중으로 계산했습니다.`);
