#!/usr/bin/env node
// .cache/ 에 모은 OP.GG 게임으로 포지션·유형·챔피언별 '플레이에 따른 승률'과 기준을 계산해 opgg-guide.js 로 저장합니다.
//   node build-guide.mjs
// - 지표마다 하위 20% ~ 상위 20% 다섯 구간의 실제 승률, 이긴 판/진 판 중앙값, 영향력(상위 20% 승률 − 하위 20% 승률)
// - 영향력이 큰 지표 = 그 챔피언·포지션에서 '이기는 플레이'
// - 포지션별 로지스틱 회귀: 플레이 지표 → 예상 승률
// - 챔피언·포지션별 추천 빌드·룬·주문·스킬·상대 챔피언
import { readFile, writeFile } from 'node:fs/promises';
import { profileOf, champKeyOf } from './engine.js';
import { OPGG_BENCH } from './opgg-bench.js';
import { metricsFor, METRICS } from './metrics.js';

const dir = new URL('./.cache/', import.meta.url);
const lines = (await readFile(new URL('games.jsonl', dir), 'utf8')).split('\n').filter(Boolean);
const builds = JSON.parse(await readFile(new URL('builds.json', dir), 'utf8').catch(() => '{}'));
const POS = { TOP: 'TOP', JUNGLE: 'JUNGLE', MID: 'MIDDLE', ADC: 'BOTTOM', SUPPORT: 'UTILITY' };
const KO2KEY = Object.fromEntries(Object.entries(OPGG_BENCH.champs).map(([k, c]) => [c.ko, k]));
const r3 = (x) => Math.round(x * 1000) / 1000;

// ── 표본 만들기: 게임 × 10명 ──
const samples = [];
const tiers = {};
for (const l of lines) {
  const g = JSON.parse(l);
  if (!g.len || g.len < 900 || g.teams?.length !== 2) continue;
  tiers[g.tier || '?'] = (tiers[g.tier || '?'] || 0) + 1;
  const all = g.teams.flatMap((t) => t.p.map((q) => ({ ...q, team: t.key, ts: t.s })));
  if (all.length !== 10) continue;
  for (const q of all) {
    const P = POS[q.pos];
    const key = champKeyOf({ championName: q.c });
    if (!P || !key || !q.s) continue;
    const mates = all.filter((x) => x.team === q.team);
    const opp = all.find((x) => x.team !== q.team && x.pos === q.pos);
    const m = metricsFor({
      min: g.len / 60, k: q.s.kill, d: q.s.death, a: q.s.assist, cs: q.s.minion_kill + q.s.neutral_minion_kill, gold: q.s.gold_earned,
      dmg: q.s.total_damage_dealt_to_champions, taken: q.s.total_damage_taken, heal: q.s.total_heal, cc: q.s.time_ccing_others,
      wards: q.s.ward_place, ctrl: q.s.vision_wards_bought_in_game, teamKills: q.ts?.champion_kill,
      teamDmg: mates.reduce((s, x) => s + x.s.total_damage_dealt_to_champions, 0), teamTaken: mates.reduce((s, x) => s + x.s.total_damage_taken, 0),
      oppCs: opp && opp.s.minion_kill + opp.s.neutral_minion_kill, oppDmg: opp?.s.total_damage_dealt_to_champions,
    });
    const arch = profileOf({ championName: key }, P).arch;
    samples.push({ P, key, arch, win: q.s.result === 'WIN' ? 1 : 0, m, items: q.it || [], sp: q.sp || [] });
  }
}
console.error(`게임 ${lines.length}판 · 표본 ${samples.length}명 · 티어 ${JSON.stringify(tiers)}`);

// ── 그룹 통계 ──
const q = (arr, p) => { if (!arr.length) return null; const i = (arr.length - 1) * p, lo = Math.floor(i); return arr[lo] + (arr[Math.min(arr.length - 1, lo + 1)] - arr[lo]) * (i - lo); };
function groupStats(list, minN, healer = false) {
  if (list.length < minN) return null;
  const wr = list.reduce((s, x) => s + x.win, 0) / list.length;
  const metrics = {};
  for (const k of Object.keys(METRICS)) {
    const v = list.filter((x) => x.m[k] != null).map((x) => [x.m[k], x.win]).sort((a, b) => a[0] - b[0]);
    if (v.length < minN) continue;
    const vals = v.map((x) => x[0]);
    const cuts = [0.2, 0.4, 0.6, 0.8].map((p) => q(vals, p));
    const bins = [[], [], [], [], []];
    for (const [x, w] of v) { let b = 0; while (b < 4 && x > cuts[b]) b++; bins[b].push(w); }
    const shrink = (b) => (b.reduce((s, w) => s + w, 0) + 10 * wr) / (b.length + 10);
    const wrs = bins.map(shrink);
    const win = v.filter((x) => x[1]).map((x) => x[0]), lose = v.filter((x) => !x[1]).map((x) => x[0]);
    const sw = win.slice().sort((a, b) => a - b), sl = lose.slice().sort((a, b) => a - b);
    const QP = [0.1, 0.25, 0.5, 0.75, 0.9]; // 같은 결과(승/패)끼리 비교용 분위수 → '이겨서 좋아 보이는' 효과 제거
    metrics[k] = { q: cuts.map(r3), wr: wrs.map(r3), mw: r3(q(sw, 0.5) ?? 0), ml: r3(q(sl, 0.5) ?? 0), imp: r3(wrs[4] - wrs[0]),
      qw: sw.length >= 20 ? QP.map((p) => r3(q(sw, p))) : null, ql: sl.length >= 20 ? QP.map((p) => r3(q(sl, p))) : null };
  }
  // 이기는 플레이: 결과가 아니라 플레이에 가까운 지표 중 영향력 큰 순, 같은 계열은 하나만
  const seen = new Set();
  const top = Object.entries(metrics).filter(([k]) => METRICS[k].play || (healer && METRICS[k].healer)).sort((a, b) => Math.abs(b[1].imp) - Math.abs(a[1].imp))
    .filter(([k]) => { const fam = METRICS[k].fam; if (seen.has(fam)) return false; seen.add(fam); return true; }).slice(0, 4).map(([k]) => k);
  return { n: list.length, wr: r3(wr), metrics, top };
}
const by = (fn) => { const m = {}; for (const s of samples) (m[fn(s)] ??= []).push(s); return m; };
const pos = {}, arch = {}, champ = {};
for (const [k, l] of Object.entries(by((s) => s.P))) pos[k] = groupStats(l, 50);
for (const [k, l] of Object.entries(by((s) => `${s.P}|${s.arch}`))) { const g = groupStats(l, 120, k.endsWith('|ENCHANTER')); if (g) arch[k] = g; }
for (const [k, l] of Object.entries(by((s) => `${s.key}|${s.P}`))) { const g = groupStats(l, 60, l[0].arch === 'ENCHANTER'); if (g) champ[k] = g; }

// ── 포지션별 로지스틱 회귀 (플레이 지표 → 승률) ──
const FEATS = Object.keys(METRICS).filter((k) => METRICS[k].model);
function fit(list) {
  const mean = {}, sd = {};
  for (const k of FEATS) {
    const v = list.map((x) => x.m[k]).filter((x) => x != null);
    mean[k] = v.reduce((a, b) => a + b, 0) / Math.max(1, v.length);
    sd[k] = Math.sqrt(v.reduce((a, b) => a + (b - mean[k]) ** 2, 0) / Math.max(1, v.length)) || 1;
  }
  const X = list.map((x) => FEATS.map((k) => (x.m[k] == null ? 0 : (x.m[k] - mean[k]) / sd[k])));
  const y = list.map((x) => x.win);
  const w = FEATS.map(() => 0); let b = 0;
  const lr = 0.1, l2 = 0.01;
  for (let it = 0; it < 400; it++) {
    const gw = w.map(() => 0); let gb = 0;
    for (let i = 0; i < X.length; i++) {
      const z = b + X[i].reduce((s, v, j) => s + v * w[j], 0);
      const e = 1 / (1 + Math.exp(-z)) - y[i];
      gb += e; for (let j = 0; j < w.length; j++) gw[j] += e * X[i][j];
    }
    b -= (lr * gb) / X.length;
    for (let j = 0; j < w.length; j++) w[j] -= lr * (gw[j] / X.length + l2 * w[j]);
  }
  let ok = 0;
  for (let i = 0; i < X.length; i++) { const z = b + X[i].reduce((s, v, j) => s + v * w[j], 0); if ((z > 0) === (y[i] === 1)) ok++; }
  return { feats: FEATS, mean: Object.fromEntries(FEATS.map((k) => [k, r3(mean[k])])), sd: Object.fromEntries(FEATS.map((k) => [k, r3(sd[k])])), w: w.map(r3), b: r3(b), acc: r3(ok / X.length), n: X.length };
}
for (const [P, l] of Object.entries(by((s) => s.P))) if (pos[P]) { pos[P].model = fit(l); console.error(`  ${P} 모델 정확도 ${pos[P].model.acc} (n=${l.length})`); }

// ── 빌드·룬·주문·스킬·카운터 ──
const pick = (o) => o && o.play ? { names: o.ids_names, ids: o.ids, wr: r3(o.win / o.play), pick: r3(o.pick_rate), n: o.play } : null;
for (const [k, d] of Object.entries(builds)) {
  if (!d || !Object.keys(d).length) continue;
  const b = {
    core: pick(d.core_items), boots: pick(d.boots), starter: pick(d.starter_items),
    fourth: (d.fourth_items || []).slice(0, 3).map(pick).filter(Boolean),
    rune: d.runes?.play ? { main: d.runes.primary_page_name, keys: d.runes.primary_rune_names, sub: d.runes.secondary_page_name, wr: r3(d.runes.win / d.runes.play), pick: r3(d.runes.pick_rate) } : null,
    spells: d.summoner_spells?.play ? { ids: d.summoner_spells.ids, wr: r3(d.summoner_spells.win / d.summoner_spells.play), pick: r3(d.summoner_spells.pick_rate) } : null,
    skills: d.skills?.play ? { order: d.skills.order, wr: r3(d.skills.win / d.skills.play) } : null,
    mastery: d.skill_masteries?.ids || null,
    strong: (d.strong_counters || []).slice(0, 3).map((c) => ({ c: c.champion_name, wr: c.my_win_rate ?? c.win_rate, n: c.play })),
    weak: (d.weak_counters || []).slice(0, 3).map((c) => ({ c: c.champion_name, wr: c.my_win_rate, n: c.play })),
  };
  (champ[k] ??= { n: 0 }).build = b;
}

const out = { builtAt: new Date().toISOString().slice(0, 10), region: OPGG_BENCH.region, games: lines.length, samples: samples.length, tiers, pos, arch, champ };
await writeFile(new URL('./opgg-guide.js', import.meta.url), `// 자동 생성: node build-guide.mjs (OP.GG 랭크 게임 ${lines.length}판, 표본 ${samples.length}명)\nexport const OPGG_GUIDE = ${JSON.stringify(out)};\n`);
console.error(`완료: 포지션 ${Object.keys(pos).length} · 유형 ${Object.keys(arch).length} · 챔피언·포지션 통계 ${Object.values(champ).filter((c) => c.metrics).length} · 빌드 ${Object.values(champ).filter((c) => c.build).length}`);
