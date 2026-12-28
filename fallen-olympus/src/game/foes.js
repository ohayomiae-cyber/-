// 1스테이지의 몹. 새 몹은 Foe 를 상속해 think() 와 draw() 만 채우면 됩니다.
import { SHADE, GATEMAN, STRAP, TILE as T } from './tuning.js';
import { atlas, drawChar, glow } from '../core/assets.js';
import { sfx } from '../core/audio.js';

const sign = Math.sign, abs = Math.abs;
export const LAMP = { red: '#ff5a3c', green: '#39f0a0' };

export class Foe {
  vx = 0; vy = 0; face = -1; t = 0; st = 'idle'; stT = 0; flash = 0; barT = 0; alive = true; spawning = 0; cd = .6;
  constructor(x, y, cfg) { this.c = cfg; this.w = cfg.w; this.h = cfg.h; this.x = x - cfg.w / 2; this.y = y - cfg.h; this.hp = cfg.hp; this.home = x; }
  get cx() { return this.x + this.w / 2; } get cy() { return this.y + this.h / 2; } get foot() { return this.y + this.h; }
  set(s) { this.st = s; this.stT = 0; }
  // 쇠뱀이 물 수 있는가 / 어디를 무는가 / 물렸을 때: 'zip' 이면 주인공이 끌려가 강타한다
  canHook() { return this.alive && !this.spawning; }
  hookAt() { return { x: this.cx, y: this.cy }; }
  onHook() { this.set('stun'); this.vx = 0; return 'zip'; }

  update(dt, stage) {
    this.t += dt; this.stT += dt; this.flash = Math.max(0, this.flash - dt); this.barT = Math.max(0, this.barT - dt); this.cd -= dt;
    if (this.spawning > 0) { this.spawning = Math.max(0, this.spawning - dt); return; }
    this.think(dt, stage, stage.player); this.vy = Math.min(430, this.vy + 920 * dt);
    const a = stage.map.move(this, this.vx * dt, 0), b = stage.map.move(this, 0, this.vy * dt); this.ground = b.down; if (b.down || b.up) this.vy = 0; this.bump = a.left || a.right;
    if (this.y > stage.map.ph + 60) this.alive = false;
  }
  /** 돌려주는 값: 'hit' | 'block' */
  hurt(n, kx, ky, { heavy = false, stage, from = 0 }) {
    if (this.blocks(from)) { sfx('deny'); stage.fx.sparks(this.cx + this.face * 16, this.cy - 4, '#ffd9a0', 8); this.vx = kx * .3; return 'block'; }
    this.hp -= n; this.flash = .09; this.barT = 2.5; stage.fx.pop(this.cx, this.y, n, heavy ? '#7fe8d6' : '#eafff6'); sfx('hit'); this.onHurt(kx, ky, heavy); if (this.hp <= 0) this.die(stage, sign(kx)); return 'hit';
  }
  blocks() { return false; } onHurt() { }
  die(stage, dir) { this.alive = false; stage.kills++; stage.fx.shards(this.cx, this.cy, 22, dir); stage.fx.sparks(this.cx, this.cy, '#7fe8d6', 12, 210); stage.fx.spark(this.cx, this.cy); stage.fx.charge(this.cx, this.cy, this.c.drop); stage.shake(3.5); stage.freeze(.05); sfx('crack'); }
  bar(ctx, cam) { if (this.barT <= 0 || !this.alive) return; const x = Math.round(this.cx - cam.x) - 13, y = Math.round(this.y - cam.y) - 16; ctx.fillStyle = '#04070c'; ctx.fillRect(x, y, 26, 4); ctx.fillStyle = '#2b1a1c'; ctx.fillRect(x + 1, y + 1, 24, 2); ctx.fillStyle = '#ff8a6a'; ctx.fillRect(x + 1, y + 1, Math.ceil(24 * Math.max(0, this.hp) / this.c.hp), 2); }
}

// ───────── 환승객의 그림자 ─────────
/** 셋이 한 줄. 알림음이 울리면 발끝을 돌리고, 한 박자 뒤 같은 방향으로 뛴다. 벽에 스며들어 반대편에서 돌아온다. */
export class Squad {
  st = 'stand'; t = 0;
  constructor(stage, d) {
    this.x0 = d.x0 * T; this.x1 = d.x1 * T; this.y = d.row * T; this.fix = d.dir || 0; this.dir = this.fix || 1; this.t = -(d.delay || 0); this.home = d.home * T; this.n = d.n || 3;
    this.m = Array.from({ length: this.n }, (_, i) => new Shade(this, i, this.home + (i - (this.n - 1) / 2) * 30)); stage.foes.push(...this.m);
  }
  near(p) { return p.cx > this.x0 - 90 && p.cx < this.x1 + 90 && abs(p.foot - this.y) < 150; }
  update(dt, stage) {
    const p = stage.player; this.t += dt;
    for (const m of this.m) if (!m.alive && (m.back -= dt) <= 0 && this.st === 'stand' && abs(m.home - p.cx) > 34) { m.revive(); stage.foes.push(m); stage.once('back', () => stage.say2('승객들이 원래 줄로 돌아왔다')); }
    if (this.st === 'stand') { if (this.t > SHADE.stand && this.near(p) && !stage.cutscene && this.m.some(m => m.alive)) { this.st = 'chime'; this.t = 0; this.dir = this.fix || sign(p.cx - this.home) || 1; sfx('chime'); } }
    else if (this.st === 'chime') { if (this.t > SHADE.chime) { this.st = 'run'; this.t = 0; for (const m of this.m) m.go = m.alive ? 1 : 0; sfx('crowd'); } }
    else if (!this.m.some(m => m.alive && m.go)) { this.st = 'stand'; this.t = 0; }
  }
}
export class Shade extends Foe {
  constructor(squad, i, x) { super(x, squad.y, SHADE); this.q = squad; this.i = i; this.go = 0; this.a = 0; this.face = i % 2 ? 1 : -1; }
  revive() { this.alive = true; this.hp = this.c.hp; this.x = this.home - this.w / 2; this.a = 0; this.go = 0; this.set('idle'); }
  onHook() { this.held = .5; return 'zip'; }
  onHurt(kx) { this.held = .16; this.push = kx * .5; }
  die(stage) { this.alive = false; this.back = SHADE.back; stage.fx.smoke(this.cx, this.cy, 26); stage.fx.spark(this.cx, this.cy); stage.fx.charge(this.cx, this.cy, this.c.drop); stage.freeze(.04); sfx('crack'); }
  update(dt, stage) {
    this.t += dt; this.flash = Math.max(0, this.flash - dt); this.barT = Math.max(0, this.barT - dt); this.a = Math.min(1, this.a + dt * 2.5); const q = this.q;
    if (this.held > 0) { this.held -= dt; this.x += (this.push || 0) * dt; return; } this.push = 0; this.y = q.y - this.h;
    if (q.st === 'chime') { this.face = q.dir; return; } if (!this.go) return;
    this.face = q.dir; this.x += q.dir * SHADE.speed * dt; if (Math.random() < dt * 20) stage.fx.smoke(this.cx - q.dir * 8, this.cy, 1);
    const out = q.dir > 0 ? this.cx > q.x1 : this.cx < q.x0; if (out && this.go === 1) { this.go = 2; this.x = (q.dir > 0 ? q.x0 : q.x1) - this.w / 2; stage.fx.smoke(q.dir > 0 ? q.x1 : q.x0, this.cy, 8); }
    if (this.go === 2 && (this.cx - this.home) * q.dir >= 0) { this.x = this.home - this.w / 2; this.go = 0; return; }
    const p = stage.player; if (stage.overlap({ x: this.x + 1, y: this.y + 6, w: this.w - 2, h: this.h - 6 }, p)) p.damage(this.c.dmg, q.dir, stage);
  }
  draw(ctx, cam) {
    const q = this.q, x = this.cx - cam.x, y = this.foot - cam.y, k = this.i % 3, a = Math.min(this.a, Math.max(.12, Math.min(1, (this.cx - q.x0) / 26, (q.x1 - this.cx) / 26))), run = this.go && !(this.held > 0), ch = q.st === 'chime' && !this.go;
    if (this.flash > 0) return drawChar(ctx, 'shade', 'stand' + k, 0, x, y, this.face, { sheet: '_white' });
    drawChar(ctx, 'shade', (run ? 'run' : 'stand') + k, run ? this.t * 15 + this.i * 3 : this.t * 4 + this.i, x + (ch ? Math.round(Math.sin(this.t * 50)) * .5 : 0), y, this.face, { alpha: a });
    if (ch) { ctx.fillStyle = '#d9ceff'; for (const o of [0, 5, 10]) if (q.t * 14 > o / 5 + 2) ctx.fillRect(Math.round(x + q.dir * (10 + o)), Math.round(y) - 3, 3, 2); }      // 발끝이 가리키는 쪽
  }
}

// ───────── 개찰원 ─────────
export class Gateman extends Foe {
  constructor(x, y) { super(x, y, GATEMAN); this.set('walk'); this.lost = 0; }
  get lamp() { return this.st === 'wind' || this.st === 'hit' ? 'green' : this.st === 'stuck' || this.st === 'stun' ? '' : 'red'; }
  blocks(from) { return this.lamp === 'red' && this.st !== 'hurt' && sign(from - this.cx) === this.face; }
  onHook(stage) { if (this.blocks(stage.player.cx)) { sfx('deny'); stage.fx.sparks(this.cx + this.face * 18, this.cy, '#ffd9a0', 8); stage.once('bar', () => stage.say2('빨간불일 때는 앞이 막힌다. 등 뒤를 노린다')); return 'back'; } this.set('stun'); this.vx = 0; return 'zip'; }
  onHurt(kx, ky, heavy) { if (this.st === 'wind' || this.st === 'hit') { this.vx = kx * .2; return; } if (this.st === 'stuck') { this.vx = kx * .3; return; } this.set('hurt'); this.vx = kx; this.vy = Math.min(this.vy, ky * .6); }
  edge(stage, s) { return this.ground && stage.map.floor(this.cx + s * 16, this.foot - 4) > this.foot + 20; }
  think(dt, stage, p) {
    const c = this.c, dx = p.cx - this.cx, dist = abs(dx), lvl = abs(p.foot - this.foot) < 90;
    if (this.st === 'stun') { this.vx = 0; if (this.stT > .8) this.set('guard'); return; }
    if (this.st === 'hurt') { this.vx *= 1 - 6 * dt; if (this.stT > .28) this.set('guard'); return; }
    if (this.st === 'wind') { this.vx *= 1 - 9 * dt; if (this.stT > c.green) { this.set('hit'); this.vx = this.edge(stage, this.face) ? 0 : this.face * 170; this.done = false; sfx('heavy'); } return; }
    if (this.st === 'hit') {
      this.vx *= 1 - 8 * dt; if (this.edge(stage, this.face)) this.vx = 0;
      if (!this.done && this.stT > .03 && this.stT < .16) { const b = this.box = { x: this.face > 0 ? this.cx - 6 : this.cx - c.near + 6, y: this.foot - 74, w: c.near, h: 74 }; if (stage.overlap(b, p) && p.damage(c.dmg, this.face, stage)) this.done = true; } else this.box = null;
      if (this.stT > .16) { this.set('stuck'); stage.shake(3); sfx('lash'); stage.fx.dust(this.cx + this.face * 58, this.foot); } return;
    }
    if (this.st === 'stuck') { this.vx *= 1 - 8 * dt; if (this.stT > c.stuck) this.set('guard'); return; }
    if (this.st === 'walk') { if (dist < c.sight && lvl && !p.dead) { this.set('guard'); sfx('red'); return; } if (this.bump || this.edge(stage, this.face) || abs(this.cx - this.home) > 40 && sign(this.cx - this.home) === this.face) this.face *= -1; this.vx = this.face * c.walk * .7; return; }
    // 빨간불: 앞을 막고 천천히 다가온다. 등 뒤로 넘어가면 돌아보기까지 틈이 있다
    if (dist > c.sight * 1.6 || p.dead) { this.home = this.cx; this.set('walk'); return; }
    if (sign(dx) !== this.face && dist > 4) { this.lost += dt; this.vx = 0; if (this.lost > c.turn) { this.face = sign(dx); this.lost = 0; } return; } this.lost = 0;
    this.vx = dist > c.near * .7 && lvl && !this.edge(stage, this.face) ? this.face * c.walk : 0;
    if (this.stT > c.red && dist < c.near + 20 && abs(p.foot - this.foot) < 60) { this.set('wind'); sfx('green'); }
  }
  pose() {
    const s = this.st, t = this.stT; if (s === 'hurt' || s === 'stun') return ['hurt', 0]; if (s === 'wind') return ['wind', t < .1 ? 0 : t < .36 ? 1 : 2]; if (s === 'hit') return ['swing', t < .05 ? 0 : 1]; if (s === 'stuck') return ['stuck', t < .7 ? 0 : t < .95 ? 1 : 2];
    if (s === 'guard') return abs(this.vx) > 8 ? ['walk', this.t * 5] : ['guard', this.stT < .1 ? 0 : 1 + this.t * 2 % 2]; return ['walk', this.t * 4 % 8];
  }
  draw(ctx, cam) { const [a, f] = this.pose(); drawChar(ctx, 'gateman', a, f, this.cx - cam.x, this.foot - cam.y, this.face, { sheet: this.flash > 0 ? '_white' : '' }); drawLamp(ctx, cam, this, 'gateman', a, f); }
}
export function drawLamp(ctx, cam, f, sheet, a, fr) {
  if (!f.lamp || !f.alive) return; const an = atlas.chars[sheet].anims[a], q = an.pts?.[Math.min(an.n - 1, fr | 0)]?.lamp; if (!q) return; const x = f.cx + q[0] * f.face - cam.x, y = f.foot + q[1] - cam.y, c = LAMP[f.lamp];
  ctx.fillStyle = '#0a0f0e'; ctx.fillRect(Math.round(x) - 3, Math.round(y) - 3, 6, 6); ctx.fillStyle = c; ctx.fillRect(Math.round(x) - 2, Math.round(y) - 2, 4, 4); ctx.fillStyle = '#fff'; ctx.fillRect(Math.round(x) - 1, Math.round(y) - 2, 1, 1); ctx.globalCompositeOperation = 'lighter'; glow(ctx, x, y, f.lamp === 'green' ? 30 : 20, c, .8); ctx.globalCompositeOperation = 'source-over';
}

// ───────── 막차 손잡이 ─────────
/** 평범한 손잡이인데 그 아래에만 사람 그림자가 서 있다. 밟으면 바닥을 후려치고, 늘어진 동안 쇠뱀으로 뽑을 수 있다. */
export class Strap extends Foe {
  constructor(x, y, stage) { super(x, y, { ...STRAP, w: 14, h: 40 }); let j = Math.floor(y / T) - 1; while (j > 0 && !stage.map.solid(Math.floor(x / T), j)) j--; this.top = (j + 1) * T; this.floor = y; this.len = 26; this.ax = x; }
  get ring() { return this.top + this.len; }
  canHook() { return this.alive && this.st === 'out'; }
  hookAt() { return { x: this.ax, y: this.ring - 6 }; }
  onHook(stage) { this.hp = 0; stage.fx.pop(this.ax, this.ring - 20, '뽑았다', '#7fe8d6'); this.die(stage, stage.player.face); return 'back'; }
  blocks() { return false; }
  update(dt, stage) {
    this.t += dt; this.stT += dt; this.flash = Math.max(0, this.flash - dt); this.barT = Math.max(0, this.barT - dt); const p = stage.player, c = this.c, full = this.floor - this.top - 4; this.show = Math.max(0, Math.min(1, 1.9 - abs(p.cx - this.ax) / 74));
    if (this.st === 'idle') { this.len = 26; if (!stage.cutscene && !p.dead && abs(p.cx - this.ax) < c.reach && abs(p.foot - this.floor) < 40) { this.set('warn'); sfx('strap'); } }
    else if (this.st === 'warn') { this.len = 26 - Math.min(6, this.stT * 30); if (this.stT > c.warn) { this.set('lash'); this.done = false; } }
    else if (this.st === 'lash') { this.len = 26 + (full - 26) * Math.min(1, this.stT / c.lash); if (!this.done && stage.overlap({ x: this.ax - 13, y: this.top, w: 26, h: this.len }, p) && p.damage(c.dmg, sign(p.cx - this.ax) || 1, stage)) this.done = true; if (this.stT > c.lash) { this.set('out'); stage.shake(3); sfx('lash'); stage.fx.dust(this.ax, this.floor); } }
    else if (this.st === 'out') { this.len = full; if (this.stT > c.out) this.set('in'); }
    else if (this.st === 'in') { this.len = full + (26 - full) * Math.min(1, this.stT / .35); if (this.stT > .35 + c.cool) this.set('idle'); }
    const up = this.st === 'out' || this.st === 'lash'; this.x = this.ax - 7; this.y = up ? this.ring - 36 : -999;          // 늘어졌을 때만 맞는다
  }
  draw(ctx, cam) {
    const x = Math.round(this.ax - cam.x), y0 = this.top - cam.y, jit = this.st === 'warn' ? Math.round(Math.sin(this.t * 70)) : 0, sw = this.st === 'idle' ? Math.sin(this.t * 1.4 + this.ax) * 1.5 : 0;
    if (this.show > 0 && (this.st === 'idle' || this.st === 'warn')) { const a = this.show * .75, Y = this.floor - cam.y; ctx.globalAlpha = a; ctx.fillStyle = '#07060d'; ctx.fillRect(x - 13, Y - 1, 26, 3); ctx.fillRect(x - 9, Y + 2, 18, 1); ctx.globalAlpha = 1; drawChar(ctx, 'shade', 'stand2', this.t * 3, x, Y, 1, { alpha: a * (this.st === 'warn' ? 1 : .8) }); }
    drawStrap(ctx, x + jit, y0, this.len, sw, this.st === 'idle' ? 0 : 1, this.flash > 0);
    if (this.st === 'out') { ctx.globalCompositeOperation = 'lighter'; glow(ctx, x, this.ring - 6 - cam.y, 20, '#7fe8d6', .5 + Math.sin(this.t * 12) * .2); ctx.globalCompositeOperation = 'source-over'; }
  }
}
export function drawStrap(ctx, x, y, len, sway = 0, hot = 0, white = false) {
  const n = Math.max(4, len - 14); for (let i = 0; i < n; i += 2) { const X = Math.round(x + sway * i / n); ctx.fillStyle = '#0a1014'; ctx.fillRect(X - 2, Math.round(y + i), 5, 2); ctx.fillStyle = white ? '#fff' : (i >> 1) % 6 ? '#d8d0b4' : '#a39b80'; ctx.fillRect(X - 1, Math.round(y + i), 3, 2); }
  const X = Math.round(x + sway) - 6, Y = Math.round(y + n), c = white ? '#fff' : hot ? '#c4432f' : '#cfc9ac'; ctx.fillStyle = '#0a1014'; ctx.fillRect(X, Y, 13, 13); ctx.fillStyle = c; ctx.fillRect(X + 1, Y + 1, 11, 11); ctx.fillStyle = hot ? '#f07850' : '#efe9cf'; ctx.fillRect(X + 1, Y + 1, 11, 2); ctx.fillStyle = '#0a1014'; ctx.fillRect(X + 4, Y + 4, 5, 5); ctx.fillRect(X + 3, Y, 7, 1);
}

export const FOES = { g: Gateman, s: Strap };
