// 4스테이지 보스: 데메테르. 1페이즈는 짧은 낫으로 발목과 머리 위를 번갈아 노린다. 2페이즈에는 볏짚 거신이 되어, 어느 손과 어느 발이 먼저 움직이는지로 다음 공격을 읽어야 한다.
// 공격은 '박자'의 줄로 적는다: [[동작, 장], 초, 시작할 때, 하는 동안]. 한 박자가 끝나면 다음 박자로 넘어간다
import { DEMETER as D } from './tuning.js';
import { anchor, drawChar, drawProp, glow, propSize } from '../core/assets.js';
import { U } from '../core/view.js';
import { sfx } from '../core/audio.js';
import { chaff, powder, Wheelbot } from './harvest.js';
import { Reaping, drawBraid } from './reaping.js';

const abs = Math.abs, sign = Math.sign, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), ease = k => k * k * (3 - 2 * k), R = (a, b) => a + Math.random() * (b - a);
// reap: 밑동 베기, hook: 이삭 걸기, cross: 베고 바로 건다, feint: 걸 듯하다가 벤다, swath: 바람을 바닥으로 보낸다, sheaf: 한 단 거두기
const SEQ1 = ['reap', 'hook', 'swath', 'sheaf', 'cross', 'feint', 'hook', 'swath', 'reap', 'sheaf', 'cross', 'feint'];
// sweep: 엇갈려 베기, rev: 아래부터 베기, thresh: 두 번의 탈곡, wheel: 외팔 회전차기, harvest: 마지막 수확, triple: 세 번 이어서
const SEQ2 = ['sweep', 'thresh', 'harvest', 'wheel', 'rev', 'triple', 'thresh', 'mow', 'harvest', 'sweep', 'wheel', 'triple', 'rev', 'mow'];
// 걸음 한 바퀴: [장, 처음 자리에서 나아간 도트]. 디딘 발이 미끄러지지 않는 값이다
const GAIT = [[[0, 0, .12], [1, 0, .12], [2, 0, .13], [3, 7, .1], 13], [[0, 0, .15], [1, 0, .1], [2, 11, .15], [3, 23, .12], 23]];

/** 바닥을 타고 가는 이랑. 뛰어넘는다 */
export class Swath {
  alive = true; t = 0; w = 20; h = 26; did = false;
  constructor(x, y, dir, { dmg = D.swath, speed = 285, a, far = 900 } = {}) { this.px = x; this.fy = y; this.dir = dir; this.dmg = dmg; this.speed = speed; this.a = a; this.far = far; }
  get x() { return this.px - this.w / 2; } get y() { return this.fy - this.h; } get cx() { return this.px; } get cy() { return this.fy - 13; }
  update(dt, stage) {
    const p = stage.player; this.t += dt; const v = this.speed * Math.min(1, .5 + this.t * 2) * dt; this.px += this.dir * v; this.far -= v; if (Math.random() < dt * 34) chaff(stage, this.px - this.dir * 12, this.fy - 4, 1, -this.dir, 60);
    if (!this.did && !p.dead && stage.overlap(this, p) && p.damage(this.dmg, this.dir, stage)) this.did = true; if (this.far < 0 || this.a && (this.px < this.a.x0 + 8 || this.px > this.a.x1 - 8)) { this.alive = false; chaff(stage, this.px, this.fy - 8, 12, -this.dir, 100); stage.fx.dust(this.px, this.fy); }
  }
  parry() { return false; }
  draw(ctx, cam) { const [w, h] = propSize('dmFurrow0'); drawProp(ctx, 'dmFurrow' + Math.floor(this.t * 16) % 4, this.px - (this.dir > 0 ? w - 9 : 9) - cam.x, this.fy - h - cam.y, this.dir < 0); }
}
/** 짚으로 꼰 줄. sag: 늘어진 깊이, k: 끝까지 뻗은 정도 */
function rope(ctx, cam, a, b, sag, k = 1) {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(2, Math.round(L / 2)); for (let pass = 0; pass < 2; pass++) for (let i = 0; i <= n * k; i++) { const u = i / n, x = a[0] + (b[0] - a[0]) * u - cam.x, y = a[1] + (b[1] - a[1]) * u + Math.sin(u * Math.PI) * sag - cam.y; if (!pass) { ctx.fillStyle = '#2a1d18'; ctx.fillRect(x - .7, y - 1.4, 2.7, 4); } else { ctx.fillStyle = i % 4 < 2 ? '#f0c45e' : '#a8702c'; ctx.fillRect(x, y - .7, 1.4, 1.4); ctx.fillStyle = i % 4 < 2 ? '#8a5a28' : '#ffe9a8'; ctx.fillRect(x, y + .7, 1.4, 1.4); } }
}

export class Demeter {
  name = '수확의 여신, 데메테르';
  skin = { key: 'G', cool: ['#24543c', '#4f9a54', '#c8e07a'], hot: ['#8a5a20', '#dca23c', '#ffe48a'], low: ['#c5341f', '#ff8a4a', '#fff0b0'], text: '#d8e08a', textHot: '#ffd870', wheat: true, frame: [['#c9b06a', '#6d7a3c', '#33452c'], ['#ffd870', '#a8702c', '#4a2f1a']] };
  hp = D.hp; hpLag = D.hp; max = D.hp; phase = 1; look = 1; alive = true; hot = false; broke = 0; deadT = 0; flash = 0; st = 'idle'; stT = 0; t = 0; face = -1; cd = 1; m = 0; bit = 0; hurtSum = 0; lift = 0; hidden = false; pose_ = null; box = null;
  q = null; i = 0; bt = 0; did = new Set(); smear = null; bots = []; haul = 0; spot = null; gait = null; raged = 0; from = 0; power = null; ward = 0; wardT = 0; ring = 0; reaps = 0; worn = 0; since = 0; sink = 0;          // q: 지금 하는 공격의 박자들, bt: 박자 안의 시간, did: 이번 공격에서 이미 맞힌 것, smear: 낫이 지나간 자리, haul: 바퀴를 끄는 중, spot: 내리꽂을 자리 { x, set }, power: 권능 〈가을걷이〉, ward: 권능을 쓰는 동안은 무엇이든 튕겨 낸다, reaps: 쓴 횟수, since: 그 뒤로 한 공격, sink: 화면을 위로 올리는 정도
  /** arena: { x0, x1, y } */
  constructor(arena, x) { this.a = arena; this.px = x; }
  get two() { return this.phase === 2; } get big() { return this.look === 2; } get w() { return this.big ? D.w2 : D.w; } get h() { return this.big ? this.st === 'spent' || this.st === 'down' ? 66 : D.h2 : this.st === 'reel' ? 66 : D.h; }
  get fy() { return this.a.y - this.lift; } get x() { return this.px - this.w / 2; } get y() { return this.fy - this.h; } get cx() { return this.px; } get cy() { return this.fy - this.h * .55; } get foot() { return this.fy; } get sheet() { return this.big ? 'demeter2' : 'demeter'; }
  camX(p) { if (this.power && !this.power.over) return (p.cx + (this.power.cut ? this.power.x : this.px)) / 2; const c = p.cx + clamp((this.px - p.cx) * .5, -124, 124); if (this.st === 'sheaf' && this.bots.length) { const e = this.bots.map(f => f.cx), q = (Math.min(this.px, ...e) + Math.max(this.px, ...e)) / 2; return clamp(q, p.cx - 176, p.cx + 176); } return this.spot ? clamp((p.cx + this.spot.x) / 2, p.cx - 120, p.cx + 120) : c; }
  set(s) { this.st = s; this.stT = 0; if (s === 'idle') { this.q = this.gait = this.box = null; this.haul = 0; this.lift = 0; this.spot = null; this.worn = 0; } }
  inside(x, e = this.big ? 54 : 30) { return clamp(x, this.a.x0 + e, this.a.x1 - e); }
  canHook() { return this.alive && !this.ward && this.bit <= 0 && this.st !== 'shift' && this.lift < 60; }
  hookAt() { return { x: this.px, y: this.fy - (this.big ? 72 : 56) }; }
  onHook() { this.bit = D.bite; return 'zip'; }
  get open() { return this.st === 'reel' || this.st === 'spent' && !this.worn; }
  hurt(n, kx, ky, { heavy = false, stage }) {
    if (!this.alive || this.st === 'shift') return ''; if (this.ward) { this.ring = .34; const d = sign(stage.player.cx - this.px) || 1; sfx('deny'); sfx('clang', .4, 1.5); stage.fx.sparks(this.px + d * 34, clamp(stage.player.cy, this.fy - 74, this.fy - 16), '#f5d28b', 12, 190); return 'block'; } if (this.open) n = Math.round(n * D.weak); this.flash = .08; sfx('hit'); stage.fx.pop(this.px, this.fy - (this.big ? 118 : 92), n, this.open ? '#ffd66b' : heavy ? '#7fe8d6' : '#eafff6'); if (this.big || this.open) chaff(stage, this.px - sign(kx) * 12, this.cy, heavy ? 8 : 4, sign(kx), 80);
    const half = this.max / 2; if (this.phase === 1) { this.hp = Math.max(half, this.hp - n); if (this.hp <= half) { this.release(stage); this.set('shift'); stage.freeze(.14); stage.shake(5); stage.run(stage.def.shift(stage)); return 'hit'; } } else { this.hp = Math.max(this.reaps ? 0 : Math.round(this.max * .1), this.hp - n); if (!this.hp) { this.fall(stage); return 'hit'; } }
    this.hurtSum += n; return 'hit';
  }
  fall(stage) { this.alive = false; this.release(stage); this.set('shift'); this.lift = 0; this.spot = null; stage.freeze(.3); stage.shake(8); for (const q of stage.shots) if (q instanceof Swath) q.alive = false; stage.onBossDown(); }
  /** 끌던 것을 놓는다. 부른 바퀴 로봇은 남기지 않는다 */
  release(stage) { this.haul = 0; this.ward = 0; this.power?.stop(); for (const f of this.bots) if (f.alive) { f.pull = 0; f.die(stage, sign(f.cx - this.px) || 1); } this.bots = []; }

  update(dt, stage) {
    const p = stage.player; this.t += dt; this.stT += dt; this.flash = Math.max(0, this.flash - dt); this.bit = Math.max(0, this.bit - dt); this.hpLag += (this.hp - this.hpLag) * Math.min(1, dt * 3); if (this.phase === 2) { this.broke += dt; this.hot = this.broke > .9; } if (this.smear && (this.smear.t += dt) > .3) this.smear = null; this.ring = Math.max(0, this.ring - dt); this.wardT += dt; const up = this.power && !this.power.over; this.sink += ((up ? -26 : 0) - this.sink) * Math.min(1, dt * 2.6);
    if (!this.alive) { this.deadT += dt; return; } if (this.st === 'shift') return; if (this.big && Math.random() < dt * 3) powder(stage, this.px + R(-40, 40), this.fy - R(20, 100), 1, 6);
    if (p.dead || stage.cutscene) { if (this.st !== 'idle') { this.release(stage); this.set('idle'); } this.cd = 1; return; }
    for (const f of this.bots) if (f.alive && f.spent && f.st === 'daze' && f.stT > .8) f.die(stage, f.face); this.bots = this.bots.filter(f => f.alive);
    if (this.power) { this.power.update(dt); if (this.power.over && !stage.wheat) this.power = null; } this.box = null; if (this.q) { this.beat(dt, stage, p); return; } this.rest(dt, stage, p);
  }
  // ── 서 있기와 걸음 ──
  rest(dt, stage, p) {
    const dx = p.cx - this.px, dist = abs(dx); if (this.gait) { this.stride(dt, stage); return; } if (dx * this.face < -10) { this.turn(); return; } this.cd -= dt; if (this.hurtSum >= D.poise) { this.hurtSum = 0; this.cd = Math.min(this.cd, .06); }
    if (this.cd <= 0) { this.two ? this.play2(stage, p, dist) : this.play1(stage, p, dist); return; } if (this.stT < .1) return; const lo = this.big ? 40 : 46, hi = this.big ? 84 : 96, d = dist > hi ? 1 : dist < lo ? -1 : 0; if (d && this.room(d) > 30 && this.cd > .2) this.gait = { d, i: 0, t: 0, from: this.px };
  }
  room(d) { const e = this.big ? 54 : 30; return d * this.face > 0 ? this.a.x1 - e - this.px : this.px - this.a.x0 - e; }
  /** 디딘 발은 그 자리에 두고 몸을 옮긴다. 물러날 때에는 거꾸로 밟는다 */
  stride(dt, stage) {
    const g = this.gait, G = GAIT[this.big ? 1 : 0], L = G[4]; g.t += dt; const c = g.d > 0 ? G[g.i] : G[3 - g.i]; if (g.t < c[2]) { this.px = g.from + this.face * (g.d > 0 ? c[1] : c[1] - L) / U; return; }
    g.t -= c[2]; g.i++; if (g.i === (g.d > 0 ? 1 : 3)) { sfx(this.big ? 'thump' : 'scrape', this.big ? .45 : .16); if (this.big) { stage.shake(1.2); stage.fx.dust(this.px + this.face * 56, this.fy); } } if (g.i > 3) { this.px = g.from + this.face * g.d * L / U; this.gait = null; this.stT = .1; }
  }
  turn(then = null) { this.gait = null; const cd = this.cd, f = this.big ? ['idle', 0] : ['turn', 0]; this.go('turn', [[f, this.big ? .1 : .08], [f, this.big ? .1 : .09, () => { this.face *= -1; sfx('straw', .4); }]], () => { this.set('idle'); this.stT = .1; this.cd = cd; then?.(); }); }

  // ── 박자 ──
  go(name, beats, done = null) { this.set(name); this.gait = null; this.lift = 0; this.spot = null; this.did.clear(); this.hurtSum = 0; this.q = beats; this.done = done; this.i = 0; this.bt = 0; this.from = this.px; this.fresh = 1; }
  beat(dt, stage, p) {
    const Q = this.q; let b = Q[this.i]; if (this.fresh) { this.fresh = 0; b[2]?.(stage, p); if (this.q !== Q) return; } this.bt += dt; b[3]?.(dt, this.bt, p, stage); if (this.q !== Q || this.bt < b[1]) return; this.bt -= b[1]; this.i++; b = Q[this.i]; if (b) { b[2]?.(stage, p); return; } const f = this.done; this.set('idle'); this.cd = this.two ? .4 : .66; f?.(stage, p);
  }
  /** 앞쪽 x0~x1, 바닥에서 y0~y1 높이에 닿으면 맞는다 */
  reach(stage, p, x0, x1, y0, y1, dmg, key = 'a', dir = this.face) { const b = this.box = { x: this.face > 0 ? this.px + x0 : this.px - x1, y: this.fy - y1, w: x1 - x0, h: y1 - y0 }; if (this.did.has(key) || p.dead || !stage.overlap(b, p) || !p.damage(dmg, dir, stage)) return false; this.did.add(key); return true; }
  streak(n, y = 0) { this.smear = { n, y, t: 0, x: this.px, f: this.face }; }
  /** 자세를 낮추는 동안 등 뒤로 돌아가면 몸을 돌리고, 하던 준비를 짧게 이어서 마저 한다 */
  aim(again) { return (dt, t, p) => { if ((p.cx - this.px) * this.face < -12) this.turn(() => again()); }; }

  // ── 1페이즈 ──
  play1(stage, p, dist) {
    let a = SEQ1[this.m++ % SEQ1.length]; if (a === 'sheaf') { if (this.bots.length) a = 'cross'; else if (this.yard() < 84) { this.m--; this.away = (this.away || 0) + 1; a = this.away % 3 ? 'feint' : 'reap'; if (this.away > 3) { this.away = 0; this.m++; } } else this.away = 0; }
    if (dist > 178 && a !== 'sheaf') a = 'swath'; else if (a === 'swath' && dist < 74) a = p.foot < this.a.y - 20 ? 'hook' : 'feint'; else if (a === 'hook' && dist < 26) a = 'cross'; if (a === this.just && a !== 'swath') a = a === 'reap' ? 'cross' : 'reap'; this.just = a; this['do_' + a](stage, p);          // 붙어 있어도 같은 것만 이어서 하지 않는다
  }
  /** 바퀴 로봇을 부를 앞쪽 자리. 가장 가까운 것까지의 거리 */
  yard() { return Math.min(this.room(1) - 40, 196); }
  /** 낫끝을 바닥에 대고 뒤로 긁는다 */
  scrape(quick, again) { const go = again && this.aim(again), spark = (dt, t, p, s) => { const q = this.at('sick'); if (Math.random() < dt * 60) s.fx.sparks(q[0], this.a.y - 2, '#ffd98a', 1, 90); }; return [...quick ? [] : [[['reap', 0], .1, null, go]], [['reap', 1], quick ? .1 : .15, () => sfx('scrape'), (dt, t, p, s) => { spark(dt, t, p, s); go?.(dt, t, p, s); }], [['reap', 2], quick ? .1 : .16, null, spark], [['reap', 3], quick ? .16 : .24, null, spark]]; }
  /** 허리를 낮추며 발목 높이로 크게 벤다. 멀면 그만큼 미끄러져 들어간다 */
  slash(key, lunge = true, start = null) {
    let to = 0, from = 0; const run = (dt, t, p, s) => { const k = clamp((this.i4 += dt) / .18); this.px = from + (to - from) * (1 - (1 - k) ** 2); if (this.i4 < .2) this.reach(s, p, -4, 84, 0, 25, D.reap, key); }; return [[['reap', 4], .06, (s, p) => { this.i4 = 0; from = this.px; to = this.inside(from + this.face * (lunge ? clamp(abs(p.cx - from) - 46, 0, 96) : 8)); sfx('scythe'); this.streak('dmLow'); start?.(s); if (to !== from) s.fx.dust(from, this.a.y); }, run], [['reap', 5], .16, s => { s.shake(1.6); chaff(s, this.px + this.face * 50, this.a.y - 6, 8, this.face, 110); }, run]];
  }
  /** 낫의 안쪽으로 머리 위를 훑는다. 뛰어오른 상대를 잡고, 바로 앞 낮은 곳은 닿지 않는다 */
  hooked(key, wait) {
    const run = (dt, t, p, s) => { this.i4 += dt; if (this.i4 > .18) return; if (this.reach(s, p, 32, 86, 10, 126, D.hook, key, -this.face) || !this.did.has(key) && this.reach(s, p, -10, 32, 56, 126, D.hook, key, -this.face)) sfx('clamp', .6); }; return [[['hook', 0], wait < .3 ? .1 : .16, () => sfx('flutter', .5)], [['hook', 1], wait], [['hook', 2], .07, (s, p) => { this.i4 = 0; sfx('scythe', 1, 1.25); this.streak('dmUp'); }, run], [['hook', 3], .13, s => s.shake(1.4), run], [['hook', 4], .18]];
  }
  do_reap(s, p, quick = false) { this.go('reap', [...this.scrape(quick, () => this.do_reap(0, 0, true)), ...this.slash('a'), [['reap', 6], .3], [['reap', 7], .16]]); }
  do_hook(s, p, quick = false) { const q = this.hooked('a', quick ? .28 : .4); q[0][3] = this.aim(() => this.do_hook(0, 0, true)); this.go('hook', [...q, [['hook', 5], .2]]); }
  do_cross(s, p, quick = false) { this.go('cross', [...this.scrape(quick, () => this.do_cross(0, 0, true)), ...this.slash('a'), [['reap', 6], .14], ...this.hooked('b', .24), [['hook', 5], .3]]); }
  do_feint(s, p, quick = false) { this.go('feint', [[['hook', 0], .16, () => sfx('flutter', .5), this.aim(() => this.do_feint(0, 0, true))], [['hook', 1], quick ? .22 : .36], ...this.scrape(true, () => this.do_reap(0, 0, true)), ...this.slash('a'), [['reap', 6], .34], [['reap', 7], .16]]); }
  do_swath(s, p, quick = false) {
    const send = s => { s.shots.push(new Swath(this.px + this.face * 34, this.a.y, this.face, { a: this.a })); sfx('gust', .6, 1.3); }, twice = this.hp < this.max * .8; this.go('swath', [...this.scrape(quick, () => this.do_swath(0, 0, true)), ...this.slash('a', false, send), [['reap', 6], twice ? .1 : .34], ...twice ? [...this.scrape(true).slice(1), ...this.slash('b', false, send), [['reap', 6], .36]] : [], [['reap', 7], .16]]);
  }
  /** 낫자루로 바닥을 두 번 두드려 바퀴 로봇 셋을 부르고, 짚줄로 한꺼번에 끌어온다. 하나라도 바닥에 붙으면 줄이 걸려 낫을 놓친다 */
  do_sheaf() {
    const tap = s => { sfx('thud'); s.shake(2.4); s.fx.dust(this.px + this.face * 20, this.a.y); }, near = this.yard(), gap = clamp((this.room(1) + 16 - near) / 2, 28, 38), S = () => this.bots.filter(f => f.alive); let v = 0;
    const call = s => { tap(s); for (let i = 0; i < 3; i++) { const f = new Wheelbot(clamp(this.px + this.face * (near + i * gap), this.a.x0 + 14, this.a.x1 - 14), this.a.y); f.id = 'sheaf' + (s.botN = (s.botN || 0) + 1); f.face = -this.face; f.cd = 9; f.spent = 1; f.arrive(s, i * .12); s.foes.push(f); this.bots.push(f); } };
    const caught = s => { const L = S(), w = L.find(f => f.welded > 0); if (!L.length) { if (this.roped) this.reel(s, null); return !!this.roped; } if (!w) return false; this.reel(s, w); return true; };
    this.roped = 0; this.go('sheaf', [[['knock', 0], .26], [['knock', 1], .2, tap], [['knock', 0], .2], [['knock', 1], .26, call],
      [['pull', 0], 9, s => { this.haul = 1; sfx('straw'); }, (dt, t, p, s) => { const L = S(); if (t > .3) for (const f of L) if (!f.spawning && f.st !== 'lie' && !(f.welded > 0)) { f.wait = 99; f.set('lie'); } if (caught(s)) return; if (t > 3.4) for (const f of L) if (f.spawning) f.die(s, 0); if (t > .7 && S().every(f => !f.spawning && f.stT > .3)) { this.roped = 1; this.bt = 9; } }],
      [() => ['pull', [1, 2, 3, 2][Math.floor(this.bt * 5) % 4]], 6, s => { v = 30; for (const f of S()) if (!(f.welded > 0)) { f.did = false; f.set('haul'); } sfx('servo'); }, (dt, t, p, s) => {
        v = Math.min(D.haul, v + 240 * dt); for (const f of S()) if (f.st === 'haul') f.pull = -this.face * v; if (Math.floor(t * 5) !== Math.floor((t - dt) * 5)) { sfx('straw', .4); chaff(s, this.at('sick')[0], this.at('sick')[1], 2, 0, 40); } if (caught(s)) return; if (S().some(f => (f.cx - this.px) * this.face < 52)) this.bt = 6; }],
      ...this.slash('a', false, s => { this.haul = 0; for (const f of S()) { f.pull = 0; f.face = this.face; f.set('roll'); f.left = 640; f.did = false; } sfx('tumble', .8); }), [['reap', 6], .5], [['reap', 7], .16]]);          // 끌려온 것을 낫으로 쳐서 다시 굴려 보낸다
  }
  /** 줄이 걸렸다. 붙은 것보다 앞에 있던 바퀴도 함께 흩어지고, 데메테르는 낫을 끌려가며 휘청인다 */
  reel(stage, w) {
    this.haul = 0; for (const f of this.bots) if (f.alive && f !== w && f.st !== 'tumble') { f.pull = 0; f.scatter(stage, this.face * (Math.random() < .5 ? 1 : -1)); } stage.freeze(.1); stage.shake(6); sfx('snap'); sfx('straw'); const q = this.at('sick'); chaff(stage, q[0], q[1], 20, this.face, 140); stage.fx.spark(q[0], q[1]); const T = w ? D.reel : D.slip;
    this.go('reel', [[['reel', 0], .16], [['reel', 1], .22, () => sfx('clang', .6)], [['reel', 2], .18], [() => ['reel', 3 + Math.floor(this.bt * 2.6) % 2], T - .56], [['reel', 2], .14]], () => { this.cd = .5; });
  }

  // ── 2페이즈 ──
  play2(stage, p, dist) {
    this.since++; if (this.hp < this.max * (D.gather[this.reaps] ?? 0) && (!this.reaps || this.since > 4) || this.reaps && this.since > 15) { this.do_gather(stage, p); return; } if (!this.raged && this.hp < this.max * .24) { this.raged = 1; this.do_triple(stage, p); return; } const a = SEQ2[this.m % SEQ2.length]; if (dist > 100 && a !== 'harvest' && a !== 'triple') { this.hop(p, () => this['do_' + a](stage, p)); this.m++; return; } this.m++; this['do_' + a](stage, p);
  }
  high(key, pre) { return [[['sweep', 0], pre, () => sfx('straw')], [['sweep', 1], .28, s => { sfx('scythe', 1, .7); this.streak('dmClaw', 1); s.shake(2); }, (dt, t, p, s) => { if (t < .13) this.reach(s, p, -8, 98, 54, 116, D.sweep, key); }]]; }
  low(key, pre) { return [[['sweep', 2], pre, () => sfx('straw', .8)], [['sweep', 3], .07, () => { sfx('scythe', 1, .75); this.streak('dmClaw', 0); }, (dt, t, p, s) => this.reach(s, p, -8, 98, 0, 25, D.sweep, key)], [['sweep', 4], .22, s => { s.shake(3); chaff(s, this.px + this.face * 70, this.a.y - 6, 14, this.face, 130); s.fx.dust(this.px + this.face * 80, this.a.y); }, (dt, t, p, s) => { if (t < .09) this.reach(s, p, -8, 98, 0, 25, D.sweep, key); }]]; }
  do_sweep() { this.go('sweep', [...this.high('a', .5), ...this.low('b', .32), [['sweep', 5], .28]]); }
  do_rev() { this.go('rev', [...this.low('a', .5), [['sweep', 5], .1], ...this.high('b', .36), [['sweep', 5], .3]]); }
  /** 엇갈려 베고, 짚은 손으로 곧장 돌려 찬다 */
  do_mow() { this.go('mow', [...this.high('a', .46), ...this.low('b', .28), [['sweep', 5], .12], ...this.kick('c'), [['wheel', 5], .4]]); }
  /** 앞발을 찍고, 한 박자 늦게 뒷발로 반대편을 찍는다. 발톱이 닿는 쪽만 위험하다 */
  do_thresh(stage, p, n = 0) {
    const plant = (s, x) => { sfx('thump'); sfx('thud', .7); s.shake(5); const X = this.px + this.face * x; for (const o of [-22, 0, 22]) s.fx.dust(X + o, this.a.y); chaff(s, X, this.a.y - 6, 16, 0, 150); }; let from = 0;
    this.go('thresh', [[['thresh', 0], n ? .1 : .16], [['thresh', 1], .42, () => { from = this.px; sfx('straw'); }], [['thresh', 2], .22, s => plant(s, 60), (dt, t, p, s) => { if (t < .12) this.reach(s, p, 28, 92, 0, 32, D.thresh, 'a'); }], [['thresh', 3], .34, () => { this.px = this.inside(from + this.face * 7.3); sfx('straw', .7); }], [['thresh', 4], .2, s => plant(s, -48), (dt, t, p, s) => { if (t < .12) this.reach(s, p, -80, -20, 0, 32, D.thresh, 'b', -this.face); }], [['thresh', 5], .3, () => { this.px = this.inside(from + this.face * 15.3); }]], (s, p) => { if (!n && (p.cx - this.px) * this.face > 60 && abs(p.cx - this.px) < 130) this.do_thresh(s, p, 1); });
  }
  /** 뒤쪽 갈퀴를 바닥에 박고 두 다리로 앞을 아래에서 위로 훑는다. 축 뒤는 안전하다 */
  kick(key) { const run = (dt, t, p, s) => this.reach(s, p, 0, 96, 4, 100, D.kick, key); return [[['wheel', 0], .32, () => sfx('straw')], [['wheel', 1], .28, s => { sfx('thump'); s.shake(3.4); s.fx.dust(this.px - this.face * 48, this.a.y); chaff(s, this.px - this.face * 48, this.a.y - 5, 10, 0, 90); }], [['wheel', 2], .12, () => { sfx('scythe', 1, .6); sfx('gust', .5); this.streak('dmKick'); }, run], [['wheel', 3], .16, s => s.shake(2.4), run], [['wheel', 4], .16, s => { sfx('thud', .8); s.fx.dust(this.px + this.face * 48, this.a.y); }]]; }
  do_wheel() { this.go('wheel', [...this.kick('a'), [['wheel', 5], .34]]); }
  /** 도약. 정점에서 몸을 접을 때 내리꽂을 자리가 굳는다 */
  leap(key, pre, T, waves = false) {
    let from = 0, tx = 0; const k = () => this.bt / T; return [[['harvest', 0], pre, () => sfx('straw')], [() => ['harvest', k() < .4 ? 1 : k() < .66 ? 2 : 3], T, (s, p) => { from = this.px; tx = this.inside(p.cx, 70); this.spot = { x: tx, set: false }; sfx('jump'); sfx('gust', .8); s.shake(3); s.fx.dust(from - 30, this.a.y); s.fx.dust(from + 30, this.a.y); chaff(s, from, this.a.y - 6, 14, 0, 120); }, (dt, t, p, s) => {
      const u = t / T; if (u < .44) { tx += clamp(this.inside(p.cx + clamp(p.vx, -90, 90) * .12, 70) - tx, -560 * dt, 560 * dt); this.spot.x = tx; } else if (!this.spot.set) { this.spot.set = true; sfx('latch', .7); if ((p.cx - this.px) * this.face < -20) this.face *= -1; } this.lift = Math.max(0, D.alt * 4 * u * (1 - u)); this.px = from + (tx - from) * ease(clamp(u / .62)); }],
      [['harvest', 4], .16, s => { this.lift = 0; this.px = tx; this.spot = null; sfx('thump'); sfx('giant', .35); sfx('straw'); s.shake(9); s.freeze(.04); for (let i = -3; i < 4; i++) s.fx.dust(tx + i * 24, this.a.y); chaff(s, tx - 50, this.a.y - 6, 18, -1, 170); chaff(s, tx + 50, this.a.y - 6, 18, 1, 170); if (waves) for (const d of [-1, 1]) s.shots.push(new Swath(tx + d * 70, this.a.y, d, { a: this.a, dmg: D.wave, speed: 250, far: 230 })); }, (dt, t, p, s) => { if (t < .1) this.reach(s, p, -80, 80, 0, 36, D.harvest, key, sign(p.cx - this.px) || 1); }]];
  }
  do_harvest() { this.go('harvest', [...this.leap('a', .5, .84), [['harvest', 5], D.spent, () => { this.st = 'spent'; }]]); }
  do_triple() { const rage = this.raged && this.hp < this.max * .24; this.go('triple', [...this.leap('a', .5, .84, rage), [['harvest', 5], .1], ...this.leap('b', .26, .76, rage), [['harvest', 5], .1], ...this.leap('c', .26, .76, true), [() => ['spent', Math.floor(this.bt * 4) % 6], D.tired, () => { this.st = 'spent'; }]]); }
  /** 권능 〈가을걷이〉. 방 가운데로 뛰어 두 손을 박고, 낫이 세 번 훑는 동안은 무엇이든 튕겨 낸다. 끝나면 지쳐서 오래 엎드려 있다 */
  do_gather() {
    let from = 0; const c = (this.a.x0 + this.a.x1) / 2, T = .86; this.go('gather', [[['harvest', 0], .5, s => { this.ward = 1; this.wardT = 0; this.reaps++; this.since = 0; sfx('hush'); sfx('straw'); s.shake(2); }],
      [() => ['harvest', this.bt / T < .4 ? 1 : this.bt / T < .66 ? 2 : 3], T, s => { from = this.px; sfx('jump'); sfx('gust', .8); s.shake(3); s.fx.dust(from - 30, this.a.y); s.fx.dust(from + 30, this.a.y); chaff(s, from, this.a.y - 6, 14, 0, 120); }, (dt, t) => { const u = clamp(t / T); this.lift = D.alt * 3.4 * u * (1 - u); this.px = from + (c - from) * ease(u); }],
      [['harvest', 4], 99, s => { this.lift = 0; this.px = c; sfx('thump'); sfx('giant', .5); s.shake(11); s.freeze(.05); s.fx.wave(c, this.a.y - 20); for (let i = -3; i < 4; i++) s.fx.dust(c + i * 24, this.a.y); this.power = new Reaping(this, s, this.reaps > 1); }, (dt, t, p, s) => { if (Math.random() < dt * 14) chaff(s, this.px + this.face * R(40, 66), this.a.y - 4, 1, 0, 50); if (this.power.over) this.bt = 99; }],
      [() => ['spent', Math.floor(this.bt * 3) % 6], D.worn, s => { this.ward = 0; this.st = 'spent'; this.worn = 1; sfx('slack', 1, .7); chaff(s, this.px, this.a.y - 40, 20, 0, 90); }]]);
  }
  /** 짧게 뛰어 다가선다 */
  hop(p, then) { let from = 0, to = 0; const d = sign(p.cx - this.px) || 1, T = .46; this.go('hop', [[['harvest', 0], .24, () => sfx('straw', .7)], [() => ['harvest', this.bt < .2 ? 1 : 3], T, (s, p) => { from = this.px; to = this.inside(clamp(p.cx - d * 62, from - 260, from + 260)); sfx('jump', .7); s.fx.dust(from, this.a.y); }, (dt, t) => { const u = clamp(t / T); this.lift = 200 * u * (1 - u); this.px = from + (to - from) * u; }], [['harvest', 5], .14, s => { this.lift = 0; this.px = to; sfx('thud'); s.shake(3); s.fx.dust(to - 40, this.a.y); s.fx.dust(to + 40, this.a.y); }]], (s, p) => { const f = () => then(); (p.cx - this.px) * this.face < -10 ? this.turn(f) : f(); }); }

  // ── 그리기 ──
  pose() {
    if (this.pose_) return this.pose_; if (this.q && this.st !== 'idle') { const b = this.q[Math.min(this.i, this.q.length - 1)][0]; return typeof b === 'function' ? b() : b; } if (this.gait) return ['step', this.gait.d > 0 ? Math.min(3, this.gait.i) : Math.max(0, 3 - this.gait.i)]; return ['idle', Math.floor(this.t * 5) % 6];
  }
  at(k) { const [a, f] = this.pose(), q = anchor(this.sheet, a, f, k) || [28, -60]; return [this.px + q[0] * this.face, this.fy + q[1]]; }
  draw(ctx, cam) {
    if (this.hidden) return; const [a, f] = this.pose(), x = this.px - cam.x, Y = this.a.y - cam.y; this.power?.draw(ctx, cam);
    if (this.spot) { const s = this.spot, [w] = propSize('dmSpot0'), k = s.set || Math.floor(this.t * 12) % 2; ctx.globalAlpha = .45; ctx.fillStyle = '#0c0a12'; for (let i = -2; i <= 2; i++) { const r = 74 * Math.sqrt(1 - (i / 2.6) ** 2); ctx.fillRect(s.x - r - cam.x, Y + i * 1.4 - 1, r * 2, 1.4); } ctx.globalAlpha = 1; drawProp(ctx, 'dmSpot' + (s.set ? 1 : 0), s.x - w / 2 - cam.x, Y - 9); if (k) { ctx.globalCompositeOperation = 'lighter'; glow(ctx, s.x - cam.x, Y - 2, 60, '#e0a040', s.set ? .8 : .35); ctx.globalCompositeOperation = 'source-over'; } }
    if (this.haul) { const h = this.at('sick'), k = this.roped ? 1 : clamp(this.bt / .45); for (const b of this.bots) if (b.alive && !b.spawning) rope(ctx, cam, h, [b.cx, b.cy], this.roped ? 3 : 16 - k * 8, k); }
    drawChar(ctx, this.sheet, a, f, x, this.fy - cam.y, this.face, { sheet: this.flash > 0 ? '_white' : '' }); if (this.smear) this.trail(ctx, cam); if (this.ward) drawBraid(ctx, x, this.fy - cam.y, this.wardT, this.ring, 1);
  }
  /** 낫과 갈퀴가 지나간 자리 */
  trail(ctx, cam) {
    const s = this.smear, i = s.t < .05 ? 0 : s.t < .17 ? 1 : 2, n = s.n + i, [w] = propSize(n), C = { dmLow: [58, 27 + 14], dmUp: [44, 128 + 70], dmClaw: [74, 40 + (s.y ? 124 : 34)], dmKick: [40, 140 + 62] }[s.n], X = s.n === 'dmLow' ? this.px : s.x; drawProp(ctx, n, X - (s.f > 0 ? C[0] / U : w - C[0] / U) - cam.x, this.a.y - C[1] / U - cam.y, s.f < 0);
  }
}
