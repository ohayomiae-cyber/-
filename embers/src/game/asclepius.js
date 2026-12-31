// 2스테이지 보스: 아스클레피오스. 그는 침대 뒤에서 자리를 뜨지 않는다. 싸우는 것은 등 뒤의 금빛 뱀이다
import { ASCLEPIUS as A, TILE as T } from './tuning.js';
import { Serpent } from './serpent.js';
import { along, bend, cutPath, drawJoint, goldBody, goldCoil, goldHead, goldTube, GOLD, lengthOf, wriggle } from './hospital.js';
import { drawProp, glow } from '../core/assets.js';
import { U } from '../core/view.js';
import { sfx } from '../core/audio.js';

const abs = Math.abs, sign = Math.sign, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), LEG = 31;
// 차례로 쓰는 것. trace: 배관의 틈에서 문다, leg: 바닥을 쓴다, cross: 두 마리가 화면을 X 자로 꿰뚫는다, beat: 가슴을 누를 때마다 박동이 바닥으로 퍼진다, rise: 거대한 뱀이 한가운데를 꿰뚫고 솟구친다
const SEQ1 = ['trace', 'leg', 'rise', 'trace2'], SEQ2 = ['cross', 'beat', 'rise', 'trace', 'cross', 'leg', 'rise', 'trace'], BEATS = [0, .34, 1.3, 1.64], CHARGE = .7;
const COOL = ['#5a4526', '#c39446', '#fff3b8'], HOT = ['#14614a', '#3fbf8a', '#e2fff0'];
/** 병동에서 내려온 관 넷: 천장 → 바닥 → 침대. knot: 매듭의 높이 */
export const tubesOf = a => { const c = (a.x0 + a.x1) / 2; return [a.x0 + 62, a.x0 + 118, a.x1 - 118, a.x1 - 62].map((x, i) => ({ x, knot: a.y - 96, pts: [[x, 4 * T], [x, a.y - 5 - (i === 0 || i === 3 ? 5 : 0)], [c + (i < 2 ? -LEG + 4 : LEG - 4), a.y - 5 - (i === 0 || i === 3 ? 5 : 0)], [c + (i < 2 ? -LEG + 4 : LEG - 4), a.y - 24]] })); };

export class Asclepius {
  name = '의술의 신, 아스클레피오스'; skin = { key: 'A', cool: COOL, hot: HOT, low: ['#14614a', '#9ff5c8', '#ffffff'], text: '#f2cf6e', textHot: '#9ff5c8', parts: 4 };
  patient = true; hp = A.hp; hpLag = A.hp; max = A.hp; phase = 1; alive = true; hot = false; broke = 0; deadT = 0; flash = 0; t = 0; st = 'idle'; stT = 0; cd = 1.1; n = 0; lit = []; head = [0, 0]; aim = [1, 0]; body = null; chain = 0; bit = 0; cur = -1; coil = 0; expose = 0; lastRun = null; did = false; face = 1; m = 0; duo = null; waves = []; big = null;
  w = 8; h = 8; x = 0; y = 0; hidden = true;
  /** arena: {x0, x1, y}, man: 침대 뒤의 사람, bed: 침대. ward: 벽의 병동 등 네 개의 밝기 */
  constructor(arena, stage, man, bed) {
    this.a = arena; this.c = (arena.x0 + arena.x1) / 2; this.man = man; this.bed = bed; this.J = stage.pipes[0].joints; this.lit = this.J.map(() => 0); this.tubes = tubesOf(arena).map(q => ({ ...q, cut: 0, k: 1 })); this.ward = [1, 1, 1, 1]; this.order = [1, 3, 0, 2];
    this.knots = this.tubes.map((q, i) => ({ kind: 'knot', x: q.x, y: q.knot, on: () => this.alive && this.phase === 2 && i === this.cur && !q.cut, onHook: s => this.knot(i, s) })); stage.hooks.push(...this.knots);
  }
  get cx() { return this.x + this.w / 2; } get cy() { return this.y + this.h / 2; } get foot() { return this.y + this.h; }
  /** 거대한 뱀이 솟구치는 동안에는 한가운데까지 함께 비춘다 */
  camX(p) { return this.big && !this.big.gone ? p.cx + (this.c - p.cx) * .5 : null; }
  set(s) { this.st = s; this.stT = 0; }
  get open() { return this.st === 'taut'; }
  canHook() { return this.alive && this.open && this.bit <= 0; }
  hookAt() { return { x: this.head[0], y: this.head[1] }; }
  onHook() { this.bit = 2; return 'zip'; }
  fit(pts, r) { const xs = pts.map(q => q[0]), ys = pts.map(q => q[1]); this.x = Math.min(...xs) - r; this.y = Math.min(...ys) - r; this.w = Math.max(...xs) - this.x + r; this.h = Math.max(...ys) - this.y + r; }

  hurt(n, kx, ky, { heavy = false, stage }) {
    if (!this.alive || !this.open) return ''; this.flash = .08; if (this.big) this.big.flash = .08; sfx('hit'); const [x, y] = [clamp(stage.player.cx + stage.player.face * 26, this.x, this.x + this.w), this.big ? stage.player.cy : this.cy]; stage.fx.sparks(x, y, GOLD[3], 8, 170);
    if (this.phase === 2) { this.stT = Math.max(.2, this.stT - .16); return 'hit'; }                         // 이제 뱀은 다치지 않는다. 물고 늘어지면 매듭이 더 오래 드러날 뿐이다
    const half = this.max / 2; this.hp = Math.max(half, this.hp - n); stage.fx.pop(x, y - 14, n, heavy ? '#7fe8d6' : '#eafff6'); if (this.hp <= half) this.awaken(stage); return 'hit';
  }
  /** 뱀이 견디지 못하고 돌아간다. 그는 병동에서 내려온 관으로 손을 뻗는다 */
  awaken(stage) { this.phase = 2; this.set('shift'); this.hidden = true; this.chain = 0; stage.freeze(.16); stage.shake(6); sfx('snap'); sfx('gasp'); this.man.pose('strain', -1, 11); this.big?.go(); stage.fx.smoke(this.head[0], this.head[1], 24, GOLD.slice(1, 4)); }
  /** 매듭을 물었다. 뱀이 감고 있는 동안에는 꿈쩍도 하지 않는다 */
  knot(i, stage) {
    const q = this.tubes[i]; if (!this.expose) { sfx('deny'); this.coilHit = .4; stage.fx.sparks(q.x, q.knot, '#ffd9a0', 10); return; }
    q.cut = .001; this.hp = Math.max(0, this.hp - this.max / 2 / A.knots); this.ward[i] = 1.4; this.expose = 0; stage.freeze(.16); stage.shake(7); sfx('snap'); sfx('open'); stage.fx.spark(q.x, q.knot); stage.fx.sparks(q.x, q.knot, GOLD[3], 40, 260); stage.fx.wave(q.x, q.knot); this.recoil(stage); stage.flags.pulse = Math.min(60, (stage.flags.pulse || 40) + 4);
    if (this.hp < 1) { this.hp = 0; this.alive = false; this.hidden = true; this.body = null; stage.freeze(.3); stage.onBossDown(); }
  }
  recoil(stage) { if (this.big) this.big.go(); if (this.duo) for (const q of this.duo) stage.fx.smoke(q.to[0], q.to[1], 14, GOLD.slice(1, 4)); else if (this.head) stage.fx.smoke(this.head[0], this.head[1], 16, GOLD.slice(1, 4)); this.hidden = true; this.body = this.duo = null; this.cur = -1; this.set('rest'); }

  update(dt, stage) {
    const p = stage.player; this.tick(dt); this.t += dt; this.stT += dt; this.flash = Math.max(0, this.flash - dt); this.bit = Math.max(0, this.bit - dt); this.coilHit = Math.max(0, (this.coilHit || 0) - dt); this.hpLag += (this.hp - this.hpLag) * Math.min(1, dt * 3); this.lit = this.lit.map(v => Math.max(0, v - dt * 2.4)); for (const q of this.tubes) if (q.cut) q.cut += dt; this.big?.update(dt, stage); if (this.big?.gone) this.big = null;
    if (!this.alive) { this.deadT += dt; return; } if (this.phase === 2) { this.broke += dt; this.hot = this.broke > .9; } if (p.dead) { this.hidden = true; if (this.st !== 'idle') this.home(); return; } this.think(dt, stage, p);
  }
  /** 뱀이 어깨 위로 돌아온다 */
  home() { this.big?.go(); this.set('idle'); this.hidden = true; this.body = this.duo = null; this.waves = []; this.man.pose(this.phase === 1 ? 'idle' : 'strain', -1, this.phase === 1 ? 5 : 11); }
  think(dt, stage, p) {
    if (this.waves.length) this.roll(dt, stage, p);
    const two = this.phase === 2, low = this.hp < this.max * .68; this.expose = two && this.open && this.cur >= 0 && !this.tubes[this.cur].cut ? this.expose + dt : 0;
    switch (this.st) {
      case 'idle': this.face = sign(p.cx - this.c) || 1; if (!two && this.stT > .35 && this.man.anim === 'idle' && this.cd - this.stT < .5) this.man.pose(this.face > 0 ? 'turn' : 'idle', -1, 5); if (this.stT > this.cd) { this.n++; if (two) { this.begin(stage); return; } this.attack(stage, p); } return;
      case 'rest': if (this.stT > .9) this.home(); this.cd = .25; return;
      case 'shift': if (this.stT > .4 && this.stT - dt <= .4) { sfx('breathIn'); stage.shake(3); } if (this.stT > 1.9) this.begin(stage); return;
      case 'drain': {                                                  // 관에 몸을 감고 끌어올린다. 다 끌어올리면 환자가 짧게 숨을 쉰다
        const q = this.cur, k = clamp(this.stT / 1.35, 0, 1); this.coil = Math.min(1, this.stT / .3); this.ward[q] = 1 - .75 * k; if (this.stT > 1.35 && !this.took) { this.took = 1; this.bed.pose('old', 1); this.bedT = .55; sfx('gasp'); stage.shake(2); stage.flags.pulse = Math.max(24, (stage.flags.pulse || 40) - 2); } if (this.took && this.stT > 1.7) this.attack(stage, p); return;
      }
      case 'trace': if ((this.nx -= dt) <= 0) { if (++this.k >= this.run.length) { this.i = this.run.at(-1); this.head = this.J[this.i].slice(0, 2); this.set('peek'); this.lock(p); sfx('rattle'); return; } this.nx = this.gap; this.lit[this.run[this.k]] = 1; sfx('seam', .8, 1 + this.k * .1); } return;
      case 'peek': this.lit[this.i] = 1; if (this.stT < .26) this.lock(p); if (this.stT > (two ? .4 : .46)) { this.set('lunge'); this.did = false; this.from = this.J[this.i].slice(0, 2); sfx('bite'); } return;
      case 'lunge': {
        const k = Math.min(1, this.stT / .17), d = this.reach * (1 - (1 - k) ** 2); this.head = [this.from[0] + this.aim[0] * d, Math.min(this.a.y - 8, this.from[1] + this.aim[1] * d)]; this.body = [this.from, this.head]; if (!this.did && stage.overlap({ x: this.head[0] - 13, y: this.head[1] - 9, w: 26, h: 17 }, p) && p.damage(A.fang, sign(p.cx - this.from[0]) || 1, stage)) { this.did = true; this.set('back'); return; }
        if (k >= 1) { stage.shake(3); if (this.aim[1] > .5) { stage.fx.dust(this.head[0], this.a.y); sfx('land'); } if (this.chain > 0) { this.chain--; this.set('back'); this.again = 1; } else this.tighten(); } return;
      }
      case 'leg': {                                                    // 침대 다리를 타고 내려온다
        if (this.stT > .62) { this.set('sweep'); this.did = false; const x = this.c - this.dir * LEG; this.from = [x, this.a.y - 26]; this.head = [x, this.a.y - 8]; this.aim = [this.dir, 0]; sfx('sweep'); } return;
      }
      case 'sweep': {
        const v = (two ? 400 : low ? 370 : 330), end = this.dir > 0 ? this.a.x1 - 16 : this.a.x0 + 16; this.head[0] += this.dir * v * dt; this.body = [this.from, [this.from[0], this.a.y - 8], this.head]; if (Math.random() < dt * 40) stage.fx.dust(this.head[0], this.a.y); const x0 = Math.min(this.from[0], this.head[0]), x1 = Math.max(this.from[0], this.head[0]);
        if (!this.did && (stage.overlap({ x: x0, y: this.a.y - 11, w: x1 - x0, h: 11 }, p) || stage.overlap({ x: this.head[0] - 14, y: this.a.y - 19, w: 28, h: 19 }, p)) && p.damage(A.fang, this.dir, stage)) this.did = true;
        if ((end - this.head[0]) * this.dir <= 0) { this.head[0] = end; stage.shake(5); sfx('crash', .7); stage.fx.sparks(end, this.a.y - 10, '#ffd9a0', 14, 180); if (this.chain > 0) { this.chain--; this.dir *= -1; this.set('leg'); this.stT = .16; sfx('rattle'); this.body = null; } else this.tighten(); } return;
      }
      case 'aimX': {                                                   // 두 틈이 함께 빛나고, 꿰뚫을 길이 먼저 반짝인다
        for (const q of this.duo) this.lit[q.i] = 1; if (this.stT > (this.second ? .72 : .95)) { this.set('cross'); this.did = false; sfx('bite'); sfx('sweep', .8); } return;
      }
      case 'cross': {
        const k = Math.min(1, this.stT / .24); for (const q of this.duo) { q.k = k; if (!this.did && this.pierced(q, p, stage) && p.damage(A.fang, sign(q.to[0] - q.from[0]), stage)) this.did = true; } if (k < 1) return;
        stage.shake(6); sfx('crash', .6); for (const q of this.duo) { stage.fx.sparks(q.to[0], q.to[1], '#ffd9a0', 14, 190); stage.fx.dust(q.to[0], this.a.y); } if (this.chain > 0) { this.chain--; this.set('back'); this.again = 2; } else this.tighten(); return;
      }
      case 'beat': {                                                   // 가슴을 누른다. 쿵, 쿵. 누를 때마다 박동이 바닥의 관을 타고 양쪽으로 달린다
        const j = this.waves.n, at = CHARGE + BEATS[j]; if (j < BEATS.length && this.stT > at) { this.waves.n++; this.man.pose('press', 1); this.manT = .16; this.bed.pose('old', 1); this.bedT = .16; sfx('thump'); stage.shake(3); for (const d of [-1, 1]) this.waves.push({ x: this.c + d * 6, d, t: 0 }); }
        if (this.waves.n === BEATS.length && !this.waves.length) { this.man.pose('strain', -1, 11); this.trace(stage, p, 2, .15); } return;
      }
      case 'omen': if (this.big.part !== 'omen') { this.set('rise'); this.man.pose('strain', -1, 13); this.bed.pose('old', 1); this.bedT = .5; } return;                    // 바닥이 울리고 갈라진다
      case 'rise': if (this.big.caught) this.tighten(); return;
      case 'taut': { const s = this.body; if (this.big) this.fitBig(p); else if (this.duo) this.fitDuo(p); else this.fit(s.length > 2 ? s.slice(1) : s, 9); if (this.stT > (two ? A.expose : A.taut)) { this.hidden = true; this.big?.go(); this.set('back'); } return; }
      case 'back': { const k = this.stT / (this.big ? .7 : .24); if (k >= 1) { this.body = this.duo = null; if (this.again === 2) { this.again = 0; this.aimCross(p, true); return; } if (this.again) { this.again = 0; this.trace(stage, p, 3, .15); return; } if (two) { if (this.cur >= 0 && !this.tubes[this.cur].cut) this.begin(stage); else this.home(); } else { this.home(); this.cd = low ? .55 : .85; } } return; }
    }
  }
  tighten() { this.set('taut'); this.hidden = false; if (this.phase === 2) sfx('needle'); }
  /** 다음에 끌어 쓸 관을 고른다 */
  begin(stage) { const i = this.cur >= 0 && !this.tubes[this.cur].cut ? this.cur : this.order.find(i => !this.tubes[i].cut); this.cur = i; this.took = 0; this.coil = 0; this.body = null; this.hidden = true; this.set('drain'); this.man.pose('strain', -1, 13); sfx('breathIn'); stage.flags.drained = 1; }
  attack(stage, p) {
    this.man.pose(this.phase === 1 ? 'bare' : 'strain', -1, this.phase === 1 ? 5 : 11); const two = this.phase === 2, low = this.hp < this.max * .68, q = two ? SEQ2 : SEQ1, act = q[(two ? this.m++ : this.n - 1) % q.length]; this.chain = 0;
    if (act === 'cross') { this.chain = this.tubes.filter(q => q.cut).length > 1 ? 1 : 0; this.aimCross(p, false); return; } if (act === 'beat') { this.waves = Object.assign([], { n: 0 }); this.man.pose('press', 0); this.set('beat'); sfx('breathIn'); return; }
    if (act === 'rise') { this.body = null; this.big = new Serpent(this.a, sign(p.cx - this.c) || 1, two ? 1.1 : 1.35, two ? 5 : 3); this.set('omen'); sfx('rattle'); sfx('quake', .5, .7); return; }
    if (act === 'leg') { this.dir = sign(p.cx - this.c) || 1; this.chain = two || low ? 1 : 0; this.set('leg'); this.legSide = -this.dir; sfx('rattle'); return; } this.chain = two || low && act === 'trace2' ? 1 : 0; this.trace(stage, p, 3 + Math.floor(Math.random() * 2), two ? .17 : low ? .19 : .23);
  }
  /** 두 마리가 지나갈 길을 정한다. 처음에는 천장 양 끝에서 반대편 바닥까지, 이어지는 두 번째는 주인공이 선 자리에서 엇갈린다 */
  aimCross(p, second) {
    const J = this.J, N = J.length, y1 = this.a.y - 8, px = clamp(p.cx, this.a.x0 + 40, this.a.x1 - 40), near = d => { let b = 0, bd = 1e9; for (let i = 1; i < N - 1; i++) { const g = (px - J[i][0]) * d, e = abs(g - 120) + (g < 24 ? 400 : 0); if (e < bd) { bd = e; b = i; } } return b; }; this.second = second;
    this.duo = [1, -1].map(d => { const i = second ? near(d) : d > 0 ? 2 : N - 3, from = J[i].slice(0, 2); let to = [d > 0 ? this.a.x1 - 24 : this.a.x0 + 24, y1]; if (second) { const v = [px - from[0], y1 - 20 - from[1]], k = (y1 - from[1]) / v[1]; to = [clamp(from[0] + v[0] * k, this.a.x0 + 8, this.a.x1 - 8), y1]; } return { i, from, to, k: 0 }; }); this.body = null; this.set('aimX'); sfx('rattle');
  }
  /** 뻗어 나간 데까지의 몸이 주인공을 지났는가 */
  pierced(q, p, stage) { const [x0, y0] = q.from, dx = q.to[0] - x0, dy = q.to[1] - y0; for (let i = 0; i <= 40; i++) { const k = i / 40; if (k > q.k) break; if (stage.overlap({ x: x0 + dx * k - 7, y: y0 + dy * k - 6, w: 14, h: 12 }, p)) return true; } return false; }
  /** 팽팽해진 두 몸 가운데 주인공에게 가까운 쪽을 때릴 수 있다 */
  fitDuo(p) { let b = null; for (const q of this.duo) { const k = clamp((p.cx - q.from[0]) / (q.to[0] - q.from[0] || 1), .04, .96), x = q.from[0] + (q.to[0] - q.from[0]) * k, y = q.from[1] + (q.to[1] - q.from[1]) * k, d = Math.hypot(x - p.cx, y - p.cy); if (!b || d < b.d) b = { d, x, y, q }; } this.x = b.x - 34; this.w = 68; this.y = b.y - 13; this.h = 26; this.head = b.q.to; }
  /** 천장에 걸린 거대한 몸통. 주인공이 선 쪽의 옆구리를 때리고 문다 */
  fitBig(p) { const d = sign(p.cx - this.c) || 1; this.x = this.c - 48; this.w = 96; this.y = this.a.y - 118; this.h = 118; this.head = [this.c + d * 46, this.a.y - 54]; }
  /** 이음새의 빛이 배관을 따라 달린다. 마지막으로 빛난 틈에서 뱀이 나온다 */
  trace(stage, p, n, gap) {
    const N = this.J.length, M = N >> 1, side = p.cx < this.c ? 0 : 1, pick = [side ? N - 1 : 0, side ? N - 1 : 0, side ? N - 2 : 1]; for (let i = 2; i < N - 2; i++) if (i !== M && abs(this.J[i][0] - p.cx) < 40) pick.push(i, i); let want = pick[Math.floor(Math.random() * pick.length)]; if (want === this.lastRun) want = pick[Math.floor(Math.random() * pick.length)]; this.lastRun = want;
    const dir = want === 0 ? -1 : want === N - 1 ? 1 : want < M ? (Math.random() < .5 && want > 2 ? 1 : -1) : (Math.random() < .5 && want < N - 3 ? -1 : 1); this.run = []; for (let q = n; q >= 0; q--) { const i = want - dir * q; if (i >= 0 && i < N) this.run.push(i); } this.k = -1; this.nx = 0; this.gap = gap; this.set('trace');
  }
  /** 문을 자리를 겨눈다: 바닥 가까운 틈은 옆으로, 천장의 틈은 아래로, 가운데 틈은 주인공 쪽으로 */
  lock(p) { const j = this.J[this.i], N = this.J.length; if (this.i === 0 || this.i === N - 1) { this.aim = [this.i ? -1 : 1, 0]; this.reach = 178; } else if (this.i === 1 || this.i === N - 2) { const a = Math.atan2(p.cy + 6 - j[1], p.cx - j[0]); this.aim = [Math.cos(a), Math.sin(a)]; this.reach = Math.min(190, Math.hypot(p.cx - j[0], p.cy - j[1]) + 34); } else { const dx = clamp((p.cx - j[0]) / 150, -.28, .28), l = Math.hypot(dx, 1); this.aim = [dx / l, 1 / l]; this.reach = (this.a.y - 8 - j[1]) * l; } }

  tick(dt) { if (this.bedT > 0 && (this.bedT -= dt) <= 0) this.bed.pose('old', 0); if (this.manT > 0 && (this.manT -= dt) <= 0 && this.st === 'beat') this.man.pose('press', 0); }
  /** 바닥을 달리는 박동 */
  roll(dt, stage, p) { for (const w of this.waves) { w.t += dt; w.x += w.d * 235 * dt; if (Math.random() < dt * 9) stage.fx.dust(w.x - w.d * 34, this.a.y); if (!w.did && w.t > .06 && stage.overlap({ x: w.x - 9, y: this.a.y - 13, w: 18, h: 13 }, p) && p.damage(A.fang - 3, w.d, stage)) w.did = true; } const n = this.waves.n; this.waves = Object.assign(this.waves.filter(w => w.x > this.a.x0 + 6 && w.x < this.a.x1 - 6), { n }); }
  paint(ctx, cam) { this.big?.paint(ctx, cam); }
  draw(ctx, cam) {
    this.big?.draw(ctx, cam); const white = this.flash > 0, s = this.st; this.J.forEach((j, i) => drawJoint(ctx, cam, j, this.lit[i], s === 'peek' && i === this.i, this.t));
    if (this.cur >= 0 && this.alive) {                                  // 매듭과 거기 감긴 뱀
      const q = this.tubes[this.cur], X = q.x - cam.x, Y = q.knot - cam.y, on = this.expose > 0; if (on) { ctx.globalCompositeOperation = 'lighter'; glow(ctx, X, Y, 44 + Math.sin(this.t * 18) * 5, '#f0c45e', 1); ctx.globalCompositeOperation = 'source-over'; knotArt(ctx, X, Y, 1, this.t); }
      else { knotArt(ctx, X, Y, 0, this.t); if (this.coil > 0 && ['drain', 'trace', 'peek', 'leg', 'lunge', 'sweep', 'back', 'aimX', 'cross', 'beat', 'omen', 'rise'].includes(s)) { const d = sign(this.c - q.x), [hx, hy] = goldCoil(ctx, cam, q.x + (this.coilHit ? Math.sin(this.t * 90) * 1.5 : 0), q.knot + 36, d, this.coil); if (s === 'drain') { goldBody(ctx, cam, [[hx, hy], [hx + d * 6, hy - 3]], 4); goldHead(ctx, cam, hx + d * 8, hy - 3, [d, 0], 'b'); } } }
    }
    for (const w of this.waves) hump(ctx, cam, w, this.a.y);
    if (s === 'beat') { const k = this.waves.n ? 0 : clamp(this.stT / CHARGE, 0, 1); if (k) { ctx.globalCompositeOperation = 'lighter'; glow(ctx, this.c - cam.x, this.a.y - 30 - cam.y, 30 + k * 40, '#f0b040', k); for (const d of [-1, 1]) glow(ctx, this.c + d * (LEG + 20) * k - cam.x, this.a.y - 6 - cam.y, 26, '#f0b040', k * .8); ctx.globalCompositeOperation = 'source-over'; } return; }
    if (this.duo) { this.drawDuo(ctx, cam, s, white); return; }
    if (s === 'leg') { const x = this.c - this.dir * LEG, k = clamp(this.stT / .5, 0, 1); goldBody(ctx, cam, wriggle([x, this.a.y - 28], [x, this.a.y - 28 + 20 * k], 2, 2, this.t * 20, 8), 4); ctx.globalCompositeOperation = 'lighter'; glow(ctx, x - cam.x, this.a.y - 24 + 18 * k - cam.y, 40, '#f0b040', .6 + k * .4); ctx.globalCompositeOperation = 'source-over'; if (k > .6) { ctx.fillStyle = GOLD[3]; for (let i = 0; i < 3; i++) ctx.dots(x + this.dir * (14 + i * 9 + this.t * 40 % 9) - cam.x, this.a.y - 6 - cam.y, -3, -1, 6, 3); goldHead(ctx, cam, x, this.a.y - 9, [this.dir, 0], 'b'); } return; }
    if (s === 'peek') { const o = 3 + Math.min(1, this.stT / .15) * 6; goldHead(ctx, cam, this.head[0] + this.aim[0] * o, this.head[1] + this.aim[1] * o, this.aim, 'b', this.stT > .2); return; }
    if (this.body) { let pts = this.body; if (s === 'back') { const k = 1 - Math.min(1, this.stT / .24); pts = cutPath(this.body, Math.max(2, lengthOf(this.body) * k)); } else if (s === 'taut') { const e = pts.slice(-2); pts = [...pts.slice(0, -2), ...wriggle(e[0], e[1], .9, 4, this.t * 70, 20)]; } goldBody(ctx, cam, pts, 6, white); const h = pts.at(-1); goldHead(ctx, cam, h[0], h[1], this.aim, 'b', s !== 'back', white); if (s === 'taut' && pts.length > 1 && this.st !== 'sweep') drawJoint(ctx, cam, this.body[0], this.body.length > 2 ? 0 : .5); }
  }
  drawDuo(ctx, cam, s, white) {
    for (const q of this.duo) {
      const [x0, y0] = q.from, dx = q.to[0] - x0, dy = q.to[1] - y0, l = Math.hypot(dx, dy), a = [dx / l, dy / l];
      if (s === 'aimX') {                                              // 길을 따라 빛 알갱이가 흐르고, 끝에 닿을수록 굵어진다
        const k = clamp(this.stT / (this.second ? .6 : .8), 0, 1), n = Math.floor(l / 7); for (let i = 1; i < n; i++) { const u = i / n; if (u > k * 1.3) break; const on = (i - Math.floor(this.t * 26)) % 6 === 0; ctx.globalAlpha = on ? 1 : (.34 + k * .4); ctx.fillStyle = on ? GOLD[4] : GOLD[3]; const w = on ? 5 : k > .7 ? 4 : 3; ctx.dots(x0 + dx * u - cam.x, y0 + dy * u - cam.y, -(w >> 1), -(w >> 1), w, w); } ctx.globalAlpha = 1;
        ctx.globalCompositeOperation = 'lighter'; glow(ctx, x0 - cam.x, y0 - cam.y, 34 + k * 14, '#f0b040', .6 + k * .4); glow(ctx, q.to[0] - cam.x, q.to[1] - cam.y, 30, '#f0b040', k * .7); ctx.globalCompositeOperation = 'source-over'; const o = 4 + k * 6; goldHead(ctx, cam, x0 + a[0] * o, y0 + a[1] * o, [a[0], .2], 'b', this.stT > .4); continue;
      }
      const k = s === 'back' ? 1 - Math.min(1, this.stT / .24) : s === 'cross' ? q.k : 1, e = [x0 + dx * k, y0 + dy * k]; if (k < .02) continue; goldBody(ctx, cam, s === 'taut' ? wriggle(q.from, e, .9, 6, this.t * 70, 40) : [q.from, e], 6, white); goldHead(ctx, cam, e[0], e[1], [a[0], .2], 'b', s !== 'back', white); if (s === 'taut') drawJoint(ctx, cam, this.J[q.i], .5);
    }
  }
}
/** 박동을 타고 바닥을 헤엄쳐 가는 뱀. 머리 뒤로 두 굽이가 솟았다 잠긴다 */
function hump(ctx, cam, w, y) {
  const k = Math.min(1, w.t * 7); ctx.globalCompositeOperation = 'lighter'; glow(ctx, w.x - cam.x, y - 6 - cam.y, 34, '#e0a040', .9 * k); ctx.globalCompositeOperation = 'source-over';
  for (const [o, h, r, v] of [[-31, 5, 3, 9], [-13, 8, 4, 10]]) { const x = w.x + o * w.d, q = h * k * (1 + .15 * Math.sin(w.t * 22 + o)); goldBody(ctx, cam, Array.from({ length: 9 }, (_, i) => { const a = Math.PI * i / 8; return [x - Math.cos(a) * v * w.d, y - 1 - Math.sin(a) * q]; }), r); } goldBody(ctx, cam, [[w.x - 5 * w.d, y - 1], [w.x - 1 * w.d, y - 6 * k], [w.x + 4 * w.d, y - 8 * k]], 4); goldHead(ctx, cam, w.x + 7 * w.d, y - 8 * k, [w.d, 0], 's', true);
}
/** 관의 매듭 */
export function knotArt(ctx, x, y, on, t) {
  const o = on ? Math.floor(t * 24) % 2 : 0, c = on ? [GOLD[0], GOLD[2], GOLD[4]] : [GOLD[0], GOLD[1], GOLD[2]]; ctx.fillStyle = c[0]; ctx.dots(x, y, -9, -9, 18, 18); ctx.dots(x, y, -6, -12, 12, 24); ctx.fillStyle = c[1]; ctx.dots(x, y, -8, -8, 16, 16); ctx.dots(x, y, -5, -11, 10, 22); ctx.fillStyle = c[2]; ctx.dots(x, y, -6 + o, -6, 9, 3); ctx.dots(x, y, -2, -1, 8, 3); ctx.dots(x, y, -7, 3, 7, 2); ctx.fillStyle = c[0]; ctx.dots(x, y, -7, -2, 7, 2); ctx.dots(x, y, 0, 3, 7, 2);
}
/** 벽의 병동 등 넷. v: 밝기 0..1.4 (1 보다 크면 제 박자로 뛰는 등) */
export function drawWard(ctx, cam, p, ward, t) {
  if (!p) return; ward.forEach((v, i) => { const x = p.x + (20 + i * 38) / U - cam.x, y = p.y + 17 / U - cam.y, own = v > 1, k = own ? .75 + .25 * Math.sin(t * (4.2 + i * .9) + i * 2) : v * (.8 + .2 * Math.sin(t * 6)), c = own ? ['#14614a', '#3fbf8a', '#d8ffe6'] : ['#604c2a', '#c39446', '#fff3b8']; if (k > .12) { ctx.globalAlpha = Math.min(1, k + .1); for (const [r, q] of [[7, c[0]], [5, c[1]], [2, c[2]]]) { ctx.fillStyle = q; for (let j = -r; j <= r; j++) { const w = Math.round(Math.sqrt(r * r - j * j)); ctx.dots(x, y, -w, j, w * 2, 1); } } ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'lighter'; glow(ctx, x, y, 26, c[1], k * .8); ctx.globalCompositeOperation = 'source-over'; } });
}
/** 병동에서 내려온 관. cut 뒤에는 위쪽 토막만 남아 늘어진다 */
export function drawTubes(ctx, cam, tubes, t, on = 1) { tubes.forEach((q, i) => { if (q.cut) { goldTube(ctx, cam, [[q.x, 4 * T], [q.x, q.knot - 9]], 0, 0); const s = Math.sin(t * 2 + i) * 2 * Math.exp(-q.cut * .4); ctx.fillStyle = GOLD[1]; ctx.dots(q.x + s - cam.x, q.knot - 6 - cam.y, -3, -4, 6, 7); goldTube(ctx, cam, [[q.x, q.pts[1][1]], ...q.pts.slice(2)], 0, 0); return; } goldTube(ctx, cam, q.pts, t % 1, on * q.k); knotArt(ctx, q.x - cam.x, q.knot - cam.y, 0, t); }); }
