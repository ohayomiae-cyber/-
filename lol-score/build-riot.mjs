#!/usr/bin/env node
// Riot API로 모은 티어별 경기(.cache/riot/*.jsonl.gz)로 기준을 만듭니다.
//   node build-riot.mjs           → riot-guide.js (티어·포지션별 '이기는 플레이', 티어별 기준치, 예상 승률 모델)
//                                 → riot-calib.js (티어별·출처별·승패별 점수 보정표)
// 시야 점수·와드 제거·오브젝트 관여·건물 피해·아군 회복/보호막·15분 맞라인 골드/CS/경험치 차이가 추가로 들어갑니다.
import { readFileSync, existsSync, writeFileSync } from 'node:fs';
import { gunzipSync, constants as Z } from 'node:zlib';
import { spawnSync } from 'node:child_process';
import { METRICS } from './metrics.js';
import { groupStats, fit, r3, q } from './guide-lib.mjs';

const TIERS = ['IRON', 'BRONZE', 'SILVER', 'GOLD', 'PLATINUM', 'EMERALD', 'DIAMOND', 'MASTER', 'GRANDMASTER', 'CHALLENGER'];
const POSS = ['TOP', 'JUNGLE', 'MIDDLE', 'BOTTOM', 'UTILITY'];
const dir = new URL('./.cache/riot/', import.meta.url);
// 수집 중에도 읽을 수 있게: 끝부분이 덜 써졌으면 마지막 줄을 버림
export const load = (T) => {
  if (!existsSync(new URL(`${T}.jsonl.gz`, dir))) return [];
  const txt = gunzipSync(readFileSync(new URL(`${T}.jsonl.gz`, dir)), { finishFlush: Z.Z_SYNC_FLUSH }).toString();
  const out = [];
  for (const l of txt.split('\n')) { if (!l) continue; try { out.push(JSON.parse(l)); } catch { /* 덜 써진 줄 */ } }
  return out;
};
const PHASE = process.argv[2] || 'guide';
const perTierMax = Number(process.argv[3] || 1e9);

if (PHASE === 'guide') {
  writeFileSync(new URL('./riot-guide.js', import.meta.url), 'export const RIOT_GUIDE = null;\n');
  const { playerMetrics, analyzeTimeline, profileOf, champKeyOf, roleOf } = await import('./engine.js');
  const samples = [];
  const games = {};
  for (const T of TIERS) {
    const rows = load(T).slice(0, perTierMax);
    games[T] = rows.length;
    for (const { match, tl } of rows) {
      if (match.info.gameDuration < 900) continue;
      const tla = tl ? analyzeTimeline(tl, match) : null;
      for (const p of match.info.participants) {
        const P = roleOf(p);
        if (!POSS.includes(P) || p.gameEndedInEarlySurrender) continue;
        const key = champKeyOf(p);
        samples.push({ T, P, key, arch: key ? profileOf(p, P).arch : null, win: p.win ? 1 : 0, m: playerMetrics(p, match, tla?.[p.participantId]) });
      }
    }
  }
  console.error(`표본 ${samples.length}명 · 티어별 경기 ${JSON.stringify(games)}`);
  const by = (list, fn) => { const m = {}; for (const s of list) { const k = fn(s); if (k != null) (m[k] ??= []).push(s); } return m; };
  const FEATS = Object.keys(METRICS).filter((k) => METRICS[k].model);
  const BENCH_KEYS = ['vspm', 'wkpm', 'cwpm', 'cspm', 'gpm', 'dpm', 'kp', 'utilpm', 'ccpm'];
  const med = (list) => Object.fromEntries(BENCH_KEYS.map((k) => { const v = list.map((x) => x.m[k]).filter((x) => x != null).sort((a, b) => a - b); return [k, v.length >= 30 ? r3(q(v, 0.5)) : null]; }));
  // OP.GG 기록(Riot 전용 지표 없음)으로 볼 때 쓸 추천 목록
  const topBasic = (g, healer) => {
    if (!g) return [];
    const seen = new Set();
    return Object.entries(g.metrics).filter(([k]) => !METRICS[k].riot && (METRICS[k].play || (healer && METRICS[k].healer))).sort((a, b) => Math.abs(b[1].imp) - Math.abs(a[1].imp))
      .filter(([k]) => { const fam = METRICS[k].fam; if (seen.has(fam)) return false; seen.add(fam); return true; }).slice(0, 4).map(([k]) => k);
  };
  const out = { builtAt: new Date().toISOString().slice(0, 10), source: 'Riot API (KR 솔로 랭크)', games, samples: samples.length, pos: {}, arch: {}, champ: {}, bench: {}, tiers: {} };
  for (const [P, l] of Object.entries(by(samples, (s) => s.P))) {
    out.pos[P] = groupStats(l, 50);
    if (out.pos[P]) { out.pos[P].model = fit(l, FEATS); out.pos[P].topBasic = topBasic(out.pos[P]); }
    out.bench[P] = med(l);
    console.error(`  전체 ${P} 모델 정확도 ${out.pos[P]?.model.acc} (n=${l.length})`);
  }
  for (const [k, l] of Object.entries(by(samples, (s) => (s.arch ? `${s.P}|${s.arch}` : null)))) { const g = groupStats(l, 120, k.endsWith('|ENCHANTER')); if (g) out.arch[k] = g; }
  for (const [k, l] of Object.entries(by(samples, (s) => (s.key ? `${s.key}|${s.P}` : null)))) { const g = groupStats(l, 60, l[0].arch === 'ENCHANTER'); if (g) out.champ[k] = g; }
  for (const T of TIERS) {
    const lt = samples.filter((s) => s.T === T);
    if (!lt.length) continue;
    const t = (out.tiers[T] = { games: games[T], n: lt.length, pos: {}, bench: {} });
    for (const [P, l] of Object.entries(by(lt, (s) => s.P))) {
      const g = groupStats(l, 50);
      if (g) { g.topBasic = topBasic(g); if (l.length >= 400) g.model = fit(l, FEATS); }
      t.pos[P] = g;
      t.bench[P] = med(l);
    }
    console.error(`  ${T}: ${games[T]}판 · ${Object.entries(t.pos).map(([P, g]) => `${P} ${g?.model?.acc ?? '-'}`).join(' ')}`);
  }
  writeFileSync(new URL('./riot-guide.js', import.meta.url), `// 자동 생성: node build-riot.mjs (Riot API KR 솔로 랭크 ${Object.values(games).reduce((a, b) => a + b, 0)}판, 표본 ${samples.length}명)\nexport const RIOT_GUIDE = ${JSON.stringify(out)};\n`);
  console.error(`riot-guide.js: 유형 ${Object.keys(out.arch).length} · 챔피언·포지션 ${Object.keys(out.champ).length}`);
  // 보정표는 새 기준을 읽은 엔진으로 따로 계산
  const r = spawnSync(process.execPath, [new URL(import.meta.url).pathname, 'calib', String(perTierMax)], { stdio: 'inherit' });
  process.exit(r.status ?? 1);
}

if (PHASE === 'calib') {
  writeFileSync(new URL('./riot-calib.js', import.meta.url), 'export const RIOT_CALIB = null;\n');
  const { scoreAll, setCompareTier } = await import('./engine.js');
  // OP.GG 요약 기록처럼 줄이기 (같은 경기를 OP.GG로 불러왔을 때와 같은 원점수 분포를 얻기 위해)
  const OPGG_KEEP = ['participantId', 'teamId', 'puuid', 'riotIdGameName', 'riotIdTagline', 'championName', 'teamPosition', 'win', 'kills', 'deaths', 'assists', 'totalMinionsKilled', 'neutralMinionsKilled', 'goldEarned', 'totalDamageDealtToChampions', 'totalDamageTaken', 'totalHeal', 'timeCCingOthers', 'visionWardsBoughtInGame', 'wardsPlaced', 'summoner1Id', 'summoner2Id', 'item0', 'item1', 'item2', 'item3', 'item4', 'item5'];
  const asOpgg = (m) => {
    const tk = (t) => m.info.participants.filter((p) => p.teamId === t).reduce((s, p) => s + (p.kills || 0), 0);
    return {
      metadata: { matchId: m.metadata.matchId, source: 'OP.GG' },
      info: { gameCreation: m.info.gameCreation, gameDuration: m.info.gameDuration, mapId: m.info.mapId,
        teams: m.info.teams.map((t) => ({ teamId: t.teamId, win: t.win, objectives: t.objectives })),
        participants: m.info.participants.map((p) => ({ ...Object.fromEntries(OPGG_KEEP.filter((k) => p[k] !== undefined).map((k) => [k, p[k]])), _source: 'OP.GG', _teamKills: tk(p.teamId) })) },
    };
  };
  const qs = (v) => { v = v.slice().sort((a, b) => a - b); return Array.from({ length: 101 }, (_, i) => { const x = (v.length - 1) * i / 100, lo = Math.floor(x); return +(v[lo] + ((v[Math.min(v.length - 1, lo + 1)] - v[lo]) * (x - lo))).toFixed(2); }); };
  const table = (rows) => {
    const pos = {};
    for (const P of POSS) {
      const L = rows.filter((r) => r.role === P);
      if (L.length < 100) continue;
      pos[P] = qs(L.map((r) => r.raw)); pos[`${P}|W`] = qs(L.filter((r) => r.win).map((r) => r.raw)); pos[`${P}|L`] = qs(L.filter((r) => !r.win).map((r) => r.raw));
    }
    return { n: rows.length, pos, all: qs(rows.map((r) => r.raw)) };
  };
  const out = { builtAt: new Date().toISOString(), riot: {}, opgg: {} };
  const allR = [], allO = [];
  for (const T of TIERS) {
    const rows = load(T).slice(0, perTierMax).filter((x) => x.match.info.gameDuration >= 600);
    if (rows.length < 50) continue;
    setCompareTier(T); // 그 티어 기준치로 점수를 매긴 원점수 분포
    const rr = scoreAll(rows.map((x) => ({ match: x.match, timeline: x.tl }))).filter((r) => !r.remake && r.role);
    const ro = scoreAll(rows.map((x) => ({ match: asOpgg(x.match) }))).filter((r) => !r.remake && r.role);
    out.riot[T] = table(rr); out.opgg[T] = table(ro);
    setCompareTier('ALL');
    allR.push(...scoreAll(rows.map((x) => ({ match: x.match, timeline: x.tl }))).filter((r) => !r.remake && r.role));
    allO.push(...scoreAll(rows.map((x) => ({ match: asOpgg(x.match) }))).filter((r) => !r.remake && r.role));
    console.error(`  보정 ${T}: ${rows.length}판 · Riot 원점수 중앙값 ${out.riot[T].all[50]} · OP.GG형 ${out.opgg[T].all[50]}`);
  }
  if (allR.length >= 500) { out.riot.ALL = table(allR); out.opgg.ALL = table(allO); }
  writeFileSync(new URL('./riot-calib.js', import.meta.url), `// 자동 생성: node build-riot.mjs\nexport const RIOT_CALIB = ${JSON.stringify(out)};\n`);
  console.error(`riot-calib.js: ${Object.keys(out.riot).length - 1}개 티어 + 전체`);
}
