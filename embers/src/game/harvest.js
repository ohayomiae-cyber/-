// 4스테이지의 몹. 볏짚 사냥개와 겨나방은 쇠붙이가 없어 태양 용접(weld.js)으로 몸을 조금 녹여서 붙이고, 농부 로봇과 바퀴 로봇은 온몸이 쇠라 낫 끝과 바퀴를 그대로 용접한다
import { HOUND, FARMER, MOTH, WHEEL, SIGN } from './tuning.js';
import { FOES, Foe, drawSign } from './foes.js';
import { anchor, drawChar, glow } from '../core/assets.js';
import { roof } from './weld.js';
import { CORD, shine } from './thread.js';
import { sfx } from '../core/audio.js';

const sign = Math.sign, abs = Math.abs, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), R = (a, b) => a + Math.random() * (b - a);
const STALK = ['#5d3626', '#8a5a34', '#b98242', '#dcae5e', '#f6d68c'], ASH = ['#4a2c20', '#7a4c2c', '#a8743c'];
/** 볏짚 부스러기. dir: 날아가는 쪽 */
export function chaff(stage, x, y, n = 8, dir = 0, v = 90) { for (let i = 0; i < n; i++) stage.fx.p.push({ x: x + R(-7, 7), y: y + R(-8, 8), vx: R(-v, v) + dir * R(10, v), vy: R(-v * 1.5, -v * .2), g: 420, l: R(.4, 1), c: STALK[1 + i % 4], z: i % 3 ? 2 : 3, solid: 1 }); }
/** 공중에 뜬 채 천천히 가라앉는 낟알 가루 */
export function powder(stage, x, y, n = 3, w = 14) { for (let i = 0; i < n; i++) stage.fx.p.push({ x: x + R(-w, w), y: y + R(-4, 4), vx: R(-14, 14), vy: R(4, 34), g: 26, l: R(.5, 1.2), c: ['#f6d68c', '#dcae5e', '#fff0c0'][i % 3], z: 1 + (i % 4 === 0) }); }
const heard = (stage, x, r = 330) => abs(x - stage.player.cx) < r;

class Hand extends Foe {
  hue = 'G';
  look(ctx, cam, name, a, f, dy = 0) { drawChar(ctx, name, a, f, this.cx - cam.x, this.foot + dy - cam.y, this.face, { sheet: this.flash > 0 ? '_white' : '' }); }
  /** 앞이 막혔거나 낭떠러지인가 */
  shut(stage, d = 18) { return this.bump || this.edge(stage, this.face, d); }
  sees(stage, p) { return abs(p.cx - this.cx) < this.c.sight && abs(p.foot - this.foot) < 110 && !p.dead && !stage.cutscene; }
}
class Straw extends Hand {
  ash = ASH;
  die(stage, dir) { this.alive = false; this.box = null; stage.kills++; chaff(stage, this.cx, this.cy, 26, dir, 150); stage.fx.smoke(this.cx, this.cy, 10, ['#604c2a', '#a8803c', '#f0c45e']); stage.fx.sparks(this.cx, this.cy, '#ffd66b', 10, 190); stage.fx.spark(this.cx, this.cy); stage.fx.charge(this.cx, this.cy, this.c.drop); stage.shake(3); stage.freeze(.045); sfx('straw'); }
}
class Robot extends Hand {
  die(stage, dir) { super.die(stage, dir); stage.fx.smoke(this.cx, this.cy, 12, ['#1d2430', '#3a4356', '#6b6c84']); stage.fx.sparks(this.cx, this.cy, '#ffb84a', 16, 230); for (let i = 0; i < 9; i++) stage.fx.p.push({ x: this.cx + R(-8, 8), y: this.cy + R(-12, 12), vx: R(-110, 110) + dir * 60, vy: R(-260, -60), g: 620, l: R(.6, 1.1), c: ['#b6bfcc', '#7a8399', '#e8963c', '#e9d9b0'][i % 4], z: 2 + i % 2, solid: 1 }); sfx('clang', .7); }
  /** 굴뚝에서 나오는 김 */
  puff(stage, sheet, n = 1) { const [a, f] = this.pose(), q = anchor(sheet, a, f, 'pipe'); if (q) for (let i = 0; i < n; i++) stage.fx.p.push({ x: this.cx + q[0] * this.face, y: this.foot + q[1], vx: -this.face * R(6, 30), vy: R(-46, -20), g: -20, l: R(.4, .9), c: ['#b6bfcc', '#8d95a8', '#5a6278'][Math.random() * 3 | 0], z: 2 + (Math.random() < .4) }); }
}

// ───────── 볏짚 사냥개 ─────────
/** 앞발로 바닥을 두 번 긁고 곧장 내달린다. 앞발을 녹여 붙이면 몸만 앞으로 쏠려 한 바퀴 구른다 */
export class Hound extends Straw {
  constructor(x, y) { super(x, y, HOUND); this.cd = .5; this.step = 0; }
  melts = [14.7, 18.7]; shape() { return ['hound', 'idle', this.t * 5, this.face]; }
  set(s) { super.set(s === 'guard' ? 'idle' : s); }
  onHook() { this.set('stun'); this.vx = 0; return 'zip'; }
  onHurt(kx, ky, heavy) { if (this.st === 'dash') return; if (this.st === 'tired' && !heavy) { this.vx = kx * .3; return; } this.set('hurt'); this.vx = kx * .8; this.vy = Math.min(this.vy, ky * .7); }
  think(dt, stage, p) {
    const c = this.c, s = this.st, dx = p.cx - this.cx, dist = abs(dx), see = this.sees(stage, p); this.box = null;
    if (s === 'stun') { this.vx *= 1 - 8 * dt; if (this.stT > .8) this.rest(); return; }
    if (s === 'hurt') { this.vx *= 1 - 6 * dt; if (this.stT > .3) this.rest(.35); return; }
    if (s === 'scratch') {                                               // 두 번 긁는다. 그 사이에 방향이 굳는다
      this.vx = 0; const n = this.stT > c.warn * .5 ? 2 : 1; if (n === 1 && sign(dx) && this.stT < .1) this.face = sign(dx); if (this.scrape !== n && this.stT > (n - 1) * c.warn * .5 + .14) { this.scrape = n; if (heard(stage, this.cx)) sfx('scrape', .9, n === 2 ? 1.12 : 1); for (let i = 0; i < 9; i++) stage.fx.p.push({ x: this.cx + this.face * 15, y: this.foot - 2, vx: -this.face * R(20, 130), vy: R(-120, -20), g: 460, l: R(.25, .55), c: ['#8a5a34', '#5d3626', '#dcae5e'][i % 3], z: 1 + i % 2 }); }
      if (this.stT > c.warn) { this.set('dash'); this.left = c.reach; this.did = false; if (heard(stage, this.cx)) sfx('pounce'); } return;
    }
    if (s === 'dash') {
      this.vx = this.face * c.dash; this.left -= c.dash * dt; stage.wheat?.part(this.cx, this.foot, 34, this.vx); if (Math.random() < dt * 40) chaff(stage, this.cx - this.face * 16, this.foot - 6, 1, -this.face, 60);
      const b = this.box = { x: this.cx - 8 + this.face * 12, y: this.foot - 32, w: 20, h: 28 }; if (!this.did && stage.overlap(b, p) && p.damage(c.dmg, this.face, stage)) this.did = true;
      if (this.left <= 0 || this.shut(stage, 26)) { if (this.bump) { stage.shake(3); stage.fx.dust(this.cx + this.face * 16, this.foot); this.vx = -this.face * 60; this.set('daze'); } else this.set('skid'); } return;
    }
    if (s === 'skid') { this.vx *= 1 - 8 * dt; if (this.shut(stage, 18)) this.vx = 0; if (Math.random() < dt * 30 && abs(this.vx) > 40) stage.fx.puff(this.cx + this.face * 12, this.foot - 3); if (this.stT > .34) this.set('tired'); return; }
    if (s === 'daze') { this.vx *= 1 - 5 * dt; if (this.stT > .45) this.set('tired'); return; }
    if (s === 'tired') { this.vx = 0; if (this.stT > c.tired) this.rest(.2); return; }
    if (!see) { this.vx = 0; if (s !== 'idle') this.set('idle'); return; }
    if (dist > 6 && this.stT > .1) this.face = sign(dx); if (this.cd <= 0 && dist < c.reach * .86 && dist > 30 && this.ground && stage.map.clear(this.cx, this.foot - 20, p.cx, p.cy)) { this.set('scratch'); this.scrape = 0; if (heard(stage, this.cx)) sfx('snarl'); return; }
    const go = dist > c.reach * .7 ? 1 : dist < c.near ? -1 : 0, w = this.face * go; if (go && !this.edge(stage, w, 22)) { this.vx = w * c.walk * (go < 0 ? .7 : 1); this.step += abs(this.vx) * dt / 8.3 * go; } else this.vx = 0; if (abs(this.vx) > 4 !== (s === 'run')) this.set(this.vx ? 'run' : 'idle');
  }
  rest(cd = this.c.cool) { this.cd = cd; this.set('idle'); }
  // 앞발이 녹아 붙는 순간 몸이 앞으로 쏠려 한 바퀴 구르고, 앞발이 붙은 자리 너머에 거꾸로 엎어진다
  weld(stage) { super.weld(stage); const a = this.cx + this.face * 52; this.flip = stage.map.solidPx(a, this.foot - 12) || stage.map.floor(this.cx + this.face * 36, this.foot - 8) > this.foot + 8 ? 0 : 1; if (this.flip) { stage.fx.dust(this.cx + this.face * 17, this.foot); sfx('swoop', .7); } }
  settleOn(stage) { if (!this.flip) super.settleOn(stage); }
  fixed(dt, stage) {
    super.fixed(dt, stage); if (!this.flip || !(this.welded > 0) || this.stT < .36) return; this.flip = 0; this.x += this.face * 34.6; this.face *= -1; stage.fx.dust(this.cx, this.foot); chaff(stage, this.cx, this.foot - 6, 10, -this.face, 80); stage.shake(3); sfx('straw', .8); sfx('thud', .7);
  }
  loose() { this.flip = 0; this.set('stun'); this.stT = .3; }
  pose() {
    const s = this.st, t = this.stT; if (s === 'weld') return this.flip ? ['flip', Math.min(3, Math.floor(t / .09))] : ['stuck', this.t * 7 % 4]; if (this.stage?.caught === this) return ['skid', this.t * 14 % 2]; if (s === 'hurt') return ['hurt', 0]; if (s === 'stun' || s === 'daze') return t < .12 ? ['hurt', 0] : ['daze', t * 11 % 4]; if (s === 'tired') return ['pant', this.t * 9 % 4];
    if (s === 'scratch') { const u = t % (HOUND.warn / 2); return ['scratch', u < .14 ? 0 : u < .22 ? 1 : 2]; } if (s === 'dash') return ['dash', this.t * 16 % 4]; if (s === 'skid') return ['skid', t < .16 ? 0 : 1]; if (s === 'run') return ['run', this.step]; return ['idle', this.t * 6];
  }
  draw(ctx, cam, stage) { this.stage = stage; const [a, f] = this.pose(); this.look(ctx, cam, 'hound', a, f); const e = this.st === 'scratch' && this.flash <= 0 && anchor('hound', a, f, 'eye'); if (e) shine(ctx, () => glow(ctx, this.cx + this.face * e[0] - cam.x, this.foot + e[1] - cam.y, 26, '#ff8a3a', .3 + this.stT / HOUND.warn * .6)); }
}

// ───────── 농부 로봇 ─────────
/** 밭을 오가며 낫질을 한다. 눈이 붉어지면 낫을 뒤로 끌어당겼다가 쭉 늘어나는 팔로 발밑을 훑는다. 바닥에 박힌 낫을 그대로 용접하면 뽑지 못한다 */
export class Farmer extends Robot {
  constructor(x, y) { super(x, y, FARMER); this.set('work'); this.cd = .7; this.step = 0; this.goT = 0; this.way = -1; }
  seams = [51]; shape() { return ['farmer', 'idle', this.t * 4, this.face]; }
  get metal() { return this.st === 'weld' || this.st === 'plant' ? super.metal : { x: this.cx + this.face * 24, y: this.foot - 40 }; }
  set(s) { super.set(s === 'guard' ? 'idle' : s); }
  hookAt() { return { x: this.cx + this.face * 4, y: this.foot - 42 }; }
  onHurt(kx, ky, heavy) { if (['sweep', 'wind'].includes(this.st) && !heavy) return; if (this.st === 'plant') { this.vx = 0; return; } this.set('hurt'); this.vx = kx * .5; this.cd = Math.max(this.cd, .4); }
  onHook() { this.set('stun'); this.vx = 0; return 'zip'; }
  weld(stage) { super.weld(stage); sfx('clang', .6); }
  think(dt, stage, p) {
    const c = this.c, s = this.st, dx = p.cx - this.cx, dist = abs(dx), W = stage.wheat, see = this.sees(stage, p), y = this.foot, f = this.face; this.box = null; if (Math.random() < dt * (s === 'warn' || s === 'wind' ? 46 : 3)) this.puff(stage, 'farmer');
    if (s === 'stun') { this.vx = 0; if (this.stT > .85) this.set('idle'); return; }
    if (s === 'hurt') { this.vx *= 1 - 6 * dt; if (this.stT > .34) this.set('idle'); return; }
    if (s === 'warn') { this.vx = 0; if (this.stT < .12 && sign(dx)) this.face = sign(dx); W?.lay(this.cx - f * 40, this.cx + f * (c.reach + 16), y, -f, Math.min(1, this.stT * 4)); if (this.stT > c.warn) this.set('wind'); return; }          // 뒤로 끄는 낫에 이삭이 한쪽으로 눕는다
    if (s === 'wind') { this.vx = 0; W?.lay(this.cx - 46, this.cx + f * (c.reach + 16), y, -f); if (this.stT > c.wind) { this.set('sweep'); this.did = false; if (heard(stage, this.cx)) { sfx('scythe', .8, .8); sfx('servo', .7); } } return; }
    if (s === 'sweep') {
      const k = Math.min(1, this.stT / .12), w = 18 + (c.reach - 18) * k; W?.lay(this.cx - 10, this.cx + f * (w + 22), y, f, 1.1); const b = this.box = { x: f > 0 ? this.cx : this.cx - w, y: y - c.low, w, h: c.low }; if (!this.did && stage.overlap(b, p) && p.damage(c.dmg, f, stage)) this.did = true;
      if (this.stT > .16) { this.set('plant'); stage.shake(2); if (heard(stage, this.cx)) sfx('clang', .5, .8); stage.fx.dust(this.cx + f * 51, y); stage.fx.sparks(this.cx + f * 51, y - 3, '#ffd9a0', 9, 130); } return;
    }
    if (s === 'plant') { this.vx = 0; if (this.stT > c.plant) { this.set('idle'); this.cd = c.cool; stage.fx.dust(this.cx + f * 51, y); } return; }
    if (!see) {                                                          // 밭일: 몇 걸음 가서 낫질을 하고 돌아선다
      this.goT -= dt; if (this.goT < 0) { this.mow = !this.mow; this.goT = this.mow ? R(1.6, 2.6) : R(1, 1.9); if (!this.mow && abs(this.cx - this.home) > 40) this.way = sign(this.home - this.cx); } if (this.mow) { this.vx = 0; W?.lay(this.cx + f * 14, this.cx + f * 44, y, f * Math.sin(this.t * 6), .6); return; }
      if (this.bump || this.edge(stage, this.way, 20)) this.way *= -1; this.face = this.way; this.vx = this.way * c.walk * .7; this.step += abs(this.vx) * dt / 6; return;
    }
    this.mow = false; if (dist > 5) this.face = sign(dx); const go = dist > c.near ? 1 : dist < 26 ? -1 : 0, w = this.face * go; this.vx = go && !this.edge(stage, w, 20) ? w * c.walk * (go < 0 ? .7 : 1) : 0; this.step += abs(this.vx) * dt / 6 * go; if (abs(this.vx) > 8) W?.part(this.cx, y, 20, this.vx);
    if (this.cd <= 0 && this.ground && dist < c.reach + 2 && abs(p.foot - y) < 70 && this.stT > .15) { this.set('warn'); if (heard(stage, this.cx)) { sfx('servo'); sfx('red', .6); } }
  }
  loose() { this.set('stun'); this.stT = .3; }
  pose() {
    const s = this.st, t = this.stT; if (s === 'weld') return ['stuck', this.t * 7 % 4]; if (s === 'hurt' || s === 'stun') return ['hurt', 0]; if (s === 'warn') return ['warn', t < .16 ? 0 : 1]; if (s === 'wind') return ['wind', t < .12 ? 0 : 1];
    if (s === 'sweep') return ['sweep', t < .05 ? 0 : t < .12 ? 1 : 2]; if (s === 'plant') return ['plant', this.t * 5 % 2]; if (this.mow && this.st !== 'idle' || this.mow) return ['mow', this.t * 5]; return abs(this.vx) > 6 ? ['walk', ((this.step % 8) + 8) % 8] : ['idle', this.t * 6];
  }
  draw(ctx, cam) { const [a, f] = this.pose(); this.look(ctx, cam, 'farmer', a, a === 'mow' ? Math.floor(f) % 4 : f); const red = ['warn', 'wind', 'sweep'].includes(this.st) || this.st === 'weld', q = this.flash > 0 || this.st === 'hurt' || this.st === 'stun' ? null : anchor('farmer', a, a === 'mow' ? Math.floor(f) % 4 : f, 'eye'); if (q) shine(ctx, () => glow(ctx, this.cx + q[0] * this.face - cam.x, this.foot + q[1] - cam.y, red ? 26 : 16, red ? '#ff5a3c' : '#ffb84a', red ? .7 + .3 * Math.sin(this.t * 30) : .45)); }
}

// ───────── 겨나방 ─────────
/** 천장 가까이 떠다니다가 낟알 가루를 털고 비스듬히 내리꽂힌다. 떠 있는 동안 태양 용접을 하면 날개를 편 채 금빛 실에 묶인다 */
export class Moth extends Straw {
  constructor(x, y) { super(x, y, MOTH); this.set('hover'); this.cd = 1; this.gy = y; this.ph = Math.random() * 6; }
  melts = [0]; get aloft() { return !['grub', 'land'].includes(this.st) && !(this.st === 'weld' && !this.hung); } get floats() { return this.aloft; }
  get lift() { return this.aloft || this.st === 'weld' && this.hung ? MOTH.body : 0; }
  get metal() { return this.aloft || this.hung ? { x: this.cx - this.face * 5, y: this.foot - 26 } : super.metal; }
  set(s) { super.set(s === 'guard' ? 'hover' : s); }
  shape() { return ['moth', 'fly', this.t * 14, this.face]; }
  drawSign(ctx, cam) { drawSign(ctx, cam, this.cx, this.foot + MOTH.body, 1 - this.spawning / SIGN, this.t, this.shape(), this.hue, this.c.tall); }
  onHook() { this.set('stun'); this.vx = this.vy = 0; return 'zip'; }
  onHurt(kx, ky) { if (this.st === 'grub') { this.vx = kx * .3; return; } this.set('fall'); this.vx = kx * .7; this.vy = Math.min(-70, ky); }
  strain(dt, stage) { const v = this.vy; super.strain(dt, stage); if (this.aloft) this.vy = 0; else this.vy = v; }
  weld(stage) {
    const up = this.aloft, m = this.metal; super.weld(stage); this.box = null; this.vx = this.vy = 0; if (!up) return; const r = roof(stage, m.x, m.y); this.hung = { x: m.x, y: this.foot, t: 0, ...r }; sfx('pluck', .8); stage.fx.sparks(m.x, r.roof ? r.top : m.y - 60, CORD[3], 16, 180); powder(stage, this.cx, this.cy, 14, 20);
  }
  fixed(dt, stage) { super.fixed(dt, stage); const h = this.hung; if (!h) return; h.t += dt; const b = Math.exp(-h.t * 1.8); this.put(h.x + this.face * 5 + Math.sin(h.t * 7) * 7 * b, h.y + Math.sin(h.t * 12) * 4 * b); }
  loose() { this.hung = null; this.vx = this.vy = 0; this.cd = this.c.cool; this.set('fall'); }
  put(x, foot) { this.x = x - this.w / 2; this.y = foot - this.h; }
  update(dt, stage) {
    this.t += dt; this.stT += dt; this.flash = Math.max(0, this.flash - dt); this.barT = Math.max(0, this.barT - dt); this.cd -= dt; if (this.waiting(dt, stage)) return;
    const p = stage.player, c = this.c, s = this.st, dx = p.cx - this.cx, see = this.sees(stage, p) || abs(dx) < c.sight && abs(p.cy - this.cy) < 230 && !p.dead && !stage.cutscene, m = stage.map; this.box = null;
    if (s === 'hover') {
      const a = stage.arena?.d, top = see ? Math.max(this.lid(stage), Math.min(m.floor(p.cx, p.cy), p.foot + 40) - c.up) : this.gy, gx = see ? p.cx + (sign(this.cx - p.cx) || 1) * 84 : this.home, x0 = a ? (a.x0 + 2) * 16 : 20, x1 = a ? a.x1 * 16 : m.pw - 20, ax = clamp(gx, x0, x1) - this.cx, ay = top + Math.sin(this.t * 2.6 + this.ph) * 7 - this.foot, vx = clamp(ax * 2, -c.fly, c.fly), vy = clamp(ay * 3, -c.fly, c.fly);
      this.vx += (vx - this.vx) * Math.min(1, dt * 4); this.vy += (vy - this.vy) * Math.min(1, dt * 4); m.move(this, this.vx * dt, 0); m.move(this, 0, this.vy * dt, { drop: true }); if (see && abs(dx) > 4) this.face = sign(dx);
      if (see && this.cd <= 0 && this.stT > .3 && this.foot < p.y + 6 && m.clear(this.cx, this.cy, p.cx, p.cy)) { this.set('shed'); if (heard(stage, this.cx)) sfx('flutter'); } return;
    }
    if (s === 'shed') { this.vx *= 1 - 5 * dt; this.vy *= 1 - 5 * dt; m.move(this, this.vx * dt, this.vy * dt, { drop: true }); if (abs(dx) > 4) this.face = sign(dx); if (Math.random() < dt * 60) powder(stage, this.cx, this.foot - 6, 2, 18); if (this.stT > c.shed) { this.set('aim'); const ty = Math.min(m.floor(p.cx, p.cy), p.foot + 12), tx = p.cx + this.face * 14, l = Math.hypot(tx - this.cx, ty - this.foot) || 1; this.v = [(tx - this.cx) / l, (ty - this.foot) / l]; this.goal = ty; } return; }
    if (s === 'aim') { if (this.stT > c.aim) { this.set('dive'); this.did = false; if (heard(stage, this.cx)) sfx('swoop'); } return; }
    if (s === 'dive') {
      const r = m.move(this, this.v[0] * c.dive * dt, 0), q = m.move(this, 0, this.v[1] * c.dive * dt, { drop: this.foot < this.goal - 6 }); if (Math.random() < dt * 60) powder(stage, this.cx, this.cy, 1, 6); const b = this.box = { x: this.cx - 11, y: this.cy - 10, w: 22, h: 24 }; if (!this.did && stage.overlap(b, p) && p.damage(c.dmg, this.face, stage)) this.did = true;
      if (q.down || r.left || r.right || this.stT > 1.2) this.crash(stage, q.down); return;
    }
    if (s === 'fall' || s === 'stun') { if (s === 'stun') { if (this.stT > .9) this.set('fall'); return; } this.vy = Math.min(420, this.vy + 880 * dt); this.vx *= 1 - 2 * dt; const r = m.move(this, this.vx * dt, 0), q = m.move(this, 0, this.vy * dt); if (q.down) this.crash(stage, true, .5); if (this.y > m.ph + 40) this.alive = false; return; }
    if (s === 'grub') { this.vy = Math.min(420, this.vy + 880 * dt); this.vx *= 1 - 7 * dt; const q = m.move(this, this.vx * dt, this.vy * dt); if (q.down) this.vy = 0; if (this.stT > c.tired) { this.set('hover'); this.cd = c.cool * R(.8, 1.3); this.vy = -90; if (heard(stage, this.cx)) sfx('flutter', .7); } }
  }
  /** 머리 위의 천장보다 높이 올라가지 않는다 */
  lid(stage) { const h = stage.map.ray(this.cx, this.cy, 0, -1, 200); return h ? h.y + 50 : 40; }
  crash(stage, floor, k = 0) { this.set(floor ? 'grub' : 'fall'); this.stT = this.c.tired * k; this.vx = this.vy = 0; if (floor) { stage.fx.dust(this.cx, this.foot); chaff(stage, this.cx, this.foot - 6, 7, 0, 80); if (heard(stage, this.cx)) sfx('straw', .7); } }
  pose() {
    const s = this.st, t = this.t; if (s === 'weld') return this.hung ? ['pin', t * 8 % 4] : ['grub', t * 6 % 3]; if (s === 'shed') return ['shed', t * 18 % 4]; if (s === 'aim') return ['aim', this.stT < .1 ? 0 : 1]; if (s === 'dive') return ['dive', t * 20 % 2]; if (s === 'grub') return ['grub', t * 5 % 3]; if (s === 'fall') return ['hurt', 0]; if (s === 'stun') return ['shed', t * 22 % 4]; return ['fly', t * 14];
  }
  draw(ctx, cam) { const [a, f] = this.pose(); this.look(ctx, cam, 'moth', a, f, this.lift); if ((this.st === 'shed' || this.st === 'aim') && this.flash <= 0) shine(ctx, () => glow(ctx, this.cx - cam.x, this.cy - cam.y, 40, '#d9992b', .25 + this.stT * .5)); }
}

// ───────── 바퀴 로봇 ─────────
/** 몸통이 트랙터 바퀴다. 짧은 다리로 걸어 다니다가, 가까운 것끼리 줄을 맞춰 머리와 다리를 접어 넣고 굴러온다. 맨 앞의 하나를 바닥에 용접하면 뒤따르던 바퀴들이 부딪혀 흩어진다 */
export class Wheelbot extends Robot {
  constructor(x, y) { super(x, y, WHEEL); this.set('walk'); this.cd = R(.8, 1.4); this.step = 0; this.roll = 0; }
  seams = [6, -6]; shape() { return ['wheelbot', 'idle', this.t * 4, this.face]; }
  set(s) { super.set(s === 'guard' ? 'walk' : s); this.size(['roll', 'lie', 'haul', 'tumble', 'daze'].includes(s) ? this.c.low : this.c.h); }
  size(h) { const f = this.foot; this.h = h; this.y = f - h; }
  onHook() { this.set('stun'); this.vx = 0; return 'zip'; }
  onHurt(kx, ky) { if (this.st === 'haul') return; this.set('hurt'); this.vx = kx; this.vy = Math.min(this.vy, ky); }
  /** 굴러가는 쪽. 멈춰 있으면 0 */
  get way() { return this.st === 'roll' ? this.face : this.st === 'haul' ? sign(this.pull || 0) : 0; }
  /** 바닥에 붙은 것에 부딪혀 튕겨 나간다 */
  scatter(stage, dir) { this.pull = 0; this.set('tumble'); this.face = -dir; this.vx = dir * R(70, 150); this.vy = R(-240, -170); this.y -= 2; this.ground = false; this.hp -= this.c.knock; this.flash = .09; this.barT = 2.5; stage.fx.sparks(this.cx, this.cy, '#ffb84a', 14, 200); sfx('clang', .8); stage.shake(2.5); if (this.hp <= 0) this.die(stage, dir); }
  /** 앞에 붙어 있는 것이 있는가 */
  jam(stage) { const d = this.way; return d && stage.foes.find(q => q !== this && q.alive && q.welded > 0 && abs(q.foot - this.foot) < 24 && (q.cx - this.cx) * d > -6 && abs(q.cx - this.cx) < 19); }
  /** 같이 구를 바퀴들을 모은다. 앞에 선 것부터 차례로 구른다 */
  rally(stage, dir) { const m = stage.foes.filter(f => f instanceof Wheelbot && f.alive && !f.spawning && !(f.welded > 0) && f !== stage.caught && abs(f.foot - this.foot) < 8 && abs(f.cx - this.cx) < 150 && f.st === 'walk').sort((a, b) => (b.cx - a.cx) * dir); m.forEach((f, i) => { f.face = dir; f.wait = f.c.lie + i * f.c.gap; f.set('lie'); }); if (heard(stage, this.cx)) sfx('servo', .8, 1.2); }
  think(dt, stage, p) {
    const c = this.c, s = this.st, dx = p.cx - this.cx, dist = abs(dx), see = this.sees(stage, p); this.box = null;
    if (s === 'stun') { this.vx = 0; if (this.stT > .8) this.up(); return; }
    if (s === 'hurt') { this.vx *= 1 - 5 * dt; if (this.stT > .3 && this.ground) this.up(.4); return; }
    if (s === 'tumble') { if (this.ground && this.stT > .15) { this.vx *= 1 - 9 * dt; if (abs(this.vx) < 14) this.set('daze'); } this.spin(dt); return; }
    if (s === 'daze') { this.vx = 0; if (this.stT > 1.3) this.set('rise'); return; }
    if (s === 'rise') { this.vx = 0; if (this.stT > .3) this.up(c.cool); return; }
    if (s === 'lie') { this.vx = 0; if (this.stT > this.wait) { this.set('roll'); this.left = c.reach; this.did = false; if (heard(stage, this.cx)) sfx('tumble', .5); } return; }
    if (s === 'roll' || s === 'haul') {
      if (s === 'roll') { this.vx = this.face * c.roll * Math.min(1, .4 + this.stT * 3); this.left -= abs(this.vx) * dt; } else this.vx = this.pull || 0; this.spin(dt); if (this.vx) stage.wheat?.part(this.cx, this.foot, 24, this.vx);
      const q = this.jam(stage); if (q) { const d = this.way; stage.fx.spark((q.cx + this.cx) / 2, this.cy); q.flash = .06; sfx('clang'); this.bumped = q; this.scatter(stage, -d); return; }
      const b = this.box = { x: this.cx - 9, y: this.foot - 20, w: 18, h: 20 }; if (!this.did && abs(this.vx) > 60 && stage.overlap(b, p) && p.damage(c.dmg, sign(this.vx), stage)) this.did = true;
      if (s === 'roll' && (this.left <= 0 || this.shut(stage, 14))) { this.vx = this.bump ? -this.face * 50 : 0; this.set('daze'); this.stT = 1.3 - c.tired; } return;
    }
    if (!see) { this.vx = 0; return; } if (dist > 5) this.face = sign(dx); const go = dist > c.near + 60 ? 1 : dist < c.near ? -1 : 0, w = this.face * go; this.vx = go && !this.edge(stage, w, 14) ? w * c.walk : 0; this.step += abs(this.vx) * dt / 4 * go;
    if (this.cd <= 0 && this.ground && dist < c.sight * .92 && dist > 26 && abs(p.foot - this.foot) < 70 && !stage.foes.some(f => f instanceof Wheelbot && f.alive && (f.st === 'lie' || f.st === 'roll'))) this.rally(stage, sign(dx) || 1);
  }
  spin(dt) { this.roll += this.vx * this.face * dt / 8.9; }
  up(cd = this.c.cool) { this.cd = cd * R(.8, 1.25); this.set('walk'); }
  loose() { this.set('daze'); }
  /** 송풍기 날개에 끼여 있는 동안(1: 끌려 올라간다, 2: 끼였다)에는 선별기가 자리를 정한다 */
  wedge = 0; fixed(dt, stage) { if (!this.wedge) return super.fixed(dt, stage); this.clock(dt); this.stT += dt; }
  pose() {
    const s = this.st, t = this.stT; if (this.wedge === 1) return ['roll', ((Math.floor(this.roll) % 8) + 8) % 8]; if (s === 'weld') return ['stuck', this.t * 9 % 4]; if (s === 'hurt' || s === 'stun') return ['hurt', 0]; if (s === 'lie') return ['lie', t < .12 ? 0 : t < .24 ? 1 : 2]; if (s === 'roll' || s === 'tumble' || s === 'haul') return ['roll', ((Math.floor(this.roll) % 8) + 8) % 8]; if (s === 'daze') return ['lie', 2]; if (s === 'rise') return ['rise', t < .1 ? 0 : t < .2 ? 1 : 2]; return abs(this.vx) > 6 ? ['walk', ((this.step % 8) + 8) % 8] : ['idle', this.t * 5];
  }
  draw(ctx, cam) { const [a, f] = this.pose(); this.look(ctx, cam, 'wheelbot', a, f); }
}
Object.assign(FOES, { h: Hound, f: Farmer, m: Moth, o: Wheelbot });
