// 회귀 테스트: node --test test/   (기준값 갱신: UPDATE=1 node --test test/)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { scoreAll } from '../engine.js';
import { areaOf } from '../replay.js';

const games = JSON.parse(gunzipSync(readFileSync(new URL('./fixtures/games.json.gz', import.meta.url))));
const runs = games.map((g) => ({ name: g.name, rows: scoreAll([{ match: g.match, timeline: g.timeline }]) }));

test('모든 경기·플레이어가 점수와 단계를 가짐', () => {
  for (const { name, rows } of runs) {
    assert.equal(rows.length, 10, name);
    for (const r of rows) {
      assert.ok(Number.isFinite(r.score) && r.score >= 0 && r.score <= 100, `${name} ${r.p.championName} score ${r.score}`);
      assert.ok(r.tier?.name, `${name} tier`);
      for (const [k, v] of Object.entries(r.ev?.S || {})) if (v != null) assert.ok(Number.isFinite(v), `${name} ${r.p.championName} S.${k}=${v}`);
    }
  }
});

test('짚을 점은 시각·톤·문장이 있고 시간순', () => {
  for (const { name, rows } of runs) for (const r of rows) {
    const F = r.replay?.P?.[r.p.participantId]?.findings || [];
    let last = -1;
    for (const f of F) {
      assert.ok(Number.isFinite(f.t) && ['good', 'bad', 'info'].includes(f.tone) && typeof f.text === 'string' && f.text.length > 5, `${name} finding ${JSON.stringify(f).slice(0, 120)}`);
      assert.ok(!/undefined|NaN/.test(f.text), `${name} text: ${f.text}`);
      assert.ok(f.t >= last, `${name} order`); last = f.t;
    }
  }
});

test('상황 판단 항목은 유한한 차이값을 가짐', () => {
  for (const { name, rows } of runs) for (const r of rows) for (const d of r.ev?.decision?.list || []) {
    assert.ok(Number.isFinite(d.diff), `${name} ${d.kind} diff ${d.diff}`);
    assert.ok(!/undefined|NaN/.test(d.text || ''), `${name} ${d.text}`);
  }
});

test('지도 구역', () => {
  assert.equal(areaOf({ x: 500, y: 500 }, 100), '우리 기지');
  assert.equal(areaOf({ x: 500, y: 500 }, 200), '상대 기지');
  assert.equal(areaOf({ x: 7400, y: 7400 }, 100), '미드');
});

// 기준값: 점수·판정 개수가 예고 없이 크게 바뀌면 알림(의도한 변경이면 UPDATE=1로 갱신)
test('기준값과 비교', () => {
  const snap = Object.fromEntries(runs.map(({ name, rows }) => [name, rows.map((r) => ({ c: r.p.championName, s: Math.round(r.score * 10) / 10, good: r.ev?.decision?.good ?? 0, bad: r.ev?.decision?.bad ?? 0 }))]));
  const f = new URL('./fixtures/snapshot.json', import.meta.url);
  if (process.env.UPDATE || !existsSync(f)) { writeFileSync(f, JSON.stringify(snap, null, 1)); return; }
  const old = JSON.parse(readFileSync(f));
  for (const [name, rows] of Object.entries(snap)) rows.forEach((r, i) => {
    const o = old[name]?.[i]; if (!o) return;
    assert.ok(Math.abs(r.s - o.s) <= 8, `${name} ${r.c}: 점수 ${o.s} → ${r.s}`);
  });
});
