// 아스클레피오스의 강한 공격: 거대한 금빛 뱀이 침대 뒤 바닥을 꿰뚫고 한가운데를 지나 천장 너머로 솟구친다
import { ASCLEPIUS as A, TILE as T } from './tuning.js';
import { GOLD } from './hospital.js';
import { atlas, drawChar, drawProp, glow, img, propSize, wash } from '../core/assets.js';
import { U } from '../core/view.js';
import { sfx } from '../core/audio.js';

const abs = Math.abs, sign = Math.sign, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), R = (a, b) => a + Math.random() * (b - a), ease = k => k * k * (3 - 2 * k);
const LEN = 144, COILS = 5, WIDE = 50, CAUGHT = 830, PULSE = [.06, .42, .7, .9];          // LEN: 비늘 무늬 한 토막(도트), COILS: 몸통이 몇 토막인가, WIDE: 몸통의 반 너비(세계), CAUGHT: 천장에 걸려 멈출 때까지 솟은 길이(도트), PULSE: 바닥이 울리는 때(예고의 비율)
/** 천장에서 떨어지는 조각. 떨어질 자리에 먼저 부스러기가 쏟아진다 */
class Rubble {
  w = 14; h = 12; alive = true; t = 0; vy = 30;
  constructor(x, top, y, wait) { this.px = x; this.py = this.top = top; this.floor = y; this.wait = wait; this.k = Math.random() * 3 | 0; }
  get x() { return this.px - 7; } get y() { return this.py - 12; } get cx() { return this.px; } get cy() { return this.py - 6; }
  crumble(stage) { this.alive = false; sfx('thud', .5, 1.3); stage.fx.dust(this.px, this.floor); for (let i = 0; i < 10; i++) stage.fx.p.push({ x: this.px + R(-6, 6), y: this.py - R(0, 8), vx: R(-90, 90), vy: R(-150, -20), g: 640, l: R(.3, .7), c: ['#97a7a0', '#5a6a6c', '#36434a', '#cdd8cc'][i % 4], z: 1 + i % 3, solid: 1 }); }
  parry(stage) { this.crumble(stage); sfx('crack', .6); return true; }
  update(dt, stage) {
    this.t += dt; const p = stage.player; if (this.t < this.wait) { if (Math.random() < dt * 46) stage.fx.p.push({ x: this.px + R(-7, 7), y: this.top + 2, vx: R(-6, 6), vy: R(40, 130), g: 520, l: R(.5, .9), c: Math.random() < .5 ? '#97a7a0' : '#5a6a6c', z: Math.random() < .3 ? 2 : 1, solid: 1 }); return; }
    this.vy = Math.min(560, this.vy + 980 * dt); this.py += this.vy * dt; if (!p.dead && stage.overlap({ x: this.x + 1, y: this.y, w: 12, h: 12 }, p) && p.damage(A.rubble, sign(p.cx - this.px) || 1, stage)) { this.crumble(stage); return; } if (this.py >= this.floor) { this.py = this.floor; this.crumble(stage); }
  }
  draw(ctx, cam) {
    if (this.t < this.wait) { const k = this.t / this.wait, y = this.floor - cam.y; ctx.globalAlpha = .35 + k * .45; ctx.fillStyle = '#0b1215'; for (let i = 0; i < 3; i++) ctx.dots(this.px - cam.x, y, -Math.round((13 - i * 3) * (1.5 - k * .5)), i, Math.round((26 - i * 6) * (1.5 - k * .5)), 1); ctx.globalAlpha = 1; return; }
    const [w, h] = propSize('sfStone' + this.k); drawProp(ctx, 'sfStone' + this.k, this.px - w / 2 - cam.x, this.py - h - cam.y, this.k === 1);
  }
}

export class Serpent {
  part = 'omen'; t = 0; d = 0; v = 0; beat = 0; did = false; flash = 0; seed = Math.random() * 9;          // d: 바닥 위로 솟은 길이(도트)
  /** arena: 무대, face: 입을 벌린 쪽, wait: 바닥이 갈라지는 시간, falls: 천장에서 떨어지는 조각의 수 */
  constructor(arena, face, wait, falls) { this.a = arena; this.c = (arena.x0 + arena.x1) / 2; this.y = arena.y; this.top = 4 * T; this.face = face; this.wait = wait; this.falls = falls; const f = n => atlas.chars.serpent.anims[n].f; this.head = f('head'); this.body = f('body')[0]; this.tail = f('tail')[0]; this.len = this.head[0][5] + LEN * COILS + this.tail[3]; }
  get gone() { return this.part === 'gone'; } get caught() { return this.part === 'caught'; }
  /** 천장에 걸려 있던 몸이 마저 빠져나간다 */
  go() { if (this.part === 'omen') this.part = 'gone'; else if (this.part === 'rise' || this.part === 'caught') { this.part = 'leave'; this.t = 0; this.v = Math.max(this.v, 260); sfx('sweep', .8, .8); } }
  update(dt, stage) {
    const p = stage.player, fx = stage.fx, C = this.c, Y = this.y; this.t += dt; this.flash = Math.max(0, this.flash - dt); if (this.gone) return;
    if (this.part === 'omen') {
      const k = clamp(this.t / this.wait, 0, 1); if (this.beat < PULSE.length && k >= PULSE[this.beat]) { this.beat++; sfx('thump', .7 + this.beat * .1); stage.shake(1.6 + this.beat); for (const d of [-1, 1]) fx.dust(C + d * WIDE * (.3 + this.beat * .16), Y); }
      if (Math.random() < dt * (14 + k * 60)) { const x = C + R(-1, 1) * WIDE * Math.min(1, .25 + k); fx.p.push({ x, y: Y - 1, vx: R(-8, 8), vy: R(-60, -190) * (.5 + k), g: -30, l: R(.35, .8), c: GOLD[2 + (Math.random() * 3 | 0)], z: Math.random() < .3 ? 2 : 1 }); } if (k < 1) return; this.burst(stage); return;
    }
    if (this.part === 'rise') {
      this.v = this.d < 520 ? 1240 : Math.max(210, this.v - 2600 * dt); this.d = Math.min(CAUGHT, this.d + this.v * dt); const h = this.d / U; if (!this.hole && Y - h <= this.top) { this.hole = 1; this.pierce(stage, p); }
      const box = { x: C - WIDE + 4, y: Math.max(this.top, Y - h), w: WIDE * 2 - 8, h: Math.min(h, Y - this.top) }; if (!this.did && !p.dead && stage.overlap(box, p)) { const d = sign(p.cx - C) || p.face; if (p.damage(A.surge, d, stage)) { this.did = true; p.vx = d * 330; p.vy = -300; } }
      if (Math.random() < dt * 60) { const d = Math.random() < .5 ? -1 : 1; fx.p.push({ x: C + d * R(WIDE - 6, WIDE + 6), y: Y - 2, vx: d * R(20, 130), vy: R(-240, -60), g: 640, l: R(.3, .8), c: ['#97a7a0', '#5a6a6c', '#36434a'][Math.random() * 3 | 0], z: 1 + (Math.random() * 2 | 0), solid: 1 }); } if (this.d >= CAUGHT) { this.part = 'caught'; this.t = 0; this.v = 0; stage.shake(5); sfx('clang', .5, .5); sfx('thud'); } return;
    }
    if (this.part === 'caught') { if (Math.random() < dt * 7) fx.dust(C + (Math.random() < .5 ? -1 : 1) * WIDE, Y); return; }
    this.v = Math.min(1900, this.v + 3400 * dt); this.d += this.v * dt; if (this.d / U > this.len / U + (Y - this.top) + 4) { this.part = 'gone'; stage.shake(3); sfx('thud', .7, .8); }
  }
  /** 바닥이 터지고 머리가 솟는다 */
  burst(stage) {
    const C = this.c, Y = this.y, fx = stage.fx; this.part = 'rise'; this.t = 0; this.d = 30; stage.flags.scar = 1; stage.freeze(.07); stage.shake(12); sfx('rupture'); sfx('crash'); fx.sparks(C, Y - 10, GOLD[3], 46, 330);
    for (let i = 0; i < 60; i++) { const d = i % 2 ? 1 : -1; fx.p.push({ x: C + d * R(4, WIDE), y: Y - R(0, 14), vx: d * R(20, 260), vy: R(-430, -110), g: 760, l: R(.5, 1.2), c: ['#cdd8cc', '#97a7a0', '#5a6a6c', '#36434a'][i % 4], z: 2 + i % 4, solid: 1 }); } for (const d of [-1, 1]) for (let i = 0; i < 4; i++) fx.dust(C + d * (WIDE - 8 + i * 13), Y);
  }
  /** 천장을 꿰뚫는다. 떨어져 나온 조각이 무대 곳곳에 쏟아진다 */
  pierce(stage, p) {
    stage.shake(9); sfx('crash', .8); const C = this.c, X = [clamp(p.cx, this.a.x0 + 16, this.a.x1 - 16)]; for (let i = 0; i < 40; i++) stage.fx.p.push({ x: C + R(-WIDE, WIDE), y: this.top + 3, vx: R(-120, 120), vy: R(10, 160), g: 620, l: R(.6, 1.3), c: ['#97a7a0', '#5a6a6c', '#36434a'][i % 3], z: 1 + i % 4, solid: 1 });
    for (let n = 0; X.length < this.falls && n < 60; n++) { const x = R(this.a.x0 + 20, this.a.x1 - 20); if (abs(x - C) > WIDE + 8 && X.every(q => abs(q - x) > 58)) X.push(x); } X.forEach((x, i) => stage.shots.push(new Rubble(x, this.top + 14, this.y, .62 + i * .2)));
  }

  /** 바닥에서 h 도트 위의 몸이 옆으로 밀린 정도. 지나는 길은 그대로 있고 몸이 그 길을 타고 오른다 */
  sway(h) { return Math.round((Math.sin(h / 312 * 6.283 + this.seed) - Math.sin(this.seed) * Math.max(0, 1 - h / 60)) * 9 + (this.caught ? Math.sin(h * .045 + this.t * 46) * 1.4 : 0)); }
  /** 침대와 사람보다 뒤에 놓이는 것: 바닥에서 솟는 빛, 뱀, 들려 올라온 바닥 조각 */
  paint(ctx, cam) {                                                    // 입은 주인공의 머리 위로 올라간 다음에 벌어진다
    if (this.gone) return; const x = this.c - cam.x, y = this.y - cam.y; if (this.part === 'omen') { this.beams(ctx, x, y); return; }
    const g = ctx.g, X = Math.round(x * U), Y = Math.round(y * U), H = Math.round((this.y - this.top) * U), hd = this.head[this.d < 230 ? 0 : this.d < 300 ? 1 : 2], HL = hd[5], shot = Math.floor(this.d); g.save(); g.translate(X, 0); g.scale(this.face, 1);
    const at = q => q < HL ? [hd, q, HL] : q < HL + LEN * COILS ? [this.body, (q - HL) % LEN, LEN] : q < this.len ? [this.tail, q - HL - LEN * COILS, this.tail[3]] : null;
    const rows = im => { for (let h = Math.min(H, shot); h > 0;) { const a = at(shot - h); if (!a) { h--; continue; } const [f, r, n] = a, o = this.sway(h); let k = 1; while (k < h && r + k < n && this.sway(h - k) === o) k++; g.drawImage(im, f[0], f[1] + r, f[2], k, o - f[4], Y - h, f[2], k); h -= k; } };
    rows(img.serpent); if (this.flash > 0) { g.globalAlpha = .45; rows(wash('serpent', '#ffffff', 1)); g.globalAlpha = 1; } g.restore(); drawChar(ctx, 'serpent', 'rim', 0, x, y, 1);
    ctx.globalCompositeOperation = 'lighter'; glow(ctx, x, y - 2, 84, '#c8862a', this.part === 'rise' ? .9 : .45); if (this.part === 'rise' && this.t < .16) glow(ctx, x, y - 20, 170, '#ffe6a0', 1 - this.t / .16); ctx.globalCompositeOperation = 'source-over';
  }
  /** 솟구칠 자리: 바닥 틈에서 새어 나온 빛기둥이 몸통의 너비만큼 넓어진다 */
  beams(ctx, x, y) {
    const k = clamp(this.t / this.wait, 0, 1), w = WIDE * ease(Math.min(1, k * 1.25)), H = this.y - this.top, p = .5 + .5 * Math.sin(this.t * (10 + k * 22)); ctx.globalCompositeOperation = 'lighter';
    for (let i = -4; i <= 4; i++) { const X = i / 4 * w, n = Math.round((3 + (i * i * 7 + 3) % 5 * 1.6) * (1 + k)), h = H * Math.min(1, k * (1.05 + (i * 5 + 21) % 4 * .12)); ctx.globalAlpha = (.05 + k * .13) * (.7 + .3 * Math.sin(this.t * 13 + i * 2)); ctx.fillStyle = '#e0a040'; ctx.fillRect(x + X - n / U / 2, y - h, n / U, h); }
    ctx.globalAlpha = .1 + k * .16 + p * k * .1; ctx.fillStyle = '#f9db7e'; for (const d of [-1, 1]) ctx.fillRect(x + d * w - .7, y - H * Math.min(1, k * 1.3), 1.4, H * Math.min(1, k * 1.3)); ctx.globalAlpha = 1; glow(ctx, x, y - 4, 40 + w, '#c8862a', .35 + k * .55 + p * .1); ctx.globalCompositeOperation = 'source-over';
  }
  /** 침대 앞에 놓이는 것: 바닥에 번지는 금 */
  draw(ctx, cam) {
    if (this.gone || this.part === 'leave') return; const k = this.part === 'omen' ? clamp(this.t / this.wait, 0, 1) : Math.max(0, 1 - this.t * 2.2), x = this.c - cam.x, y = this.y - cam.y; if (k <= .02) return; const w = this.part === 'omen' ? k : 1;
    for (let i = 0; i < 15; i++) {                                     // 가운데에서 가지를 치며 바깥으로 뻗는다
      const u = (i - 7) / 7, r = abs(u); if (r > w * 1.08) continue; const g = clamp((w * 1.08 - r) * 3, 0, 1), X = u * WIDE + (i * 37 % 7 - 3) * .5, n = Math.round((5 + i * 29 % 8) * g), L = Math.round(6 + g * 9); ctx.fillStyle = '#12181d'; ctx.dots(x + X, y, -(L >> 1) - 1, 0, L + 2, 3); ctx.dots(x + X, y, i % 3 - 1, 2, 3, n + 1); ctx.fillStyle = k > .75 && Math.floor(this.t * 22) % 2 ? GOLD[4] : GOLD[3]; ctx.dots(x + X, y, -(L >> 1), 1, L, 1); ctx.dots(x + X, y, i % 3, 2, 1, n);
    }
    ctx.globalCompositeOperation = 'lighter'; for (let i = -2; i <= 2; i++) if (abs(i) / 2 <= w) glow(ctx, x + i / 2 * WIDE, y + 1, 26, '#e0a040', k * .6); ctx.globalCompositeOperation = 'source-over';
  }
}
/** 뱀이 뚫고 지나간 자리에 남은 바닥 조각 */
export const drawScar = (ctx, cam, x, y) => drawChar(ctx, 'serpent', 'rim', 1, x - cam.x, y - cam.y, 1);
