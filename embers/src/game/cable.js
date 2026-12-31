// 삭도: 싸움터 위를 가로지르는 쇠줄과 거기에 매달려 오는 짐. 가운데 발판의 높이를 쓸고 지나가므로 발판 위에 선 사람은 내려가야 한다. 아래 선로에 선 사람에게는 닿지 않는다.
import { drawProp, glow, propSize } from '../core/assets.js';
import { U, view } from '../core/view.js';
import { sfx } from '../core/audio.js';

const abs = Math.abs, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), LOW = 52, TALL = 58, HANG = 34;          // LOW: 짐 바닥의 높이, HANG: 쇠줄에서 짐의 윗면까지
export class Cable {
  /** x0 … x1 사이는 평평하고 그 바깥은 위로 올라간다. y: 바닥 */
  constructor(x0, x1, y) { this.x0 = x0; this.x1 = x1; this.y = y; this.sag = 0; this.hum = 0; }
  rise(x) { const d = x < this.x0 ? this.x0 - x : x > this.x1 ? x - this.x1 : 0; return d < 30 ? d * d / 60 * .62 : (d - 15) * .62; }
  at(x) { return this.y - LOW - TALL - HANG - this.rise(x); }
  update(dt) { this.hum = Math.max(0, this.hum - dt * 1.4); }
  /** k: 곧 짐이 들어올 쪽(dir)에서 번지는 빛 0..1 */
  draw(ctx, cam, t, k = 0, dir = 1) {
    const g = ctx.g, a = Math.max(0, Math.floor((this.x0 - 170 - cam.x) * U)), b = Math.min(view.w ?? 4000, Math.ceil((this.x1 + 170 - cam.x) * U)); for (let X = a; X < b; X += 3) { const x = cam.x + X / U, y = Math.round((this.at(x) - cam.y) * U + (this.hum ? Math.sin(x * .09 + t * 60) * 1.6 * this.hum : 0)); g.fillStyle = '#05080f'; g.fillRect(X, y - 1, 3, 4); g.fillStyle = '#56657a'; g.fillRect(X, y, 3, 2); if (X % 6 === 0) { g.fillStyle = '#93a3b6'; g.fillRect(X, y, 1, 1); } }
    if (k > 0) { const from = dir > 0 ? this.x0 - 90 : this.x1 + 90, L = (this.x1 - this.x0 + 180) * k; g.fillStyle = '#ffcf7a'; for (let i = 0; i < L; i += 4) { const x = from + dir * i; g.globalAlpha = .95 * (1 - i / Math.max(1, L)) * (.6 + .4 * Math.sin(i * .5 + k * 60)); g.fillRect(Math.round((x - cam.x) * U), Math.round((this.at(x) - cam.y) * U), 5, 2); } g.globalAlpha = 1; }
  }
}
/** 매달려 오는 짐 하나. 화차(points.js 의 Wagon)와 같은 줄에 넣어 쓴다 */
export class Load {
  alive = true; kind = 'load'; t = 0; did = false; up = false; w = 70; sw = 0;
  constructor(stage, cable, x, dir, v, dmg, end) { Object.assign(this, { s: stage, c: cable, x, dir, v, dmg, end }); }
  get tail() { return this.x - this.dir * this.w / 2; } get nose() { return this.x + this.dir * this.w / 2; }
  /** 짐의 윗면. 도르래보다 조금 뒤로 끌린다 */
  get top() { return this.c.at(this.x) + HANG; } get lag() { return -this.dir * (9 + Math.sin(this.t * 7) * 3); }
  get box() { return { x: this.x + this.lag - this.w / 2 + 3, y: this.top + 10, w: this.w - 6, h: TALL - 10 }; }
  update(dt) {
    const s = this.s, p = s.player; this.t += dt; this.x += this.dir * this.v * dt; this.c.hum = 1; if (Math.random() < dt * 60) s.fx.sparks(this.x, this.c.at(this.x) - 2, Math.random() < .6 ? '#ffb84a' : '#fff3b8', 1, 90); if (this.dmg && Math.floor(this.t * 9) !== Math.floor((this.t - dt) * 9)) sfx('chain', .5, .8);
    if (this.dmg && !this.did && !p.dead && s.overlap(this.box, p) && p.damage(this.dmg, this.dir, s)) { this.did = true; p.vx = this.dir * 330; p.vy = -120; s.shake(4); } if ((this.tail - this.end) * this.dir > 0) this.alive = false;
  }
  draw(ctx, cam) {
    const X = this.x - cam.x; if (X < -120 || X > view.ww + 120) return; const g = ctx.g, y = this.c.at(this.x), [pw, ph] = propSize('yPulley'), [w] = propSize('yLoad'), cx = this.x + this.lag, x0 = X * U, y0 = (y - cam.y) * U + 12, x1 = (cx - cam.x) * U, y1 = (this.top - cam.y) * U + 2, n = Math.max(1, Math.round(y1 - y0));
    for (let i = 0; i <= n; i += 1) { const k = i / n; for (const d of [-26, 26]) { const u = Math.round(x0 + (x1 + d - x0) * k); g.fillStyle = '#05080f'; g.fillRect(u - 1, Math.round(y0 + i), 4, 1); g.fillStyle = i % 5 < 3 ? '#93a3b6' : '#3c4a5c'; g.fillRect(u, Math.round(y0 + i), 2, 1); } } drawProp(ctx, 'yPulley', X - pw / 2, y - 6 - cam.y); drawProp(ctx, 'yLoad', cx - w / 2 - cam.x, this.top - cam.y);
  }
  shine(ctx, cam) { glow(ctx, this.x - cam.x, this.c.at(this.x) - cam.y, 34, '#ffb84a', .8); glow(ctx, this.x + this.lag - cam.x, this.top + TALL - 4 - cam.y, 40, '#c98a3a', .45); }
}
/** 짐이 들어올 쪽의 쇠줄이 먼저 떨고 불꽃이 튄다 */
export function chime(stage, cable, dir, k, dt) { const x = dir > 0 ? Math.max(stage.cam.x + 6, cable.x0 - 60) : Math.min(stage.cam.x + view.ww - 6, cable.x1 + 60); cable.hum = Math.max(cable.hum, .3 + .5 * k); if (Math.random() < dt * (24 + 80 * k)) stage.fx.sparks(x, cable.at(x), Math.random() < .5 ? '#ffb84a' : '#fff3b8', 2, 90 + 120 * k); }
