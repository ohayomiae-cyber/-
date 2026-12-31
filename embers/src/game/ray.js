// 멈춘 눈이 쏘는 빛줄기. 눈이 멈춘 방향은 다시 바뀌지 않는다: 붉은 가는 선이 먼저 그어지고(aim), 그 선을 따라 굵은 빛이 지나간다(fire). 화물 더미와 벽에 막힌다.
import { glow } from '../core/assets.js';
import { U, view } from '../core/view.js';
import { sfx } from '../core/audio.js';

const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), R = (a, b) => a + Math.random() * (b - a), FAR = 760;
/** 도트로 찍은 굵은 선. 긴 쪽을 따라 한 칸씩 간다. gap: 점선의 사이 */
function streak(g, x0, y0, x1, y1, w, c, gap = 0) {
  const dx = x1 - x0, dy = y1 - y0, flat = Math.abs(dx) >= Math.abs(dy), n = Math.max(1, Math.round(flat ? Math.abs(dx) : Math.abs(dy))), h = w >> 1; g.fillStyle = c; let from = 0, at = null;
  for (let i = 0; i <= n + 1; i++) { const q = i > n ? NaN : Math.round((flat ? y0 + dy * i / n : x0 + dx * i / n)), off = gap && i % (gap * 2) >= gap; if (at !== null && (q !== at || off)) { const a = Math.round(flat ? x0 : y0), s = Math.sign(flat ? dx : dy) || 1, u = a + s * from, L = i - from; if (flat) g.fillRect(s > 0 ? u : u - L + 1, at - h, L, w); else g.fillRect(at - h, s > 0 ? u : u - L + 1, w, L); at = null; } if (at === null && !off && i <= n) { at = q; from = i; } }
}
/** 선분이 상자를 지나는가(상자를 r 만큼 넓혀서) */
function cuts(x0, y0, x1, y1, b, r) { let a = 0, z = 1; for (const [p, d, lo, hi] of [[x0, x1 - x0, b.x - r, b.x + b.w + r], [y0, y1 - y0, b.y - r, b.y + b.h + r]]) { if (Math.abs(d) < 1e-6) { if (p < lo || p > hi) return false; continue; } let u = (lo - p) / d, v = (hi - p) / d; if (u > v) [u, v] = [v, u]; a = Math.max(a, u); z = Math.min(z, v); if (a > z) return false; } return true; }

export class Ray {
  alive = true; t = 0; did = false; fired = false; x = -9e5; y = -9e5; w = 0; h = 0;
  /** (x0, y0) 의 눈이 (x1, y1) 을 보고 멈췄다. on: 눈이 아직 떠 있는가(감기면 빛이 나가지 않는다), group: 함께 쏘는 빛줄기끼리는 한 번만 다친다 */
  constructor(stage, x0, y0, x1, y1, { aim = .5, fire = .16, dmg = 10, r = 5, on = null, group = null, quiet = false } = {}) {
    const d = Math.hypot(x1 - x0, y1 - y0) || 1; Object.assign(this, { s: stage, x0, y0, dx: (x1 - x0) / d, dy: (y1 - y0) / d, aim, fire, dmg, r, on, group: group || this, quiet }); const q = stage.map.ray(x0, y0, this.dx, this.dy, FAR); this.len = q ? q.d : FAR; this.wall = !!q;
  }
  get cx() { return this.s.cam.x + view.ww / 2; } get cy() { return this.y0; }
  get end() { return [this.x0 + this.dx * this.len, this.y0 + this.dy * this.len]; }
  parry() { return false; }
  update(dt) {
    const s = this.s, p = s.player; this.t += dt; if (!this.fired && this.on && !this.on()) { this.alive = false; return; } if (this.t < this.aim) return;
    if (!this.fired) { this.fired = true; if (!this.quiet) { sfx('ray'); s.shake(1.6); } if (this.wall) { const [x, y] = this.end; s.fx.sparks(x, y - 2, '#ff8a4a', 12, 170); s.fx.sparks(x, y - 2, '#fff0b0', 6, 120); } }
    if (this.t < this.aim + this.fire && this.dmg && !this.group.did && !p.dead && cuts(this.x0, this.y0, ...this.end, p, this.r) && p.damage(this.dmg, Math.sign(this.dx) || 1, s)) this.group.did = true;
    if (this.t > this.aim + this.fire + .14) this.alive = false;
  }
  draw(ctx, cam) {
    const g = ctx.g, P = (x, y) => [(x - cam.x) * U, (y - cam.y) * U], a = P(this.x0 + this.dx * 7, this.y0 + this.dy * 7), b = P(...this.end), t = this.t;
    if (!this.fired) { const k = clamp(t / this.aim), last = this.aim - t < .13; g.globalAlpha = last ? 1 : .6 + .4 * k; streak(g, ...a, ...b, 2, last ? '#ffd9a0' : '#ff5a3a', last ? 0 : 5); g.globalAlpha = 1; return; }
    const k = clamp((t - this.aim) / this.fire), f = clamp((t - this.aim - this.fire) / .14), w = Math.max(1, Math.round(this.r * 2 * U * (k < .3 ? .6 + k * 1.4 : 1) * (1 - f))); g.globalAlpha = 1 - f * .5; streak(g, ...a, ...b, w, '#a5231c'); if (w > 4) streak(g, ...a, ...b, w - 4, '#ff6a3a'); if (w > 8) streak(g, ...a, ...b, w - 8, '#fff3c4'); g.globalAlpha = 1;
    ctx.globalCompositeOperation = 'lighter'; if (!this.quiet) glow(ctx, this.x0 - cam.x, this.y0 - cam.y, 40, '#ff6a3a', 1 - f); if (this.wall) { const [x, y] = this.end; glow(ctx, x - cam.x, y - cam.y, 34, '#ff8a4a', 1 - f); } for (let i = 60; i < this.len; i += 90) glow(ctx, this.x0 + this.dx * i - cam.x, this.y0 + this.dy * i - cam.y, 30, '#c5341f', .5 * (1 - f)); ctx.globalCompositeOperation = 'source-over';
  }
}
