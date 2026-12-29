// 4스테이지 중간보스: 제1선별기. 큰 나무 체 세 장이 황동 축 하나에 매달려 있고, 축은 선별통 속에 감춰져 있다
// 흡입구로 끌려온 바퀴 로봇을 그 앞에 용접하면 바람길이 막혀 선별통이 활짝 벌어진다. 체를 다시 끌어올리는 동안에도 잠깐 틈이 난다
import { SIFTER as A } from './tuning.js';
import { Wheelbot, chaff, powder } from './harvest.js';
import { drawChar, drawProp, glow, propSize } from '../core/assets.js';
import { shine } from './thread.js';
import { sfx } from '../core/audio.js';

const abs = Math.abs, sign = Math.sign, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), ease = k => k * k * (3 - 2 * k), R = (a, b) => a + Math.random() * (b - a);
/** 체 석 장이 매달린 높이(위에서부터, 바닥에서 몸통 윗변까지)와, 바닥에 겹쳐 내렸을 때의 높이 */
export const HANG = [-164, -129, -94]; const STACK = [-79, -54, -29], HALF = 124;
// sift: 체질, pour: 불량품 배출, wind: 역송풍
const SEQ1 = ['pour', 'sift', 'wind', 'pour', 'sift', 'wind'], SEQ2 = ['sift', 'pour', 'wind', 'sift', 'wind', 'pour'];

/** 배출구에서 쏟아지는 돌. 두 번 튀고 부서진다. 베어 낼 수 있다 */
class Stone {
  w = 14; h = 12; alive = true; t = 0; n = 0; roll = 0;
  constructor(x, y, vx, vy = 40, k = Math.random() * 3 | 0) { Object.assign(this, { px: x, py: y, vx, vy, k }); this.sync(); }
  sync() { this.x = this.px - 7; this.y = this.py - 12; } get cx() { return this.px; } get cy() { return this.py - 6; }
  crumble(stage) { this.alive = false; for (let i = 0; i < 9; i++) stage.fx.p.push({ x: this.px + R(-6, 6), y: this.py - R(0, 10), vx: R(-80, 80), vy: R(-130, -20), g: 640, l: R(.3, .8), c: ['#c9c4b4', '#9c9a98', '#6a6a72', '#45434f'][i % 4], z: 1 + i % 3, solid: 1 }); }
  parry(stage) { this.crumble(stage); sfx('crack', .6); return true; }
  update(dt, stage) {
    this.t += dt; const p = stage.player; this.vy = Math.min(520, this.vy + 900 * dt); this.px += this.vx * dt; this.py += this.vy * dt; const f = stage.map.floor(this.px, this.py - 14); if (this.vy > 0 && this.py >= f) { this.py = f; if (++this.n > 2 || abs(this.vy) < 60) return this.crumble(stage); this.vy *= -.42; this.vx *= .8; sfx('thud', .28, 1.6); stage.fx.dust(this.px, f); }
    if (stage.map.solidPx(this.px + sign(this.vx) * 7, this.py - 7)) this.vx *= -.5; this.sync(); if (!p.dead && stage.overlap({ x: this.x + 2, y: this.y + 2, w: 10, h: 9 }, p) && p.damage(A.stone, sign(this.vx) || 1, stage)) this.crumble(stage); if (this.t > 5) this.alive = false;
  }
  draw(ctx, cam) { const [w, h] = propSize('sfStone' + this.k); drawProp(ctx, 'sfStone' + this.k, this.px - w / 2 - cam.x, this.py - h + .7 - cam.y, this.n & 1); }
}
/** 돌에 섞여 굴러 나온 바퀴. wake 이면 굴러가다 멈춘 자리에서 바퀴 로봇으로 일어난다 */
class Hoop {
  w = 24; h = 24; alive = true; t = 0; roll = 0; down = 0;
  constructor(x, y, dir, wake) { Object.assign(this, { px: x, py: y, vx: dir * 24, dir, vy: 30, wake }); this.sync(); }
  sync() { this.x = this.px - 12; this.y = this.py - 24; } get cx() { return this.px; } get cy() { return this.py - 12; }
  burst(stage) { this.alive = false; stage.fx.shards(this.px, this.cy, 12, this.dir); sfx('crack', .6); }
  parry(stage, pl) { if (this.wake) { this.vx = pl.face * 210; this.vy = -90; stage.fx.sparks(this.px, this.cy, '#ffd9a0', 8); sfx('clang', .5); return true; } this.burst(stage); return true; }
  update(dt, stage) {
    this.t += dt; const p = stage.player; this.vy = Math.min(520, this.vy + 900 * dt); this.py += this.vy * dt; const f = stage.map.floor(this.px, this.py - 14); if (this.py >= f) { this.py = f; if (this.vy > 140) { stage.fx.dust(this.px, f); sfx('tumble', .5); this.vy *= -.3; } else this.vy = 0; if (!this.down) { this.down = 1; this.dir = sign(p.cx - this.px) || this.dir; this.vx = this.dir * (this.wake ? 170 : 215); } }
    if (this.down && this.wake && this.t > .9) this.vx *= 1 - 2.6 * dt; this.px += this.vx * dt; this.roll += abs(this.vx) * dt / 8.9; if (stage.map.solidPx(this.px + sign(this.vx) * 13, this.py - 10)) { if (this.wake || !this.hit1) { this.vx *= -.7; this.hit1 = 1; } else return this.burst(stage); } this.sync();
    if (!p.dead && abs(this.vx) > 50 && stage.overlap({ x: this.x + 4, y: this.y + 3, w: 16, h: 20 }, p)) p.damage(A.wheel, sign(this.vx), stage); if (this.wake ? abs(this.vx) < 26 && this.down && !this.vy : this.t > 3.6) this.wake ? this.rise(stage) : this.burst(stage);
  }
  /** 구르다 멈춘 바퀴 밑에 소환진이 뜨고, 몸을 편다 */
  rise(stage) { this.alive = false; const f = new Wheelbot(this.px, this.py); f.c = { ...f.c, hp: A.bot }; f.hp = A.bot; f.face = sign(stage.player.cx - this.px) || 1; f.set('daze'); f.stT = .25; f.roll = this.roll; f.id = 'b' + (stage.botN = (stage.botN || 0) + 1); f.stir(); stage.foes.push(f); }
  draw(ctx, cam) { drawChar(ctx, 'wheelbot', 'roll', ((Math.floor(this.roll) % 8) + 8) % 8, this.px - cam.x, this.py - cam.y, sign(this.vx) || this.dir); }
}
/** 바닥을 타고 번지는 흔들림. 낟알과 널빤지가 차례로 튀어 오른다. 뛰어서 넘긴다 */
class Quake {
  w = 1; h = 1; alive = true; t = 0; hit = false;
  constructor(x, y, dir, end, v) { Object.assign(this, { px: x, y0: y, dir, end, v }); } get x() { return this.px; } get y() { return this.y0; } get cx() { return this.px; } get cy() { return this.y0; }
  parry() { return false; }
  update(dt, stage) {
    this.t += dt; const p = stage.player, n = this.px; this.px += this.dir * this.v * dt; if (Math.floor(n / 9) !== Math.floor(this.px / 9)) { chaff(stage, this.px, this.y0 - 3, 2, this.dir, 46); if (Math.random() < .5) stage.fx.p.push({ x: this.px, y: this.y0 - 2, vx: R(-16, 16), vy: R(-150, -80), g: 620, l: .5, c: '#c79a64', z: 3, solid: 1 }); }
    if (!this.hit && !p.dead && abs(p.cx - this.px) < 13 && p.foot > this.y0 - 11 && p.damage(A.quake, this.dir, stage)) this.hit = true; if (this.dir > 0 ? this.px > this.end : this.px < this.end) this.alive = false;
  }
  draw(ctx, cam) { const x = this.px - cam.x, y = this.y0 - cam.y; [[0, 15], [1, 20], [2, 13], [3, 8], [4, 4]].forEach(([i, h]) => { const X = x - this.dir * i * 7; ctx.fillStyle = '#17121e'; ctx.dots(X, y, -5, -h - 1, 11, h + 1); ctx.fillStyle = i < 2 ? '#dcae5e' : '#a8743c'; ctx.dots(X, y, -4, -h, 9, h); ctx.fillStyle = i < 2 ? '#fff0c0' : '#dcae5e'; ctx.dots(X, y, -4, -h, 9, 2); }); }
}

export class Sifter {
  name = '제1선별기'; mini = true;
  skin = { key: 'S', cool: ['#7a4c1c', '#d9992b', '#ffe9a8'], hot: ['#8f2f19', '#e8622a', '#ffd08a'], edge: ['#604c2a', '#a8803c', '#1c1610'], edge2: ['#b8461a', '#f38a30', '#2a1008'], text: '#e8d8b0', belt: 1, sink: 13 };
  hp = A.hp; hpLag = A.hp; max = A.hp; phase = 1; alive = true; hidden = false; hot = false; deadT = 0; flash = 0; st = 'still'; stT = 0; t = 0; face = -1; bit = 0; cd = 1; m = 0; wide = 0; gate = 0; hop = 0; lean = 0; leanTo = 0; spin = 0; run = 0; fanF = 0; fanV = 0; gust = 0; jolt = 0; low = false; crowd = 0; stuckBot = null; belts = 1;
  /** a: { x0, x1, y }, x: 축, ix: 흡입구의 가운데, chutes: 배출구 셋의 가운데 */
  constructor(a, x, ix, chutes) { this.a = a; this.px = x; this.ix = ix; this.trays = HANG.map(y => ({ x: 0, y, v: 0, j: 0 })); this.spouts = chutes.map(cx => ({ x: cx, k: 0, t: 0 })); }
  get two() { return this.phase === 2; } get x() { return this.px - 62; } get y() { return this.a.y - 102; } get w() { return 124; } get h() { return 102; } get cx() { return this.px; } get cy() { return this.a.y - 46; } get foot() { return this.a.y; }
  /** 선별통이 얼마나 벌어져 있는가: 0 닫힘, 1 틈, 2 활짝 */
  get gape() { return this.wide > 1.4 ? 2 : this.wide > .4 ? 1 : 0; }
  get guarded() { return !this.gape; }
  camX(p) { return clamp((p.cx * 1.2 + this.px) / 2.2, p.cx - 150, p.cx + 150); }
  set(s) { this.st = s; this.stT = 0; this.n = 0; this.box = null; }
  bots(stage) { return stage.foes.filter(f => f instanceof Wheelbot && f.alive && !(f.spawning > 0)); }

  /** 체가 바닥에 내려와 있는 동안에는 선별통이 가려 걸리지 않는다. 그때 던진 케우스는 천장을 문다 */
  canHook() { return this.alive && this.bit <= 0 && !['still', 'rage', 'cut', 'gather', 'sweep'].includes(this.st) && !(this.st === 'wind' && this.n > 0 && !this.gape); }
  hookAt() { return { x: this.px, y: this.cy }; }
  onHook() { this.bit = this.gape ? 1.2 : A.bite; return 'zip'; }
  hurt(n, kx, ky, { heavy = false, stage }) {
    if (!this.alive || ['still', 'rage', 'cut'].includes(this.st)) return ''; const g = this.gape, x = clamp(stage.player.cx + stage.player.face * 26, this.x + 14, this.x + this.w - 14); n = Math.max(1, Math.round(n * [A.shut, A.ajar, A.open][g])); this.flash = g ? .08 : .03; this.jolt = Math.max(this.jolt, heavy ? 3 : 1.6); sfx(g ? 'brass' : 'clang', g ? .5 : .34, g ? R(1, 1.2) : 1); sfx('hit', g ? 1 : .5); stage.fx.pop(g ? this.px : x, this.a.y - 84, n, g > 1 ? '#ffd66b' : g ? '#fff0c0' : '#9aa6a0'); stage.fx.sparks(g ? this.px : x, this.cy, g ? '#ffd66b' : '#b8c4cc', g ? 9 : 4, 150);
    this.hp = Math.max(0, this.hp - n); if (!this.hp) { this.alive = false; this.set('cut'); this.calm(stage); stage.freeze(.24); stage.shake(8); stage.onBossDown(); return 'hit'; }
    if (this.phase === 1 && this.hp <= this.max / 2) { this.hp = this.max / 2; this.phase = 2; this.rage(stage); } return 'hit';
  }
  /** 하던 일을 모두 멈춘다 */
  calm(stage) { stage.shots = []; this.gust = 0; this.wideTo = 0; this.leanTo = 0; this.low = false; this.box = null; for (const s of this.spouts) s.k = 0; for (const f of this.bots(stage)) if (f.st === 'haul') { f.pull = 0; f.set('daze'); } }
  /** 절반이 닳으면 두 번째 가동 신호가 다시 울리고, 축이 두 배로 돈다 */
  rage(stage) { this.calm(stage); this.set('rage'); this.m = 0; stage.freeze(.16); stage.shake(6); sfx('horn', .8); sfx('steam'); }

  update(dt, stage) {
    const p = stage.player; this.tickOver(dt, stage); this.hpLag += (this.hp - this.hpLag) * Math.min(1, dt * 3); this.flash = Math.max(0, this.flash - dt); this.bit = Math.max(0, this.bit - dt); if (!this.alive) { this.deadT += dt; return; } if (this.st === 'still') return;
    if (this.st === 'rage') { this.jolt = 2.4; if (this.stT > .5 && !this.hot) { this.hot = true; sfx('toll'); sfx('gust', .8); stage.shake(5); for (const d of [-1, 1]) for (let i = 0; i < 16; i++) this.puff(stage, this.px + d * 66, this.a.y - R(4, 60), d); } if (this.stT > 1.7) { this.set('idle'); this.cd = .6; } return; }
    if (p.dead || stage.cutscene) { if (this.st !== 'idle') { this.calm(stage); this.set('idle'); } this.cd = 1; return; }
    this.think(dt, stage, p);
  }
  /** 모터, 체, 날개처럼 싸움과 상관없이 돌아가는 것들 */
  tickOver(dt, stage) {
    this.t += dt; this.stT += dt; this.jolt = Math.max(0, this.jolt - dt * 9); const on = this.st === 'still' || this.st === 'cut' ? 0 : this.hot ? 2 : 1; this.run += (on - this.run) * Math.min(1, dt * 2); this.spin += this.run * dt * 7; this.lean += clamp(this.leanTo - this.lean, -dt * 3.4, dt * 3.4); this.wide += clamp((this.wideTo || 0) - this.wide, -dt * 5, dt * 9);
    const want = this.stuckBot ? 0 : this.gust ? -15 * this.gust : on ? 5 : 0; this.fanV += clamp(want - this.fanV, -dt * 16, dt * 16); this.fanF += this.fanV * dt; for (const s of this.spouts) s.t += dt;
    if (!this.low && this.st !== 'cut') this.trays.forEach((r, i) => { const w = on ? Math.sin(this.t * (9 + this.run * 3) + i * 2.1) * (2.4 * this.run) : 0, up = this.gape > 1 ? -10 - i * 8 : this.lift || 0; r.x += (w + this.lean * i * 6 - r.x) * Math.min(1, dt * 16); r.y += (HANG[i] + up + this.hop - r.y) * Math.min(1, dt * 14); });
    if (on && Math.random() < dt * 5 * this.run) powder(stage, this.px + R(-110, 110), this.a.y - 62, 1, 6);
  }
  puff(stage, x, y, d = 0) { stage.fx.p.push({ x, y, vx: d * R(40, 190), vy: R(-60, 10), g: -50, l: R(.3, .8), c: ['#e4e2dc', '#b8b6b4', '#8a8890'][Math.random() * 3 | 0], z: 3 + (Math.random() * 3 | 0) }); }

  think(dt, stage, p) {
    const two = this.two, Y = this.a.y, C = this.px; this.box = null;
    switch (this.st) {
      case 'idle': {
        this.crowd = abs(p.cx - C) < 78 && p.foot > Y - 90 ? this.crowd + dt : Math.max(0, this.crowd - dt); if (this.crowd > (two ? 2.2 : 2.8)) { this.crowd = 0; this.set('vent'); sfx('hiss2'); return; }
        this.cd -= dt; if (this.cd <= 0) this.play(stage, p); return;
      }
      case 'vent': {                                                   // 곁에 오래 붙어 있으면 바닥 양쪽으로 김을 뺀다
        this.jolt = 1.4; if (this.stT < .62) { if (Math.random() < dt * 40) for (const d of [-1, 1]) this.puff(stage, C + d * 58, Y - R(4, 14), d * .3); return; } if (!this.n) { this.n = 1; sfx('steam'); sfx('gust', .6, 1.4); stage.shake(2.5); }
        const L = 128 * Math.min(1, (this.stT - .62) * 7); for (const d of [-1, 1]) if (Math.random() < dt * 120) this.puff(stage, C + d * R(30, L), Y - R(2, 24), d); const b = this.box = { x: C - L, y: Y - 28, w: L * 2, h: 28 }; if (!this.did && !p.dead && stage.overlap(b, p) && p.damage(A.steam, sign(p.cx - C) || 1, stage)) this.did = 1; if (this.stT > 1.15) { this.did = 0; this.rest(two ? .5 : .8); } return;
      }
      case 'lean': {                                                   // 축이 기운다. 그쪽으로 체가 쏠린다
        this.leanTo = this.dir; this.jolt = Math.max(this.jolt, .8); if (this.stT > (two ? .6 : .8)) { this.set('beat'); this.beats = two ? 3 : 2; } return;
      }
      case 'beat': {                                                   // 기계가 통째로 들썩이며 바닥을 친다
        const gap = two ? .78 : 1, up = .42, k = this.stT; if (k < up) this.hop = -13 * ease(k / up); else if (k < up + .07) this.hop = -13 * (1 - (k - up) / .07); else if (!this.did) { this.did = 1; this.hop = 0; this.pound(stage); }
        if (k > gap) { this.did = 0; this.n++; if (this.n >= this.beats) { this.set('gather'); this.from = this.trays.map(r => [r.x, r.y]); sfx('creak', .9); } else this.stT = 0; } return;
      }
      case 'gather': {                                                 // 체 석 장이 벽 쪽으로 밀려가 바닥까지 내려앉는다
        this.low = true; const e = (this.dir > 0 ? this.a.x1 - HALF - 2 : this.a.x0 + HALF + 2) - C, k1 = ease(clamp(this.stT / .55, 0, 1)), k2 = clamp((this.stT - .6) / .16, 0, 1) ** 2; this.trays.forEach((r, i) => { const [x0, y0] = this.from[i]; r.x = x0 + (e - x0) * k1; r.y = y0 + (STACK[i] - y0) * k2; }); if (k2 > .4 && k2 < 1) this.crush(stage, p); if (k2 >= 1 && !this.did) { this.did = 1; sfx('thud'); sfx('sieve'); stage.shake(5); for (let i = -4; i < 5; i++) stage.fx.dust(C + e + i * 26, Y); } this.leanTo = this.dir * .4; if (this.stT > (two ? 1.12 : 1.3)) { this.did = 0; this.set('sweep'); sfx('sweep'); this.v = 0; } return;
      }
      case 'sweep': {                                                  // 바닥을 통째로 훑고 지나간다. 케우스로 천장에 매달려 넘긴다
        const e = (this.dir > 0 ? this.a.x0 + HALF + 2 : this.a.x1 - HALF - 2) - C, d = -this.dir; this.v = Math.min(two ? 470 : 410, this.v + 1500 * dt); let x = this.trays[2].x + d * this.v * dt; if ((x - e) * d >= 0) x = e; this.trays.forEach((r, i) => { r.x = x + Math.sin(this.t * 40 + i * 2) * 1.6; r.y = STACK[i]; }); this.crush(stage, p); if (Math.random() < dt * 60) { chaff(stage, C + x + d * (HALF - 6), Y - 4, 2, d, 110); stage.fx.dust(C + x - d * R(0, HALF), Y); } for (const f of this.bots(stage)) if (f.welded <= 0 && abs(f.cx - C - x) < HALF && f.ground) { f.vx = 0; f.vy = -260; f.y -= 2; f.set('tumble'); f.vx = -d * 40; }
        if (x === e) { stage.shake(5); sfx('thud'); sfx('sieve'); if (two && !this.twice) { this.twice = 1; this.dir = d; this.set('gather'); this.from = this.trays.map(r => [r.x, r.y]); this.stT = .78; return; } this.twice = 0; this.set('haulUp'); this.from = this.trays.map(r => [r.x, r.y]); sfx('servo', .8, .7); } return;
      }
      case 'haulUp': {                                                 // 무거운 체를 도로 끌어올리느라 선별통에 틈이 난다
        this.wideTo = 1; const k = ease(clamp(this.stT / 1.1, 0, 1)); this.low = k < 1; this.trays.forEach((r, i) => { const [x0, y0] = this.from[i], u = ease(clamp(this.stT / .55 - i * .1, 0, 1)); r.x = x0 * (1 - k); r.y = y0 + (HANG[i] - y0) * u; }); this.leanTo = 0; if (this.stT > A.gap) { this.wideTo = 0; this.rest(two ? .5 : .9); } return;
      }
      case 'pour': {                                                   // 빗장이 들린 순서대로 돌과 바퀴가 쏟아진다
        const gap = two ? .42 : .6, wait = two ? .72 : .95, len = 1.05, q = this.order; q.forEach((s, i) => {
          const t = this.stT - i * gap; if (t > 0 && !s.k && !s.done) { s.k = 1; sfx('latch'); stage.fx.sparks(s.x, Y - 152, '#ffd76a', 8, 90); } const u = this.stT - wait - i * (gap + .34); if (u > 0 && s.k === 1) { s.k = 2; s.n = 0; sfx('gust', .4, 1.3); } if (s.k !== 2) return;
          while (u > s.n * .15 && s.n < 7) { const last = s.n === 6, y = Y - 128; if (last || s.n === 3) { const wake = last && i === q.length - 1 && this.bots(stage).length < A.bots; stage.shots.push(new Hoop(s.x + R(-4, 4), y, sign(p.cx - s.x) || 1, wake)); } else stage.shots.push(new Stone(s.x + R(-13, 13), y, R(-70, 70) + (sign(p.cx - s.x) || 1) * 26)); chaff(stage, s.x, y, 3, 0, 60); s.n++; } if (u > len + .25) { s.k = 0; s.done = 1; sfx('latch', .5, .7); }
        }); if (q.every(s => s.done) && this.stT > wait + len) { for (const s of q) s.done = 0; this.rest(two ? 1.2 : 1.7); } return;
      }
      case 'wind': this.blow(dt, stage, p); return;
      case 'open': {                                                   // 축이 드러났다
        this.wideTo = 2; this.jolt = Math.max(this.jolt, 1); if (Math.random() < dt * 22) stage.fx.sparks(this.ix + R(-24, 24), Y - R(10, 60), '#ffb84a', 2, 120); const b = this.stuckBot; if (this.stT > A.choke) {
          this.wideTo = 0; this.stuckBot = null; sfx('gust'); sfx('steam', .7); stage.shake(3); for (let i = 0; i < 14; i++) this.puff(stage, this.ix, Y - R(10, 80), -1); if (b?.alive) { b.welded = 0; b.sear = 1; b.scatter(stage, sign(this.px - this.ix)); } this.rest(two ? .7 : 1);
        } else if (b?.alive && b.welded > 0 && b.welded < .8 && this.stT < A.choke - 1) b.welded = .8; return;
      }
    }
  }
  rest(t) { this.set('idle'); this.cd = t; this.low = false; }
  play(stage, p) {
    const seq = this.two ? SEQ2 : SEQ1, bots = this.bots(stage).length; let k = seq[this.m % seq.length]; if (k === 'wind' && !bots) k = 'pour'; else { if (k === 'pour' && bots >= A.bots) k = 'wind'; this.m++; }          // 끌어당길 바퀴 로봇이 없으면 먼저 한 마리를 내보낸다
    if (k === 'sift') { this.dir = sign(p.cx - this.px) || 1; this.set('lean'); this.twice = 0; sfx('creak'); return; }
    if (k === 'pour') { const by = [...this.spouts].sort((a, b) => abs(a.x - p.cx) - abs(b.x - p.cx)), [a, b, c] = by; this.order = this.two ? [a, c, b] : Math.random() < .5 ? [a, b] : [b, a]; for (const s of this.spouts) s.k = s.done = 0; this.set('pour'); return; }
    this.set('wind'); sfx('brake', .5, .8);
  }
  /** 바닥을 친다: 흔들림이 양쪽으로 번진다 */
  pound(stage) { stage.shake(7); sfx('quake'); sfx('sieve', .8); this.jolt = 4; const v = this.two ? 430 : 360; for (const d of [-1, 1]) { stage.shots.push(new Quake(this.px + d * 40, this.a.y, d, d > 0 ? this.a.x1 : this.a.x0, v)); for (let i = 0; i < 4; i++) stage.fx.dust(this.px + d * (30 + i * 14), this.a.y); } }
  crush(stage, p) { const r = this.trays[2], b = this.box = { x: this.px + r.x - HALF + 5, y: this.a.y + this.trays[0].y + 4, w: HALF * 2 - 10, h: -this.trays[0].y - 4 }; if (!p.dead && stage.overlap(b, p)) p.damage(A.sweep, sign(-this.dir) || 1, stage); }

  /** 역송풍: 날개가 멎었다가 거꾸로 돌면서 주인공과 바퀴 로봇을 흡입구로 끌어당긴다 */
  blow(dt, stage, p) {
    const Y = this.a.y, ix = this.ix, bots = this.bots(stage), W = .95; if (this.stT < W) { this.gust = 0; this.fanV *= 1 - 6 * dt; if (Math.random() < dt * 20) stage.fx.sparks(ix + R(-30, 30), Y - R(20, 80), '#ffd76a', 1, 70); return; }
    if (!this.n) { this.n = 1; sfx('gust'); sfx('wind', .6); stage.shake(2); for (const f of bots) f.grind = 0; } const t = this.stT - W, end = this.two ? 4.6 : 5.2; this.gust = Math.min(1, t * 1.6); if (t - (this.q || 0) > 1 || t < (this.q || 0)) { this.q = t; sfx('gust', .55); }
    const d = sign(ix - p.cx), far = abs(ix - p.cx); if (!p.dead && far > 5 && !p.snake.busy && p.dashT <= 0) stage.map.move(p, d * Math.min(far, A.pull * (this.two ? 1.28 : 1) * this.gust * dt * (p.ground ? 1 : 1.15)), 0); if (!p.dead && far < 22 && p.foot > Y - 96 && p.damage(A.fan, -d || -1, stage)) { p.vx = -(d || 1) * 330; p.vy = -230; sfx('clang', .7); }
    for (const f of bots) {
      if (f.welded > 0) { if (abs(f.cx - ix) < A.near && f.ground) { this.choke(stage, f); return; } continue; } if (f === stage.caught) { f.grind = 0; continue; } const q = ix - f.cx, a = abs(q); if (f.st !== 'haul') f.set('haul');
      if (a > 7) { f.pull = sign(q) * clamp(a * .55, 54, 132) * this.gust; f.face = sign(q) || 1; } else { f.pull = 0; f.grind = (f.grind || 0) + dt; f.roll += dt * 14; f.flash = Math.floor(f.grind * 14) % 3 ? 0 : .02; if (Math.random() < dt * 40) stage.fx.sparks(f.cx + R(-8, 8), f.cy, '#ffb84a', 2, 170); if (f.grind > A.grind) this.shred(stage, f); }
    }
    if (t > end) { this.gust = 0; for (const f of bots) if (f.st === 'haul') { f.pull = 0; f.set('daze'); } this.rest(this.two ? .7 : 1.1); }
  }
  /** 흡입구로 빨려 들어간 바퀴 로봇은 조각이 되어 되돌아 나온다 */
  shred(stage, f) { f.hp = 0; f.die(stage, -1); sfx('crash'); const d = sign(this.px - this.ix); for (let i = 0; i < 5; i++) stage.shots.push(new Stone(this.ix, this.a.y - 46, d * R(110, 330), R(-320, -150))); for (let i = 0; i < 12; i++) this.puff(stage, this.ix, this.a.y - R(10, 80), d); }
  /** 바닥에 붙은 바퀴 로봇이 흡입구를 막았다 */
  choke(stage, f) { this.stuckBot = f; this.gust = 0; this.set('open'); stage.freeze(.14); stage.shake(7); sfx('clang'); sfx('brass'); sfx('snap', .7, .7); stage.fx.sparks(this.ix, this.a.y - 50, '#ffd66b', 26, 260); for (const d of [-1, 1]) for (let i = 0; i < 12; i++) this.puff(stage, this.px + d * 20, this.a.y - R(6, 90), d); for (const q of this.bots(stage)) if (q !== f && q.st === 'haul') { q.pull = 0; q.set('daze'); } }

  // ── 그리기 ──
  /** 몹보다 뒤에 놓이는 것: 환풍구, 배출구, 축, 선별통, 매달린 체 */
  paint(ctx, cam) {
    const Y = this.a.y - cam.y, X = this.px - cam.x, ix = this.ix - cam.x, jx = this.jolt > .3 ? Math.round(Math.sin(this.t * 90) * Math.min(2, this.jolt)) / 1.5 : 0, white = this.flash > 0; drawProp(ctx, 'sfFan' + (((Math.floor(this.fanF) % 4) + 4) % 4), ix - 50, Y - 100);
    for (const s of this.spouts) { const j = s.k === 1 ? Math.round(Math.sin(s.t * 60)) / 1.5 : 0; drawProp(ctx, 'sfChute' + s.k, s.x - 30.7 + j - cam.x, Y - 202); }
    const top = Y - 202, dy = this.hop; for (const d of [-1, 1]) if (d < 0 || this.belts) { const n = 9.33, o = ((this.spin * 9 * d) % n + n) % n; ctx.save(); ctx.beginPath(); ctx.rect(X + d * 44 - 9, top + 44, 18, 72); ctx.clip(); for (let y = top + 30 + o; y < Y - 84; y += n) drawProp(ctx, 'sfBelt', X + d * 44 - 8, y); ctx.restore(); }          // 구동 벨트
    for (let y = -170, i = 0; y < -20; y += 32, i++) { const k = ((Math.floor(this.spin * 1.6) % 4) + 4) % 4, sh = Math.round(this.lean * (1 - (-y - 20) / 150) * 9) / 1.5; ctx.save(); ctx.beginPath(); ctx.rect(X - 30, Y - 172, 60, 160 + dy); ctx.clip(); drawProp(ctx, 'sfShaft' + k, X - 10 + sh, Y + y); ctx.restore(); } drawProp(ctx, 'sfHead', X - 70.7 + jx, top - 12);
    drawProp(ctx, 'sfDrum' + this.gape, X - 69.3 + jx, Y - 100 + dy); if (white) { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = .35; drawProp(ctx, 'sfDrum' + this.gape, X - 69.3 + jx, Y - 100 + dy); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; } if (!this.low || this.st === 'cut') this.sieves(ctx, cam);
  }
  sieves(ctx, cam) { const l = this.lean, n = abs(l) < .22 || this.low ? '' : 'Lean' + (l > 0 ? 'R' : 'L') + (abs(l) > .62 ? 2 : 1), [w] = propSize('sfTray0'), o = n ? n.endsWith('2') ? 8 : 10 / 3 : 0; for (const i of [0, 1, 2]) { const r = this.trays[i]; drawProp(ctx, 'sf' + (n || 'Tray0'), this.px + r.x - w / 2 - cam.x, this.a.y + r.y - 44 / 3 - o - cam.y); } }
  /** 바닥을 훑는 체는 주인공보다 앞에 놓인다 */
  front(ctx, cam) { if (this.low && this.st !== 'cut') this.sieves(ctx, cam); }
  /** 몹과 주인공 사이에 놓이는 것: 바람, 빛 */
  draw(ctx, cam) {
    const Y = this.a.y - cam.y, ix = this.ix - cam.x;
    if (this.gust > .05) { const n = 34, L = this.a.x1 - this.a.x0; for (let i = 0; i < n; i++) { const s = i * 73 % n / n, u = (this.t * (.9 + s * .5) + i * .37) % 1, side = i % 6 === 5 ? 1 : -1, d = (1 - u) ** 1.4 * (side < 0 ? L * .92 : 50), h = 14 + s * 150, y = Y - 46 - (h - 46) * Math.min(1, d / 170), x = ix + side * d, w = Math.round((10 + s * 26) * this.gust * (.4 + d / L)); ctx.globalAlpha = Math.min(1, u * 5) * (.3 + s * .4) * this.gust; ctx.fillStyle = i % 3 ? '#e8dcb4' : '#dcae5e'; ctx.dots(x, y, 0, 0, w, i % 4 ? 1 : 2); } ctx.globalAlpha = 1; }
    shine(ctx, () => {
      const C = this.px - cam.x, g = this.gape; if (g && this.alive) { glow(ctx, C, Y - 46, 44 + g * 20, '#ffb84a', .4 + g * .22); glow(ctx, C, Y - 54, 18, '#fff0b0', .8); } for (const s of this.spouts) if (s.k) glow(ctx, s.x - cam.x, Y - 177, 22, '#ffd76a', .8 + .2 * Math.sin(s.t * 20));
      if (this.st === 'wind' && this.stT < .95) glow(ctx, ix, Y - 50, 62, '#e0463a', .35 + .35 * Math.sin(this.stT * 18)); else if (this.gust) glow(ctx, ix, Y - 50, 70, '#e0463a', .5 * this.gust); if (this.hot) glow(ctx, C, Y - 180, 60, '#f2622a', .3 + .1 * Math.sin(this.t * 9)); if (this.st === 'vent' && this.stT < .62) for (const d of [-1, 1]) glow(ctx, C + d * 60, Y - 10, 30, '#ffb070', this.stT * 1.5);
    });
  }
}
