// 아폴론의 화살. 한 발을 두 번 피해야 한다: 날아올 때 한 번, 현에 끌려 되돌아갈 때 한 번.
// 빗나간 화살은 꽂힌 자리에 남고, 깃에 묶인 금빛 현이 바닥에 늘어진다. stage.shots 에 넣어 쓴다.
import { drawChar, glow } from '../core/assets.js';
import { TILE as T } from './tuning.js';
import { cord, crosses, drawCord, lay, shine, CORD } from './thread.js';
import { sfx } from '../core/audio.js';

const abs = Math.abs, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), LEN = 34;          // LEN: 촉에서 깃까지(세계 단위)
export class Shaft {
  w = 10; h = 10; alive = true; st = 'fly'; stT = 0; t = 0; glow = 0;
  /** (x, y): 촉의 자리, (dx, dy): 날아가는 방향(길이 1). o: { speed, dmg, hot: 2페이즈 색, keep: 꽂힌 뒤 남는 시간, on: 꽂혔을 때 부를 함수, pass: 이 높이보다 위에서는 천장의 철골 사이로 지나간다 } */
  constructor(x, y, dx, dy, o = {}) { Object.assign(this, { px: x, py: y, dx, dy }, { speed: 900, dmg: 14, hot: false, keep: Infinity, pass: -Infinity, ...o }); this.sync(); }
  /** 처음부터 꽂혀 있는 화살 */
  static at(x, y, deg, face, o) { const r = deg * Math.PI / 180, s = new Shaft(x, y, Math.cos(r) * face, -Math.sin(r), o); s.set('stuck'); s.stT = 9; return s; }
  set(s) { this.st = s; this.stT = 0; }
  sync() { this.x = this.px - 5; this.y = this.py - 5; }
  get cx() { return this.px - this.dx * LEN / 2; }
  /** 현이 묶인 깃의 자리 */
  get tail() { return [this.px - this.dx * LEN, this.py - this.dy * LEN]; }
  get stuck() { return this.st === 'stuck' || this.st === 'lit'; }
  parry() { return false; }
  light() { if (this.stuck) { this.set('lit'); } }
  /** 현을 튕겼다: to() 가 돌려주는 손까지 현을 따라 돌아간다 */
  pull(to, stage, { speed = 760, done } = {}) { this.to = to; this.done = done; this.back = speed; this.did = false; this.line = [this.tail, to()]; this.set('back'); stage.fx.sparks(this.px, this.py, CORD[3], 14, 190); stage.fx.dust(this.px, this.py); }
  land(stage, hit) { this.set('stuck'); this.sync(); this.floor = stage.map.floor(this.px, Math.min(this.py, stage.map.ph - 20) - 6); sfx('thunk', clamp(1.1 - abs(this.px - stage.player.cx) / 420, .15, 1)); stage.fx.sparks(this.px, this.py, CORD[3], 9, 150); if (hit) stage.fx.dust(this.px, this.py); this.on?.(this, stage); }
  update(dt, stage) {
    this.t += dt; this.stT += dt; const p = stage.player, m = stage.map;
    if (this.st === 'fly') {
      let d = this.speed * dt; while (d > 0 && this.st === 'fly') {
        const s = Math.min(d, 4); d -= s; const oy = this.py; this.px += this.dx * s; this.py += this.dy * s; const i = Math.floor(this.px / T), j = Math.floor(this.py / T);
        if (this.goal && (this.px - this.goal[0]) * this.dx + (this.py - this.goal[1]) * this.dy >= 0) { [this.px, this.py] = this.goal; this.land(stage, true); break; }
        if (!this.harmless && !p.dead && crosses([this.px, this.py], [this.px - this.dx * 12, this.py - this.dy * 12], p, 1) && p.damage(this.dmg, Math.sign(this.dx) || 1, stage)) { stage.fx.sparks(this.px, this.py, CORD[4], 16, 220); this.alive = false; return; }
        if (this.py < this.pass) continue; if (m.solid(i, j) || this.dy > 0 && m.at(i, j) === '=' && Math.floor(oy / T) < j) { this.px += this.dx * 3; this.py += this.dy * 3; this.land(stage, true); }
      }
      this.sync(); if (this.px < -60 || this.px > m.pw + 60 || this.py < -260 || this.py > m.ph + 20) this.alive = false; if (Math.random() < dt * 60) stage.fx.p.push({ x: this.tail[0], y: this.tail[1], vx: 0, vy: 6, g: 20, l: .3, c: CORD[3], z: 1 }); return;
    }
    if (this.st === 'back') {
      const to = this.to(), a = this.tail, dx = to[0] - a[0], dy = to[1] - a[1], l = Math.hypot(dx, dy) || 1, s = this.back * dt; if (l <= s + 3) { this.alive = false; this.done?.(this); return; }
      const nx = dx / l, ny = dy / l; this.dx = -nx; this.dy = -ny; const b = [a[0] + nx * s, a[1] + ny * s]; this.px = b[0] + this.dx * LEN; this.py = b[1] + this.dy * LEN; this.sync();
      if (!this.did && !p.dead && crosses(b, [this.px, this.py], p, 1) && p.damage(this.dmg, Math.sign(nx) || 1, stage)) this.did = true; if (Math.random() < dt * 90) stage.fx.p.push({ x: this.px, y: this.py, vx: 0, vy: 0, g: 0, l: .25, c: Math.random() < .5 ? CORD[4] : CORD[3], z: 2 }); return;
    }
    if (this.st === 'stuck' && this.stT > this.keep) { this.set('fade'); } if (this.st === 'fade' && this.stT > .5) this.alive = false;
  }
  draw(ctx, cam) {
    const f = this.dx < 0 ? -1 : 1, deg = Math.asin(clamp(-this.dy, -1, 1)) * 57.296, shiver = this.st === 'stuck' && this.stT < .34 ? Math.sin(this.stT * 90) * 7 * (1 - this.stT / .34) : 0, i = clamp(Math.round((deg + shiver + 90) / 5), 0, 36), lit = this.st === 'lit' || this.st === 'back', x = this.px - cam.x, y = this.py - cam.y, [tx, ty] = this.tail;
    if (this.stuck && !this.bare) { const fl = this.floor ??= ctx && this.py + 40, end = [tx - f * 17, fl - 1]; drawCord(ctx, cam, lay(cord([tx, ty], end, 10 + (fl - ty) * .1), fl - 1), 0, .75); }          // 깃에 매달린 현
    drawChar(ctx, 'shaft', (this.hot ? 'hot' : 'gold') === 'hot' ? lit ? 'hotlit' : 'hot' : lit ? 'lit' : 'gold', i, x, y, f, { alpha: this.st === 'fade' ? 1 - this.stT * 2 : 1 });
    if (this.st === 'fly') shine(ctx, () => { glow(ctx, x, y, 16, '#ffd66b', .9); glow(ctx, tx - cam.x, ty - cam.y, 26, '#d9992b', .6); }); if (lit) shine(ctx, () => glow(ctx, tx - cam.x, ty - cam.y, 30 + Math.sin(this.t * 14) * 5, '#ffd66b', .9));
  }
}
