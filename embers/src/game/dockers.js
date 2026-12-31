// 6스테이지의 몹. 갈고리 하역꾼은 발목 높이로 갈고리를 던졌다가 같은 길로 거두고, 제동수는 손수레를 선로 끝까지 몰고 가 완충기에 부딪히며,
// 눈붙이 신호등은 주인공을 따라 보다가 동공이 멈추면 그 자리로 빛을 쏘고, 레일로 신호를 보내 같은 선로의 제동수를 출발시킨다.
import { DOCKER, BRAKEMAN, SEMAPHOR, TILE as T } from './tuning.js';
import { FOES, Foe } from './foes.js';
import { anchor, drawChar, drawProp, glow, propSize } from '../core/assets.js';
import { cord } from './water.js';
import { Eye, shineEye } from './gaze.js';
import { Ray } from './ray.js';
import { sfx } from '../core/audio.js';
import { U } from '../core/view.js';

const sign = Math.sign, abs = Math.abs, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), R = (a, b) => a + Math.random() * (b - a);
const heard = (stage, x, r = 330) => abs(x - stage.player.cx) < r;
/** 쇠 부스러기 */
export function scrap(stage, x, y, n = 8, dir = 0, v = 120) { for (let i = 0; i < n; i++) stage.fx.p.push({ x: x + R(-8, 8), y: y + R(-5, 5), vx: R(-v, v) + dir * R(10, v), vy: R(-v * 1.7, -v * .2), g: 640, l: R(.4, 1), c: ['#3a2622', '#8a4d30', '#c98a4a', '#6d7a86'][i % 4], z: i % 3 ? 2 : 3, solid: 1 }); }

class Dock extends Foe {
  hue = 'W'; ash = ['#2a2a34', '#50505c', '#84868c'];
  look(ctx, cam, name, a, f) { drawChar(ctx, name, a, f, this.cx - cam.x, this.foot - cam.y, this.face, { sheet: this.flash > 0 ? '_white' : '' }); }
  sees(stage, p) { return abs(p.cx - this.cx) < this.c.sight && abs(p.foot - this.foot) < 104 && !p.dead && !stage.cutscene; }
}

// ───────── 갈고리 하역꾼 ─────────
/** 갈고리를 바닥에 두 번 긁고(scrape) 발목 높이로 던진다(cast). 갈고리는 같은 길로 되돌아오고, 늘어진 줄을 다 감을 때까지(reel) 무방비다 */
export class Docker extends Dock {
  constructor(x, y) { super(x, y, DOCKER); this.cd = R(.3, .7); this.step = 0; this.hk = null; }
  seams = [15]; shape() { return ['docker', 'idle', this.t * 5, this.face]; }
  set(s) { super.set(s === 'guard' ? 'idle' : s); }
  hookAt() { return { x: this.cx, y: this.foot - 38 }; }
  get metal() { const [a, f] = this.pose(), q = anchor('docker', a, f, 'tip') || [15, -3]; return this.hk ? { x: this.hk.x, y: this.hk.y } : { x: this.cx + this.face * q[0], y: this.foot + Math.min(-3, q[1]) }; }
  quit() { this.hk = null; }
  onHook() { this.set('stun'); this.vx = 0; this.hk = null; return 'zip'; }
  onHurt(kx, ky, heavy) { if (this.st === 'cast' || this.st === 'reel') { this.vx = 0; return; } if (this.st === 'scrape' && !heavy) return; this.set('hurt'); this.vx = kx * .5; this.cd = Math.max(this.cd, .4); }
  weld(stage) { super.weld(stage); sfx('clang', .7); }
  loose() { this.set('stun'); this.stT = .2; }
  strain(dt, stage) { super.strain(dt, stage); this.hk = null; }
  think(dt, stage, p) {
    const c = this.c, s = this.st, dx = p.cx - this.cx, dist = abs(dx), see = this.sees(stage, p), f = this.face; this.box = null; this.fly(dt, stage, p);
    if (s === 'stun') { this.vx *= 1 - 8 * dt; if (this.stT > .8) this.set('idle'); return; }
    if (s === 'hurt') { this.vx *= 1 - 6 * dt; if (this.stT > .32) this.set('idle'); return; }
    if (s === 'scrape') {                                                // 두 번 긁는다. 처음 긁을 때까지만 몸을 돌린다
      this.vx = 0; if (this.stT < c.scrape * .3 && sign(dx)) this.face = sign(dx); const n = Math.floor(this.stT / (c.scrape / 2)); if (n > this.rub && n < 2) { this.rub = n; const m = this.metal; if (heard(stage, this.cx)) sfx('scrape', .9, 1.1 + n * .15); stage.fx.sparks(m.x, this.foot - 3, '#ffd9a0', 7, 120); }
      if (this.stT > c.scrape) this.set('wind'); return;
    }
    if (s === 'wind') { this.vx = 0; if (this.stT > c.wind) { this.set('cast'); const q = anchor('docker', 'cast', 0, 'hand') || [24, -20]; this.hk = { x: this.cx + f * q[0], y: this.foot - 5, k: 0, back: false, d0: q[0], did: false, back2: false }; if (heard(stage, this.cx)) { sfx('toss'); sfx('chain', .7); } } return; }
    if (s === 'cast') { this.vx = 0; if (!this.hk) { this.set('reel'); if (heard(stage, this.cx)) sfx('clink', .7); } return; }
    if (s === 'reel') { this.vx = 0; if (this.stT > c.reel) { this.set('idle'); this.cd = c.cool; } else if (Math.floor(this.stT / .2) !== Math.floor((this.stT - dt) / .2) && heard(stage, this.cx)) sfx('chain', .25, 1.3); return; }
    if (!see) { this.vx = 0; if (s !== 'idle') this.set('idle'); return; }
    if (dist > 6 && this.stT > .1) this.face = sign(dx);
    if (this.cd <= 0 && this.ground && dist < c.reach + 6 && dist > 14 && abs(p.foot - this.foot) < 80 && stage.map.clear(this.cx, this.foot - 30, p.cx, p.cy)) { this.rub = -1; this.set('scrape'); return; }
    const go = dist > c.reach * .8 ? 1 : dist < c.near ? -1 : 0, w = this.face * go; if (go && !this.edge(stage, w, 20)) { this.vx = w * c.walk * (go < 0 ? .8 : 1); this.step += abs(this.vx) * dt / 5.6 * go; } else this.vx = 0; if (abs(this.vx) > 4 !== (this.st === 'walk')) this.set(this.vx ? 'walk' : 'idle');
  }
  /** 날아간 갈고리. 나갈 때 한 번, 돌아올 때 한 번 맞을 수 있다 */
  fly(dt, stage, p) {
    const h = this.hk, c = this.c; if (!h || this.st !== 'cast') return; const f = this.face, x0 = this.cx + f * h.d0; h.k += dt; if (h.wait > 0) { h.wait -= dt; return; }
    h.x += (h.back ? -f * c.pull : f * c.cast) * dt; const far = (h.x - x0) * f; if (!h.back && (far > c.reach || stage.map.solidPx(h.x + f * 8, this.foot - 6))) { h.back = true; h.wait = .16; if (heard(stage, h.x)) sfx('clink'); stage.fx.sparks(h.x + f * 6, this.foot - 4, '#ffd9a0', 8, 130); }
    if (Math.random() < dt * 26) stage.fx.dust(h.x, this.foot); const b = this.box = { x: h.x - 11, y: this.foot - c.low, w: 22, h: c.low }, key = h.back ? 'back2' : 'did'; if (!h[key] && stage.overlap(b, p) && p.damage(c.dmg, h.back ? -f : f, stage)) h[key] = true;
    if (h.back && far <= 0) { this.hk = null; }
  }
  die(stage, dir) { super.die(stage, dir); scrap(stage, this.cx, this.cy, 14, dir); sfx('clang', .5); }
  pose() {
    const s = this.st, t = this.stT; if (s === 'weld') return ['stuck', this.t * 7 % 4]; if (s === 'hurt' || s === 'stun') return ['hurt', 0]; if (s === 'scrape') { const k = t / (DOCKER.scrape / 2) % 1; return ['scrape', k < .3 ? 0 : k < .65 ? 1 : 2]; } if (s === 'wind') return ['wind', t < DOCKER.wind * .5 ? 0 : 1]; if (s === 'cast') return ['cast', this.hk?.k < .1 ? 0 : 1]; if (s === 'reel') return ['reel', this.t * 9 % 4];
    if (s === 'walk') return ['walk', this.step]; return ['idle', this.t * 5];
  }
  draw(ctx, cam) {
    const [a, f] = this.pose(), h = this.hk; if (h) { const q = anchor('docker', a, f, 'hand') || [24, -20], x0 = this.cx + this.face * q[0], y0 = this.foot + q[1], far = abs(h.x - x0), P = []; for (let i = 0; i <= 14; i++) { const k = i / 14, slack = h.back ? 13 : 5; P.push([x0 + (h.x - x0) * k, Math.min(this.foot - 2, y0 + (h.y - y0) * Math.min(1, k * 1.6) + Math.sin(k * Math.PI * 3 + this.t * (h.back ? 14 : 30)) * slack * Math.sin(k * Math.PI) * Math.min(1, far / 90))]); } cord(ctx, cam, P, 3, 0); const [w, H] = propSize('yHook0'); drawProp(ctx, h.wait > 0 ? 'yHook1' : 'yHook0', h.x - w / 2 + this.face * 4 - cam.x, h.y - H / 2 - 1 - cam.y, this.face < 0); }
    this.look(ctx, cam, 'docker', a, f); if (this.st === 'scrape' && this.flash <= 0) { const m = this.metal; ctx.globalCompositeOperation = 'lighter'; glow(ctx, m.x - cam.x, m.y - cam.y, 18, '#ff8a3a', .5 + .4 * Math.sin(this.t * 30)); ctx.globalCompositeOperation = 'source-over'; }
  }
}

// ───────── 제동수 ─────────
/** 낮은 손수레 뒤에 매달린 작업 인형. 제동륜을 한 바퀴 돌리면(crank) 앞바퀴가 덜컥 내려앉고(drop), 선로 끝까지 돌진한다(run). 완충기에 부딪히면 상반신이 앞으로 넘어간다(limp).
 *  같은 선로에 신호등이 살아 있으면 스스로 움직이지 않고 신호를 기다린다 */
export class Brakeman extends Dock {
  constructor(x, y, stage) { super(x, y, BRAKEMAN); this.cd = .5; this.roll = 0; this.track(stage); }
  seams = [19, -15]; ash = ['#2a2a34', '#50505c', '#84868c'];
  shape() { return ['brakeman', 'idle', this.t * 4, this.face]; }
  /** 달리는 구간. 방이 정한 선로(def.rails: [[왼쪽, 오른쪽, 줄]])에서 찾는다 */
  track(stage) { const r = (stage?.def.rails || []).find(([a, b, y]) => this.cx > a * T - 4 && this.cx < b * T + 4 && abs(y * T - this.foot) < 40); this.rail = r ? [r[0] * T, r[1] * T] : [this.cx - 150, this.cx + 150]; const [a, b] = this.rail; this.face = this.cx - a < b - this.cx ? 1 : -1; }
  get metal() { return { x: this.cx + this.face * 19, y: this.foot - 4 }; }
  hookAt() { return { x: this.cx - this.face * 16, y: this.foot - 36 }; }
  set(s) { super.set(s === 'guard' ? 'idle' : s); }
  canHook() { return super.canHook(); } onHook() { this.vx = 0; this.set(['limp', 'crash'].includes(this.st) ? 'limp' : 'stun'); return 'zip'; }
  onHurt(kx, ky, heavy) { if (['idle', 'crank'].includes(this.st) && heavy) { this.set('hurt'); this.cd = Math.max(this.cd, .5); } }
  /** 넘어가 있는 동안에는 더 아프다 */
  hurt(n, kx, ky, o) { return super.hurt(['limp', 'crash'].includes(this.st) || this.welded > 0 ? n * this.c.weak : n, kx, ky, o); }
  /** 이 선로를 보는 신호등 */
  boss(stage) { return stage.foes.find(f => f instanceof Semaphor && f.alive && !(f.welded > 0) && f.guards(this)); }
  /** 신호등이 보낸 출발 신호 */
  go(stage) { if (this.st !== 'idle' || !(this.spawning <= 0)) return; this.quick = true; this.start(stage); }
  start(stage) { this.set('crank'); if (heard(stage, this.cx)) sfx('chain', .9, .8); }
  weld(stage) { const run = this.st === 'run'; super.weld(stage); this.over = run; if (run) { stage.shake(4); sfx('clang'); scrap(stage, this.metal.x, this.foot - 8, 10, this.face); } }
  loose() { this.set(this.over ? 'limp' : 'stun'); this.stT = .9; this.over = false; }
  think(dt, stage, p) {
    const c = this.c, s = this.st, f = this.face, [a, b] = this.rail, see = this.sees(stage, p); this.box = null; this.vx = 0;
    if (s === 'stun') { if (this.stT > .8) this.set('idle'); return; } if (s === 'hurt') { if (this.stT > .4) this.set('idle'); return; }
    if (s === 'crank') { if (this.stT > c.crank * (this.quick ? .62 : 1)) { this.set('drop'); if (heard(stage, this.cx)) { sfx('latch'); sfx('thud', .6); } stage.shake(1.4); stage.fx.sparks(this.cx + f * 19, this.foot - 3, '#ffd9a0', 8, 120); } return; }
    if (s === 'drop') { if (this.stT > c.drop0) { this.set('run'); this.v = 90; this.did = false; if (heard(stage, this.cx, 420)) { sfx('wheels'); sfx('trolley'); } } return; }
    if (s === 'run') {
      this.v = Math.min(c.dash, this.v + 1500 * dt); this.vx = f * this.v; this.roll += this.v * dt; if (Math.random() < dt * 60) stage.fx.sparks(this.cx - f * R(6, 24), this.foot - 2, '#ffb84a', 1, 90); const q = this.box = { x: this.cx - 31, y: this.foot - c.low, w: 62, h: c.low }; if (!this.did && stage.overlap(q, p) && p.damage(c.dmg, f, stage)) { this.did = true; p.vx = f * 260; p.vy = -190; }
      if (this.stT > .08 && (this.bump || (f > 0 ? this.cx + 36 >= b : this.cx - 36 <= a))) { this.vx = 0; this.set('crash'); stage.shake(3.4); if (heard(stage, this.cx, 420)) { sfx('clang'); sfx('thud'); } scrap(stage, this.cx + f * 34, this.foot - 12, 10, -f); stage.fx.dust(this.cx + f * 30, this.foot); this.quick = false; this.ram = .3; const e = stage.def.rails?.find(r => abs((f > 0 ? r[1] : r[0]) * T - (this.cx + f * 36)) < 30); if (e) (stage.dents ??= {})[(f > 0 ? e[1] : e[0]) + ':' + e[2]] = .3; } return;
    }
    if (s === 'crash') { if (this.stT > .24) this.set('limp'); return; }
    if (s === 'limp') { if (this.stT > c.limp) this.set('rise'); return; }
    if (s === 'rise') { if (this.stT > .4) { this.face *= -1; this.set('idle'); this.cd = c.cool; } return; }
    if (see && this.cd <= 0 && this.stT > .2 && !this.boss(stage) && p.cx > a - 40 && p.cx < b + 40 && abs(p.foot - this.foot) < 70 && (p.cx - this.cx) * f > 6) this.start(stage);
  }
  die(stage, dir) { super.die(stage, dir); scrap(stage, this.cx, this.cy, 22, dir, 160); sfx('clang', .7); }
  pose() {
    const s = this.st, t = this.stT; if (s === 'weld') return this.over ? ['limp', this.t * 5 % 4] : ['crank', this.t * 9 % 2]; if (s === 'hurt' || s === 'stun') return ['hurt', 0]; if (s === 'crank') return ['crank', t / (BRAKEMAN.crank * (this.quick ? .62 : 1)) * 6]; if (s === 'drop') return ['drop', t < .08 ? 0 : 1]; if (s === 'run') return ['run', (this.roll / 9 | 0) % 4]; if (s === 'crash') return ['crash', t < .06 ? 0 : t < .14 ? 1 : 2]; if (s === 'limp') return ['limp', this.t * 3 % 4]; if (s === 'rise') return ['rise', t < .2 ? 0 : 1]; return ['idle', this.t * 4];
  }
  draw(ctx, cam) {
    const [a, f] = this.pose(); this.look(ctx, cam, 'brakeman', a, f); if (this.flash > 0) return; const on = ['crank', 'drop', 'run'].includes(this.st), q = anchor('brakeman', a, f, 'lamp'), e = anchor('brakeman', a, f, 'eye'); ctx.globalCompositeOperation = 'lighter';
    if (q && on) glow(ctx, this.cx + this.face * q[0] - cam.x, this.foot + q[1] - cam.y, this.st === 'run' ? 40 : 26, '#ff8a3a', this.st === 'crank' ? .5 + .4 * Math.sin(this.t * 26) : .95); if (e && !['limp', 'hurt'].includes(this.st)) glow(ctx, this.cx + this.face * e[0] - cam.x, this.foot + e[1] - cam.y, 12, '#ffcf7a', .6); ctx.globalCompositeOperation = 'source-over';
  }
}
/** 배경처럼 서 있던 손수레. 주인공이 다가오면 그 자리에서 깨어난다 */
export class Parked extends Brakeman { constructor(...a) { super(...a); this.dorm = true; } get asleep() { return !!this.dorm; } think(dt, stage, p) { if (this.dorm) { if (this.sees(stage, p) && stage.sees(this) && !stage.resting) { this.dorm = false; this.stir(); } return; } super.think(dt, stage, p); } }

// ───────── 눈붙이 신호등 ─────────
/** 반쯤 뜬 눈이 주인공을 따라온다(track). 가려지면 눈이 감기고, 계속 보이면 눈꺼풀이 다 벌어지며 동공이 멈춘다(lock). 멈춘 자리로 붉은 선이 그어지고, 곧 그 선을 따라 빛을 쏘면서 같은 선로에서 기다리던 제동수에게 출발 신호를 보낸다(go). 눈이 멈춘 뒤에 때리거나 물면 빛이 나가지 않는다 */
export class Semaphor extends Dock {
  constructor(x, y) { super(x, y, SEMAPHOR); this.eye = new Eye(9); this.k = 0; this.dorm = true; this.set('shut'); this.cd = .3; }
  get asleep() { return !!this.dorm; } seams = [0]; shape() { return ['semaphor', 'idle', 0, this.face]; } get light() { return false; }
  set(s) { super.set(s === 'guard' ? 'shut' : s); }
  hide() { this.dorm = false; return super.hide(); }                             // 소환진에서 나오는 것은 이미 깨어 있다
  get at() { return [this.cx, this.foot - 63.3]; }
  hookAt() { return { x: this.cx, y: this.foot - 62 }; } onHook() { this.set('stun'); return 'zip'; }
  onHurt() { if (this.st !== 'go') { this.set('hurt'); this.k = Math.max(0, this.k - .5); } }
  /** 저 제동수가 이 신호등의 선로에 있는가 */
  guards(f) { return abs(f.foot - this.foot) < 60 && this.cx > f.rail[0] - 40 && this.cx < f.rail[1] + 40; }
  think(dt, stage, p) {
    const c = this.c, s = this.st, [x, y] = this.at, e = this.eye, see = abs(p.cx - x) < c.sight && abs(p.foot - this.foot) < 130 && !p.dead && !stage.cutscene && stage.map.clear(x, y, p.cx, p.cy - 8); this.vx = 0; this.box = null; e.update(dt, x, y, p.cx, p.cy - 6);
    if (this.dorm) { if (see && stage.sees(this) && !stage.resting) { this.dorm = false; this.stir(); this.cd = .9; } return; }
    if (s === 'stun' || s === 'hurt') { e.hold = false; e.want = s === 'stun' ? 0 : .3; if (this.stT > (s === 'stun' ? .9 : .3)) this.set('shut'); return; }
    if (s === 'shut') { e.hold = false; e.want = see ? .34 : 0; if (see && this.cd <= 0 && this.stT > .15) { this.set('track'); if (heard(stage, x)) sfx('peep', .7); } return; }
    if (s === 'track') { e.want = .5 + .1 * Math.min(1, this.k / c.track); if (see) this.k += dt; else { this.k -= dt * 2.6; if (this.k <= 0) { this.k = 0; this.set('shut'); if (heard(stage, x)) sfx('hush', .6); return; } } if (this.k >= c.track) { this.set('lock'); e.hold = true; e.want = 1; this.k = 0; if (heard(stage, x, 420)) sfx('gaze'); stage.shots.push(new Ray(stage, x, y, p.cx, p.cy, { aim: c.lock, dmg: c.ray, on: () => this.alive && !(this.welded > 0) && (this.st === 'lock' || this.st === 'go') })); } return; }
    if (s === 'lock') { if (this.stT > c.lock) { this.set('go'); if (heard(stage, x, 420)) { sfx('signal', .6); sfx('latch', .8); } for (const f of stage.foes) if (f instanceof Brakeman && f.alive && this.guards(f)) f.go(stage); } return; }
    if (s === 'go') { if (this.stT > c.go) { e.hold = false; e.want = 0; this.set('shut'); this.cd = c.cool; } return; }
  }
  weld(stage) { super.weld(stage); this.eye.hold = false; this.eye.want = 0; this.k = 0; } loose() { this.set('shut'); this.cd = .8; }
  fixed(dt, stage) { super.fixed(dt, stage); this.eye.update(dt, 0, 0, 1, 0); }
  die(stage, dir) { super.die(stage, dir); const [x, y] = this.at; scrap(stage, x, y, 16, dir); sfx('glass', .6); stage.relics.push({ sheet: 'semaphor', anim: 'out', f: 0, x: this.cx, y: this.foot, face: this.face }); }
  pose() { const s = this.st, t = this.stT; if (s === 'hurt' || s === 'stun') return ['hurt', 0]; if (s === 'go') return ['go', t < .06 ? 0 : t < .12 ? 1 : 2]; return ['idle', 0]; }
  draw(ctx, cam, stage) {
    if (this.st === 'go' && this.stT < .6 && stage) for (const q of stage.foes) if (q instanceof Brakeman && q.alive && this.guards(q)) { const d = sign(q.cx - this.cx) || 1; const k = clamp(this.stT / .3, 0, 1), x = this.cx + (q.cx - this.cx) * k - cam.x, y = this.foot - 2 - cam.y, g = ctx.g, z = k < 1 ? 1 : 1 - (this.stT - .3) / .3; for (let i = 0; i < 9; i++) { g.globalAlpha = (1 - i / 9) * z; g.fillStyle = i < 2 ? '#fff3c4' : i < 5 ? '#ffb84a' : '#e0632e'; g.fillRect(Math.round((x - d * i * 5) * U) - 4, Math.round(y * U) - 1, 8, i < 5 ? 4 : 2); } g.globalAlpha = 1; ctx.globalCompositeOperation = 'lighter'; glow(ctx, x, y, 46, '#ffb84a', z); ctx.globalCompositeOperation = 'source-over'; }          // 출발 신호가 레일을 타고 제동수에게 간다
    const [a, f] = this.pose(); this.look(ctx, cam, 'semaphor', a, f); const q = anchor('semaphor', a, f, 'eye') || [0, -63.3], x = this.cx + this.face * q[0] - cam.x, y = this.foot + q[1] - cam.y, e = this.eye; if (this.flash > 0) return; e.draw(ctx, x, y, { lid: true }); if (e.open < .15) return;
    ctx.globalCompositeOperation = 'lighter'; shineEye(ctx, x, y, e.hold ? 54 : 34, e.lock, e.open); ctx.globalCompositeOperation = 'source-over';
  }
}
/** 선로 끝의 완충기. 부딪히면 잠깐 눌린다 */
export function drawBuffers(ctx, cam, stage) { const D = stage.dents ??= {}, [w, h] = propSize('yBuffer0'); for (const [a, b, y] of stage.def.rails || []) for (const [x, s] of [[a, -1], [b, 1]]) { const k = x + ':' + y; drawProp(ctx, D[k] > 0 ? 'yBuffer1' : 'yBuffer0', x * T - (s > 0 ? 3 : w - 3) - cam.x, y * T - h + 1 - cam.y, s < 0); } }
export function runBuffers(stage, dt) { const D = stage.dents; if (D) for (const k in D) D[k] = Math.max(0, D[k] - dt); }

Object.assign(FOES, { j: Docker, q: Brakeman, Q: Parked, e: Semaphor });
