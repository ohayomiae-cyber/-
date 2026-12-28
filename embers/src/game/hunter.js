// 추격: 길 건너 옥상을 나란히 달리며 활을 겨누는 아폴론. 배경 층(row)의 좌표를 쓰고, 화살만 이쪽 길로 넘어온다.
import { anchor, atlas, drawChar, glow } from '../core/assets.js';
import { U, view } from '../core/view.js';
import { TILE as T } from './tuning.js';
import { ROW_K } from './dawn.js';
import { Shaft } from './shaft.js';
import { CORD, shine } from './thread.js';
import { sfx } from '../core/audio.js';

const abs = Math.abs, sign = Math.sign, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), ANG = [-56, -46, -37, -28, -20, -12, -4, 4, 13], hyp = Math.hypot;
export class Hunter {
  st = 'idle'; stT = 0; t = 0; face = 1; step = 0; cool = 1.6; on = false; side = 90; shown = 1; lift = 0; count = 0;
  /** sx: 처음 서 있는 화면 자리(도트) */
  constructor(stage, sx = 420) { this.stage = stage; this.X = null; this.x0 = sx; stage.back.hunter = this; this.shafts = []; }
  /** 화면의 sx 자리에 세운다 */
  place(sx) { this.X = this.stage.cam.x * U * ROW_K + sx; }
  set(s) { this.st = s; this.stT = 0; }
  /** 화면에서의 자리 */
  sx(cam = this.stage.cam) { return this.X - cam.x * U * ROW_K; }
  height(x = this.X) { const b = this.stage.back, h = b.roof(x); if (h !== null) return h; let l = x, r = x; while (b.roof(l) === null) l -= 4; while (b.roof(r) === null) r += 4; const k = (x - l) / (r - l), a = b.roof(l), c = b.roof(r); return a + (c - a) * k + Math.sin(k * Math.PI) * 16; }
  sy(cam = this.stage.cam) { return this.stage.back.rowTop(cam) + atlas.roof.h - this.height() - this.lift; }
  /** 활의 자리(세계 좌표) */
  hand(cam = this.stage.cam) { return [cam.x + (this.sx(cam) + this.face * 20) / U, cam.y + (this.sy(cam) - 58) / U]; }
  /** 다음 화살까지의 시간. 싸우는 동안에는 느리게 */
  get rest() { const s = this.stage, busy = s.foes.some(f => f.alive && !f.spawning && abs(f.cx - s.player.cx) < 200); return (busy ? 2.9 : 1.55) + Math.random() * .5; }
  update(dt) {
    if (this.X === null) this.place(this.x0); const s = this.stage, p = s.player, sx = this.sx(), px = (p.cx - s.cam.x) * U; this.t += dt; this.stT += dt; if (this.gone) return;
    if (this.st === 'idle' || this.st === 'run') {
      const lead = clamp(px + this.side, 84, view.w - 84), d = this.goal === undefined ? lead - sx : this.goal - this.X, far = abs(d) > (this.st === 'run' ? 10 : 46); if (far) { const v = clamp(abs(d) * 3.4, 90, 330) * sign(d); this.X += v * dt; this.face = sign(v); this.step += abs(v) * dt / 9.4; if (this.st !== 'run') this.set('run'); } else { if (this.st !== 'idle') this.set('idle'); this.face = sign(px - sx) || 1; }
      if (this.on && !s.cutscene && !p.dead) { if ((this.cool -= dt) <= 0 && s.back.roof(this.X) !== null && this.clear(sx)) { this.set('aim'); this.target = this.want(); this.fixed = false; sfx('bow', .7); s.eyes = { x: this.hand()[0], until: s.t + 1.6 }; } } return;
    }
    if (this.st === 'aim') {
      const c = 1.02, w = this.want(); this.face = sign(px - sx) || this.face; if (!this.fixed) { const k = Math.min(1, dt * 9); this.target[0] += (w[0] - this.target[0]) * k; this.target[1] += (w[1] - this.target[1]) * k; if (this.stT > c - .3) { this.fixed = true; sfx('lock'); } } if (this.stT > c) this.shoot(); return;
    }
    if (this.st === 'loose' && this.stT > .34) { this.set('idle'); this.cool = this.rest; this.side = this.count % 2 ? -150 : 130; }
  }
  /** 겨눌 자리: 떠 있으면 내려설 자리 */
  want() { const s = this.stage, p = s.player, f = p.ground ? p.foot : s.map.floor(p.cx + p.vx * .25, p.foot - 4); return [p.cx + p.vx * (p.ground ? .1 : .25), f - 24]; }
  clear(sx) { return sx > 60 && sx < view.w - 60; }
  shoot() {
    const s = this.stage, a = this.hand(), [x, y] = this.target, l = hyp(x - a[0], y - a[1]) || 1; this.set('loose'); this.count++; sfx('loose', .9); const q = new Shaft(a[0], a[1], (x - a[0]) / l, (y - a[1]) / l, { speed: 780, dmg: 12 }); s.shots.push(q); this.shafts.push(q); if (this.shafts.length > 7) { const o = this.shafts.shift(); if (o.stuck) { o.keep = 0; } }
  }
  draw(g, cam) {
    if (this.gone || this.X === null) return; const x = Math.round(this.sx(cam)), y = Math.round(this.sy(cam)), L = this.face < 0 ? 'L' : ''; let a = 'idle', f = Math.floor(this.t * 3) % 4; if (x < -120 || x > view.w + 120) return;
    if (this.st === 'run') { a = 'run'; f = Math.floor(this.step) % 8; if (this.stage.back.roof(this.X) === null) { a = 'leap'; f = 1; } }
    else if (this.st === 'aim' || this.st === 'loose') { const [hx, hy] = this.hand(cam), t = this.target, deg = Math.atan2(-(t[1] - hy), abs(t[0] - hx)) * 57.3; let i = 0; ANG.forEach((v, j) => { if (abs(v - deg) < abs(ANG[i] - deg)) i = j; }); this.ang = i; a = (this.st === 'aim' ? 'draw' : 'loose') + i; f = this.st === 'aim' ? this.stT < .16 ? 0 : this.stT < .34 ? 1 : 2 : this.stT < .12 ? 0 : 1; }
    drawChar(g, 'hunter', a + L, f, x, y, this.face); const q = this.st === 'aim' ? anchor('hunter', a + L, f, 'tip') : null; if (!q) return;
    const tx = x + q[0] * U * this.face, ty = y + q[1] * U, k = clamp(this.stT / .72, 0, 1); g.globalCompositeOperation = 'lighter'; glow(g, tx, ty, this.fixed ? 44 : 14 + k * 22, '#ffd66b', this.fixed ? 1 : .35 + k * .5); g.globalCompositeOperation = 'source-over';
  }
  /** 조준선과 표적. 이쪽 길 위에 그린다(def.fore) */
  drawAim(ctx, cam) {
    if (this.st !== 'aim' || this.gone || this.X === null) return; const a = this.hand(cam), b = this.target, k = clamp(this.stT / .72, 0, 1), d = hyp(b[0] - a[0], b[1] - a[1]), n = Math.floor(d / 7), r = this.fixed ? 3 : 15 - k * 9;
    for (let i = 3; i < n; i++) { const u = i / n; if (!this.fixed && (i + Math.floor(this.t * 20)) % 3) continue; ctx.globalAlpha = this.fixed ? .9 : .25 + k * .4; ctx.fillStyle = this.fixed ? CORD[4] : CORD[3]; ctx.dots(a[0] + (b[0] - a[0]) * u - cam.x, a[1] + (b[1] - a[1]) * u - cam.y, 0, 0, this.fixed ? 2 : 1, this.fixed ? 2 : 1); }
    ctx.globalAlpha = 1; mark(ctx, b[0] - cam.x, b[1] - cam.y, r, this.fixed, this.t);
  }
}
/** 좁아 드는 과녁. 한 점으로 모이면 방향이 굳은 것이다 */
export function mark(ctx, x, y, r, fixed, t) {
  const q = Math.round(r * U); for (const [i, j] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) for (const [c, o] of [[CORD[0], 1], [fixed ? CORD[4] : CORD[3], 0]]) { ctx.fillStyle = c; ctx.dots(x, y, i * q - (i < 0 ? o : 5 - 0 - 1 + o) + (i < 0 ? 0 : 0), j * q - 1 - o, 5 + o * 2, 2 + o * 2); ctx.dots(x, y, i * q - 1 - o, j * q - (j < 0 ? o : 4 + o), 2 + o * 2, 5 + o * 2); }
  if (fixed) shine(ctx, () => { glow(ctx, x, y, 26, '#ffd66b', .9); }); ctx.fillStyle = fixed ? CORD[4] : CORD[3]; ctx.dots(x, y, -1, -1, 3, 3);
}
