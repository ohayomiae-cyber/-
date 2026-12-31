// 5스테이지의 몹. 홋줄뱀은 기둥에 감겨 있다가 발목을 낚아채고, 빈 우의 사공은 삿대를 짚고 날아들며, 뱃전 따개비는 배가 기울 때 양끝에서 기어오른다.
// 배 위에 놓인 몹은 소환진부터 배를 따라다니고, 물에 빠지면 그대로 가라앉는다.
import { BARNACLE, COAT, HAWSER } from './tuning.js';
import { FOES, Foe } from './foes.js';
import { anchor, drawChar, glow } from '../core/assets.js';
import { cord } from './water.js';
import { sfx } from '../core/audio.js';

const sign = Math.sign, abs = Math.abs, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), R = (a, b) => a + Math.random() * (b - a), ease = k => k * k * (3 - 2 * k);
const heard = (stage, x, r = 330) => abs(x - stage.player.cx) < r;
const FIBER = ['#4a3a2c', '#7a6446', '#a88e62', '#d2ba86'];
/** 밧줄 부스러기 */
export function fray(stage, x, y, n = 8, dir = 0, v = 90) { for (let i = 0; i < n; i++) stage.fx.p.push({ x: x + R(-6, 6), y: y + R(-5, 5), vx: R(-v, v) + dir * R(10, v), vy: R(-v * 1.5, -v * .2), g: 420, l: R(.35, .9), c: FIBER[i % 4], z: i % 3 ? 2 : 3, solid: 1 }); }
/** 몸에서 떨어지는 물 */
export function drip(stage, x, y, n = 2, v = 30) { for (let i = 0; i < n; i++) stage.fx.p.push({ x: x + R(-8, 8), y: y + R(-6, 6), vx: R(-v, v), vy: R(-v, v * .4), g: 620, l: R(.3, .6), c: ['#a9d6d4', '#6fb0b6', '#eafaf2'][i % 3], z: 2 }); }

class River extends Foe {
  hue = 'W'; ash = ['#2c3a44', '#4a5e66', '#7c929a']; ride;
  look(ctx, cam, name, a, f, dy = 0) { drawChar(ctx, name, a, f, this.cx - cam.x, this.foot + dy - cam.y, this.face, { sheet: this.flash > 0 ? '_white' : '' }); }
  shut(stage, d = 18) { return this.bump || this.edge(stage, this.face, d); }
  sees(stage, p) { return abs(p.cx - this.cx) < this.c.sight && abs(p.foot - this.foot) < 100 && !p.dead && !stage.cutscene; }
  /** 처음 놓인 자리 밑에 떠 있는 배. 나오기 전까지는 그 배를 따라 움직인다 */
  board(stage) {
    if (this.ride === undefined) { const m = stage.map, d = m.deckAt(this.cx, this.foot - 40, 0); this.ride = d && d.top(this.cx) < m.floor0(this.cx, this.foot - 40, null) ? d : null; if (this.ride) this.off = this.cx - d.x; }
    if (this.ride) this.put(this.ride.x + this.off, this.ride.top(this.ride.x + this.off)); return this.ride;
  }
  put(x, foot) { this.home += x - this.cx; this.x = x - this.w / 2; this.y = foot - this.h; }
  waiting(dt, stage) { if (this.spawning > 0) this.board(stage); return super.waiting(dt, stage); }
  /** 디딜 곳 없이 물에 잠겼다 */
  sunk(stage) { const W = stage.water; if (!W || !this.alive || this.spawning > 0 || this.deck || this.foot < W.at(this.cx) + 12) return false; this.alive = false; this.box = null; stage.kills++; W.splash(this.cx, this.h > 40 ? 1.5 : .7); W.foam(this.cx, 8); stage.fx.charge(this.cx, W.at(this.cx) - 10, this.c.drop); return true; }
  update(dt, stage) { super.update(dt, stage); this.sunk(stage); }
  fixed(dt, stage) { super.fixed(dt, stage); this.sunk(stage); }
  strain(dt, stage) { super.strain(dt, stage); this.sunk(stage); }
}

// ───────── 홋줄뱀 ─────────
/** 쇠기둥에 감긴 낡은 밧줄처럼 숨어 있다. 깨어나면 바닥에 줄을 늘어뜨려 두고, 늘어진 줄이 기둥 쪽부터 일자로 펴진 다음 발목 높이로 튀어 오른다.
 *  몸통을 녹여 붙이면 제 힘으로 당기다가 기둥에서 풀려나 바닥에서 버둥거린다 */
export class Hawser extends River {
  constructor(x, y) { super(x, y, HAWSER); this.px = x; this.py = y; this.dir = -1; this.ext = 0; this.k = 0; this.lie = 1; this.set('lurk'); this.cd = .2; this.ash = ['#3a2c22', '#5f4c36', '#8f7750']; }
  melts = [0]; get light() { return false; } get asleep() { return this.st === 'lurk'; } shape() { return ['hawser', 'idle', this.t * 5, this.dir]; }
  get out() { return this.ext > 12; }
  set(s) { if (s === 'guard') s = 'up'; super.set(s); }
  /** 기둥의 자리. 배에 박힌 기둥이면 배와 함께 움직인다 */
  root(stage) { if (this.ride === undefined) { this.board(stage); } if (this.ride) { this.px = this.ride.x + this.off; this.py = this.ride.top(this.px); } }
  ground0(stage, x) { return Math.min(this.py + 8, stage.map.floor(x, this.py - 20)); }
  /** d 쪽으로 줄이 누울 수 있는 길이 */
  span(stage, d) { const m = stage.map; let l = 16; while (l < this.c.reach && abs(m.floor(this.px + d * (l + 12), this.py - 20) - this.py) < 9 && !m.solidPx(this.px + d * (l + 14), this.py - 10)) l += 6; return l; }
  hookAt() { return this.out ? { x: this.px + this.dir * this.ext * .55, y: this.py - 5 } : { x: this.px + this.dir * 6, y: this.py - 22 }; }
  get metal() { return this.st === 'weld' ? { x: this.cx, y: this.foot - 3 } : this.hookAt(); }
  /** 때릴 수 있는 곳: 기둥의 줄, 늘어져 있을 때는 바닥의 줄과 머리까지 */
  frame() { const long = this.st === 'limp' || this.st === 'stun', a = long ? Math.min(this.px - 12, this.px + this.dir * (this.ext + 12)) : this.px - 12, b = long ? Math.max(this.px + 12, this.px + this.dir * (this.ext + 12)) : this.px + 12; this.x = a; this.w = b - a; this.h = this.c.h; this.y = this.py - this.h; this.home = this.px; }
  waiting(dt, stage) { if (this.spawning <= 0) return false; this.root(stage); this.frame(); return Foe.prototype.waiting.call(this, dt, stage); }
  appear(stage) { super.appear(stage); this.set('up'); }
  onHook() { if (this.free) { this.set('squirm'); return 'zip'; } this.set('stun'); return 'zip'; }
  onHurt() { if (this.st === 'lurk' || this.st === 'up') this.set('hurt'); }
  hurt(n, kx, ky, o) { if (this.st === 'lurk') { this.stir(); this.wakeUp(o.stage); } return super.hurt(this.free || this.st === 'limp' ? n * (this.free ? 2 : 1.4) : n, kx, ky, o); }
  wakeUp(stage) { this.set('wake'); this.dir = sign(stage.player.cx - this.px) || 1; if (heard(stage, this.px)) sfx('creak', .8, 1.3); fray(stage, this.px, this.py - 24, 8, 0, 60); }
  update(dt, stage) {
    this.t += dt; this.stT += dt; this.flash = Math.max(0, this.flash - dt); this.barT = Math.max(0, this.barT - dt); this.cd -= dt; if (this.waiting(dt, stage)) return; this.box = null; this.stage = stage;
    if (this.free) return this.crawl(dt, stage); this.root(stage); this.frame(); const c = this.c, s = this.st, p = stage.player, dx = p.cx - this.px, see = abs(dx) < c.wake + 40 && abs(p.foot - this.py) < 90 && !p.dead && !stage.cutscene, d = sign(dx) || this.dir;
    if (s === 'lurk') { if (see && abs(dx) < c.wake && !stage.resting) { this.stir(); this.wakeUp(stage); } return; }
    if (s === 'wake') { if (this.stT > .5) this.set('up'); return; }
    if (s === 'hurt') { if (this.stT > .26) this.set('up'); return; }
    if (s === 'stun') { this.lie = 1; if (this.stT > .8) this.set(this.out ? 'limp' : 'up'); return; }
    if (s === 'up') { this.ext = 0; if (this.stT > .1) this.dir = d; if (see && this.cd <= 0 && this.stT > .34) { this.set('cast'); this.max = this.span(stage, this.dir); if (heard(stage, this.px)) sfx('rustle', .8); } return; }
    if (s === 'cast') { this.k = 0; this.lie = 1; this.ext = this.max * ease(Math.min(1, this.stT / c.out)); if (this.stT > c.out) { this.set('wait'); if (heard(stage, this.px)) sfx('drop', .4); } return; }                     // 줄을 바닥에 늘어뜨린다
    if (s === 'wait') {
      this.k = 0; this.lie = 1; if (!see && this.stT > 2.2 || d !== this.dir && abs(dx) > 16 && this.stT > .35) { this.set('reel'); return; }
      if (see && this.cd <= 0 && this.stT > .18 && dx * this.dir > 8 && abs(dx) < this.ext + 26 && p.foot > this.py - 70) { this.set('draw'); if (heard(stage, this.px)) sfx('taut'); } return;
    }
    if (s === 'reel') { this.ext = Math.max(0, this.ext - dt * 420); if (this.ext <= 0) { this.set('up'); this.stT = .1; } return; }
    if (s === 'draw') { this.k = Math.min(1, this.stT / (c.draw * .72)); if (this.k < 1 && Math.random() < dt * 12) { const x = this.px + this.dir * this.ext * this.k; stage.fx.dust(x, this.ground0(stage, x)); } if (this.stT > c.draw) { this.set('snap'); this.did = false; if (heard(stage, this.px)) { sfx('twang'); sfx('lash', .8); } } return; }          // 기둥 쪽부터 일자로 펴진다
    if (s === 'snap') {
      const u = this.stT / c.snap, b = this.box = { x: Math.min(this.px + this.dir * 10, this.px + this.dir * (this.ext + 16)), y: this.py - c.low, w: this.ext + 6, h: c.low }; if (!this.did && u < .8 && stage.overlap(b, p) && p.damage(c.dmg, -this.dir, stage)) { this.did = true; p.vx = -this.dir * c.haul; p.vy = -120; fray(stage, p.cx, p.foot - 6, 6); }
      if (u >= 1) { this.set('limp'); this.lie = 0; stage.shake(1.5); for (const q of [.3, .65, 1]) { const x = this.px + this.dir * this.ext * q; stage.fx.dust(x, this.ground0(stage, x)); } } return;
    }
    if (s === 'limp') { this.k = 0; this.lie = Math.min(1, this.lie + dt * 4); if (this.stT > c.limp) { this.cd = c.cool; this.set('wait'); } return; }
  }
  // ── 태양 용접 ──
  weld(stage) { const m = this.hookAt(); this.dir = this.out ? this.dir : sign(stage.player.cx - this.px) || this.dir; this.w = 30; this.h = 18; this.x = (this.out ? m.x : this.px + this.dir * 34) - 15; this.y = this.ground0(stage, this.cx) - this.h; this.ext = Math.max(this.ext, 40); super.weld(stage); this.pulled = false; }
  fixed(dt, stage) {
    super.fixed(dt, stage); this.stage = stage; if (this.pulled || !(this.welded > 0)) return; this.root(stage); if (this.stT > .55) { this.pulled = this.free = true; sfx('snap'); sfx('twang', .8, .7); stage.shake(3); fray(stage, this.px, this.py - 18, 22, this.dir, 130); stage.fx.sparks(this.px, this.py - 20, '#ffd9a0', 10, 160); this.barT = 2; }          // 제 힘에 기둥에서 풀려 나온다
    else if (Math.random() < dt * 30) fray(stage, this.px, this.py - 16, 1, this.dir, 50);
  }
  loose() { this.set('squirm'); this.stT = .2; }
  /** 기둥에서 풀려난 뒤: 잠시 버둥거리다 기둥으로 기어가 다시 감긴다 */
  crawl(dt, stage) {
    this.root(stage); this.w = 30; this.h = 18; const s = this.st; if (s !== 'back') { this.vx *= 1 - 6 * dt; if (this.stT > 1.1) this.set('back'); } else { const d = this.px - this.cx; this.vx = sign(d) * 120; this.dir = -sign(d) || this.dir; if (abs(d) < 8) { this.free = false; this.vx = 0; this.ext = 0; this.set('up'); this.cd = .7; fray(stage, this.px, this.py - 14, 6, 0, 50); if (heard(stage, this.px)) sfx('rustle'); return; } if (this.stT > 4) { this.x = this.px - 15; } }
    this.vy = Math.min(430, this.vy + 920 * dt); stage.map.move(this, this.vx * dt, 0); const b = stage.map.move(this, 0, this.vy * dt); this.ground = b.down; if (b.down || b.up) this.vy = 0; this.sunk(stage);
  }
  die(stage, dir) { fray(stage, this.free ? this.cx : this.px, this.cy, 26, dir, 140); if (this.out) for (let i = 1; i < 6; i++) fray(stage, this.px + this.dir * this.ext * i / 5, this.py - 6, 4, dir, 70); super.die(stage, dir); stage.relics.push({ sheet: 'hawser', anim: 'post', f: 0, x: this.px, y: this.py, face: 1, ride: this.ride, off: this.off }); }
  /** 바닥에 누운 줄의 점들. k: 어디까지 펴졌는가, lie: 늘어진 정도 */
  line(stage) {
    const n = Math.max(4, Math.round(this.ext / 6)), P = [[this.px + this.dir * 8, this.py - 9]], u = this.st === 'snap' ? Math.sin(Math.min(1, this.stT / this.c.snap) * Math.PI) : 0, t = this.t;
    for (let i = 1; i <= n; i++) { const q = i / n, x = this.px + this.dir * (8 + (this.ext - 8) * q), y = this.ground0(stage, x) - 3, flat = q <= this.k ? 1 : 0, w = flat ? 0 : this.lie * Math.min(1, (1 - q) * 5 + .15) * (2.6 + 2.6 * Math.sin(i * 1.55 + this.px)); P.push([x, y - w - u * (9 + 5 * Math.sin(q * Math.PI)) - (flat && this.st === 'draw' ? 2 * (1 - q) + Math.sin(t * 60 + i) * .5 : 0)]); }
    return P;
  }
  draw(ctx, cam, stage) {
    const s = this.st, X = this.px - cam.x, Y = this.py - cam.y, sheet = this.flash > 0 ? '_white' : '', tone = this.flash > 0 ? 2 : 0; if (this.free || s === 'weld' && this.pulled) { drawChar(ctx, 'hawser', 'post', 0, X, Y, 1); return this.wriggle(ctx, cam, stage, tone, sheet); }
    if (!this.out) { const t = this.stT, [a, f] = s === 'lurk' ? ['sleep', 0] : s === 'wake' ? ['wake', t < .26 ? 0 : 1] : s === 'hurt' || s === 'stun' ? ['hurt', 0] : s === 'cast' ? ['tight', 0] : ['tense', this.t * 7 % 2]; drawChar(ctx, 'hawser', a, f, X, Y, this.dir, { sheet }); return; }
    drawChar(ctx, 'hawser', 'bare', 0, X + (s === 'weld' ? Math.sin(this.t * 60) * .7 : 0), Y, this.dir, { sheet }); const P = this.line(stage), e = P[P.length - 1]; cord(ctx, cam, P, 7, tone);
    drawChar(ctx, 'hawser', 'snake', s === 'snap' ? 2 : s === 'draw' ? (this.stT > this.c.draw * .5 ? 1 : 0) : s === 'limp' || s === 'stun' || s === 'weld' ? 3 : 0, e[0] - cam.x + this.dir * (s === 'snap' ? 6 : 2), e[1] - 2 - cam.y, this.dir, { sheet });
    if (s === 'draw' && this.flash <= 0) { ctx.globalCompositeOperation = 'lighter'; glow(ctx, e[0] - cam.x + this.dir * 5, e[1] - 6 - cam.y, 20, '#ff8a3a', .3 + this.k * .6); ctx.globalCompositeOperation = 'source-over'; }
  }
  wriggle(ctx, cam, stage, tone, sheet) {
    const t = this.t * (this.st === 'back' ? 9 : 13), x = this.cx, y = this.foot - 3, d = this.dir, P = []; for (let i = 0; i <= 12; i++) { const q = i / 12 - .5, a = this.st === 'weld' ? abs(q) * 2 : 1; P.push([x + d * q * 58, y - Math.max(0, Math.sin(t + i * .9) * 5 + 3) * a - (q > .2 ? (q - .2) * 22 * a : 0)]); }
    cord(ctx, cam, P, 7, tone); const e = P[12]; drawChar(ctx, 'hawser', 'snake', this.st === 'back' ? 0 : Math.floor(this.t * 9) % 2 ? 3 : 1, e[0] - cam.x, e[1] - 2 - cam.y, d, { sheet });
  }
}

// ───────── 빈 우의 사공 ─────────
/** 삿대의 쇠촉을 갑판에 찍고(plant) 그 반동으로 몸을 날려 찌른다(vault). 쇠촉이 박힌 순간 용접하면 삿대만 붙고 몸이 앞으로 넘어가 등이 드러난다 */
export class Coat extends River {
  constructor(x, y) { super(x, y, COAT); this.cd = .5; this.step = 0; }
  seams = [31]; shape() { return ['coat', 'idle', this.t * 5, this.face]; }
  set(s) { super.set(s === 'guard' ? 'idle' : s); }
  get metal() { const [a, f] = this.pose(), q = anchor('coat', a, f, 'tip') || [24, 0]; return { x: this.cx + this.face * q[0], y: this.foot + Math.min(-3, q[1]) }; }
  hookAt() { return { x: this.cx, y: this.foot - 42 }; }
  onHook() { this.set('stun'); this.vx = 0; return 'zip'; }
  onHurt(kx, ky, heavy) { if (this.st === 'vault' || this.st === 'plant' && !heavy) return; this.set('hurt'); this.vx = kx * .55; this.cd = Math.max(this.cd, .35); }
  hurt(n, kx, ky, o) { return super.hurt(this.welded > 0 ? n * 2 : n, kx, ky, o); }
  weld(stage) { const at = this.metal.x, dash = this.st === 'plant' || this.st === 'vault'; super.weld(stage); stage.map.move(this, at - (this.cx + this.face * this.seams[0]), 0); this.over = dash; sfx('clang', .7); sfx('cloth'); drip(stage, this.cx, this.foot - 40, 10, 90); if (dash) { stage.shake(4); sfx('thud', .7); } }
  loose() { this.set('stun'); this.stT = .2; }
  think(dt, stage, p) {
    const c = this.c, s = this.st, dx = p.cx - this.cx, dist = abs(dx), see = this.sees(stage, p), f = this.face; this.box = null; if (Math.random() < dt * 5) drip(stage, this.cx, this.foot - 26, 1, 8);
    if (s === 'stun') { this.vx *= 1 - 8 * dt; if (this.stT > .8) this.set('idle'); return; }
    if (s === 'hurt') { this.vx *= 1 - 6 * dt; if (this.stT > .32) this.set('idle'); return; }
    if (s === 'plant') {
      this.vx = 0; if (this.stT < .1 && sign(dx)) this.face = sign(dx); if (!this.stuck && this.stT > c.stick) { this.stuck = true; const m = this.metal; if (heard(stage, this.cx)) { sfx('clang', .55, 1.2); sfx('thunk', .6); } stage.fx.sparks(m.x, this.foot - 3, '#ffd9a0', 12, 150); stage.fx.dust(m.x, this.foot); stage.shake(1.5); }
      if (this.stT > c.plant) { this.set('vault'); this.vx = f * c.vault; this.vy = -c.lift; this.ground = false; this.did = false; if (heard(stage, this.cx)) { sfx('swoop'); sfx('cloth', .7); } stage.fx.dust(this.cx, this.foot); } return;
    }
    if (s === 'vault') {
      this.vx = f * c.vault * (this.stT < .3 ? 1 : .86); const b = this.box = { x: f > 0 ? this.cx : this.cx - 62, y: this.foot - 46, w: 62, h: 28 }; if (!this.did && stage.overlap(b, p) && p.damage(c.dmg, f, stage)) this.did = true;
      if (this.stT > .1 && (this.ground || this.bump)) { this.set('land'); if (this.bump) { stage.shake(3); sfx('clang', .5); this.vx = -f * 50; } stage.fx.dust(this.cx + f * 12, this.foot); stage.fx.dust(this.cx - f * 10, this.foot); if (heard(stage, this.cx)) sfx('thump', .6); } return;
    }
    if (s === 'land') { this.vx *= 1 - 9 * dt; if (this.stT > .44) { this.set('rest'); this.cd = c.cool; } return; }
    if (s === 'rest') { this.vx = 0; if (this.stT > c.rest) this.set('idle'); return; }
    if (!see) { this.vx = 0; if (s !== 'idle') this.set('idle'); return; }
    if (dist > 6 && this.stT > .08) this.face = sign(dx);
    if (this.cd <= 0 && this.ground && dist > 34 && dist < c.far && abs(p.foot - this.foot) < 76 && this.lands(stage, Math.min(dist + 34, 146)) && stage.map.clear(this.cx, this.foot - 34, p.cx, p.cy)) { this.stuck = false; this.set('plant'); if (heard(stage, this.cx)) sfx('creak', .5, 1.4); return; }
    const go = dist > c.far * .8 ? 1 : dist < c.near ? -1 : 0, w = this.face * go; if (go && !this.edge(stage, w, 20)) { this.vx = w * c.walk * (go < 0 ? .8 : 1); this.step += abs(this.vx) * dt / 5.8 * go; } else this.vx = 0; if (abs(this.vx) > 4 !== (s === 'walk')) this.set(this.vx ? 'walk' : 'idle');
  }
  /** d 만큼 날아간 자리에 디딜 것이 있는가 */
  lands(stage, d) { return abs(stage.map.floor(this.cx + this.face * d, this.foot - 30) - this.foot) < 60; }
  die(stage, dir) { super.die(stage, dir); drip(stage, this.cx, this.cy, 22, 150); sfx('cloth'); stage.relics.push({ sheet: 'coat', anim: 'fall', f: t => t < .16 ? 0 : 1, x: this.cx, y: this.foot, face: this.face, life: 1.5, drop: true }); }
  pose() {
    const s = this.st, t = this.stT; if (s === 'weld') return ['stuck', this.t * 7 % 4]; if (s === 'hurt' || s === 'stun') return ['hurt', 0]; if (s === 'plant') return ['plant', t < COAT.stick ? 0 : t < COAT.stick + .14 ? 1 : 2]; if (s === 'vault') return ['vault', t < .09 ? 0 : t < .34 ? 1 : 2]; if (s === 'land') return ['land', t < .26 ? 0 : 1];
    if (s === 'walk') return ['walk', this.step]; return ['idle', this.t * 5];
  }
  draw(ctx, cam) {
    const [a, f] = this.pose(); this.look(ctx, cam, 'coat', a, f); const q = anchor('coat', a, f, 'eye'), hot = this.st === 'plant' || this.st === 'vault'; if (!q || this.flash > 0 || this.st === 'hurt' || this.st === 'stun') return; const x = this.cx + q[0] * this.face - cam.x, y = this.foot + q[1] - cam.y;          // 두건 속의 불빛 하나
    ctx.fillStyle = hot ? '#ffb84a' : '#5fe0cc'; ctx.dots(x, y, -2, -1, 3, 2); ctx.fillStyle = hot ? '#fff3b8' : '#e2fff4'; ctx.dots(x, y, -1, -1, 1, 1); ctx.globalCompositeOperation = 'lighter'; glow(ctx, x, y, hot ? 20 : 12, hot ? '#ff8a3a' : '#38c8b8', hot ? .8 : .5); if (this.st === 'plant' && this.stuck) { const m = this.metal; glow(ctx, m.x - cam.x, m.y - cam.y, 22, '#ff8a3a', .7 + .3 * Math.sin(this.t * 40)); } ctx.globalCompositeOperation = 'source-over';
  }
}

// ───────── 뱃전 따개비 ─────────
/** 배 밑에 붙어 있다가 배가 기울면 양끝에서 기어오른다. 하나하나는 약하지만 무리로 몰려온다. 거두기로 모으고, 물로 쳐 낼 수 있다 */
export class Barnacle extends River {
  constructor(x, y) { super(x, y, BARNACLE); this.cd = R(.2, .8); this.step = Math.random() * 6; }
  melts = [0]; shape() { return ['barnacle', 'climb', 1, this.face]; }
  /** 배가 기울기 전에는 나오지 않는다 */
  get lead() { return this.ride === undefined || !!this.ride?.nest && !this.ride.tipped; }
  set(s) { super.set(s === 'guard' ? 'idle' : s); }
  appear(stage) { super.appear(stage); this.set('climb'); this.face = sign(stage.player.cx - this.cx) || 1; if (stage.water && this.ride) stage.water.spray(this.cx, stage.water.at(this.cx), 6, 110, 40); }
  hurt(n, kx, ky, o) { const shut = !['stun', 'hop', 'rest'].includes(this.st) && !(this.welded > 0); if (shut) sfx('shell', .4, R(.7, .9)); return super.hurt(shut ? Math.ceil(n * this.c.shell) : n, kx, ky, o); }
  onHook() { this.set('stun'); this.vx = 0; return 'zip'; }
  onHurt(kx, ky) { this.set('hurt'); this.vx = kx * 1.5; this.vy = Math.min(-90, ky); }
  think(dt, stage, p) {
    const c = this.c, s = this.st, dx = p.cx - this.cx, dist = abs(dx), see = this.sees(stage, p); this.box = null; const slide = this.deck && abs(this.deck.tilt) > .07 ? this.deck.tilt * 260 : 0;          // 기운 갑판에서는 낮은 쪽으로 미끄러진다
    if (s === 'climb') { this.vx = 0; if (this.stT > .36) this.set('idle'); return; }
    if (s === 'stun') { this.vx *= 1 - 8 * dt; if (this.stT > .7) this.set('idle'); return; }
    if (s === 'hurt') { this.vx *= 1 - 3 * dt; if (this.stT > .3 && this.ground) this.set('idle'); return; }
    if (s === 'crouch') { this.vx = slide * .5; if (this.stT < .1 && sign(dx)) this.face = sign(dx); if (this.stT > c.crouch) { this.set('hop'); this.vx = this.face * c.hop; this.vy = -c.lift; this.ground = false; this.did = false; if (heard(stage, this.cx)) sfx('shell', .7, R(.9, 1.2)); } return; }
    if (s === 'hop') { const b = this.box = { x: this.x - 2, y: this.y - 6, w: this.w + 4, h: this.h + 6 }; if (!this.did && stage.overlap(b, p) && p.damage(c.dmg, this.face, stage)) this.did = true; if (this.stT > .1 && this.ground) { this.set('rest'); this.vx = 0; stage.fx.dust(this.cx, this.foot); } return; }
    if (s === 'rest') { this.vx = slide * .5; if (this.stT > c.rest) { this.cd = c.cool; this.set('idle'); } return; }
    if (!see) { this.vx = slide; return; } if (dist > 6) this.face = sign(dx);
    if (this.cd <= 0 && this.ground && dist < c.near && abs(p.foot - this.foot) < 60) { this.set('crouch'); return; }
    const push = stage.foes.reduce((a, f) => f !== this && f instanceof Barnacle && f.alive && !f.spawning && abs(f.cx - this.cx) < 15 && abs(f.foot - this.foot) < 14 ? a + (sign(this.cx - f.cx) || (this.step > 3 ? 1 : -1)) * 26 : a, 0), go = dist > c.near * .7 ? this.face * c.walk : 0;          // 서로 겹치지 않게 비켜선다
    this.vx = (this.edge(stage, sign(go) || 1, 12) ? 0 : go) + push + slide; this.step += abs(this.vx) * dt / 4.4;
  }
  loose() { this.set('stun'); this.stT = .2; }
  die(stage, dir) { this.alive = false; stage.kills++; stage.fx.sparks(this.cx, this.cy, '#f59a72', 8, 160); stage.fx.spark(this.cx, this.cy); stage.fx.charge(this.cx, this.cy, this.c.drop); for (let i = 0; i < 9; i++) stage.fx.p.push({ x: this.cx + R(-6, 6), y: this.cy + R(-5, 5), vx: R(-110, 110) + dir * 50, vy: R(-220, -40), g: 620, l: R(.5, 1), c: ['#776c84', '#aea3ac', '#ded2c6', '#cf4f4e'][i % 4], z: i % 3 ? 2 : 3, solid: 1 }); sfx('shell'); sfx('crack', .5, 1.4); stage.shake(1.5); }
  pose() {
    const s = this.st, t = this.stT; if (s === 'weld') return ['stuck', this.t * 9 % 4]; if (s === 'hurt' || s === 'stun') return ['hurt', 0]; if (s === 'climb') return ['climb', t < .12 ? 0 : t < .24 ? 1 : 2]; if (s === 'crouch') return ['crouch', t < .14 ? 0 : 1]; if (s === 'hop') return ['hop', this.vy < -60 ? 0 : 1]; if (s === 'rest') return t < .16 ? ['hop', 2] : ['idle', this.t * 3];
    return abs(this.vx) > 8 ? ['walk', this.step] : ['idle', this.t * 3];
  }
  draw(ctx, cam) { const [a, f] = this.pose(); this.look(ctx, cam, 'barnacle', a, f, this.st === 'climb' ? (1 - Math.min(1, this.stT / .24)) * 9 : 0); }
}

Object.assign(FOES, { r: Hawser, u: Coat, k: Barnacle });
