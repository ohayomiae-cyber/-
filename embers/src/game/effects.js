// 입자 · 휘두른 궤적 · 숫자 · 전류 조각
import { drawFx, text } from '../core/assets.js';
import { sfx } from '../core/audio.js';

const R = (a, b) => a + Math.random() * (b - a);

export class Effects {
  p = []; s = []; pops = []; motes = []; waves = [];
  constructor(stage) { this.stage = stage; }

  sparks(x, y, c, n = 8, v = 150) { for (let i = 0; i < n; i++) { const a = R(0, 6.28), s = R(.3, 1) * v; this.p.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 30, g: 420, l: R(.18, .42), c, z: Math.random() < .3 ? 2 : 1, tail: 1 }); } }
  /** 그림자가 스르륵 흩어진다 */
  smoke(x, y, n = 14, c = ['#191427', '#3b3358', '#6f639c']) { for (let i = 0; i < n; i++) this.p.push({ x: x + R(-7, 7), y: y + R(-22, 22), vx: R(-34, 34), vy: R(-60, -10), g: -30, l: R(.25, .7), c: c[i % c.length], z: i % 3 ? 2 : 3 }); }
  /** 끊긴 승차권 조각 */
  tickets(x, y, n = 10) { for (let i = 0; i < n; i++) this.p.push({ x, y, vx: R(-90, 90), vy: R(-170, -30), g: 240, l: R(.5, 1.2), c: i % 3 ? '#cfc9ac' : '#c4432f', z: i % 2 ? 3 : 2 }); }
  shards(x, y, n, dir) { for (let i = 0; i < n; i++) this.p.push({ x: x + R(-6, 6), y: y + R(-14, 14), vx: R(-90, 90) + dir * R(20, 150), vy: R(-240, -40), g: 760, l: R(.7, 1.5), c: ['#95a6ac', '#657682', '#414e5a', '#cfdcd8', '#e6c559'][i % 5], z: i % 3 ? 2 : 3, solid: 1 }); }
  puff(x, y) { this.p.push({ x, y, vx: R(-14, 14), vy: R(-30, -8), g: 0, l: R(.18, .36), c: '#7dae92', z: 2 }); }
  dust(x, y) { this.s.push({ k: 'dust', x, y: y - 6, t: 0, fps: 18, n: 5, f: 1 }); }
  ring(x, y) { for (let i = 0; i < 12; i++) { const a = i / 12 * 6.28; this.p.push({ x: x + Math.cos(a) * 5, y: y + Math.sin(a) * 2, vx: Math.cos(a) * 80, vy: Math.sin(a) * 22 + 30, g: 0, l: .2, c: '#b7cfa4', z: 1 }); } }
  /** 옷자락에서 떨어져 나와 떠오르는 불씨 */
  ember(x, y) { this.p.push({ x, y, vx: R(-16, 16), vy: R(-46, -14), g: -26, l: R(.35, .9), c: ['#ffce70', '#ff7e36', '#c63628'][Math.random() * 3 | 0], z: Math.random() < .3 ? 2 : 1 }); }
  /** 바닥을 따라 퍼지는 충격파 */
  wave(x, y) { this.waves.push({ x, y, t: 0 }); for (let i = 0; i < 40; i++) this.ember(x + R(-20, 20), y + R(-20, 30)); }
  spark(x, y) { this.s.push({ k: 'spark', x, y, t: 0, fps: 24, n: 4, f: 1 }); }
  /** 불씨가 터진다 */
  burst(x, y) { this.s.push({ k: 'burst', x, y: y - 7, t: 0, fps: 17, n: 5, f: 1 }); for (let i = 0; i < 12; i++) this.ember(x + R(-12, 12), y + R(-12, 8)); }
  slash(k, who) { this.s.push({ k, who, f: who.face, t: 0, fps: 26, n: 5, x: 0, y: 0 }); }
  pop(x, y, n, c = '#fff3b8') { this.pops.push({ x: x + R(-5, 5), y, n, c, t: 0 }); }
  /** 쓰러진 것에서 흘러나와 체력을 조금 채워 주는 전류 */
  charge(x, y, n) { for (let i = 0; i < n; i++) this.motes.push({ x, y, vx: R(-110, 110), vy: R(-220, -60), t: R(-.25, 0) }); }

  update(dt) {
    const map = this.stage.map, pl = this.stage.player;
    for (const p of this.p) { p.l -= dt; p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; if (p.solid && p.vy > 0 && map.solidPx(p.x, p.y)) { p.y = Math.floor(p.y / 16) * 16 - .5; p.vy *= -.35; p.vx *= .6; if (Math.abs(p.vy) < 24) { p.vy = 0; p.g = 0; p.vx = 0; } } }
    this.p = this.p.filter(p => p.l > 0); if (this.p.length > 400) this.p.splice(0, this.p.length - 400);
    for (const s of this.s) s.t += dt; this.s = this.s.filter(s => s.t * s.fps < s.n);
    for (const s of this.pops) s.t += dt; this.pops = this.pops.filter(s => s.t < .7);
    for (const w of this.waves) w.t += dt; this.waves = this.waves.filter(w => w.t < .42);
    for (const m of this.motes) {
      m.t += dt; if (m.t < .45) { m.vy += 620 * dt; m.x += m.vx * dt; m.y += m.vy * dt; if (m.vy > 0 && map.solidPx(m.x, m.y + 2)) { m.vy *= -.5; m.vx *= .7; } continue; }
      const dx = pl.cx - m.x, dy = pl.cy - m.y, d = Math.hypot(dx, dy) || 1, s = 120 + (m.t - .45) * 900; m.x += dx / d * s * dt; m.y += dy / d * s * dt; if (d < 9 && !pl.dead) { m.dead = 1; pl.hp = Math.min(pl.max, pl.hp + this.stage.level.heal * this.stage.gear.mend); sfx('charge1'); }
    }
    this.motes = this.motes.filter(m => !m.dead);
  }

  draw(ctx, cam) {
    for (const w of this.waves) for (const [lag, z, c] of [[.07, 2, '#c63628'], [.03, 3, '#ff7e36'], [0, 2, '#ffe9b0']]) { const k = (w.t - lag) / .35; if (k <= 0 || k >= 1) continue; const r = 14 + (1 - (1 - k) ** 2) * 150, h = Math.max(1, Math.round(z * (1.4 - k))); ctx.fillStyle = c; for (let i = 0, n = Math.round(r * 5); i < n; i++) { const a = i / n * 6.283; ctx.dots(w.x + Math.cos(a) * r - cam.x, w.y + Math.sin(a) * r * .8 - cam.y, 0, 0, h, h); } }
    for (const s of this.s) {
      const f = Math.floor(s.t * s.fps);
      if (s.who) { s.x = s.who.cx + s.f * (6 + (this.stage.gear.reach - 1) * 66); s.y = s.who.foot - 30; } drawFx(ctx, s.k, f, s.x - cam.x, s.y - cam.y, s.f);
    }
    for (const p of this.p) { ctx.fillStyle = p.c; const x = p.x - cam.x, y = p.y - cam.y, z = p.z + (p.z > 1); ctx.dots(x, y, 0, 0, z, z); if (p.tail) ctx.dots(x - p.vx * .012, y - p.vy * .012, 0, 0, 1, 1); }
    for (const m of this.motes) drawFx(ctx, 'mote', Math.floor((m.t + 1) * 10) % 4, m.x - cam.x, m.y - cam.y);
  }
  drawPops(ctx, cam) { for (const s of this.pops) text(ctx, s.n, s.x - cam.x, s.y - cam.y - 10 - Math.min(1, s.t * 5) * 9, { font: 'Galmuri9', color: s.c, align: 'center', alpha: s.t > .5 ? 1 - (s.t - .5) / .2 : 1 }); }
}
