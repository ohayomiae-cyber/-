// 입자 · 베기 궤적 · 숫자 · 이코르 조각
import { drawFx, text } from '../core/assets.js';
import { sfx } from '../core/audio.js';

const R = (a, b) => a + Math.random() * (b - a);

export class Effects {
  p = []; s = []; pops = []; motes = [];
  constructor(stage) { this.stage = stage; }

  sparks(x, y, c, n = 8, v = 150) { for (let i = 0; i < n; i++) { const a = R(0, 6.28), s = R(.3, 1) * v; this.p.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 30, g: 420, l: R(.18, .42), c, z: Math.random() < .3 ? 2 : 1, tail: 1 }); } }
  shards(x, y, n, dir) { for (let i = 0; i < n; i++) this.p.push({ x: x + R(-6, 6), y: y + R(-14, 14), vx: R(-90, 90) + dir * R(20, 150), vy: R(-240, -40), g: 760, l: R(.7, 1.5), c: ['#e4e7df', '#bcc4c8', '#8a94a3', '#545d70', '#f7d264'][i % 5], z: i % 3 ? 2 : 3, solid: 1 }); }
  puff(x, y) { this.p.push({ x, y, vx: R(-14, 14), vy: R(-30, -8), g: 0, l: R(.18, .36), c: '#7dae92', z: 2 }); }
  ember(x, y) { this.p.push({ x: x + R(-3, 3), y, vx: R(-10, 10), vy: R(-52, -22), g: -20, l: R(.4, 1), c: Math.random() < .5 ? '#ffa14a' : '#f2622a', z: 1 }); }
  dust(x, y) { this.s.push({ k: 'dust', x, y: y - 6, t: 0, fps: 18, n: 5, f: 1 }); }
  ring(x, y) { for (let i = 0; i < 12; i++) { const a = i / 12 * 6.28; this.p.push({ x: x + Math.cos(a) * 5, y: y + Math.sin(a) * 2, vx: Math.cos(a) * 80, vy: Math.sin(a) * 22 + 30, g: 0, l: .2, c: '#b7cfa4', z: 1 }); } }
  spark(x, y) { this.s.push({ k: 'spark', x, y, t: 0, fps: 24, n: 4, f: 1 }); }
  slash(k, who) { this.s.push({ k, who, f: who.face, t: 0, fps: 26, n: 5, x: 0, y: 0 }); }
  pop(x, y, n, c = '#fff3b8') { this.pops.push({ x: x + R(-5, 5), y, n, c, t: 0 }); }
  ichor(x, y, n) { for (let i = 0; i < n; i++) this.motes.push({ x, y, vx: R(-110, 110), vy: R(-220, -60), t: R(-.25, 0) }); }
  /** 하늘에서 떨어지는 금빛 기둥 */
  pillar(x, y) { this.s.push({ k: '_pillar', x, y, t: 0, fps: 20, n: 8, f: 1 }); }

  update(dt) {
    const map = this.stage.map, pl = this.stage.player;
    for (const p of this.p) { p.l -= dt; p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; if (p.solid && p.vy > 0 && map.solidPx(p.x, p.y)) { p.y = Math.floor(p.y / 16) * 16 - .5; p.vy *= -.35; p.vx *= .6; if (Math.abs(p.vy) < 24) { p.vy = 0; p.g = 0; p.vx = 0; } } }
    this.p = this.p.filter(p => p.l > 0); if (this.p.length > 400) this.p.splice(0, this.p.length - 400);
    for (const s of this.s) s.t += dt; this.s = this.s.filter(s => s.t * s.fps < s.n);
    for (const s of this.pops) s.t += dt; this.pops = this.pops.filter(s => s.t < .7);
    for (const m of this.motes) {
      m.t += dt; if (m.t < .45) { m.vy += 620 * dt; m.x += m.vx * dt; m.y += m.vy * dt; if (m.vy > 0 && map.solidPx(m.x, m.y + 2)) { m.vy *= -.5; m.vx *= .7; } continue; }
      const dx = pl.cx - m.x, dy = pl.cy - m.y, d = Math.hypot(dx, dy) || 1, s = 120 + (m.t - .45) * 900; m.x += dx / d * s * dt; m.y += dy / d * s * dt; if (d < 9 && !pl.dead) { m.dead = 1; this.stage.ichor++; sfx('ichor'); }
    }
    this.motes = this.motes.filter(m => !m.dead);
  }

  draw(ctx, cam) {
    for (const s of this.s) {
      const f = Math.floor(s.t * s.fps);
      if (s.k === '_pillar') { const x = Math.round(s.x - cam.x), w = [2, 10, 18, 14, 8, 4, 2, 1][f], h = s.y - cam.y; ctx.fillStyle = '#dca233'; ctx.fillRect(x - w / 2 - 1, 0, w + 2, h); ctx.fillStyle = f < 4 ? '#ffffff' : '#fff3b8'; ctx.fillRect(x - w / 2 + 1, 0, Math.max(1, w - 2), h); continue; }
      if (s.who) { s.x = s.who.cx + s.f * 5; s.y = s.who.foot - 17; } drawFx(ctx, s.k, f, s.x - cam.x, s.y - cam.y, s.f);
    }
    for (const p of this.p) { ctx.fillStyle = p.c; const x = Math.round(p.x - cam.x), y = Math.round(p.y - cam.y); ctx.fillRect(x, y, p.z, p.z); if (p.tail) { ctx.fillRect(Math.round(p.x - p.vx * .012 - cam.x), Math.round(p.y - p.vy * .012 - cam.y), 1, 1); } }
    for (const m of this.motes) drawFx(ctx, 'mote', Math.floor((m.t + 1) * 10) % 4, m.x - cam.x, m.y - cam.y);
  }
  drawPops(ctx, cam) { for (const s of this.pops) text(ctx, s.n, s.x - cam.x, s.y - cam.y - 10 - Math.min(1, s.t * 5) * 9, { font: 'Galmuri9', color: s.c, align: 'center', alpha: s.t > .5 ? 1 - (s.t - .5) / .2 : 1 }); }
}
