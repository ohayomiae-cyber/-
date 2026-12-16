#!/usr/bin/env node
// Riot API로 모은 티어별 경기(.cache/riot/*.jsonl.gz)로 기준을 만듭니다.
//   node build-riot.mjs           → riot-guide.js (티어·포지션별 '이기는 플레이', 티어별 기준치, 예상 승률 모델)
//                                 → riot-calib.js (티어별·출처별·승패별 점수 보정표)
// 시야 점수·와드 제거·오브젝트 관여·건물 피해·아군 회복/보호막·15분 맞라인 골드/CS/경험치 차이가 추가로 들어갑니다.
import { readFileSync, existsSync, writeFileSync } from 'node:fs';
import { gunzipSync, constants as Z } from 'node:zlib';
import { spawnSync } from 'node:child_process';
import { METRICS, THEMES } from './metrics.js';
import { groupStats, fit, r3, q } from './guide-lib.mjs';

const PATCH = process.env.PATCH || null, onPatch = (x) => !PATCH || String(x.match?.info?.gameVersion || '').startsWith(PATCH + '.'); // 예: PATCH=16.24 → 그 패치 경기만
const TIERS = ['IRON', 'BRONZE', 'SILVER', 'GOLD', 'PLATINUM', 'EMERALD', 'DIAMOND', 'MASTER', 'GRANDMASTER', 'CHALLENGER'];
const POSS = ['TOP', 'JUNGLE', 'MIDDLE', 'BOTTOM', 'UTILITY'];
const dir = new URL('./.cache/riot/', import.meta.url);
// 수집 중에도 읽을 수 있게: 끝부분이 덜 써졌으면 마지막 줄을 버림
export const load = (T) => {
  if (!existsSync(new URL(`${T}.jsonl.gz`, dir))) return [];
  const txt = gunzipSync(readFileSync(new URL(`${T}.jsonl.gz`, dir)), { finishFlush: Z.Z_SYNC_FLUSH }).toString();
  const out = [];
  for (const l of txt.split('\n')) { if (!l) continue; try { out.push(JSON.parse(l)); } catch { /* 덜 써진 줄 */ } }
  // 다시보기용 자세한 타임라인(collect-riot-tl.mjs)이 있으면 그걸로 바꿔 씀
  const f2 = new URL(`${T}.tl2.jsonl.gz`, dir);
  if (existsSync(f2)) {
    const rich = new Map();
    for (const l of gunzipSync(readFileSync(f2), { finishFlush: Z.Z_SYNC_FLUSH }).toString().split('\n')) { if (!l) continue; try { const x = JSON.parse(l); rich.set(x.id, x.tl); } catch {} }
    for (const x of out) { const t = rich.get(x.match.metadata.matchId); if (t) { x.tl = t; x.rich = true; } }
  }
  return out;
};
const PHASE = process.argv[2] || 'guide';
const perTierMax = Number(process.argv[3] || 1e9);

if (PHASE === 'guide') {
  writeFileSync(new URL('./riot-guide.js', import.meta.url), 'export const RIOT_GUIDE = null;\n');
  const { playerMetrics, analyzeTimeline, profileOf, champKeyOf, roleOf, scoreAll, COMPONENTS } = await import('./engine.js');
  const samples = [];
  const games = {};
  let richN = 0;
  for (const T of TIERS) {
    const rows = load(T).filter(onPatch).slice(0, perTierMax);
    games[T] = rows.length;
    for (const { match, tl, rich } of rows) {
      if (match.info.gameDuration < 900) continue;
      if (rich) richN++;
      const tla = tl ? analyzeTimeline(tl, match) : null;
      // 15분 팀 골드 차이: '이미 이기고 있던 판'의 효과를 빼고 비교하려고
      const f15 = tl?.info?.frames?.[15]?.participantFrames;
      const tg = { 100: 0, 200: 0 };
      if (f15) for (const p of match.info.participants) tg[p.teamId] += f15[p.participantId]?.totalGold || 0;
      // 요소 점수(S): 챔피언별 요소 비중을 데이터로 정하기 위해
      const scored = new Map(scoreAll([{ match: { ...match, info: { ...match.info, _tier: T } }, timeline: tl }]).map((r) => [r.p.participantId, r.S]));
      for (const p of match.info.participants) {
        const P = roleOf(p);
        if (!POSS.includes(P) || p.gameEndedInEarlySurrender) continue;
        const key = champKeyOf(p);
        const rp = tla?.[p.participantId]?.rp;
        samples.push({ T, P, key, arch: key ? profileOf(p, P).arch : null, win: p.win ? 1 : 0, m: playerMetrics(p, match, tla?.[p.participantId]), S: scored.get(p.participantId), mf: rp?.maxFirst ?? null, g15: f15 ? tg[p.teamId] - tg[p.teamId === 100 ? 200 : 100] : null });
      }
    }
  }
  console.error(`표본 ${samples.length}명 · 티어별 경기 ${JSON.stringify(games)} · 자세한 타임라인 ${richN}판`);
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
  // ── 챔피언별(포지션 합산) 승리 요건 ──
  out.champAll = {};
  for (const [k, l] of Object.entries(by(samples, (s) => s.key))) {
    const main = Object.entries(by(l, (s) => s.P)).sort((a, b) => b[1].length - a[1].length)[0][0];
    const g = groupStats(l, 60, l[0].arch === 'ENCHANTER');
    if (g) { g.main = main; g.posShare = Object.fromEntries(Object.entries(by(l, (s) => s.P)).map(([P, x]) => [P, r3(x.length / l.length)])); out.champAll[k] = g; }
  }
  // ── 스킬 선마(처음 5레벨 찍은 스킬)별 승률 ──
  out.skill = {};
  for (const [k, l] of Object.entries(by(samples.filter((s) => s.mf), (s) => s.key))) {
    if (l.length < 60) continue;
    const wr = l.reduce((a, s) => a + s.win, 0) / l.length;
    const o = {};
    for (const [slot, x] of Object.entries(by(l, (s) => s.mf))) o[slot] = [x.length, r3((x.reduce((a, s) => a + s.win, 0) + 10 * wr) / (x.length + 10))];
    out.skill[k] = o;
  }
  // ── 챔피언별 요소 비중: 그 요소가 잘 나온 판과 못 나온 판의 승률 차이를, 같은 포지션 평균 챔피언과 비교 ──
  const CK = COMPONENTS.map((c) => c.key).filter((k) => !['champ', 'similar'].includes(k));
  const impOf = (l, k) => {
    const v = l.filter((s) => s.S?.[k] != null).map((s) => [s.S[k], s.win]).sort((a, b) => a[0] - b[0]);
    if (v.length < 40) return null;
    const n5 = Math.floor(v.length / 5), lo = v.slice(0, n5), hi = v.slice(-n5);
    const wr = (x) => x.reduce((a, b) => a + b[1], 0) / x.length;
    return { imp: wr(hi) - wr(lo), n: v.length };
  };
  const posImp = {};
  for (const [P, l] of Object.entries(by(samples, (s) => s.P))) posImp[P] = Object.fromEntries(CK.map((k) => [k, impOf(l, k)?.imp ?? null]));
  const archImp = {};
  for (const [a, l] of Object.entries(by(samples, (s) => (s.arch ? `${s.P}|${s.arch}` : null)))) archImp[a] = Object.fromEntries(CK.map((k) => [k, impOf(l, k)]));
  out.champW = {};
  const KW = 300;
  for (const [key, l] of Object.entries(by(samples, (s) => s.key))) {
    if (l.length < 60) continue;
    const mix = Object.entries(by(l, (s) => s.P)).map(([P, x]) => [P, x.length / l.length]);
    const w = {};
    for (const k of CK) {
      const c = impOf(l, k); if (!c) continue;
      const expect = mix.reduce((a, [P, sh]) => a + sh * (posImp[P]?.[k] ?? 0), 0);
      const main = mix.sort((a, b) => b[1] - a[1])[0][0];
      const prior = archImp[`${main}|${l[0].arch}`]?.[k]?.imp ?? expect;
      const shr = (c.n * c.imp + KW * prior) / (c.n + KW);
      if (expect > 0.02) w[k] = r3(Math.min(1.8, Math.max(0.5, shr / expect)));
    }
    out.champW[key] = w;
  }
  console.error(`챔피언(포지션 합산) ${Object.keys(out.champAll).length}명 · 스킬 선마 ${Object.keys(out.skill).length}명 · 요소 비중 ${Object.keys(out.champW).length}명`);
  // ── 챔피언별 주요 목적: 목적 축(THEMES)마다 '잘한 판과 못한 판의 승률 차이'를 15분 골드 상황이 비슷한 판끼리 비교 ──
  {
    const posQ = {};
    for (const [P, l] of Object.entries(by(samples, (s) => s.P))) {
      posQ[P] = {};
      for (const k of Object.keys(METRICS)) { const v = l.map((s) => s.m[k]).filter((x) => x != null).sort((a, b) => a - b); if (v.length >= 200) posQ[P][k] = v; }
    }
    const rank = (arr, v) => { let lo = 0, hi = arr.length; while (lo < hi) { const m = (lo + hi) >> 1; if (arr[m] < v) lo = m + 1; else hi = m; } let h = lo; while (h < arr.length && arr[h] === v) h++; return (lo + h) / 2 / arr.length; };
    for (const s of samples) {
      s.th = {};
      for (const [t, D] of Object.entries(THEMES)) {
        if (D.healer && s.arch !== 'ENCHANTER') continue;
        const r = D.keys.filter((k) => s.m[k] != null && posQ[s.P][k]).map((k) => { const x = rank(posQ[s.P][k], s.m[k]); return METRICS[k].lower ? 1 - x : x; });
        if (r.length) s.th[t] = r.reduce((a, b) => a + b, 0) / r.length;
      }
    }
    const bucket = (g) => (g == null ? 9 : g < -2500 ? 0 : g < -800 ? 1 : g < 800 ? 2 : g < 2500 ? 3 : 4);
    const thImp = (l, t) => {
      let sum = 0, wsum = 0, n = 0;
      for (const [, v0] of Object.entries(by(l.filter((s) => s.th[t] != null), (s) => String(bucket(s.g15))))) {
        if (v0.length < 25) continue;
        const v = v0.slice().sort((a, b) => a.th[t] - b.th[t]), k = Math.max(5, Math.floor(v.length / 5));
        const wr = (x) => x.reduce((a, s) => a + s.win, 0) / x.length;
        sum += (wr(v.slice(-k)) - wr(v.slice(0, k))) * v.length; wsum += v.length; n += v.length;
      }
      return wsum ? [r3(sum / wsum), n] : null;
    };
    const table = (l) => { const o = {}; for (const t of Object.keys(THEMES)) { const x = thImp(l, t); if (x) o[t] = x; } return o; };
    out.goal = { pos: {}, arch: {}, champ: {}, champAll: {} };
    for (const [P, l] of Object.entries(by(samples, (s) => s.P))) out.goal.pos[P] = table(l);
    for (const [k, l] of Object.entries(by(samples, (s) => (s.arch ? `${s.P}|${s.arch}` : null)))) if (l.length >= 200) out.goal.arch[k] = table(l);
    for (const [k, l] of Object.entries(by(samples, (s) => (s.key ? `${s.key}|${s.P}` : null)))) if (l.length >= 80) out.goal.champ[k] = table(l);
    for (const [k, l] of Object.entries(by(samples, (s) => s.key))) if (l.length >= 80) out.goal.champAll[k] = table(l);
    const j = out.goal.champAll.Jax;
    console.error(`주요 목적: 챔피언·포지션 ${Object.keys(out.goal.champ).length} · 챔피언 ${Object.keys(out.goal.champAll).length}${j ? ` · 예) 잭스 한타 ${j.fight?.[0]} / 포탑 ${j.push?.[0]}` : ''}`);
  }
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
  const r = spawnSync(process.execPath, ['--max-old-space-size=12000', new URL(import.meta.url).pathname, 'calib', String(perTierMax)], { stdio: 'inherit' });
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
    const rows = load(T).filter(onPatch).slice(0, perTierMax).filter((x) => x.match.info.gameDuration >= 600);
    if (rows.length < 50) continue;
    setCompareTier(T); // 그 티어 기준치로 점수를 매긴 원점수 분포
    // 분포에 필요한 값(역할·원점수·승패)만 남겨 메모리를 아낌
    const slim = (L) => L.filter((r) => !r.remake && r.role).map((r) => ({ role: r.role, raw: r.raw, win: r.win }));
    const rr = slim(scoreAll(rows.map((x) => ({ match: x.match, timeline: x.tl }))));
    const ro = slim(scoreAll(rows.map((x) => ({ match: asOpgg(x.match) }))));
    out.riot[T] = table(rr); out.opgg[T] = table(ro);
    setCompareTier('ALL');
    allR.push(...slim(scoreAll(rows.map((x) => ({ match: x.match, timeline: x.tl })))));
    allO.push(...slim(scoreAll(rows.map((x) => ({ match: asOpgg(x.match) })))));
    console.error(`  보정 ${T}: ${rows.length}판 · Riot 원점수 중앙값 ${out.riot[T].all[50]} · OP.GG형 ${out.opgg[T].all[50]}`);
  }
  if (allR.length >= 500) { out.riot.ALL = table(allR); out.opgg.ALL = table(allO); }
  writeFileSync(new URL('./riot-calib.js', import.meta.url), `// 자동 생성: node build-riot.mjs\nexport const RIOT_CALIB = ${JSON.stringify(out)};\n`);
  console.error(`riot-calib.js: ${Object.keys(out.riot).length - 1}개 티어 + 전체`);
}
