// 6스테이지 보스: 백안의 야경꾼, 아르고스. 외투 안쪽의 눈을 떼어 신호등과 화차의 창문에 붙여 놓고, 그 눈이 본 자리로 화차와 자기 몸을 보낸다.
// 규칙은 하나뿐이다: 따라오던 동공이 멈추면(붉어지면) 그 뒤로는 무엇도 방향을 바꾸지 않는다. 눈이 열린 신호등 쪽에서, 눈이 멈출 때 주인공이 있던 높이로 짐이 들어온다(아래는 화차, 발판 위는 삭도에 매달린 짐).
// 1페이즈는 땅 위에서 싸우고, 2페이즈에는 오른쪽 위 정비 발판에 올라가 선로를 내려다보다가, 가끔 뛰어내려 직접 찍고 돌아간다. 점호 때 가운데 레버를 당기면 화차가 그 발판으로 올라간다.
// 공격은 '박자'의 줄로 적는다: [[동작, 장], 초, 시작할 때, 하는 동안]
import { ARGUS as D } from './tuning.js';
import { anchor, atlas, drawChar, drawProp, glow, propSize } from '../core/assets.js';
import { U, view } from '../core/view.js';
import { sfx } from '../core/audio.js';
import { Eye, drawEye, shineEye, toward } from './gaze.js';
import { Wagon, herald, railglint } from './points.js';
import { Cable, Load, chime } from './cable.js';
import { Ray } from './ray.js';
import { scrap } from './dockers.js';

const abs = Math.abs, sign = Math.sign, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), R = (a, b) => a + Math.random() * (b - a), ease = k => k < .5 ? 2 * k * k : 1 - (2 - 2 * k) ** 2 / 2;
/** 싸움터 왼쪽 끝에서 잰 자리들. DECK: 가운데 작업 발판, HIGH: 정비 발판, SIGN: 신호등, LEVER: 분기기 레버, FORK: 분기점 */
export const YARD = { DECK: [128, 256, 64], HIGH: [368, 464, 96], SIGN: [36, 372], LEVER: 190, FORK: 208, PERCH: 416, FALL: 326 };
/** 처음 한 바퀴는 정해진 순서로 보여 주고, 그 뒤로는 섞는다. 같은 공격이 바로 이어지지 않는다 */
const FIRST = [['check', 'patrol', 'lash', 'seed'], ['twin', 'dive', 'fan', 'hand']], BAG = [['check', 'patrol', 'lash', 'seed', 'lash'], ['twin', 'dive', 'fan', 'hand']], EYE_Y = 63.3, LONG = 62;
const BACK = ['b0', 'b1', 'b2', 'b3', 'b4', 'b5', 'b6'], COAT = Array.from({ length: 21 }, (_, i) => 'e' + i);
/** 눈 뿌리기의 눈이 붙는 자리: 선로 옆, 발판 위, 객차의 벽 */
const SPOTS = [[18, -10], [92, -10], [150, -74], [234, -74], [296, -10], [350, -10], [58, -96], [326, -96], [192, -104]];

/** 난간을 붙잡은 손. 때리면 본체가 아프다 */
class Grip { alive = true; constructor(b) { this.b = b; } get x() { return this.b.hand.x - 16; } get y() { return this.b.hand.y - 26; } w = 36; h = 34; get cx() { return this.x + 18; } get cy() { return this.y + 17; } update() { if (this.b.hand?.st !== 'hold') this.alive = false; } parry(stage, pl) { const b = this.b; if (!this.alive || !b.hand) return false; b.hurt(stage.blow(pl.atk, b), 0, 0, { heavy: pl.atk.d.heavy, stage, at: [b.hand.x, b.hand.y - 18] }); if (b.hand) b.hand.jolt = .16; return true; } draw() { } }
/** 바닥과 발판, 객차에 붙은 눈 하나. 주인공을 따라보다가 차례가 오면 멈춰 빛을 쏜다. 때리면 감긴다 */
class Bud {
  alive = true; t = 0; ray = null; out = 0; w = 24; h = 24; constructor(b, x, y, at) { Object.assign(this, { b, cx: x, cy: y, at, e: new Eye(7) }); this.e.want = .5; } get x() { return this.cx - 12; } get y() { return this.cy - 12; }
  update(dt, stage) { const p = stage.player; this.t += dt; this.e.update(dt, this.cx, this.cy, p.cx, p.cy - 4); if (this.out) { if ((this.out -= dt) <= .01) this.alive = false; return; } if (!this.ray && this.t > this.at) { this.e.want = 1; this.e.hold = true; sfx('gaze', .7); this.b.rays.push(this.ray = new Ray(stage, this.cx, this.cy, p.cx, p.cy, { aim: D.aimBud, dmg: D.ray, on: () => this.alive && !this.out })); } if (this.ray && !this.ray.alive) this.shut(); }
  shut() { this.e.want = 0; this.e.hold = false; this.out = .32; }
  parry(stage) { if (this.out) return false; this.shut(); sfx('hit'); sfx('peep', .6); stage.fx.sparks(this.cx, this.cy, '#bff2ea', 9, 140); return true; } draw(ctx, cam) { this.e.draw(ctx, this.cx - cam.x, this.cy - cam.y, { lid: true }); }
}
/** 레일을 타고 양쪽으로 번지는 불꽃. 낮아서 뛰어넘는다 */
class Skid {
  alive = true; t = 0; hit = false; w = 1; h = 1; constructor(x, y, dir, end) { Object.assign(this, { x, y, dir, end }); } get cx() { return this.x; } get cy() { return this.y; } parry() { return false; }
  update(dt, s) { const p = s.player; this.t += dt; this.x += this.dir * D.skidV * dt; if (Math.random() < dt * 90) s.fx.sparks(this.x, this.y - 3, Math.random() < .6 ? '#ffb84a' : '#fff3b8', 2, 130); if (!this.hit && !p.dead && abs(p.cx - this.x) < 13 && abs(p.foot - this.y) < 14 && p.damage(D.skid, this.dir, s)) this.hit = true; if ((this.x - this.end) * this.dir > 0) this.alive = false; }
  draw(ctx, cam) { const x = this.x - cam.x, y = this.y - cam.y; [[0, 19], [1, 14], [2, 20], [3, 10], [4, 5]].forEach(([i, h]) => { const X = x - this.dir * i * 6, k = h + Math.round(Math.sin(this.t * 40 + i * 2) * 3); ctx.fillStyle = '#7a2a18'; ctx.dots(X, y, -4, -k - 1, 8, k + 1); ctx.fillStyle = i < 3 ? '#ffb84a' : '#e0632e'; ctx.dots(X, y, -3, -k, 6, k); ctx.fillStyle = '#fff3c4'; ctx.dots(X, y, -1, -Math.round(k * .7), 2, Math.round(k * .7)); }); ctx.globalCompositeOperation = 'lighter'; glow(ctx, x, y - 8, 30, '#ffb84a', .8); ctx.globalCompositeOperation = 'source-over'; }
}
/** 분기기 레버. 때려도 넘어간다 */
class Handle { alive = true; constructor(b) { this.b = b; } get x() { return this.b.lx - 13; } get y() { return this.b.a.y - YARD.DECK[2] - 38; } w = 26; h = 38; get cx() { return this.b.lx; } get cy() { return this.y + 18; } update() { } parry(stage) { return this.b.pull(stage); } draw() { } }

export class Argus {
  name = '백안의 야경꾼, 아르고스';
  skin = { key: 'Y', cool: ['#1d4152', '#4f8fa6', '#d8f2ee'], hot: ['#5e1622', '#e05a30', '#ffe0a8'], low: ['#c5341f', '#ff8a4a', '#fff0b0'], text: '#bfe2e6', textHot: '#ffb98a', eyes: true, frame: [['#93a3b6', '#4c5b70', '#1c2434'], ['#46a394', '#1e5f5c', '#0c2b30']] };
  hp = D.hp; hpLag = D.hp; max = D.hp; phase = 1; look = 1; alive = true; hot = false; broke = 0; deadT = 0; flash = 0; st = 'idle'; stT = 0; t = 0; face = -1; cd = 1; m = 0; bit = 0; hurtSum = 0; hidden = false; box = null; act = null; sink = 0; step = 0;
  q = null; i = 0; bt = 0; did = new Set(); open = 0; cars = []; fly = []; calls = []; hand = null; live = 0; lever = 0; back = 0; rc = 0; nearT = 0; dim = 0; jam = 0; rays = []; buds = []; bag = []; past = ''; camp = 0; buck = 0; tally = 0; arcs = [];          // rays: 눈이 쏘는 빛줄기, buds: 뿌려 놓은 눈, bag: 앞으로 할 공격, camp: 주인공이 발판에 머문 시간, buck: 발판이 들린 높이, tally: 점호(1페이즈는 발판 흔들기) 뒤로 한 공격의 수, cars: 달리는 화차, fly: 날아다니는 눈, calls: 곧 들어올 화차의 예고, back: 등판의 눈이 벌어진 정도, live: 레버를 당길 수 있는가
  /** a: { x0, x1, y }, wins: 창문들의 [x, y], pts: 분기점 */
  constructor(a, wins, pts) {
    this.a = a; this.pts = pts; this.px = a.x0 + 300; this.fy = a.y; this.lx = a.x0 + YARD.LEVER; this.coat = { open: 0, want: 0, lock: 0, hold: false }; this.cable = new Cable(a.x0 + 98, a.x0 + 286, a.y); this.bag = [...FIRST[0]];
    this.sig = YARD.SIGN.map((x, i) => ({ x: a.x0 + x, y: a.y - EYE_Y, dir: i ? -1 : 1, e: new Eye(9) })); this.win = wins.map(([x, y]) => ({ x, y, e: new Eye(12) })); this.low = [44, 92, 140, 212, 260, 308].map(x => ({ x: a.x0 + x, y: a.y - 13, e: new Eye(6) }));
  }
  get two() { return this.phase === 2; } get big() { return this.look === 2; } get flat() { return this.st === 'fallen' && this.i > 0 && this.i < 3; } get w() { return this.flat ? 62 : this.st === 'slam' ? 40 : D.w; } get h() { return this.flat ? 48 : this.st === 'slam' ? 66 : this.st === 'hand' ? 66 : this.big ? D.h2 : D.h; } get x() { return this.px - this.w / 2; } get y() { return this.fy - this.h; } get cx() { return this.px; } get cy() { return this.fy - this.h * .55; } get foot() { return this.fy; } get sheet() { return this.big ? 'argus2' : 'argus'; }
  get deck() { const [a, b, h] = YARD.DECK; return { x0: this.a.x0 + a, x1: this.a.x0 + b, y: this.a.y - h }; } get high() { const [a, b, h] = YARD.HIGH; return { x0: this.a.x0 + a, x1: this.a.x0 + b, y: this.a.y - h }; } get perch() { return this.a.x0 + YARD.PERCH; }
  /** 주인공이 가운데 발판에 올라서 있는가 / 바닥보다 높이 있는가(눈이 멈출 때 이것으로 짐의 높이가 정해진다) */
  aboard(p) { const K = this.deck; return p.foot < K.y + 10 && p.foot > K.y - 80 && p.cx > K.x0 - 12 && p.cx < K.x1 + 12; }
  upper(p) { return p.foot < this.a.y - 40; }
  camX(p) { return p.cx + clamp((this.px + this.face * 20 - p.cx) * .5, -170, 170); }
  get top() { return this.at('eye')[1] - 15; }
  set(s) { this.st = s; this.stT = 0; if (s === 'idle') { this.q = this.box = null; this.open = 0; } }
  /** 난간을 붙잡은 동안에는 그 손을 문다 */
  canHook() { return this.alive && this.bit <= 0 && !['shift', 'cut', 'muster'].includes(this.st); }
  hookAt() { return this.hand?.st === 'hold' ? { x: this.hand.x, y: this.hand.y - 14 } : { x: this.px, y: this.fy - (this.flat ? 26 : this.big ? 72 : 64) }; }
  onHook() { this.bit = D.bite; return 'zip'; }

  hurt(n, kx, ky, { heavy = false, stage, at }) {
    if (!this.alive || ['shift', 'cut'].includes(this.st)) return ''; if (this.st === 'muster') { sfx('clink', .6); stage.fx.sparks(this.px + this.face * 16, this.fy - 60, '#bff2ea', 6, 120); return 'block'; }          // 점호를 하는 동안에는 온몸의 눈이 지켜본다
    const k = at ? D.grab : this.open || 1; n = Math.max(1, Math.round(n * k)); this.flash = .08; sfx('hit'); const [x, y] = at || [this.px, this.fy - (this.flat ? 62 : this.big ? 118 : 108)]; stage.fx.pop(x, y, n, k > 1 ? '#ffd66b' : heavy ? '#7fe8d6' : '#eafff6');
    const half = this.max / 2; if (this.phase === 1) { this.hp = Math.max(half, this.hp - n); if (this.hp <= half) { this.calm(stage); this.set('shift'); this.bag = [...FIRST[1]]; this.past = ''; this.tally = 0; stage.freeze(.14); stage.shake(5); stage.run(stage.def.shift(stage)); return 'hit'; } } else { this.hp = Math.max(0, this.hp - n); if (!this.hp) { this.fall(stage); return 'hit'; } } this.hurtSum += n; return 'hit';
  }
  fall(stage) { this.alive = false; this.calm(stage); this.set('cut'); stage.freeze(.3); stage.shake(8); stage.onBossDown(); }
  /** 하던 것을 모두 거둔다. 달리던 화차는 그대로 지나가지만 다치게 하지 않는다 */
  calm(stage) { stage.shots = [new Handle(this)]; this.calls = []; this.rays = []; this.buds = []; this.fly = []; this.arcs = []; this.buck = 0; this.camp = 0; for (const c of this.cars) c.dmg = 0; this.hand = null; this.live = 0; this.back = 0; this.open = 0; this.shut(); if (this.pts.to) this.pts.turn(0); }
  shut(l = [...this.sig, ...this.win, ...this.low]) { for (const q of l) { q.e.want = 0; q.e.hold = false; } }
  arm(stage) { if (!stage.shots.some(q => q instanceof Handle)) stage.shots.push(new Handle(this)); }

  // ── 눈 ──
  sight(dt, p, stage) {
    for (const q of this.sig) q.e.update(dt, q.x, q.y, p.cx, p.cy - 8); for (const q of this.win) q.e.update(dt, q.x, q.y, p.cx, p.cy - 8); for (const q of this.low) q.e.update(dt, q.x, q.y, p.cx, p.cy - 8);
    const c = this.coat; c.open += ((c.want || 0) - c.open) * Math.min(1, dt * (c.hold ? 24 : 9)); c.lock += ((c.hold ? 1 : 0) - c.lock) * Math.min(1, dt * 20); if (!c.hold) c.at = [p.cx, p.cy - 8]; for (const f of this.fly) { f.t += dt / f.z; if (f.t >= 1) f.then?.(); } this.fly = this.fly.filter(f => f.t < 1); this.dim += ((this.st === 'muster' ? 1 : 0) - this.dim) * Math.min(1, dt * 4);
  }
  /** 눈 하나가 날아간다 */
  toss(x0, y0, x1, y1, z = .3, then = null, r = 6) { this.fly.push({ x0, y0, x1, y1, t: 0, z, r, then, h: R(8, 26) }); }
  /** 눈이 멈춘 쪽에서 화차가 들어온다. wait: 차륜 소리와 불꽃이 먼저 나는 시간 */
  call(side, wait, o = {}) { this.calls.push({ dir: side ? -1 : 1, t: 0, wait, ...o }); if (o.hi) { sfx('chain', 1, .7); sfx('creak', .7); } else sfx('freight', o.kind === 'big' ? 1 : .6); }
  runCalls(dt, stage) {
    this.cable.update(dt); for (const c of this.calls) if (c.hi) { c.t += dt; chime(stage, this.cable, c.dir, clamp(c.t / c.wait), dt); if (c.t >= c.wait) { c.done = 1; sfx('overhead', .8); this.cars.push(new Load(stage, this.cable, c.dir > 0 ? this.a.x0 - 110 : this.a.x1 + 60, c.dir, D.loadV, D.load, c.dir > 0 ? this.a.x1 + 60 : this.a.x0 - 110)); } }
    for (const c of this.calls) { if (c.hi) continue; c.t += dt; const x = c.dir > 0 ? Math.max(stage.cam.x + 4, this.a.x0 - 24) : Math.min(stage.cam.x + view.ww - 4, this.a.x1 + 24); herald(stage, x, this.a.y, c.dir, clamp(c.t / c.wait), dt); if (c.t >= c.wait) { c.done = 1; const big = c.kind === 'big'; this.cars.push(Object.assign(new Wagon(stage, big ? 'big' : 'wagon', c.dir > 0 ? this.a.x0 - (big ? 190 : 165) : this.a.x1 + 165, this.a.y, c.dir, big ? D.bigV[0] : D.wagonV, { dmg: big ? D.big : D.wagon, pts: big ? this.pts : null, end: c.dir > 0 ? this.a.x1 + 70 : this.a.x0 - 70 }), big ? { acc: D.bigV[1], max: D.bigV[2] } : {})); sfx('wheels'); } } this.calls = this.calls.filter(c => !c.done);
    for (const c of this.cars) { c.update(dt); if (c.v > 60 && Math.random() < dt * 8) stage.shake(1); } this.cars = this.cars.filter(c => c.alive);
  }
  /** 레버: 점호의 눈이 멈춘 뒤부터 앞바퀴가 분기점에 닿기 전까지만 넘어간다 */
  pull(stage) { if (this.live !== 1) { if (this.jam <= 0) { this.jam = .35; sfx('clink', .7); stage.fx.sparks(this.lx, this.a.y - YARD.DECK[2] - 8, '#d8573c', 4, 70); } return false; } this.live = 2; this.lever = .01; this.pts.turn(1); stage.fx.sparks(this.lx, this.a.y - YARD.DECK[2] - 10, '#ffd9a0', 14, 160); stage.shake(2); return true; }

  update(dt, stage) {
    const p = stage.player; this.stage = stage; this.t += dt; this.stT += dt; this.flash = Math.max(0, this.flash - dt); this.bit = Math.max(0, this.bit - dt); this.rc = Math.max(0, this.rc - dt); this.jam = Math.max(0, this.jam - dt); this.hpLag += (this.hp - this.hpLag) * Math.min(1, dt * 3); if (this.two) { this.broke += dt; this.hot = this.broke > .9; } if (this.lever > 0 && this.lever < 1 && this.pts.to) this.lever = Math.min(1, this.lever + dt * 9); if (!this.pts.to) this.lever = Math.max(0, this.lever - dt * 5);
    this.pts.update(dt); this.sight(dt, p, stage); this.runCalls(dt, stage); for (const r of this.rays) r.update(dt); this.rays = this.rays.filter(r => r.alive); this.buds = this.buds.filter(q => q.alive); this.arcs = this.arcs.filter(q => (q.t += dt) < .24); if (this.st !== 'heave') this.buck = Math.max(0, this.buck - dt * 60); this.camp = this.aboard(p) ? this.camp + dt : Math.max(0, this.camp - dt * 1.6); /* 세로가 짧은 창에서는 주인공이 발판에 올라섰을 때 화면을 더 올려 정비 발판 위의 얼굴까지 담는다 */ const up = p.foot < this.a.y - 40 ? Math.min(D.lift, view.wh * .64 - 184) : D.lift; this.sink += ((this.big ? up : 0) - this.sink) * Math.min(1, dt * 2); if (!this.alive) { this.deadT += dt; return; } if (this.st === 'shift' || this.act) return;
    if (p.dead || stage.cutscene) { if (this.st !== 'idle') { this.calm(stage); if (this.two) this.home(); else this.fy = this.a.y; this.set('idle'); } this.cd = 1; return; }
    this.arm(stage); this.box = null; if (this.two && this.near(p) && ['idle', 'twin'].includes(this.st) && this.fy < this.a.y - 60) { if ((this.nearT += dt) > .3) { this.nearT = 0; this.do_swat(); return; } } else this.nearT = Math.max(0, this.nearT - dt * 2); if (this.q) { this.beat(dt, stage, p); return; } this.rest(dt, stage, p);
  }
  near(p) { const h = this.high; return p.foot < h.y + 14 && p.foot > h.y - 70 && p.cx > h.x0 - 8; }
  home() { this.px = this.perch; this.fy = this.high.y; this.face = -1; }
  rest(dt, stage, p) {
    this.cd -= dt; if (this.two) { if (this.cd <= 0) this.pick(stage, p); return; }
    const dx = p.cx - this.px, dist = abs(dx), level = abs(p.foot - this.fy) < 56; if (this.hurtSum >= D.poise && dist < 74 && level) { this.do_flap(); return; } if (this.hurtSum >= D.poise && dist < 104 && this.aboard(p)) { this.do_lash(stage, p, ['hi']); return; }          // 발판 위에서 때리기만 해도 가만히 있지 않는다
    if (dx * this.face < -8) { if (this.rc <= 0 && dist < 84 && level && dist > 4) { this.do_reap(); return; } this.turn(); return; }
    if (this.fy < this.a.y - 4 && this.cd < .4) { this.hop(this.px + (this.px > this.a.x0 + 192 ? 92 : -92), null); return; }
    const v = this.cd > 0 && dist > 96 && this.fy > this.a.y - 4 ? D.walk : 0; this.vx = v; if (v) { this.px = this.keep(this.px + this.face * v * dt); this.step += v * dt / 9; } if (this.cd > 0) return; this.pick(stage, p);
  }
  /** 다음 공격을 고른다. 발판에 오래 머물면 발판째 흔들고(두 번은 다른 공격을 사이에 둔다), 2페이즈에는 네 번마다 점호를 한다 */
  pick(stage, p) {
    const two = this.two; let k = ''; if (!two && this.camp > D.camp && this.aboard(p) && this.tally >= 2) k = 'heave'; else if (two && this.tally >= 4) k = 'muster'; else {
      if (!this.bag.length) { const L = [...BAG[+two]]; for (let i = L.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [L[i], L[j]] = [L[j], L[i]]; } this.bag = L; } let i = this.bag.findIndex(q => q !== this.past); if (i < 0) i = 0; k = this.bag.splice(i, 1)[0];
    } this.tally = k === 'muster' || k === 'heave' ? 0 : this.tally + 1; this.past = k; this.m++; this['do_' + k](stage, p);
  }
  keep(x) { return clamp(x, this.a.x0 + 34, this.a.x0 + 350); }
  turn(then = null) { const cd = this.cd; this.go('turn', [[['turn', 0], .08], [['turn', 1], .1, () => { this.face *= -1; sfx('cloth', .4); }]], () => { this.set('idle'); this.cd = cd; then?.(); }); }
  /** 한 번에 뛰어 자리를 옮긴다 */
  hop(x, then, y = this.a.y) { x = this.keep(x); const x0 = this.px, y0 = this.fy, z = .34 + abs(x - x0) / 1100; this.face = sign(x - x0) || this.face; this.go('hop', [[['leap', 0], .14, () => sfx('cloth', .5)], [() => ['leap', this.bt < z * .7 ? 1 : 3], z, () => sfx('swoop', .5), (dt, t) => { const k = clamp(t / z); this.px = x0 + (x - x0) * k; this.fy = y0 + (y - y0) * k * k - 4 * 46 * k * (1 - k); }], [['leap', 0], .1, s => { this.px = x; this.fy = y; sfx('thud', .5); s.fx.dust(x - 12, y); s.fx.dust(x + 12, y); }]], () => { const cd = this.cd; this.set('idle'); this.cd = cd; then?.(); }); }

  // ── 박자 ──
  go(name, beats, done = null) { this.set(name); this.did.clear(); this.hurtSum = 0; this.open = 0; this.q = beats; this.done = done; this.i = 0; this.bt = 0; this.fresh = 1; }
  beat(dt, stage, p) { const Q = this.q; let b = Q[this.i]; if (this.fresh) { this.fresh = 0; b[2]?.(stage, p); if (this.q !== Q) return; } this.bt += dt; b[3]?.(dt, this.bt, p, stage); if (this.q !== Q || this.bt < b[1]) return; this.bt = Math.min(this.bt - b[1], .02); this.i++; b = Q[this.i]; if (b) { b[2]?.(stage, p); return; } const f = this.done; this.set('idle'); this.cd = this.two ? D.rest2 : D.rest; f?.(stage, p); }
  next() { this.bt = 99; }
  reach(stage, p, x0, x1, y0, y1, dmg, key = 'a', dir = this.face) { const b = this.box = { x: this.face > 0 ? this.px + x0 : this.px - x1, y: this.fy - y1, w: x1 - x0, h: y1 - y0 }; if (this.did.has(key) || p.dead || !stage.overlap(b, p) || !p.damage(dmg, dir, stage)) return false; this.did.add(key); return true; }

  // ── 1페이즈 ──
  /** ① 야간 검문. 신호등에 눈을 붙이고 고개를 숙인다. 눈이 멈추면 그쪽에서 화차가 들어온다. 화차가 지나간 뒤 눈을 도로 떼어 낸다 */
  do_check(stage, p) {
    const i = this.just === 0 ? 1 : this.just === 1 ? 0 : this.px > this.a.x0 + 196 ? 1 : 0, S = this.sig[i], f = i ? 1 : -1, x = S.x - f * LONG; this.just = i; const start = () => {
      this.face = f; this.go('check', [[['check', 0], .2, () => sfx('cloth', .5)], [['check', 1], .16, () => { const [hx, hy] = this.at('handF'); this.toss(hx, hy, S.x, S.y, .14); }], [() => ['check', 1 + Math.floor(this.bt * 2) % 3], D.track, () => { S.e.want = .52; sfx('peep'); }], [['check', 2], D.lock, (s, p) => { S.e.want = 1; S.e.hold = true; sfx('gaze'); this.call(i, D.lock, { hi: this.upper(p) }); }],
        [() => ['check', 1 + Math.floor(this.bt * 5) % 3], 4, null, (dt, t) => { const c = this.cars.find(c => c.dir === S.dir && c.dmg); if (t > .2 && (!c || (c.tail - this.px) * c.dir > 26)) this.next(); }], [['take', 0], .14, () => { S.e.want = 0; S.e.hold = false; sfx('peep', .5); }], [['take', 1], .16, () => { const [hx, hy] = this.at('handF'); this.toss(S.x, S.y, hx, hy, .2); this.open = D.weak; }], [() => ['take', 1 + Math.floor(this.bt * 3) % 2], D.take, () => { this.open = D.weak; }], [['idle', 0], .1, () => { this.open = 0; }]]);
    }; if (abs(x - this.px) > 6 || this.fy < this.a.y - 4) this.hop(x, start); else start();
  }
  /** ② 사각 훑기. 등판의 눈부터 열리고, 얼굴은 앞을 본 채 긴 팔로 뒤쪽 바닥을 훑는다 */
  do_reap() {
    const n = 'reap', hit = (dt, t, p, s) => this.reach(s, p, -80, 8, 0, 30, D.reap, 'a', -this.face); this.rc = 1.6; this.go(n, [[[n, 0], D.eyes, () => { this.back = 1; sfx('peep'); }], [[n, 1], .15, () => { sfx('creak', .6); sfx('cloth', .5); }], [[n, 2], .06, () => { sfx('swing', 1, .7); this.sweep = { t: 0, x: this.px, f: this.face, y: this.fy }; }, hit], [[n, 3], .1, s => { for (let i = 0; i < 5; i++) s.fx.dust(this.px - this.face * (18 + i * 12), this.fy); }, hit], [[n, 4], D.reach, () => { this.open = D.weak; }], [[n, 5], .2, () => { this.open = 0; this.back = 0; sfx('cloth', .5); }]], () => { this.face *= -1; this.cd = Math.max(.35, this.cd * .7); });
  }
  /** ③ 차창 순찰. 창문이 왼쪽부터 켜지다가 주인공 위에서 멈춘다. 그 눈이 포착한 자리로 뛰어들어 두 손으로 내려찍는다 */
  do_patrol(stage, p, again = false) {
    let i = -1, W = null, x0 = 0, y0 = 0, x = 0, y = 0, z = .3; const n = 'patrol', twice = !again && this.hp < this.max * D.chain, q = again ? .7 : 1, look = again ? [[() => ['slam', 4], .12, (s, p) => { for (const w of this.win) w.e.want = .4; W = this.win.reduce((a, b) => abs(b.x - p.cx) < abs(a.x - p.cx) ? b : a); sfx('peep', .5); }]] : [[() => ['grab', Math.floor(this.bt * 8) % 2], .24, () => sfx('cloth', .6)], [() => ['grab', Math.floor(this.bt * 9) % 2], 9, null, (dt, t, p) => { while (i < this.win.length - 1 && t > (i + 1) * D.lamp) { i++; const q = this.win[i]; q.e.want = .46; sfx('peep', .35); const [hx, hy] = this.at('handF'); if (i % 2 === 0) this.toss(hx, hy, q.x, q.y, .12, null, 5); if (q.x > p.cx - 20) { W = q; this.next(); return; } } if (i >= this.win.length - 1) { W = this.win[i]; this.next(); } }]];
    this.go(n, [...look, [() => ['leap', 0], D.stalk * q, () => { for (const q of this.win) if (q !== W) q.e.want = .2; W.e.want = .62; }, (dt, t, p) => { const near = this.win.filter(q => q.e.want).reduce((a, b) => abs(b.x - p.cx) < abs(a.x - p.cx) ? b : a); if (near !== W && t < D.stalk * q - .08) { W.e.want = .2; W = near; W.e.want = .62; } if ((W.x - this.px) * this.face < -4) this.face *= -1; }],
      [['leap', 0], D.aim * (again ? .86 : 1), () => { this.shut(this.win.filter(q => q !== W)); W.e.want = 1; W.e.hold = true; sfx('gaze'); }, null], [() => ['leap', this.bt < z * .3 ? 1 : 2], z, (s, p) => { sfx('swoop'); x0 = this.px; y0 = this.fy; const H = this.high, K = this.deck, on = (d, m) => W.x > d.x0 - 10 && W.x < d.x1 + 10 && p.foot < d.y + 10; y = on(H) ? H.y : on(K) ? K.y : this.a.y; const f = sign(W.x - x0) || this.face; this.face = f; x = W.x - f * 30; x = y === K.y ? clamp(x, K.x0 + 8, K.x1 - 8) : y === H.y ? clamp(x, H.x0 + 8, H.x1 - 12) : this.keep(x); }, (dt, t) => { const k = clamp(t / z); this.px = x0 + (x - x0) * k; this.fy = y0 + (y - y0) * k - 4 * 62 * k * (1 - k) * (1 - k * .3); }],
      [['slam', 0], .07, (s, p) => { this.st = 'slam'; this.px = x; this.fy = y; W.e.want = 0; W.e.hold = false; sfx('thump'); sfx('thud'); s.shake(6); s.freeze(.04); for (let j = 0; j < 7; j++) s.fx.dust(x + this.face * (6 + j * 7), y); scrap(s, x + this.face * 34, y - 4, 8); }, (dt, t, p, s) => this.reach(s, p, -14, 62, -2, 48, D.slam)], [['slam', 1], .08, null, (dt, t, p, s) => this.reach(s, p, -14, 62, -2, 48, D.slam)], [() => ['slam', 1 + Math.floor(this.bt * 5) % 3], twice ? .34 : D.neck, () => { this.open = D.weak; sfx('creak', .5); }], ...twice ? [] : [[['slam', 4], .22, () => { this.open = 0; }]]], twice ? (s, p) => this.do_patrol(s, p, true) : null);
  }
  /** 긴 팔을 휘두르는 박자들. lo: 바닥을 훑는다(뛰어넘는다), hi: 발판 높이를 가로지른다(바닥에 서 있으면 지나간다) */
  swings(kinds, slow = 1) {
    return kinds.flatMap((n, i) => { const hi = n === 'hi', hit = (dt, t, p, s) => { if (this.reach(s, p, hi ? -10 : -6, hi ? 114 : 108, hi ? 47 : 0, hi ? 114 : 26, D.lash, 'l' + i)) p.vy = hi ? -120 : -220; }; return [
      [[n, 0], (i ? D.wind2 : D.wind) * slow, (s, p) => { if ((p.cx - this.px) * this.face < -6) this.face *= -1; sfx(hi ? 'creak' : 'scrape', .8); sfx('cloth', .4); if (this.two) this.coat.want = .4; }, dt => { if (!hi && Math.random() < dt * 60) { const [x] = this.at('handN'); this.stage.fx.sparks(x, this.fy - 2, '#ffd9a0', 1, 70); } }],
      [[n, 1], .05, () => { sfx('swing', 1, hi ? .85 : .65); this.arcs.push({ t: 0, x: this.px, y: this.fy, f: this.face, hi }); }, hi ? null : hit], [[n, 2], .1, s => { if (!hi) for (let j = 0; j < 4; j++) s.fx.dust(this.px + this.face * (30 + j * 22), this.fy); }, hit], [[n, 3], i < kinds.length - 1 ? .12 : .16]]; });
  }
  /** ④ 긴 팔 휘두르기. 위아래를 섞어 두 번, 체력이 줄면 세 번 잇는다. 끝나면 팔을 뻗은 채 멈춘다 */
  do_lash(stage, p, kinds = null) {
    const quick = !!kinds, up = this.aboard(p); if (!kinds) { const r = Math.random; kinds = up ? ['hi', 'lo'] : [['lo', 'hi'], ['hi', 'lo'], ['lo', 'lo'], ['hi', 'hi']][Math.floor(r() * 4)]; if (this.hp < this.max * D.chain) kinds = [...kinds, r() < .5 ? 'lo' : 'hi']; }
    const go = () => { this.go('lash', [...this.swings(kinds, quick ? .8 : 1), [() => [kinds.at(-1), 3], quick ? .3 : D.spent, () => { this.open = D.weak; }], [['idle', 0], .1, () => { this.open = 0; }]]); }, dx = p.cx - this.px; if (abs(dx) > 100 || this.fy < this.a.y - 4) this.hop(p.cx - (sign(dx) || 1) * 58, go); else go();
  }
  /** ⑤ 눈 뿌리기. 품에서 눈을 쥐어 흩뿌린다. 붙은 눈들이 차례로 멈춰 빛을 쏜다. 체력이 줄면 눈이 도는 사이에도 움직인다 */
  do_seed() {
    const more = this.hp < this.max * D.chain, n = more ? 5 : 4; this.go('cast', [[['cast', 0], .42, () => { sfx('cloth', .7); sfx('peep', .5); this.back = .5; }], [['cast', 1], .2, (s, p) => {
      sfx('swoop'); sfx('swing', .6, 1.2); const L = SPOTS.map(([x, y]) => [this.a.x0 + x, this.a.y + y]).filter(([x, y]) => Math.hypot(x - p.cx, y - p.cy) > 74).map(q => [Math.random(), q]).sort((a, b) => a[0] - b[0]).slice(0, n).map(q => q[1]), h = [this.at('handN'), this.at('handF')];
      L.forEach(([x, y], i) => { const [hx, hy] = h[i % 2]; this.toss(hx, hy, x, y, .34 + i * .03, () => { if (!this.alive || s.cutscene) return; const q = new Bud(this, x, y, D.bud + i * D.budGap); this.buds.push(q); s.shots.push(q); sfx('peep', .5); }); });
    }], [['cast', 2], .5], [['idle', 0], .12, () => { this.back = 0; }]], () => { this.cd = more ? .55 : D.bud + (n - 1) * D.budGap; });
  }
  /** ⑥ 발판 뒤흔들기. 발판에 오래 머물면 밑으로 들어가 발판째 들어 올린다. 판자가 떨리는 동안 내려가야 한다 */
  do_heave(stage, p) {
    const K = this.deck, f = p.cx < (K.x0 + K.x1) / 2 ? 1 : -1, x = f > 0 ? K.x0 - 26 : K.x1 + 26, hit = (dt, t, p, s) => { if (this.did.has('h') || p.dead || p.foot > K.y + 9 || p.foot < K.y - 24 || p.cx < K.x0 - 8 || p.cx > K.x1 + 8) return; if (p.damage(D.heave, sign(p.cx - this.px) || f, s)) { this.did.add('h'); p.vy = -340; } }, start = () => { this.face = f; this.go('heave', [[['heave', 0], .24, s => { sfx('clamp'); s.shake(1.5); }], [['heave', 1], D.brace, () => { sfx('creak'); sfx('rattle', .7); }, (dt, t) => { this.buck = (Math.sin(t * 64) * .5 + .5) * 2.4 * clamp(t / D.brace + .25); if (Math.random() < dt * 46) this.stage.fx.sparks(R(K.x0, K.x1), K.y + 5, '#c9b48a', 1, 60); }],
      [['heave', 2], .16, s => { this.buck = 11; sfx('thump'); sfx('clang'); s.shake(7); s.freeze(.04); scrap(s, (K.x0 + K.x1) / 2, K.y - 4, 18, 0, 170); for (let i = 0; i < 6; i++) s.fx.dust(K.x0 + 10 + i * 22, K.y); this.camp = 0; }, hit], [['heave', 3], D.spent + .25, () => { this.open = D.weak; sfx('thud', .7); }, dt => { this.buck = Math.max(0, this.buck - dt * 70); }], [['idle', 0], .1, () => { this.open = 0; this.buck = 0; }]]); }; if (abs(x - this.px) > 6 || this.fy < this.a.y - 4) this.hop(x, start); else start();
  }
  /** 붙어서 때리기만 하면 외투 자락으로 밀어낸다 */
  do_flap() { const n = 'flap'; this.go(n, [[[n, 0], .34, () => { sfx('cloth'); this.back = .6; }], [[n, 1], .1, () => sfx('swing', 1, .8), (dt, t, p, s) => { if (this.reach(s, p, -16, 66, 0, 96, D.flap, 'a', sign(p.cx - this.px) || this.face)) { p.vx = (sign(p.cx - this.px) || this.face) * 400; p.vy = -190; } }], [[n, 2], .3, () => { this.back = 0; }]], () => { this.cd = .3; }); }

  // ── 2페이즈 ──
  /** ① 교대 발차. 두 신호등의 눈이 번갈아 열리고, 첫 화차가 지나간 직후 반대편에서 다음 화차가 들어온다 */
  do_twin(stage) {
    const n = this.hp < this.max * D.last ? 3 : 2, f0 = this.tw = 1 - (this.tw ?? 1), Q = [[['call', 0], .2, () => { this.coat.want = .4; sfx('cloth', .5); }]];
    for (let j = 0; j < n; j++) { const i = (f0 + j) % 2, S = this.sig[i]; Q.push([() => ['call', 1 + Math.floor(this.t * 3) % 2], j ? D.track2 : D.track, () => { this.shut(this.sig); S.e.want = .52; sfx('peep'); }], [['call', 1], D.lock2, (s, p) => { S.e.want = 1; S.e.hold = true; sfx('gaze'); this.call(i, j ? D.lock2 : D.lock, { hi: this.upper(p) }); }], [() => ['call', 1 + Math.floor(this.t * 4) % 2], 3, null, (dt, t) => { const c = this.cars.at(-1); if (!this.calls.length && (!c || (c.x - this.a.x0 - 232) * c.dir > (j < n - 1 ? -60 : 40))) this.next(); }]); }
    this.go('twin', [...Q, [['idle', 0], .2, () => { this.shut(this.sig); this.coat.want = .3; }]], () => { this.cd = D.rest2 + .2; });
  }
  /** ② 눈먼 쪽의 손. 눈을 모두 아래 선로로 보내고, 감은 채 손으로 발판을 더듬는다. 땅에 서 있으면 눈이 멈춰 화차가 온다 */
  do_hand(stage) {
    const K = this.deck, y = K.y; let w = 0, g = 0, n = 0, c = null; const sweeps = this.hp < this.max * D.twice ? [-1, 1] : [1], H = () => this.hand, back = () => { this.shut(this.low); this.low.forEach((q, i) => { if (q.e.open > .2) this.toss(q.x, q.y, this.px + R(-16, 16), this.fy - R(20, 60), .34 + i * .03); }); };
    this.go('hand', [[['grope', 0], .5, () => { sfx('hush', .7); this.coat.want = 0; this.low.forEach((q, i) => this.toss(this.px - R(-14, 24), this.fy - R(20, 66), q.x, q.y, .3 + i * .05, () => { q.e.want = .5; if (i % 2) sfx('peep', .4); })); }],
      [() => ['grope', 1 + Math.floor(this.t * 2) % 2], 4.2, null, (dt, t, p, s) => { const on = p.foot < y + 12 && p.foot > y - 90 && p.cx > K.x0 - 10 && p.cx < K.x1 + 10, low = p.foot > y + 20; if (c) { if ((c.t += dt) > D.lock2 + 1.3) { c = null; this.shut(this.low); this.low.forEach(q => { q.e.want = .5; }); g = 0; } return; } w = on ? w + dt : Math.max(0, w - dt); g = low ? g + dt : 0; if (w > .3) { this.next(); return; } if (g > D.track2 + .2 && n < 2) { n++; c = { t: 0 }; this.low.forEach(q => { q.e.want = 1; q.e.hold = true; }); sfx('gaze'); this.call(p.cx < this.a.x0 + 192 ? 0 : 1, D.lock2); this.bt = Math.min(this.bt, 2); } }],
      [() => ['grope', 1 + Math.floor(this.t * 3) % 2], D.feel, () => { if (w <= .3) { this.i = this.q.length - 2; this.bt = 0; this.fresh = 1; return; } this.hand = { st: 'feel', x: K.x1 + 26, y: y + 26, t: 0, img: 0 }; sfx('creak', .7); }, (dt, t) => { const h = H(); if (!h) { this.next(); return; } h.t = t; const k = ease(clamp(t / (D.feel - .1))); h.x = K.x1 + 26 - (sweeps[0] > 0 ? K.x1 - K.x0 + 20 : 34 + 40 * Math.sin(k * Math.PI)) * k; h.y = y + 40 - 13 * Math.min(1, t * 6) + Math.abs(Math.sin(t * 13)) * 4; if (Math.floor(t * 4.2) !== Math.floor((t - dt) * 4.2)) { sfx('clink', .35); this.stage.fx.sparks(h.x, y + 16, '#d9c0a0', 2, 50); } }],
      ...sweeps.flatMap((f, j) => [[['grope', 2], j ? D.curl * .8 : D.curl, s => { const h = H(); this.did.delete('h'); h.st = 'curl'; h.f = f; h.x0 = f > 0 ? K.x0 + 8 : K.x1 - 4; h.img = 1; sfx('creak'); sfx('scrape', .6); }, (dt, t) => { const h = H(), k = clamp(t / .14); h.x = h.x0; h.y = y + (j ? 6 : 26) * (1 - k) + Math.sin(t * 50) * .7; }],
        [['grope', 2], D.drag, () => { const h = H(); h.st = 'drag'; h.img = 2; sfx('scrape'); sfx('swing', .8, .6); }, (dt, t, p, s) => { const h = H(), k = clamp(t / D.drag); h.x = h.x0 + ((f > 0 ? K.x1 - 4 : K.x0 + 8) - h.x0) * (k * k * .4 + k * .6); h.y = y; if (Math.random() < dt * 80) s.fx.sparks(h.x + 10, y - 1, '#ffd9a0', 1, 90); const b = this.box = { x: h.x - 20, y: y - 20, w: 34, h: 20 }; if (!this.did.has('h') && !p.dead && s.overlap(b, p) && p.damage(D.hand, f, s)) { this.did.add('h'); p.vy = -160; } }]]),
      [() => ['grope', 1 + Math.floor(this.t * 5) % 2], D.hold, s => { const h = H(); h.st = 'hold'; h.img = 3; h.x = K.x1 - 4; h.y = y; sfx('clamp', .7); s.shake(2); s.shots.push(new Grip(this)); }, (dt, t) => { const h = H(); h.jolt = Math.max(0, (h.jolt || 0) - dt); h.t = t; }],
      [['grope', 1], .34, () => { const h = H(); if (h) { h.st = 'away'; h.k = 0; h.x0 = h.x; h.y0 = h.y + 14; } sfx('cloth', .5); back(); }, (dt, t) => { const h = H(), k = clamp(t / .34); if (h) { const [sx, sy] = this.at('sh'); h.k = k; h.x = h.x0 + (sx - 14 - h.x0) * k * k; h.y = h.y0 + 20 * Math.sin(k * Math.PI) + (sy - h.y0) * k * k; } }], [['grope', 0], .12, () => { this.hand = null; this.coat.want = .3; }]], () => { this.shut(this.low); this.hand = null; this.coat.want = .3; this.cd = D.rest2; });
  }
  /** ③ 일제 응시. 외투를 떨쳐 안쪽의 눈을 한곳에 모으고, 눈이 멈추면 빛줄기 다섯이 부채처럼 뻗는다. 줄기 사이에 선다. 체력이 줄면 세 번 */
  do_fan() {
    const n = this.hp < this.max * D.last ? 3 : 2, c = this.coat, Q = [[['glare', 0], .34, () => { c.want = .1; sfx('cloth'); }]]; for (let j = 0; j < n; j++) Q.push([() => ['glare', 1 + Math.floor(this.bt * 7) % 2], j ? .34 : .5, () => { c.hold = false; c.want = .7; sfx('swoop', .6); sfx('peep'); }], [() => ['glare', 1 + Math.floor(this.bt * 12) % 2], D.aimFan + .22, (s, p) => {
      c.want = 1; c.hold = true; c.at = [p.cx, p.cy]; sfx('gaze'); const x = this.px - 4 * this.face, y = this.fy - 58, a = Math.atan2(p.cy - y, p.cx - x), g = {}; for (let i = -2; i <= 2; i++) { const b = a + (i + (j % 2 ? .5 : 0)) * D.gap; this.rays.push(new Ray(s, x, y, x + Math.cos(b) * 100, y + Math.sin(b) * 100, { aim: D.aimFan, dmg: D.ray, group: g, quiet: i !== 0 })); } }]);
    this.go('fan', [...Q, [() => ['call', 0], .5, () => { c.hold = false; c.want = 0; }], [['idle', 0], .1, () => { c.want = .3; }]], () => { this.cd = D.rest2 + .1; });
  }
  /** ④ 불시 점검. 창문의 눈이 멈춘 자리로 발판에서 뛰어내려 찍고, 레일에 불꽃을 흘린 뒤 긴 팔을 휘두른다. 숨을 고르고 나서야 돌아간다 */
  do_dive(stage, p) {
    let W = null, x0, y0, x, y; const z = .46, near = p => this.win.reduce((a, b) => abs(b.x - p.cx) < abs(a.x - p.cx) ? b : a), K = this.deck, back = [[['dive', 0], .2, () => { this.open = 0; this.coat.want = .2; sfx('cloth', .6); }], [['dive', 1], .5, () => { sfx('swoop'); x0 = this.px; y0 = this.fy; this.face = sign(this.perch - x0) || 1; }, (dt, t) => { const k = clamp(t / .5); this.px = x0 + (this.perch - x0) * k; this.fy = y0 + (this.high.y - y0) * k - 4 * 60 * k * (1 - k); }], [() => this.bt < .09 ? ['dive', 0] : ['rise', 1], .2, s => { this.home(); this.coat.want = .3; sfx('thud', .6); s.shake(2); s.fx.dust(this.px, this.fy); }]];
    this.go('dive', [[['dive', 0], .5, () => { sfx('cloth'); this.coat.want = 0; }, (dt, t, p) => { const q = near(p); if (q !== W) { if (W) W.e.want = 0; W = q; W.e.want = .62; sfx('peep', .4); } }], [['dive', 0], D.aim, () => { W.e.want = 1; W.e.hold = true; sfx('gaze'); }], [() => ['dive', this.bt < z * .42 ? 1 : 2], z, (s, p) => { sfx('swoop'); x0 = this.px; y0 = this.fy; y = W.x > K.x0 - 10 && W.x < K.x1 + 10 && p.foot < K.y + 10 ? K.y : this.a.y; this.face = -1; x = W.x + 30; x = y === K.y ? clamp(x, K.x0 + 8, K.x1 - 8) : this.keep(x); }, (dt, t) => { const k = clamp(t / z); this.px = x0 + (x - x0) * k; this.fy = y0 + (y - y0) * k * k - 4 * 58 * k * (1 - k) * (1 - k * .3); }],
      [['dive', 3], .12, s => { this.px = x; this.fy = y; W.e.want = 0; W.e.hold = false; this.coat.want = .5; sfx('thump'); sfx('thud'); s.shake(7); s.freeze(.05); for (let j = 0; j < 7; j++) s.fx.dust(x + this.face * (6 + j * 7), y); scrap(s, x + this.face * 34, y - 4, 10); if (y === this.a.y) for (const d of [-1, 1]) s.shots.push(new Skid(x + this.face * 30 + d * 40, y, d, d > 0 ? this.a.x1 : this.a.x0)); }, (dt, t, p, s) => this.reach(s, p, -14, 64, -2, 48, D.slam)], [() => ['dive', 4], .42, () => { this.open = D.weak; }],
      ...this.swings(Math.random() < .5 ? ['lo', 'hi'] : ['hi', 'lo']), [() => ['rise', 0], D.pant, () => { this.open = D.weak; this.coat.want = .1; sfx('creak', .6); }], ...back], () => { this.home(); this.cd = D.rest2; });
  }
  /** 권능 〈백안 일제 점호〉. 모든 눈이 주인공을 향했다가 일제히 깜박이고 멈춘다. 그 자리로 빛줄기가 모이고, 왼쪽에서 대형 화차가 온다 */
  do_muster(stage) {
    const all = [...this.sig, ...this.win], c = this.coat; let car = null; this.go('muster', [[['open', 1], .2, () => { sfx('cloth'); sfx('giant', .4); }], [() => ['open', 2 + Math.floor(this.bt * 5) % 2], D.gather, s => { sfx('still', .8); c.want = .62; all.forEach((q, i) => { this.toss(this.px + R(-30, 30), this.fy - R(20, 80), q.x, q.y, .2 + i * .04, () => { q.e.want = .56; sfx('peep', .3); }); }); }], [['call', 0], .16, () => { c.want = 0; for (const q of all) q.e.want = 0; sfx('tick'); }], [['call', 1], .4, s => { c.want = 1; c.hold = true; for (const q of all) { q.e.want = 1; q.e.hold = true; } sfx('gaze'); sfx('signal', .7); s.shake(3); this.live = 1; this.call(0, .85, { kind: 'big' }); const p = s.player, g = {}; [...all.filter(q => abs(q.x - p.cx) < 118), { x: this.px - 14 * this.face, y: this.fy - 74 }, { x: this.px + 6 * this.face, y: this.fy - 40 }].forEach((q, i) => this.rays.push(new Ray(s, q.x, q.y, p.cx, p.cy, { aim: D.aimAll, dmg: D.rayAll, r: 4, group: g, quiet: i > 0 }))); }],
      [() => ['call', 1 + Math.floor(this.t * 6) % 2], 6, () => { }, (dt, t, p, s) => { car ||= this.cars.find(c => c.kind === 'big' && c.dmg); if (!car) return; if (car.past && !car.told) { car.told = 1; this.live = 0; if (car.up) { car.acc = 260; car.max = 420; sfx('freight', .7); } else sfx('wheels'); } if (car.up && car.nose > this.high.x0 + 4) { this.knock(s, car); return; } if (!car.alive || car.past && !car.up && car.tail > this.a.x0 + 300) this.next(); }], [['idle', 0], .3, () => { this.shut(); c.hold = false; c.want = .3; this.live = 0; }]], () => { this.cd = D.rest2; });
  }
  /** 화차가 정비 발판을 들이받는다. 온몸의 눈이 감기고, 가장 긴 틈이 난다 */
  knock(s, car) {
    const x0 = this.px, y0 = this.fy, x1 = this.a.x0 + YARD.FALL, y1 = this.a.y, z = .62; this.shut(); this.coat.hold = false; this.coat.want = 0; this.coat.open = 0; car.v = 90; car.acc = 300; car.max = 380; sfx('collide'); s.freeze(.18); s.shake(14); scrap(s, this.high.x0 + 10, this.high.y - 20, 30, 1, 220); s.fx.sparks(this.high.x0 + 6, this.high.y - 10, '#ffd9a0', 40, 300); for (let i = 0; i < 6; i++) s.fx.dust(this.high.x0 + i * 12, this.high.y); this.face = -1;
    this.go('fallen', [[['drop', 0], z, null, (dt, t) => { const k = clamp(t / z); this.px = x0 + (x1 - x0) * k; this.fy = y0 + (y1 - y0) * k * k - 4 * 40 * k * (1 - k); }], [['drop', 1], .12, s => { this.px = x1; this.fy = y1; sfx('thud'); sfx('thump'); s.shake(8); for (let i = -3; i < 4; i++) s.fx.dust(x1 + i * 12, y1); scrap(s, x1, y1 - 6, 14); this.open = D.fell; }], [() => ['down', Math.floor(this.bt * 4) % 4], D.down, () => { this.open = D.fell; }, (dt, t) => { if (t > 1.2 && this.pts.to) this.pts.turn(0); }], [['rise', 0], .26, () => { this.open = 0; sfx('creak'); this.coat.want = .4; }], [['open', 1], .5, () => sfx('swoop'), (dt, t) => { const k = clamp(t / .5); this.px = x1 + (this.perch - x1) * k; this.fy = y1 + (this.high.y - y1) * k - 4 * 46 * k * (1 - k); }], [['rise', 1], .2, s => { this.home(); sfx('thud', .6); s.shake(2); s.fx.dust(this.px - 10, this.fy); s.fx.dust(this.px + 10, this.fy); }]], () => { this.cd = D.rest2 + .2; this.coat.want = .3; });
  }
  /** 정비 발판에 올라온 사람을 밀어낸다 */
  do_swat() { const n = 'swat'; this.go(n, [[[n, 0], .44, (s, p) => { if ((p.cx - this.px) * this.face < 0) this.face *= -1; this.coat.want = .8; sfx('peep'); sfx('cloth', .7); }], [[n, 1], .09, () => sfx('swing', 1, .7), (dt, t, p, s) => { if (this.reach(s, p, -18, 72, -8, 78, D.swat)) { p.vx = -470; p.vy = -210; } }], [[n, 2], .3, () => { this.coat.want = .3; }]], () => { this.face = -1; this.cd = .5; }); }

  // ── 그리기 ──
  pose() { if (this.act) return this.act; if (this.q && this.st !== 'idle') { const b = this.q[Math.min(this.i, this.q.length - 1)][0]; return typeof b === 'function' ? b() : b; } if (this.vx && this.st === 'idle' && !this.two && this.cd > 0) return ['walk', this.step % 6]; return ['idle', Math.floor(this.t * 5) % 6]; }
  at(k) { const [a, f] = this.pose(), q = anchor(this.sheet, a, f, k) || (this.big ? [14, -98] : [17, -95]); return [this.px + q[0] * this.face, this.fy + q[1]]; }
  /** 뒤에 있는 것: 신호등과 창문의 눈, 아래 선로의 눈 */
  drawBack(ctx, cam) {
    const hi = this.calls.find(c => c.hi); this.cable.draw(ctx, cam, this.t, hi ? clamp(hi.t / hi.wait) : 0, hi?.dir);
    for (const q of this.win) if (q.e.open > .04) q.e.draw(ctx, q.x - cam.x, q.y - cam.y); for (const q of this.low) if (q.e.open > .04) q.e.draw(ctx, q.x - cam.x, q.y - cam.y, { lid: true });
    for (const q of this.sig) { const go = q.e.hold ? 2 : 0; drawChar(ctx, 'semaphor', go ? 'go' : 'idle', go, q.x - cam.x, this.a.y - cam.y, q.dir); const c = anchor('semaphor', go ? 'go' : 'idle', go, 'eye') || [0, -EYE_Y]; q.y = this.a.y + c[1]; q.e.draw(ctx, q.x + q.dir * c[0] - cam.x, q.y - cam.y, { lid: true }); }
  }
  draw(ctx, cam) {
    if (this.hidden) return; const cars = () => { for (const c of this.cars) c.draw(ctx, cam); for (const c of this.calls) if (!c.hi) railglint(ctx, cam, this.a.x0 - 60, this.a.x1 + 60, this.a.y - 2, clamp(c.t / c.wait), c.dir); }; const far = this.st === 'check' && !this.act, deck = () => this.stage?.def.front?.(ctx, cam, this.stage); if (far) this.body(ctx, cam); cars(); deck(); if (!far) this.body(ctx, cam); if (this.hand) this.drawHand(ctx, cam); this.drawFly(ctx, cam);
  }
  body(ctx, cam) {
    const [a, f] = this.pose(), X = this.px - cam.x, Y = this.fy - cam.y, S = this.sweep; if (S && (S.t += 1 / 60) < .22) reapline(ctx, cam, S); for (const q of this.arcs) lashline(ctx, cam, q); drawChar(ctx, this.sheet, a, f, X, Y, this.face, { sheet: this.flash > 0 ? '_white' : '' }); if (this.flash > 0) return; const n = Math.floor(f), P = atlas.chars[this.sheet].anims[a].pts?.[n % atlas.chars[this.sheet].anims[a].n]; if (!P) return;
    const o = this.big ? this.coat.open : this.back; if (o < .1) return; const c = this.coat; for (const k of this.big ? COAT : BACK) { const q = P[k]; if (!q) continue; const x = this.px + q[0] * this.face, y = this.fy + q[1], T = c.at || [x - 40, y]; drawEye(ctx, x - cam.x, y - cam.y, this.big ? 5 : 4, { open: o, look: toward(x, y, T[0], T[1]), lock: this.big ? c.lock : this.st === 'reap' ? 1 : 0 }); }
  }
  drawFly(ctx, cam) { for (const f of this.fly) { const k = f.t, x = f.x0 + (f.x1 - f.x0) * k, y = f.y0 + (f.y1 - f.y0) * k - f.h * 4 * k * (1 - k); drawEye(ctx, x - cam.x, y - cam.y, f.r, { open: .8, look: [sign(f.x1 - f.x0) * .8, 0] }); } }
  /** 발판 밑으로 뻗은 긴 팔과 손 */
  drawHand(ctx, cam) {
    const h = this.hand, sh = this.at('sh'), j = h.jolt > 0 ? Math.floor(this.t * 60) % 2 * 2 - 1 : 0, over = h.st !== 'feel' && h.st !== 'away', n = over ? h.img : 0, [w, H] = propSize('yHand' + n), x = h.x + j / U, y = over ? h.y + 11 : h.y, wx = x + (over ? n === 3 ? 13 : 20 : 7), wy = y + (over ? n === 3 ? 16 : 14 : 14), ex = this.high.x0 - 14, ey = this.high.y + 8, away = h.st === 'away' ? h.k : 0, mix = (a, b) => a + (b - a) * away; sleeve(ctx, cam, [[sh[0], sh[1]], [mix(ex, (sh[0] * 2 + wx) / 3), mix(ey - 26, (sh[1] * 2 + wy) / 3)], [mix(ex - 16, (sh[0] + wx) / 2), mix(ey + 18, (sh[1] + wy) / 2)], [mix((ex + wx) / 2 - 4, (sh[0] + wx * 2) / 3), mix(Math.max(wy + 16, this.a.y - 22), (sh[1] + wy * 2) / 3)], [wx, wy]], this.t);
    drawProp(ctx, 'yHand' + n, x - w / 2 - cam.x, y - H * .62 - cam.y);
  }
  /** 눈빛과 등 */
  eyes(ctx, cam) {
    for (const q of this.buds) if (q.e.open > .12) shineEye(ctx, q.cx - cam.x, q.cy - cam.y, q.e.hold ? 46 : 28, q.e.lock, q.e.open); if (this.rays.length) { ctx.globalCompositeOperation = 'source-over'; for (const r of this.rays) r.draw(ctx, cam); ctx.globalCompositeOperation = 'lighter'; }
    for (const q of [...this.sig, ...this.win]) if (q.e.open > .12) shineEye(ctx, q.x - cam.x, q.y - cam.y, q.e.hold ? this.st === 'muster' ? 42 : 54 : 32, q.e.lock, q.e.open * (this.st === 'muster' ? .7 : 1)); for (const q of this.low) if (q.e.open > .12) shineEye(ctx, q.x - cam.x, q.y - cam.y, q.e.hold ? 38 : 22, q.e.lock, q.e.open); for (const c of this.cars) c.shine(ctx, cam); this.pts.shine(ctx, cam); if (this.hidden) return;
    const o = this.big ? this.coat.open : this.back; if (o > .15 && this.big) { shineEye(ctx, this.px - cam.x, this.fy - 56 - cam.y, 84, this.coat.lock, o * .8); } else if (o > .15) shineEye(ctx, this.px - this.face * 12 - cam.x, this.fy - 56 - cam.y, 44, 1, o * .7); for (const f of this.fly) glow(ctx, f.x0 + (f.x1 - f.x0) * f.t - cam.x, f.y0 + (f.y1 - f.y0) * f.t - f.h * 4 * f.t * (1 - f.t) - cam.y, 16, '#9fd2d2', .8);
    const L = this.a.y - YARD.DECK[2] - 34; if (this.live === 1) glow(ctx, this.lx - cam.x, L - cam.y, 40 + 8 * Math.sin(this.t * 14), '#ffb84a', 1);
  }
}
/** 팔이 바닥을 훑고 지나간 자국 */
function reapline(ctx, cam, S) { const g = ctx.g, k = S.t / .22, Y = Math.round((S.y - 5 - cam.y) * U), n = 56; for (let i = 0; i < n; i++) { const u = i / n; if (u < k * 1.2 - .5 || u > k * 3) continue; const x = Math.round((S.x - S.f * (4 + u * 80) - cam.x) * U), h = Math.round(9 * Math.sin(u * Math.PI) * (1 - k)) + 1; g.fillStyle = i % 3 ? '#c9d6e2' : '#ffffff'; g.fillRect(x, Y - h, 2, h); g.fillStyle = '#6f8298'; g.fillRect(x, Y, 2, 2); } }
/** 긴 팔이 앞을 가르고 지나간 자국. hi: 머리 위에서 발판 높이까지, 아니면 바닥을 스친다 */
function lashline(ctx, cam, q) { const g = ctx.g, k = q.t / .24, n = 46; for (let i = 0; i < n; i++) { const u = i / n; if (u < k * 1.5 - .5 || u > k * 3.2) continue; const a = q.hi ? 1.9 - 1.95 * u : 0, x = Math.round((q.x + q.f * (q.hi ? 16 + Math.cos(a) * 92 : -30 + u * 134) - cam.x) * U), y = Math.round((q.y - (q.hi ? 60 + Math.sin(a) * 66 : 7) - cam.y) * U), h = Math.round(10 * Math.sin(u * Math.PI) * (1 - k)) + 2; g.fillStyle = i % 3 ? '#c9d6e2' : '#ffffff'; if (q.hi) g.fillRect(x - (h >> 1), y - (h >> 1), h, h); else g.fillRect(x, y - h, 4, h); g.fillStyle = '#6f8298'; g.fillRect(x, y + 1, 3, 2); } }
/** 긴 소매. 꺾인 점들을 잇는 부드러운 굵은 줄을 도트로 찍는다 */
function sleeve(ctx, cam, P, t) {
  const g = ctx.g, Q = [], n = P.length - 1; for (let i = 0; i < n; i++) { const a = P[Math.max(0, i - 1)], b = P[i], c = P[i + 1], d = P[Math.min(n, i + 2)], m = Math.max(4, Math.ceil(Math.hypot(c[0] - b[0], c[1] - b[1]) * U / 2)); for (let j = 0; j < m; j++) { const u = j / m, v = u * u, w = v * u, f = k => .5 * (2 * b[k] + (c[k] - a[k]) * u + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * v + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * w); Q.push([Math.round((f(0) - cam.x) * U), Math.round((f(1) - cam.y) * U)]); } }
  const L = Q.length, W = i => 17 - Math.round(5 * i / L), dab = (i, w, c, dx = 0, dy = 0) => { const [x, y] = Q[i], r = w >> 1; g.fillStyle = c; g.fillRect(x - r + dx, y - r + 1 + dy, w, w - 2); g.fillRect(x - r + 1 + dx, y - r + dy, w - 2, w); }; for (let i = 0; i < L; i++) dab(i, W(i) + 2, '#0b0f1a'); for (let i = 0; i < L; i++) { const cuff = i > L - 13 && i < L - 4; dab(i, W(i), cuff ? '#b8a32e' : '#2c3f63'); } for (let i = 0; i < L; i++) { const cuff = i > L - 13 && i < L - 4; dab(i, W(i) - 6, cuff ? '#efe06a' : '#46648f', -1, -2); } for (let i = 4; i < L - 14; i++) if (i % 23 > 3) dab(i, 3, '#7f9fc4', -2, -4); for (let i = 16; i < L - 16; i += 19) { const [x, y] = Q[i], w = W(i); g.fillStyle = '#1c2a45'; g.fillRect(x - (w >> 1) + 1, y - 1, w - 4, 2); }
}
