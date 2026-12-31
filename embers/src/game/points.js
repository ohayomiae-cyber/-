// 분기기와 화차. 레버를 당기면 선로의 쇠끝이 움직여 비탈 레일에 붙고, 앞바퀴가 분기점에 닿을 때 어느 쪽으로 붙어 있느냐로 화차의 길이 갈린다.
import { drawProp, glow, propSize, atlas, img } from '../core/assets.js';
import { U, view } from '../core/view.js';
import { sfx } from '../core/audio.js';

const abs = Math.abs, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), R = (a, b) => a + Math.random() * (b - a);
const BLADE = 30, LIP = 7;                                                    // 쇠끝의 길이, 비탈 레일이 시작되는 높이
/** 굵은 선분을 도트로 */
function bar(g, x0, y0, x1, y1, w, c) { const n = Math.max(1, Math.round(Math.max(abs(x1 - x0), abs(y1 - y0)))); g.fillStyle = c; for (let i = 0; i <= n; i++) g.fillRect(Math.round(x0 + (x1 - x0) * i / n), Math.round(y0 + (y1 - y0) * i / n), 1, w); }

/** 분기점. (x, y): 쇠끝이 비탈에 붙는 자리의 아래, (x1, y1): 비탈이 끝나는 자리, k: 0 아래 선로로 · 1 비탈로 */
export class Points {
  k = 0; to = 0; hot = 0; flat = false;                                      // flat: 비탈 다음에 평평한 선로가 이어지는가
  constructor(stage, x, y, x1, y1, to = 0) { Object.assign(this, { s: stage, x, y, x1, y1, to, k: to }); }
  /** 레버를 당겼다 */
  turn(to = 1 - this.to) { if (to === this.to) return; this.to = to; this.hot = 1; sfx('lever', .8); }
  update(dt) { const was = this.k; this.k += clamp(this.to - this.k, -dt * 7, dt * 7); this.hot = Math.max(0, this.hot - dt * 1.1); if (was !== this.k && this.k === this.to) { sfx('points'); this.s.shake(2.4); const [x, y] = this.tip; this.s.fx.sparks(x, y, '#ffd9a0', 16, 180); this.s.fx.sparks(x, y, '#ffffff', 6, 120); } }
  get tip() { return [this.x, this.y - 2 - LIP * this.k]; }
  /** 레일의 높이. up: 비탈을 타고 있는가 */
  rail(x, up) { if (!up || x < this.x - BLADE) return this.y; if (x < this.x) return this.y - LIP * (x - this.x + BLADE) / BLADE; return this.y - LIP - (this.y - LIP - this.y1) * clamp((x - this.x) / (this.x1 - this.x), 0, this.flat ? 1 : 1.4); }
  /** 비탈과 받침(발판보다 뒤에) */
  drawBack(ctx, cam) {
    const g = ctx.g, P = (x, y) => [(x - cam.x) * U, (y - cam.y) * U], [ax, ay] = P(this.x, this.y - LIP), [bx, by] = P(this.x1, this.y1), [, fy] = P(0, this.y), n = Math.max(2, Math.round((this.x1 - this.x) / 34));
    for (let i = 1; i <= n; i++) { const k = i / n, x = Math.round(ax + (bx - ax) * k), y = Math.round(ay + (by - ay) * k) + 6, h = Math.round(fy) - y; if (h < 3) continue; g.fillStyle = '#0a0d16'; g.fillRect(x - 5, y, 10, h); g.fillStyle = '#28303f'; g.fillRect(x - 4, y, 8, h); g.fillStyle = '#4a566a'; g.fillRect(x - 4, y, 2, h); if (i < n && h > 18) { const x2 = ax + (bx - ax) * (k + 1 / n), y2 = ay + (by - ay) * (k + 1 / n) + 8; bar(g, x + 4, fy - 6, x2 - 4, y2 + 4, 4, '#0a0d16'); bar(g, x + 4, fy - 5, x2 - 4, y2 + 5, 2, '#2f3a4c'); } }
    for (let i = 0; i <= (bx - ax) / 11; i++) { const x = ax + i * 11 + 4, y = ay + (by - ay) * (x - ax) / (bx - ax); if (x > bx) break; g.fillStyle = '#0a0a12'; g.fillRect(Math.round(x) - 4, Math.round(y) + 1, 8, 8); g.fillStyle = '#5e3228'; g.fillRect(Math.round(x) - 3, Math.round(y) + 3, 6, 5); g.fillStyle = '#8a4d30'; g.fillRect(Math.round(x) - 3, Math.round(y) + 3, 6, 1); }
    bar(g, ax, ay - 1, bx, by - 1, 6, '#0a0a12'); bar(g, ax, ay, bx, by, 3, '#74829a'); bar(g, ax, ay, bx, by, 1, '#dbe2dd');
  }
  /** 움직이는 쇠끝(선로 위에) */
  draw(ctx, cam) {
    const g = ctx.g, x1 = (this.x - cam.x) * U, x0 = x1 - BLADE * U, y0 = (this.y - cam.y) * U, y1 = y0 - LIP * U * this.k, H = this.hot > .5 && Math.floor(this.s.t * 16) % 2; bar(g, x0, y0 - 2, x1, y1 - 2, 6, '#0a0a12'); bar(g, x0, y0 - 1, x1, y1 - 1, 4, H ? '#ffb84a' : '#a3b0bd'); bar(g, x0, y0 - 1, x1, y1 - 1, 1, '#ffffff'); g.fillStyle = '#0a0a12'; g.fillRect(Math.round(x1) - 5, Math.round(y1) - 4, 9, 10); g.fillStyle = this.k > .9 ? '#ffb84a' : '#c9a23a'; g.fillRect(Math.round(x1) - 4, Math.round(y1) - 3, 7, 8); g.fillStyle = '#fff0b0'; g.fillRect(Math.round(x1) - 4, Math.round(y1) - 3, 7, 1);
    if (this.k < .5) { const [bx, by] = [x1 + 2, y0 - LIP * U]; g.fillStyle = '#0a0a12'; g.fillRect(Math.round(bx) - 1, Math.round(by) - 2, 5, 9); g.fillStyle = '#d8573c'; g.fillRect(Math.round(bx), Math.round(by) - 1, 3, 7); }
  }
  shine(ctx, cam) { if (this.hot > 0) { const [x, y] = this.tip; glow(ctx, x - cam.x, y - cam.y, 60, '#ffb84a', this.hot); } }
}

const KIND = { wagon: { n: 'yWagon', left: 'yWagonL', slope: 'yWagonS', len: 124, h: 44, base: 40, wheel: 35 }, big: { n: 'yBig', slope: 'yBigS', len: 174, h: 60, base: 58, wheel: 53 } }, DEG = [8, 16, 24, 30];
/** 선로를 달리는 화차. x: 한가운데, dir: 가는 쪽, up: 비탈로 들어섰는가 */
export class Wagon {
  alive = true; t = 0; roll = 0; up = false; past = false; did = false; stop = false; dmg = 0;
  constructor(stage, kind, x, y, dir, v, o = {}) { this.s = stage; this.kind = kind; this.k = KIND[kind]; this.x = x; this.y = y; this.dir = dir; this.v = v; Object.assign(this, o); }
  get front() { return this.x + this.dir * this.k.wheel; } get tail() { return this.x - this.dir * this.k.len / 2; } get nose() { return this.x + this.dir * this.k.len / 2; }
  /** 두 바퀴가 얹힌 높이와 기울기(도) */
  seat() { const p = this.pts, a = this.x - this.k.wheel, b = this.x + this.k.wheel, ya = p ? p.rail(a, this.up) : this.y, yb = p ? p.rail(b, this.up) : this.y; return [(ya + yb) / 2, Math.atan2(ya - yb, b - a) * 180 / Math.PI]; }
  get box() { return { x: this.x - this.k.len / 2 + 4, y: this.y - this.k.h, w: this.k.len - 8, h: this.k.h }; }
  update(dt) {
    const s = this.s, p = s.player; this.t += dt; if (this.stop) return; if (this.acc) this.v = Math.min(this.max, this.v + this.acc * dt); const d = this.v * dt; this.x += this.dir * d; this.roll += d; const P = this.pts; if (P && !this.past && (this.front - P.x) * this.dir >= 0) { this.past = true; this.up = this.dir > 0 && P.to === 1; }
    if (this.v > 60 && Math.random() < dt * 70) { const x = this.x + (Math.random() < .5 ? -1 : 1) * this.k.wheel, y = P ? P.rail(x, this.up) : this.y; s.fx.sparks(x, y - 2, Math.random() < .6 ? '#ffb84a' : '#fff3b8', 1, 110); } if (this.dmg && !this.up && Math.floor(this.roll / 78) !== Math.floor((this.roll - d) / 78)) { sfx('clack', .5, .7); s.shake(1.2); }
    if (this.dmg && !this.up && !this.did && !p.dead && s.overlap(this.box, p) && p.damage(this.dmg, this.dir, s)) { this.did = true; p.vx = this.dir * 330; p.vy = -240; s.shake(4); }
    if (this.end !== undefined && (this.tail - this.end) * this.dir > 0) this.alive = false;
  }
  draw(ctx, cam) {
    const [y, deg] = this.seat(), k = this.k, a = abs(deg), i = a < 4 ? -1 : DEG.reduce((b, d, j) => abs(d - a) < abs(DEG[b] - a) ? j : b, 0), L = this.dir < 0 && !this.keep, n = i < 0 ? (L && k.left || k.n) + Math.floor(this.roll / 14) % 2 : k.slope + i, [w, h] = propSize(n), X = this.x - cam.x, Y = y - cam.y; if (X < -160 || X > view.ww + 160) return;
    if (i < 0) drawProp(ctx, n, X - w / 2, Y - h + .7, L && !k.left); else { const t = DEG[i] * Math.PI / 180, H = propSize(k.n + 0)[1] / 2; drawProp(ctx, n, X - Math.sin(t) * H - w / 2, Y - Math.cos(t) * H - h / 2, deg < 0); }
  }
  /** 앞을 비추는 등 */
  shine(ctx, cam) { if (this.up || !this.v) return; const x = this.nose - cam.x, y = this.y - this.k.h * .5 - cam.y; glow(ctx, x, y, 46, '#ffcf7a', .9); glow(ctx, x + this.dir * 40, y + 8, 60, '#c98a3a', .5); }
}
/** 화차가 들어올 쪽의 선로가 먼저 떨고 불꽃이 튄다. k: 0..1 */
export function herald(stage, x, y, dir, k, dt) { if (Math.random() < dt * (24 + 80 * k)) stage.fx.sparks(x + R(-4, 14) * dir, y - 3, Math.random() < .5 ? '#ffb84a' : '#fff3b8', 2, 90 + 130 * k); if (Math.random() < dt * 12) stage.shake(.6 + k); }
/** 선로를 따라 달려가는 빛. 화차가 들어오는 쪽에서부터 번진다 */
export function railglint(ctx, cam, x0, x1, y, k, dir) { const g = ctx.g, a = (dir > 0 ? x0 : x1) - cam.x, L = (x1 - x0) * k, Y = Math.round((y - cam.y) * U); g.fillStyle = '#ffcf7a'; for (let i = 0; i < L; i += 4) { g.globalAlpha = .9 * (1 - i / Math.max(1, L)) * (.6 + .4 * Math.sin(i * .5 + k * 60)); g.fillRect(Math.round((a + dir * i) * U), Y, 5, 2); } g.globalAlpha = 1; }
