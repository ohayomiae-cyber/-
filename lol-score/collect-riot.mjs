#!/usr/bin/env node
// Riot API로 티어별 솔로 랭크 경기(match-v5 + timeline-v5)를 골고루 모읍니다. 이어받기 가능.
//   RIOT_API_KEY=RGAPI-... node collect-riot.mjs [--per-tier 1000] [--per-player 8] [--patch 16.24 --since 2026-12-09] [--state state-16.24.json]
//   --patch: 그 패치 경기만 세고 모음(--since 이후 경기 ID만 요청) · 자세한 타임라인(<TIER>.tl2.jsonl.gz)도 같이 저장
// 결과: .cache/riot/<TIER>.jsonl.gz  (한 줄 = { tier, match(필요한 필드만), tl(줄인 타임라인) })
//       .cache/riot/state.json        (티어별 플레이어·경기 ID 목록, 진행 상황)
// 개발용 키 한도(지역별 2분에 100회·1초에 20회)를 지키고, 429면 Retry-After만큼 쉽니다.
import { mkdir, readFile, writeFile, appendFile } from 'node:fs/promises';
import { existsSync, readFileSync } from 'node:fs';
import { gzipSync, gunzipSync, constants as ZC } from 'node:zlib';
import { slimTlRich } from './riot-slim.mjs';

const args = Object.fromEntries(process.argv.slice(2).reduce((a, x, i, arr) => (x.startsWith('--') && a.push([x.slice(2), arr[i + 1]]), a), []));
const PER_TIER = Number(args['per-tier'] || 1000);
const PER_PLAYER = Number(args['per-player'] || 8);
const PATCH = args.patch || null, SINCE = args.since ? Math.floor(Date.parse(args.since) / 1000) : null, STATE = args.state || 'state.json';
const onPatch = (v) => !PATCH || String(v || '').startsWith(PATCH + '.');
const KEY = process.env.RIOT_API_KEY || 'proxy-injected'; // 프록시가 헤더를 실제 키로 바꿔 넣는 환경이면 아무 값이나
const TIERS = ['IRON', 'BRONZE', 'SILVER', 'GOLD', 'PLATINUM', 'EMERALD', 'DIAMOND', 'MASTER', 'GRANDMASTER', 'CHALLENGER'];
const DIVS = ['I', 'II', 'III', 'IV'];
const dir = new URL('./.cache/riot/', import.meta.url);
await mkdir(dir, { recursive: true });
const f = (n) => new URL(n, dir);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const log = (...a) => console.log(new Date().toISOString().slice(11, 19), ...a);

// ── 지역별 요청 한도 ──
const LIMITS = [[20, 1000], [100, 120000]];
const hist = {};
async function slot(host) {
  const h = (hist[host] ??= []);
  for (;;) {
    const now = Date.now();
    while (h.length && now - h[0] > 120000) h.shift();
    let wait = 0;
    for (const [n, ms] of LIMITS) {
      const recent = h.filter((t) => now - t < ms);
      if (recent.length >= n) wait = Math.max(wait, recent[recent.length - n] + ms - now + 50);
    }
    if (!wait) { h.push(now); return; }
    await sleep(wait);
  }
}
let fails401 = 0;
async function api(host, path) {
  for (let t = 0; t < 6; t++) {
    await slot(host);
    let res;
    try { res = await fetch(`https://${host}.api.riotgames.com${path}`, { headers: { 'X-Riot-Token': KEY } }); }
    catch (e) { log('네트워크 오류', e.message); await sleep(5000 * (t + 1)); continue; }
    if (res.status === 429) { const ra = Number(res.headers.get('retry-after')) || 10; log(`429 → ${ra}초 대기`); await sleep(ra * 1000 + 500); continue; }
    if (res.status === 401 || res.status === 403) {
      if (++fails401 >= 5) { log('키가 거절됩니다(만료되었을 수 있음). 중단합니다. 새 키를 넣고 다시 실행하면 이어받습니다.'); await save(); process.exit(3); }
      await sleep(30000); continue;
    }
    if (res.status === 404) return null;
    if (res.status >= 500) { await sleep(3000 * (t + 1)); continue; }
    if (!res.ok) throw new Error(`${res.status} ${path}`);
    fails401 = 0;
    try { return await res.json(); } // 응답 도중 연결이 끊기면 다시 시도
    catch (e) { log('응답 읽기 실패', e.message); await sleep(5000 * (t + 1)); continue; }
  }
  return null;
}

// ── 상태 ──
const state = existsSync(f(STATE)) ? JSON.parse(await readFile(f(STATE), 'utf8')) : { tiers: {} };
const save = () => writeFile(f(STATE), JSON.stringify(state));
const haveIds = new Set();
const count = {};
for (const T of TIERS) {
  count[T] = 0;
  if (existsSync(f(`${T}.jsonl.gz`))) for (const l of gunzipSync(readFileSync(f(`${T}.jsonl.gz`)), { finishFlush: ZC.Z_SYNC_FLUSH }).toString().split('\n')) { if (!l) continue; let x; try { x = JSON.parse(l); } catch { continue; } haveIds.add(x.match.metadata.matchId); if (onPatch(x.match.info.gameVersion)) count[T]++; }
}
log('이미 모은 경기', JSON.stringify(count));

// ── 1) 티어별 플레이어 표본 ──
const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const need = Math.ceil((PER_TIER / PER_PLAYER) * 1.6); // 겹치는 경기·빈 기록 감안
for (const T of TIERS) {
  const st = (state.tiers[T] ??= { players: [], pi: 0, queue: [] });
  if (st.players.length) continue;
  let list = [];
  if (['MASTER', 'GRANDMASTER', 'CHALLENGER'].includes(T)) {
    const d = await api('kr', `/lol/league/v4/${T.toLowerCase()}leagues/by-queue/RANKED_SOLO_5x5`);
    list = (d?.entries || []).map((e) => e.puuid).filter(Boolean);
  } else {
    for (const D of DIVS) {
      for (let page = 1; page <= 3; page++) { // 단계마다 여러 쪽에서 골고루
        const d = await api('kr', `/lol/league/v4/entries/RANKED_SOLO_5x5/${T}/${D}?page=${page * 3 - 2}`);
        if (!d?.length) break;
        list.push(...d.map((e) => e.puuid).filter(Boolean));
      }
    }
  }
  st.players = shuffle([...new Set(list)]).slice(0, ['MASTER', 'GRANDMASTER', 'CHALLENGER'].includes(T) ? Infinity : need); // 상위 티어는 인원이 적고 서로 같은 경기를 해서 전원 사용
  log(`${T}: 플레이어 ${st.players.length}명`);
  await save();
}

// ── 2) 줄인 경기·타임라인 ──
const P_DROP = new Set(['perks', 'missions']);
const slimMatch = (m) => ({
  metadata: { matchId: m.metadata.matchId },
  info: {
    gameCreation: m.info.gameCreation, gameDuration: m.info.gameDuration, gameVersion: m.info.gameVersion, mapId: m.info.mapId, queueId: m.info.queueId,
    teams: m.info.teams.map((t) => ({ teamId: t.teamId, win: t.win, objectives: t.objectives })),
    participants: m.info.participants.map((p) => Object.fromEntries(Object.entries(p).filter(([k, v]) => !P_DROP.has(k) && !k.startsWith('playerAugment') && !k.startsWith('playerSubteam') && v !== '' ))),
  },
});
const KEEP_EV = new Set(['ITEM_SOLD', 'CHAMPION_KILL', 'ELITE_MONSTER_KILL', 'WARD_PLACED', 'WARD_KILL', 'BUILDING_KILL', 'TURRET_PLATE_DESTROYED']);
const slimTl = (t) => ({
  info: {
    frameInterval: t.info.frameInterval,
    frames: t.info.frames.map((fr) => ({
      timestamp: fr.timestamp,
      participantFrames: Object.fromEntries(Object.entries(fr.participantFrames || {}).map(([id, p]) => [id, { totalGold: p.totalGold, xp: p.xp, level: p.level, minionsKilled: p.minionsKilled, jungleMinionsKilled: p.jungleMinionsKilled, position: p.position, dmg: p.damageStats?.totalDamageDoneToChampions }])),
      events: (fr.events || []).filter((e) => KEEP_EV.has(e.type)).map((e) => {
        const o = { type: e.type, timestamp: e.timestamp };
        for (const k of ['participantId', 'killerId', 'victimId', 'creatorId', 'killerTeamId', 'teamId', 'monsterType', 'monsterSubType', 'wardType', 'buildingType', 'laneType', 'towerType', 'assistingParticipantIds', 'position', 'itemId']) if (e[k] !== undefined) o[k] = e[k];
        if (e.victimDamageDealt) o.victimDamageDealt = [{ trueDamage: e.victimDamageDealt.reduce((s, d) => s + (d.physicalDamage || 0) + (d.magicDamage || 0) + (d.trueDamage || 0), 0) }];
        return o;
      }),
    })),
  },
});

// ── 3) 티어를 번갈아 가며 수집 (중간에 멈춰도 티어별로 고르게) ──
const t0 = Date.now();
let got = 0;
for (;;) {
  // 플레이어를 다 썼는데 목표에 못 미친 티어는 다른 쪽(페이지)에서 플레이어를 더 뽑음
  for (const T of TIERS) {
    const st = state.tiers[T];
    if (count[T] >= PER_TIER || st.queue.length || st.pi < st.players.length || (st.refill || 0) >= 6 || ['MASTER', 'GRANDMASTER', 'CHALLENGER'].includes(T)) continue;
    st.refill = (st.refill || 0) + 1;
    const have = new Set(st.players), add = [];
    for (const D of DIVS) { const d = await api('kr', `/lol/league/v4/entries/RANKED_SOLO_5x5/${T}/${D}?page=${st.refill * 3 + 2}`); for (const e of d || []) if (e.puuid && !have.has(e.puuid)) { have.add(e.puuid); add.push(e.puuid); } }
    st.players.push(...shuffle(add).slice(0, need));
    log(`${T}: 플레이어 ${add.length ? Math.min(need, add.length) : 0}명 추가`);
    await save();
  }
  const active = TIERS.filter((T) => count[T] < PER_TIER && (state.tiers[T].queue.length || state.tiers[T].pi < state.tiers[T].players.length));
  if (!active.length) break;
  for (const T of active) {
    const st = state.tiers[T];
    while (!st.queue.length && st.pi < st.players.length) {
      const puuid = st.players[st.pi++];
      const ids = await api('asia', `/lol/match/v5/matches/by-puuid/${puuid}/ids?queue=420&type=ranked&count=${PER_PLAYER}${SINCE ? `&startTime=${SINCE}` : ''}`);
      st.queue.push(...(ids || []).filter((id) => !haveIds.has(id)));
    }
    const id = st.queue.shift();
    if (!id || haveIds.has(id)) continue;
    haveIds.add(id);
    try {
    const m = await api('asia', `/lol/match/v5/matches/${id}`);
    if (!m?.info?.participants || m.info.participants.length !== 10 || m.info.gameDuration < 600 || !onPatch(m.info.gameVersion)) continue;
    const tl = await api('asia', `/lol/match/v5/matches/${id}/timeline`);
    const row = { tier: T, match: slimMatch(m), tl: tl?.info?.frames ? slimTl(tl) : null };
    // 자세한 타임라인을 먼저 쓰고(경기 줄이 있으면 짝이 있도록) 경기 줄을 씀
    if (tl?.info?.frames) await appendFile(f(`${T}.tl2.jsonl.gz`), gzipSync(JSON.stringify({ id, tl: slimTlRich(tl) }) + '\n'));
    await appendFile(f(`${T}.jsonl.gz`), gzipSync(JSON.stringify(row) + '\n'));
    count[T]++; got++;
    if (got % 25 === 0) {
      await save();
      const rate = got / ((Date.now() - t0) / 3600000);
      const left = TIERS.reduce((s, x) => s + Math.max(0, PER_TIER - count[x]), 0);
      log(`진행 ${TIERS.map((x) => `${x[0]}${x.slice(1, 3).toLowerCase()} ${count[x]}`).join(' ')} · 시간당 ${Math.round(rate)}판 · 남은 예상 ${(left / rate).toFixed(1)}시간`);
    }
    } catch (e) { log('경기 건너뜀', id, e.message); }
  }
}
await save();
log('완료', JSON.stringify(count));
