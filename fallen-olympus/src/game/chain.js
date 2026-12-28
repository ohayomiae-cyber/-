// 프로메테우스의 사슬: 조준 → 발사 → 매달리기(진자) / 적에게 끌려가기
import { CHAIN, TILE } from './tuning.js';
import { input } from '../core/input.js';
import { sfx } from '../core/audio.js';

const angDiff = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));

export class Chain {
  state = 'idle';            // idle | fly | hold | zip | back
  tip = { x: 0, y: 0 }; target = null; len = 0; t = 0; boosted = false; preview = null;
  constructor(player) { this.p = player; }
  get origin() { return { x: this.p.cx, y: this.p.y + 11 }; }
  get busy() { return this.state === 'hold' || this.state === 'zip'; }

  /** 지금 쏘면 걸릴 곳: {x, y, foe?, ring?} | {blocked} | null */
  find(stage) {
    const o = this.origin, map = stage.map;
    const points = [
      ...stage.rings.map(r => ({ x: r.x, y: r.y, ring: r })),
      ...stage.foes.filter(f => f.alive && !f.spawning).map(f => ({ x: f.cx, y: f.cy, foe: f })),
    ].filter(t => { const d = Math.hypot(t.x - o.x, t.y - o.y); return d < CHAIN.range && d > 14 && map.clear(o.x, o.y, t.x, t.y); });
    const wall = a => { const h = map.ray(o.x, o.y, Math.cos(a), Math.sin(a), CHAIN.range); return h && { x: h.x, y: h.y, blocked: h.tile === 'G', ny: h.ny }; };

    if (input.aimMode === 'mouse') {
      const m = { x: input.aim.x + stage.cam.x, y: input.aim.y + stage.cam.y }, a = Math.atan2(m.y - o.y, m.x - o.x);
      let best = null, bd = 1e9;
      for (const t of points) { const d = Math.hypot(t.x - m.x, t.y - m.y), q = angDiff(Math.atan2(t.y - o.y, t.x - o.x), a); if ((d < 26 || q < .13) && d < bd) { bd = d; best = t; } }
      if (best) return best;
      for (const k of [0, .07, -.07, .14, -.14]) { const h = wall(a + k); if (h) return h; }
      return null;
    }
    const d = input.dir, f = this.p.face; let want;
    if (Math.abs(d.x) < .3 && Math.abs(d.y) < .3) want = Math.atan2(-.85, f * .6); else if (Math.abs(d.y) < .3) want = Math.atan2(-.55, Math.sign(d.x)); else want = Math.atan2(d.y, d.x);
    let best = null, bs = .95;
    for (const t of points) { const s = angDiff(Math.atan2(t.y - o.y, t.x - o.x), want) - (t.ring ? .4 : .2) + Math.hypot(t.x - o.x, t.y - o.y) / CHAIN.range * .12; if (s < bs) { bs = s; best = t; } }
    for (let i = -8; i <= 8; i++) { const h = wall(want + i * .1); if (!h || (h.ny < 0 && d.y < .5)) continue; const s = Math.abs(i) * .1 + (h.blocked ? .4 : 0) + (h.ny > 0 ? 0 : .12); if (s < bs) { bs = s; best = h; } }
    return best;
  }

  fire(stage) {
    const o = this.origin, t = this.find(stage); this.target = t; this.state = 'fly'; this.t = 0; this.tip = { ...o }; sfx('chain');
    if (!t) { const m = input.aimMode === 'mouse' ? { x: input.aim.x + stage.cam.x - o.x, y: input.aim.y + stage.cam.y - o.y } : { x: this.p.face * .6, y: -.85 }, d = Math.hypot(m.x, m.y) || 1; this.end = { x: o.x + m.x / d * CHAIN.range, y: o.y + m.y / d * CHAIN.range }; } else this.end = t;
    if (this.end.x !== o.x) this.p.face = Math.sign(this.end.x - o.x);
  }
  release() { if (this.state !== 'idle') { this.state = 'back'; this.t = 0; } this.target = null; }

  update(dt, stage) {
    const p = this.p, o = this.origin; this.t += dt;
    if (this.state === 'fly') {
      if (this.target?.foe) this.end = { x: this.target.foe.cx, y: this.target.foe.cy };
      const dx = this.end.x - this.tip.x, dy = this.end.y - this.tip.y, d = Math.hypot(dx, dy), s = CHAIN.speed * dt;
      if (d > s) { this.tip.x += dx / d * s; this.tip.y += dy / d * s; return; }
      this.tip = { x: this.end.x, y: this.end.y };
      if (!this.target) return this.release();
      if (this.target.blocked) { sfx('deny'); stage.fx.sparks(this.tip.x, this.tip.y, '#f7d264', 6); return this.release(); }
      sfx('clink'); stage.fx.sparks(this.tip.x, this.tip.y, '#ffe19a', 6); p.refresh();
      if (this.target.foe) { this.state = 'zip'; this.t = 0; this.target.foe.hook(); stage.shake(1.5); return; }
      this.state = 'hold'; this.boosted = false; this.len = Math.hypot(this.tip.x - o.x, this.tip.y - o.y);
      if (p.ground) { this.len -= 16; if (p.vy >= 0) p.vy = -120; }
      if (this.target.ring) this.target.ring.hit = 1;
    } else if (this.state === 'back') {
      const dx = o.x - this.tip.x, dy = o.y - this.tip.y, d = Math.hypot(dx, dy), s = CHAIN.speed * 1.3 * dt; if (d <= s || this.t > .4) this.state = 'idle'; else { this.tip.x += dx / d * s; this.tip.y += dy / d * s; }
    } else if (this.state === 'hold') {
      if (!stage.map.clear(o.x, o.y, this.tip.x + Math.sign(o.x - this.tip.x), this.tip.y + Math.sign(o.y - this.tip.y))) { this.cut = (this.cut || 0) + dt; if (this.cut > .3) this.release(); } else this.cut = 0;
    }
  }

  /** 진자 구속. 플레이어가 중력까지 적용한 뒤에 부른다. */
  constrain(dt, stage) {
    const p = this.p; if (input.y) this.len = Math.max(CHAIN.minLen, Math.min(CHAIN.range, this.len + input.y * CHAIN.reel * dt));
    const o = this.origin, dx = o.x - this.tip.x, dy = o.y - this.tip.y, d = Math.hypot(dx, dy) || 1; if (d <= this.len) return;
    const nx = dx / d, ny = dy / d, vn = p.vx * nx + p.vy * ny; if (vn > 0) { p.vx -= vn * nx; p.vy -= vn * ny; }
    const pull = Math.min(d - this.len, 420 * dt); stage.map.move(p, -nx * pull, -ny * pull, { drop: true });
    const s = Math.hypot(p.vx, p.vy); if (s > CHAIN.maxSpeed) { p.vx *= CHAIN.maxSpeed / s; p.vy *= CHAIN.maxSpeed / s; }
  }

  draw(ctx, cam) {
    if (this.state === 'idle') return;
    const o = this.p.hand(), dx = this.tip.x - o.x, dy = this.tip.y - o.y, d = Math.hypot(dx, dy), n = Math.max(1, Math.floor(d / 4));
    const slack = this.state === 'fly' ? Math.sin(this.t * 60) * 5 : this.state === 'back' ? 7 : this.state === 'hold' ? Math.max(0, this.len - d) * .3 : 0;
    for (let i = 0; i <= n; i++) {
      const t = i / n, w = Math.sin(t * Math.PI) * slack, x = Math.round(o.x + dx * t - dy / (d || 1) * w - cam.x), y = Math.round(o.y + dy * t + dx / (d || 1) * w - cam.y);
      ctx.fillStyle = '#04070c'; ctx.fillRect(x - 2, y - 2, 4, 4);
      ctx.fillStyle = i % 2 ? '#cf9a5c' : '#93603a'; i % 2 ? ctx.fillRect(x - 1, y - 1, 2, 2) : ctx.fillRect(x - 1, y - 1, 3, 1);
      if (i % 4 === 1) { ctx.fillStyle = '#ffa14a'; ctx.fillRect(x, y - 1, 1, 1); }
    }
    const x = Math.round(this.tip.x - cam.x), y = Math.round(this.tip.y - cam.y); ctx.fillStyle = '#04070c'; ctx.fillRect(x - 3, y - 3, 7, 7); ctx.fillStyle = '#f2cf92'; ctx.fillRect(x - 2, y - 2, 5, 5); ctx.fillStyle = '#f2622a'; ctx.fillRect(x - 1, y - 1, 3, 3);
  }

  drawAim(ctx, cam, time) {
    const t = this.preview; if (this.state !== 'idle') return;
    if (t) {
      const x = Math.round(t.x - cam.x), y = Math.round(t.y - cam.y), r = t.foe ? 13 : 6 + Math.round(Math.sin(time * 7)); ctx.fillStyle = t.blocked ? '#8a94a3' : t.foe ? '#ffa14a' : '#ffe19a';
      for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { ctx.fillRect(x + a * r - (a > 0 ? 2 : 0), y + b * r, 3, 1); ctx.fillRect(x + a * r, y + b * r - (b > 0 ? 2 : 0), 1, 3); }
      if (!t.foe) ctx.fillRect(x, y, 1, 1);
    }
  }
}
