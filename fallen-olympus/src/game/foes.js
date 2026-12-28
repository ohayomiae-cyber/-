// 적. 새 적은 Foe 를 상속해 think() 와 draw() 만 채우면 됩니다.
import { GUARD, OWL, TILE } from './tuning.js';
import { drawChar, drawFx, glow } from '../core/assets.js';
import { sfx } from '../core/audio.js';

class Foe {
  vx = 0; vy = 0; face = -1; t = 0; st = 'idle'; stT = 0; flash = 0; barT = 0; alive = true; spawning = 0; cd = .6; fly = false;
  constructor(x, y, cfg) { this.c = cfg; this.w = cfg.w; this.h = cfg.h; this.x = x - cfg.w / 2; this.y = y - cfg.h; this.hp = cfg.hp; this.home = x; }
  get cx() { return this.x + this.w / 2; } get cy() { return this.y + this.h / 2; } get foot() { return this.y + this.h; }
  set(s) { this.st = s; this.stT = 0; }

  update(dt, stage) {
    this.t += dt; this.stT += dt; this.flash = Math.max(0, this.flash - dt); this.barT = Math.max(0, this.barT - dt); this.cd -= dt;
    if (this.spawning > 0) { this.spawning = Math.max(0, this.spawning - dt); return; }
    this.think(dt, stage, stage.player);
    for (const f of stage.foes) if (f !== this && f.fly === this.fly && Math.abs(f.cx - this.cx) < 18 && Math.abs(f.cy - this.cy) < 18) stage.map.move(this, (this.cx - f.cx || (this.home > f.home ? 1 : -1)) > 0 ? 26 * dt : -26 * dt, 0);     // 서로 겹치지 않게
    if (!this.fly) this.vy = Math.min(430, this.vy + 920 * dt);
    const a = stage.map.move(this, this.vx * dt, 0), b = stage.map.move(this, 0, this.vy * dt); this.ground = b.down; if (b.down || b.up) this.vy = 0; if (a.left || a.right) { this.bump = true; if (this.fly) this.vx = 0; } else this.bump = false;
    if (this.y > stage.map.ph + 60) this.alive = false;
  }
  hook() { this.set('stun'); this.vx = 0; }
  hurt(n, kx, ky, { heavy = false, stage }) {
    if (!this.alive) return; this.hp -= n; this.flash = .09; this.barT = 2.5; stage.fx.pop(this.cx, this.y, n, heavy ? '#ffa14a' : '#fff3b8'); sfx('hit'); this.onHurt(kx, ky, heavy);
    if (this.hp <= 0) this.die(stage, Math.sign(kx));
  }
  die(stage, dir) { this.alive = false; stage.kills++; stage.fx.shards(this.cx, this.cy, this.fly ? 14 : 30, dir); stage.fx.sparks(this.cx, this.cy, '#f7d264', 14, 210); stage.fx.spark(this.cx, this.cy); stage.fx.ichor(this.cx, this.cy, this.c.ichor); stage.shake(3.5); stage.freeze(.05); sfx('crack'); }
  sees(p, r) { return !p.dead && Math.hypot(p.cx - this.cx, p.cy - this.cy) < r; }
  bar(ctx, cam) { if (this.barT <= 0 || !this.alive) return; const x = Math.round(this.cx - cam.x) - 11, y = Math.round(this.y - cam.y) - 9; ctx.fillStyle = '#04070c'; ctx.fillRect(x, y, 22, 4); ctx.fillStyle = '#3a2410'; ctx.fillRect(x + 1, y + 1, 20, 2); ctx.fillStyle = '#f7d264'; ctx.fillRect(x + 1, y + 1, Math.ceil(20 * Math.max(0, this.hp) / this.c.hp), 2); }
}

export class Guard extends Foe {
  constructor(x, y) { super(x, y, GUARD); this.set('walk'); }
  onHurt(kx, ky, heavy) {
    if (this.st === 'wind' && !heavy) { this.vx = kx * .25; return; }       // 휘두르기 직전엔 약공격에 밀리지 않는다
    this.set('hurt'); this.vx = kx; this.vy = Math.min(this.vy, ky || -60); if (kx) this.face = -Math.sign(kx);
  }
  think(dt, stage, p) {
    const c = this.c, dx = p.cx - this.cx, near = Math.abs(dx) < c.range && Math.abs(p.foot - this.foot) < 34;
    const edge = s => this.ground && !stage.map.solidPx(this.cx + s * 12, this.foot + 3) && stage.map.at(Math.floor((this.cx + s * 12) / TILE), Math.floor((this.foot + 3) / TILE)) !== '=';
    if (this.st === 'stun') { this.vx = 0; if (this.stT > .8) this.set('chase'); return; }
    if (this.st === 'hurt') { this.vx *= 1 - 5 * dt; if (this.stT > .26) this.set('chase'); return; }
    if (this.st === 'wind') { this.vx *= 1 - 9 * dt; if (this.stT > c.wind) { this.set('hit'); this.vx = this.face * 150; this.done = false; sfx('slash'); } return; }
    if (this.st === 'hit') {
      this.vx *= 1 - 7 * dt; if (edge(this.face)) this.vx = 0;
      if (!this.done && this.stT < .16 && this.stT > .03) { const b = { x: this.face > 0 ? this.cx : this.cx - 48, y: this.foot - 40, w: 48, h: 40 }; this.box = b; if (stage.overlap(b, p) && p.damage(c.dmg, this.face, stage)) this.done = true; } else this.box = null;
      if (this.stT > .5) { this.set('chase'); this.cd = c.cool; this.box = null; } return;
    }
    if (this.st === 'walk') {
      if (this.sees(p, c.sight) && Math.abs(p.foot - this.foot) < 90) { this.set('chase'); return; }
      if (this.bump || edge(this.face) || Math.abs(this.cx - this.home) > 60 && Math.sign(this.cx - this.home) === this.face) this.face *= -1; this.vx = this.face * c.walk; return;
    }
    if (!this.sees(p, c.sight * 1.7)) { this.home = this.cx; this.set('walk'); return; }
    if (Math.abs(dx) > 6) this.face = Math.sign(dx);
    if (near) { this.vx = 0; if (this.cd <= 0) { this.set('wind'); sfx('charge'); } } else this.vx = edge(this.face) ? 0 : this.face * c.chase;
  }
  draw(ctx, cam) {
    const o = { sheet: this.flash > 0 ? '_white' : '' }, x = this.cx - cam.x, y = this.foot - cam.y; let a = 'idle', f = Math.floor(this.t * 5) % 4;
    if (this.st === 'hurt' || this.st === 'stun') a = 'hurt', f = 0; else if (this.st === 'wind') a = 'wind', f = this.stT < .1 ? 0 : this.stT < .4 ? 1 : 2; else if (this.st === 'hit') a = 'hit', f = this.stT < .035 ? 0 : this.stT < .14 ? 1 : this.stT < .34 ? 2 : 3; else if (Math.abs(this.vx) > 8) a = 'walk', f = Math.floor(this.t * Math.abs(this.vx) / 7) % 8;
    if (this.st === 'wind' && this.stT > .3) glow(ctx, x - this.face * 12, y - 52, 20, '#f7d264', .9);
    drawChar(ctx, 'guard', a, f, x, y, this.face, o);
    if (this.st === 'wind' && this.stT < .3) { const X = Math.round(x), Y = Math.round(y) - 56; ctx.fillStyle = '#04070c'; ctx.fillRect(X - 2, Y - 1, 5, 11); ctx.fillStyle = '#ff8fb0'; ctx.fillRect(X - 1, Y, 3, 5); ctx.fillRect(X - 1, Y + 7, 3, 2); }
  }
}

export class Owl extends Foe {
  constructor(x, y) { super(x, y, OWL); this.fly = true; this.cd = 1; this.ang = Math.random() * 6; this.home = { x, y }; }
  onHurt(kx, ky) { this.set('hurt'); this.vx = kx * 1.1; this.vy = ky * .5 - 30; }
  think(dt, stage, p) {
    const c = this.c; this.ang += dt;
    if (this.st === 'stun') { this.vx = this.vy = 0; if (this.stT > .8) this.set('idle'); return; }
    if (this.st === 'hurt') { this.vx *= 1 - 4 * dt; this.vy *= 1 - 4 * dt; if (this.stT > .3) this.set('idle'); return; }
    const awake = this.sees(p, c.sight); let tx = this.home.x + Math.sin(this.ang) * 24, ty = this.home.y + Math.sin(this.ang * 1.7) * 8;
    if (awake) { this.face = Math.sign(p.cx - this.cx) || 1; tx = p.cx - this.face * 96 + Math.sin(this.ang * .9) * 26; ty = p.cy - 62 + Math.sin(this.ang * 1.7) * 12; }
    if (this.st === 'charge') {
      this.vx *= 1 - 5 * dt; this.vy *= 1 - 5 * dt;
      if (this.stT > c.charge) { const dx = p.cx - this.cx, dy = p.cy - this.cy, d = Math.hypot(dx, dy) || 1; stage.bolts.push({ x: this.cx + this.face * 8, y: this.cy, vx: dx / d * c.bolt, vy: dy / d * c.bolt, l: 3, foe: true, dmg: c.dmg, t: 0 }); this.vx = -dx / d * 120; sfx('bolt'); this.set('idle'); this.cd = c.cool + Math.random() * .6; } return;
    }
    const dx = tx - this.cx, dy = ty - this.cy, d = Math.hypot(dx, dy) || 1, s = Math.min(c.speed, d * 2.4); this.vx += (dx / d * s - this.vx) * 3 * dt; this.vy += (dy / d * s - this.vy) * 3 * dt;
    if (awake && this.cd <= 0 && stage.map.clear(this.cx, this.cy, p.cx, p.cy)) { this.set('charge'); sfx('charge'); }
  }
  draw(ctx, cam) {
    const x = this.cx - cam.x, y = this.cy - cam.y, ch = this.st === 'charge'; if (ch) glow(ctx, x + this.face * 6, y - 2, 12 + Math.round(this.stT * 18), '#e0366f', .9);
    drawChar(ctx, 'owl', this.st === 'hurt' || this.st === 'stun' ? 'hurt' : ch ? 'charge' : 'fly', ch ? this.stT * 5 : Math.floor(this.t * 12) % 6, x, y, this.face, { sheet: this.flash > 0 ? '_white' : '' });
  }
}

export const FOES = { g: Guard, o: Owl };
