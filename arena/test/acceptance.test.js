import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Game, damageFor } from '../public/shared/game.js';
import { MOVES, SPECIES, ROSTER, calcStats } from '../public/shared/data.js';

const IDX = Object.fromEntries(ROSTER.map((s, i) => [s, i]));

function battle(team0, team1) {
  const g = new Game({ seed: 1 });
  g.submit(0, { type: 'pick', order: team0.map(s => IDX[s]) });
  g.submit(1, { type: 'pick', order: team1.map(s => IDX[s]) });
  while (g.phase !== 'battle') g.step();
  return g;
}
function runTo(g, T) { while (g.t < T && g.phase === 'battle') g.step(); }
function place(g, p, x, y) { const a = g.players[p].actor; a.x = x; a.y = y; }
function aim(g, p, x, y) { g.setInput(p, { mx: 0, my: 0, ax: x, ay: y }); }
let seq = 1;
const cmd = (type, extra = {}) => ({ seq: seq++, type, ...extra });
function events(g, type) { return g.eventLog.filter(e => e.type === type); }
function mkMon(species, form = 'base') {
  const f = SPECIES[species].forms[form];
  const stats = calcStats(f.base);
  return { species, form, types: f.types, ability: f.ability, stats, maxHp: stats.hp, hp: stats.hp };
}

test('1. 물총: 빗나간 뒤 쿨다운 중 재입력하면 투사체 1개, 준비 시각 유지', () => {
  const g = battle(['tidalshell', 'pyrowyrm', 'voltkit'], ['ironmantis', 'lumiseer', 'thornbloom']);
  aim(g, 0, -8, 7); // 상대 반대쪽 = 빗나감
  runTo(g, 1000);
  g.submit(0, cmd('move', { slot: 0 }));
  g.step();
  assert.equal(g.players[0].team[0].cd.water_jet, 2400);
  runTo(g, 1700);
  g.submit(0, cmd('move', { slot: 0 }));
  g.step();
  const casts = events(g, 'cast').filter(e => e.p === 0 && e.moveId === 'water_jet');
  assert.equal(casts.length, 1);
  assert.ok(events(g, 'reject').some(e => e.p === 0 && /물총 준비까지 0\.7 s/.test(e.msg)));
  assert.equal(g.players[0].team[0].cd.water_jet, 2400);
  runTo(g, 2400);
  g.submit(0, cmd('move', { slot: 0 }));
  g.step();
  assert.equal(events(g, 'cast').filter(e => e.p === 0).length, 2);
});

test('2. 쿨다운 중 교체 후 복귀: 남은 쿨 = 원래 타이머의 남은 부분', () => {
  const g = battle(['ironmantis', 'tidalshell', 'voltkit'], ['pyrowyrm', 'lumiseer', 'thornbloom']);
  place(g, 1, 10, 7);
  runTo(g, 20000);
  g.submit(0, cmd('move', { slot: 2 })); // 날 세우기
  g.step();
  const mantis = g.players[0].team[0];
  assert.equal(mantis.cd.whet_blades, 32000);
  runTo(g, 21000);
  assert.ok(mantis.atkBoostUntil > 21000);
  g.submit(0, cmd('switch', { slot: 1 }));
  g.step();
  assert.equal(g.players[0].active, 1);
  assert.equal(mantis.atkBoostUntil, -1, '교체 시 공격 강화 해제');
  runTo(g, 29000);
  g.submit(0, cmd('switch', { slot: 0 }));
  g.step();
  assert.equal(g.players[0].active, 0);
  assert.equal(mantis.cd.whet_blades - 29000, 3000);
});

test('3. 방어는 물리에만, 특방은 특수에만 영향', () => {
  const atk = mkMon('ironmantis'), sp = mkMon('pyrowyrm'), def = mkMon('lumiseer');
  const phys = () => damageFor(atk, MOVES.steel_jab, MOVES.steel_jab.arena.power, def).damage;
  const spec = () => damageFor(sp, MOVES.cinder, MOVES.cinder.arena.power, def).damage;
  const p0 = phys(), s0 = spec();
  // 공식 직접 계산
  const expP = Math.floor(((22 * 18 * atk.stats.atk / def.stats.def) / 50 + 2) * 1.5 * 2 * 1.5);
  assert.equal(p0, expP);
  def.stats = { ...def.stats, def: 120 };
  assert.notEqual(phys(), p0);
  assert.equal(spec(), s0);
  def.stats = { ...def.stats, def: 85, spd: 170 };
  assert.equal(phys(), p0);
  assert.notEqual(spec(), s0);
});

test('4. 히트 틱에 교체하면 그 틱은 차단, 보호 만료 시각의 틱은 교체 대상의 타입·특방으로 적중', () => {
  const g = battle(['pyrowyrm', 'voltkit', 'thornbloom'], ['ironmantis', 'tidalshell', 'lumiseer']);
  place(g, 0, -3, 0); place(g, 1, 0, 0);
  aim(g, 0, 0, 0); aim(g, 1, -3, 0);
  runTo(g, 9800);
  g.submit(0, cmd('move', { slot: 1 })); // 화염 분사: 틱 10100/10300/10500/10700
  runTo(g, 10100);
  g.submit(1, cmd('switch', { slot: 1 }));
  g.step(); // t=10100
  const blocked = events(g, 'blocked').filter(e => e.p === 1);
  assert.equal(blocked.length, 1);
  assert.equal(blocked[0].t, 10100);
  assert.equal(g.players[1].actor.protectUntil, 10300);
  assert.equal(g.players[1].switchReadyAt, 18100);
  runTo(g, 10310);
  const hits = events(g, 'hit').filter(e => e.p === 1);
  assert.equal(hits.length, 1);
  assert.equal(hits[0].t, 10300);
  const expected = damageFor(g.players[0].team[0], MOVES.flame_jet, 15, g.players[1].team[1]).damage;
  assert.equal(hits[0].damage, expected);
  assert.equal(hits[0].eff, 0.5); // 물 타입으로 계산
  runTo(g, 10800);
  const shell = g.players[1].team[1];
  assert.equal(shell.maxHp - shell.hp, expected * 3);
  assert.equal(g.players[1].team[0].hp, g.players[1].team[0].maxHp, '아이언맨티스는 피해 없음');
});

test('5. 특성 배율은 조건을 만족하는 기술에만, 계산당 1회', () => {
  const shell = mkMon('tidalshell'), wyrm = mkMon('pyrowyrm');
  const third = Math.floor(shell.maxHp / 3);
  shell.hp = third + 1;
  const w1 = damageFor(shell, MOVES.water_jet, 14, wyrm);
  shell.hp = third;
  const w2 = damageFor(shell, MOVES.water_jet, 14, wyrm);
  const ice = damageFor(shell, MOVES.frost_beam, 12, wyrm);
  assert.deepEqual(w1.mods, []);
  assert.deepEqual(w2.mods, ['undertow']);
  assert.deepEqual(ice.mods, []);
  assert.ok(w2.damage > w1.damage);

  const mantis = mkMon('ironmantis'), seer = mkMon('lumiseer');
  assert.deepEqual(damageFor(mantis, MOVES.steel_jab, 18, seer).mods, ['finesse']);
  assert.deepEqual(damageFor(mantis, MOVES.swoop, 26, seer).mods, ['finesse']);
  assert.deepEqual(damageFor(mantis, MOVES.cross_slash, 38, seer).mods, []);

  const od = mkMon('tidalshell', 'od');
  assert.deepEqual(damageFor(od, MOVES.surge_ring, 24, wyrm).mods, ['resonance_cannon']);
  assert.deepEqual(damageFor(od, MOVES.shadow_wave, 34, wyrm).mods, ['resonance_cannon']);
  assert.deepEqual(damageFor(od, MOVES.water_jet, 14, wyrm).mods, []);
});

test('6. 오버드라이브 후 교체·복귀해도 폼·타이머 유지, 두 번째 요청은 실패', () => {
  const g = battle(['pyrowyrm', 'tidalshell', 'voltkit'], ['lumiseer', 'ironmantis', 'thornbloom']);
  place(g, 1, 10, 7);
  runTo(g, 29000);
  g.submit(0, cmd('move', { slot: 0 })); g.step();
  runTo(g, 30000);
  g.submit(0, cmd('mega')); g.step();
  const w = g.players[0].team[0];
  assert.equal(w.form, 'od');
  assert.equal(w.ability, 'keen_talons');
  assert.deepEqual(w.types, ['Fire', 'Dragon']);
  assert.equal(w.cd.cinder, 30600);
  runTo(g, 40000);
  g.submit(0, cmd('switch', { slot: 1 })); g.step();
  runTo(g, 48000);
  g.submit(0, cmd('switch', { slot: 0 })); g.step();
  assert.equal(g.players[0].active, 0);
  assert.equal(w.form, 'od');
  assert.equal(w.cd.cinder, 30600);
  runTo(g, 48300);
  g.submit(0, cmd('mega')); g.step();
  assert.ok(events(g, 'reject').some(e => e.p === 0 && /오버드라이브 사용됨/.test(e.msg)));
  assert.equal(events(g, 'overdrive').length, 1);
});

test('7. 교체 쿨다운 중 기절해도 살아 있는 리저브가 들어오고 양쪽 스냅샷이 일치', () => {
  const g = battle(['voltkit', 'tidalshell', 'thornbloom'], ['lumiseer', 'ironmantis', 'pyrowyrm']);
  runTo(g, 50000);
  g.submit(1, cmd('switch', { slot: 1 })); g.step();
  assert.equal(g.players[1].switchReadyAt, 58000);
  runTo(g, 52000);
  g.players[1].team[1].hp = 0;
  g.step();
  assert.equal(g.phase, 'replace');
  const frozenT = g.t;
  for (let i = 0; i < 300; i++) g.step(); // 3 s 동안 미선택
  assert.equal(g.phase, 'battle');
  assert.equal(g.t, frozenT, '교대 중 전투 시간 정지');
  const pl = g.players[1];
  assert.equal(pl.active, 0, '첫 생존 리저브');
  assert.equal(pl.actor.protectUntil, frozenT + 200);
  assert.equal(pl.switchReadyAt, frozenT + 8000);
  const s0 = g.snapshot(0), s1 = g.snapshot(1);
  assert.equal(s0.players[1].active, s1.players[1].active);
  assert.equal(s0.players[1].switchReadyAt, s1.players[1].switchReadyAt);
  assert.equal(s0.players[1].team[0].hp, s1.players[1].team[0].hp);
});

test('8. 마지막 두 마리가 같은 틱에 치명타를 받으면 무승부 (반동 포함)', () => {
  const g = battle(['pyrowyrm', 'tidalshell', 'thornbloom'], ['voltkit', 'ironmantis', 'lumiseer']);
  for (const p of [0, 1]) { g.players[p].team[1].fainted = true; g.players[p].team[1].hp = 0; g.players[p].team[2].fainted = true; g.players[p].team[2].hp = 0; }
  place(g, 0, -3, 0); place(g, 1, 0, 0);
  aim(g, 0, 0, 0);
  g.players[0].team[0].hp = 1; g.players[1].team[0].hp = 1;
  runTo(g, 1000);
  g.submit(0, cmd('move', { slot: 3 })); // 업화 돌진: 접촉 + 반동
  runTo(g, 3000);
  assert.equal(g.phase, 'ended');
  assert.equal(g.result.winner, null);
  for (const p of [0, 1]) assert.equal(g.snapshot(p).result.winner, null);
});

test('9. 같은 명령의 재전송은 행동을 두 번 소모하지 않고, 지연이 달라도 결과가 서버 수신 틱으로 결정', () => {
  const g = battle(['tidalshell', 'pyrowyrm', 'voltkit'], ['ironmantis', 'lumiseer', 'thornbloom']);
  runTo(g, 1000);
  const c = cmd('move', { slot: 0 });
  assert.equal(g.submit(0, c), true);
  assert.equal(g.submit(0, { ...c }), false); // 재전송
  g.step();
  assert.equal(events(g, 'cast').length, 1);

  // 기준 예를 여러 지연으로 반복: 차단 틱과 피해는 교체가 수신된 틱으로만 결정된다
  for (const delay of [0, 40, 80, 150]) {
    const h = battle(['pyrowyrm', 'voltkit', 'thornbloom'], ['ironmantis', 'tidalshell', 'lumiseer']);
    place(h, 0, -3, 0); place(h, 1, 0, 0); aim(h, 0, 0, 0);
    runTo(h, 9800);
    h.submit(0, cmd('move', { slot: 1 }));
    runTo(h, 9950 + delay);
    h.submit(1, cmd('switch', { slot: 1 }));
    runTo(h, 10800);
    const sw = events(h, 'switch')[0].t;
    const blockedTicks = events(h, 'blocked').map(e => e.t);
    for (const bt of blockedTicks) assert.ok(bt >= sw && bt < sw + 200);
    assert.equal(h.players[1].switchReadyAt, sw + 8000);
    const before = [10100, 10300, 10500, 10700].filter(x => x < sw).length;
    const mantisHits = events(h, 'hit').filter(e => e.p === 1 && e.t < sw).length;
    assert.equal(mantisHits, before);
  }
});
