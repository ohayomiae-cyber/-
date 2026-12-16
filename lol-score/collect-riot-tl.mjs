#!/usr/bin/env node
// 이미 모은 경기(.cache/riot/<TIER>.jsonl.gz)의 타임라인을 '다시보기 분석'용으로 자세히 다시 받습니다. 이어받기 가능.
//   node collect-riot-tl.mjs [--per-tier 800]
// 결과: .cache/riot/<TIER>.tl2.jsonl.gz  (한 줄 = { id, tl })
// 기존 타임라인에 없던 것: 아이템 구매·되팔기·소모(포션·와드), 스킬 찍은 순서, 들고 있던 골드, 받은 피해, CC 맞은 시간,
//                          체력, 첫 킬·멀티킬·솔로킬, 용 영혼, 피해를 준 적 목록(누구에게 잡혔는지)
import { existsSync, readFileSync } from 'node:fs';
import { appendFile } from 'node:fs/promises';
import { gzipSync, gunzipSync, constants } from 'node:zlib';

const args = Object.fromEntries(process.argv.slice(2).reduce((a, x, i, arr) => (x.startsWith('--') && a.push([x.slice(2), arr[i + 1]]), a), []));
const PER_TIER = Number(args['per-tier'] || 800);
const KEY = process.env.RIOT_API_KEY || 'proxy-injected';
const TIERS = ['IRON', 'BRONZE', 'SILVER', 'GOLD', 'PLATINUM', 'EMERALD', 'DIAMOND', 'MASTER', 'GRANDMASTER', 'CHALLENGER'];
const dir = new URL('./.cache/riot/', import.meta.url);
const f = (n) => new URL(n, dir);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const log = (...a) => console.log(new Date().toISOString().slice(11, 19), ...a);
const gunz = (buf) => gunzipSync(buf, { finishFlush: constants.Z_SYNC_FLUSH }).toString();
const readLines = (name) => (existsSync(f(name)) ? gunz(readFileSync(f(name))).split('\n').filter(Boolean).flatMap((l) => { try { return [JSON.parse(l)]; } catch { return []; } }) : []);

const LIMITS = [[20, 1000], [100, 120000]];
const hist = [];
async function slot() {
  for (;;) {
    const now = Date.now();
    while (hist.length && now - hist[0] > 120000) hist.shift();
    let wait = 0;
    for (const [n, ms] of LIMITS) { const recent = hist.filter((t) => now - t < ms); if (recent.length >= n) wait = Math.max(wait, recent[recent.length - n] + ms - now + 50); }
    if (!wait) { hist.push(now); return; }
    await sleep(wait);
  }
}
let fails401 = 0;
async function api(path) {
  for (let attempt = 0; attempt < 6; attempt++) {
    await slot();
    let res;
    try { res = await fetch(`https://asia.api.riotgames.com${path}`, { headers: { 'X-Riot-Token': KEY } }); } catch (e) { log('연결 오류', e.message); await sleep(3000 * (attempt + 1)); continue; }
    if (res.status === 429) { const s = Number(res.headers.get('retry-after')) || 10; log(`429 → ${s}초 대기`); await sleep(s * 1000); continue; }
    if (res.status === 401 || res.status === 403) { if (++fails401 >= 5) { log('중단: 키가 거부됨', res.status); process.exit(3); } await sleep(5000); continue; }
    fails401 = 0;
    if (res.status === 404) return null;
    if (res.status >= 500) { await sleep(2000 * (attempt + 1)); continue; }
    try { return await res.json(); } catch (e) { log('응답 읽기 오류', e.message); await sleep(2000); }
  }
  return null;
}

const DROP_EV = new Set(['PAUSE_END', 'GAME_END']);
const EV_KEYS = ['participantId', 'killerId', 'victimId', 'creatorId', 'killerTeamId', 'teamId', 'monsterType', 'monsterSubType', 'wardType', 'buildingType', 'laneType', 'towerType',
  'assistingParticipantIds', 'position', 'itemId', 'beforeId', 'afterId', 'goldGain', 'skillSlot', 'levelUpType', 'level', 'killType', 'multiKillLength', 'killStreakLength', 'bounty', 'shutdownBounty', 'name', 'actualStartTime'];
const slimTl = (t) => ({
  info: {
    frameInterval: t.info.frameInterval,
    frames: t.info.frames.map((fr) => ({
      timestamp: fr.timestamp,
      participantFrames: Object.fromEntries(Object.entries(fr.participantFrames || {}).map(([id, p]) => [id, {
        totalGold: p.totalGold, currentGold: p.currentGold, xp: p.xp, level: p.level, minionsKilled: p.minionsKilled, jungleMinionsKilled: p.jungleMinionsKilled,
        position: p.position, cc: p.timeEnemySpentControlled, dmg: p.damageStats?.totalDamageDoneToChampions, taken: p.damageStats?.totalDamageTaken,
        hp: p.championStats?.health, hpMax: p.championStats?.healthMax,
      }])),
      events: (fr.events || []).filter((e) => !DROP_EV.has(e.type)).map((e) => {
        const o = { type: e.type, timestamp: e.timestamp };
        for (const k of EV_KEYS) if (e[k] !== undefined) o[k] = e[k];
        // 죽기 전에 내가 넣은 피해 합계 (저항 없이 죽었는지)
        if (e.victimDamageDealt) o.victimDamageDealt = [{ trueDamage: e.victimDamageDealt.reduce((s, d) => s + (d.physicalDamage || 0) + (d.magicDamage || 0) + (d.trueDamage || 0), 0) }];
        // 누가 얼마나 때려서 잡았는지 (참가자별 합계)
        if (e.victimDamageReceived) {
          const by = {};
          for (const d of e.victimDamageReceived) if (d.participantId) by[d.participantId] = (by[d.participantId] || 0) + (d.physicalDamage || 0) + (d.magicDamage || 0) + (d.trueDamage || 0);
          o.dmgBy = by;
          // 포탑에게 받은 피해 · 상대 궁극기(R)에 맞은 피해(시전자별)
          const sum = (d) => (d.physicalDamage || 0) + (d.magicDamage || 0) + (d.trueDamage || 0);
          o.towerDmg = e.victimDamageReceived.filter((d) => d.type === 'TOWER').reduce((s, d) => s + sum(d), 0);
          const ub = {};
          for (const d of e.victimDamageReceived) if (d.participantId && d.spellSlot === 3) ub[d.participantId] = (ub[d.participantId] || 0) + sum(d);
          if (Object.keys(ub).length) o.ultBy = ub;
        }
        // 죽은 사람이 궁극기(R)로 피해를 준 상대(대상별)
        if (e.victimDamageDealt) {
          const ut = {};
          for (const d of e.victimDamageDealt) if (d.participantId && d.spellSlot === 3 && d.type === 'OTHER') ut[d.participantId] = (ut[d.participantId] || 0) + (d.physicalDamage || 0) + (d.magicDamage || 0) + (d.trueDamage || 0);
          if (Object.keys(ut).length) o.ultTo = ut;
        }
        return o;
      }),
    })),
  },
});

const t0 = Date.now();
let got = 0;
const todo = {};
for (const T of TIERS) {
  const have = new Set(readLines(`${T}.tl2.jsonl.gz`).map((x) => x.id));
  todo[T] = readLines(`${T}.jsonl.gz`).slice(0, PER_TIER).map((x) => x.match.metadata.matchId).filter((id) => !have.has(id));
  log(`${T}: 받을 타임라인 ${todo[T].length}개 (이미 ${have.size}개)`);
}
const total = Object.values(todo).reduce((s, l) => s + l.length, 0);
for (;;) {
  const active = TIERS.filter((T) => todo[T].length);
  if (!active.length) break;
  for (const T of active) {
    const id = todo[T].shift();
    try {
      const tl = await api(`/lol/match/v5/matches/${id}/timeline`);
      if (!tl?.info?.frames) continue;
      await appendFile(f(`${T}.tl2.jsonl.gz`), gzipSync(JSON.stringify({ id, tl: slimTl(tl) }) + '\n'));
      got++;
      if (got % 50 === 0) {
        const rate = got / ((Date.now() - t0) / 3600000);
        log(`진행 ${got}/${total} · 시간당 ${Math.round(rate)}개 · 남은 예상 ${((total - got) / rate).toFixed(1)}시간`);
      }
    } catch (e) { log('건너뜀', id, e.message); }
  }
}
log('완료', got);
