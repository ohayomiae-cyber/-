// 3스테이지 보스: 아폴론. 한 발의 화살을 두 번 피해야 한다. 날아올 때 한 번, 꽂힌 자리에서 현에 끌려 돌아갈 때 한 번.
// 화살이 무대에 쌓이면 활을 리라처럼 안고 그 화살을 모두 현으로 잇는다. 두 번째 줄이 닳으면 진짜 해를 무대로 끌어내린다
import { APOLLO as A } from './tuning.js';
import { anchor, drawChar, glow } from '../core/assets.js';
import { Shaft } from './shaft.js';
import { aimed, sight, tipOf } from './bow.js';
import { cord, crosses, drawCord, drawPlan, shine, CORD } from './thread.js';
import { sfx } from '../core/audio.js';

const abs = Math.abs, sign = Math.sign, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), ease = k => k * k * (3 - 2 * k), NOTE = [1, 1.122, 1.335], G = 1000, BACK = [-14.3, -78.7];
const BEAT = 8 / 3, STAND = 3, HAUL = 48 / .68 / 12 / 1.5;                    // BEAT: 걸음 그림 한 장에 나아가는 거리, STAND: 서 있는 모습과 이어지는 장, HAUL: 해를 끄는 걸음 한 장에 나아가는 거리
// shot: 쏜다, two: 이어서 두 발, vault: 뛰어올라 공중에서 쏜다, lyre: 꽂힌 화살을 모두 잇는다, back: 꽂힌 화살 하나를 되감는다, three: 세 발을 쏘고 쏜 순서대로 거둔다
const SEQ1 = ['shot', 'shot', 'vault', 'lyre', 'two', 'vault', 'shot', 'lyre'], SEQ2 = ['shot', 'back', 'three', 'vault', 'shot', 'lyre', 'two', 'back', 'three', 'shot', 'vault', 'lyre'];
const CALM = ['idle', 'walk', 'turn'];
export class Apollo {
  name = '태양의 신, 아폴론';
  skin = { key: 'P', cool: ['#7a4a1c', '#d9992b', '#ffe9a8'], hot: ['#8a1f1c', '#e2572f', '#ffc46a'], low: ['#c5341f', '#ff8a4a', '#fff0b0'], text: '#f2cf6e', textHot: '#ffb060', strings: true, frame: [['#d8b468', '#8a6a38', '#4a3820'], ['#ffd66b', '#b0522a', '#5a1f1c']] };
  hp = A.hp; hpLag = A.hp; max = A.hp; phase = 1; look = 1; alive = true; hot = false; broke = 0; deadT = 0; flash = 0; hum = [0, 0, 0]; st = 'idle'; stT = 0; t = 0; face = -1; cd = 1; crowd = 0; hurtSum = 0; bit = 0; m = 0; left = 0; quiver = []; sel = null; tri = null; wingT = 9; w = A.w; h = A.h; lift = 0; hidden = false;
  vx = 0; gait = null; then = null; spun = 0; harp = null; sun = null; suns = 0; free = 0; must = 0;                    // gait: 걷는 중 { dir, n, i }, then: 돌아서거나 내려선 다음에 할 일, spun: 겨누다가 돌아선 횟수, harp: 리라 { shafts, lines, round }, sun: 끌어내린 해, free: 해를 부른 뒤 쉬는 시간, must: 활대를 휘둘렀으면 다음에는 반드시 다른 것을 한다
  /** arena: { x0, x1, y }, x: 처음 서 있는 자리 */
  constructor(arena, x) { this.a = arena; this.px = x; this.fy = arena.y; }
  get x() { return this.px - this.w / 2; } get y() { return this.fy - this.h; } get cx() { return this.px; } get cy() { return this.fy - 50; } get foot() { return this.fy; }
  /** 카메라의 가운데. 둘 사이를 비추다가, 현을 튕길 때에는 꽂힌 화살까지, 해를 끌 때에는 그늘까지 함께 담는다 */
  camX(p) {
    if (this.sun?.S) return clamp((p.cx + this.sun.S) / 2, p.cx - 160, p.cx + 160); let c = p.cx + clamp((this.px - p.cx) * .5, -130, 130); if (this.tri) c = this.goal + (this.goal < (this.a.x0 + this.a.x1) / 2 ? 170 : -170); else if (this.sel) c = (this.px + this.sel.px) / 2; return clamp(c, p.cx - 186, p.cx + 186);
  }
  get sheet() { return this.look === 2 ? 'apollo2' : 'apollo'; }
  get two() { return this.phase === 2; }
  set(s) { if (s === 'idle') this.was = ['idle', 'walk', 'shift'].includes(this.st) || this.pose_ ? null : this.pose(); this.st = s; this.stT = 0; }                    // was: 다음 행동으로 곧장 이어질 때 선 자세가 한 장 끼어들지 않게 잇는 그림
  inside(x) { return clamp(x, this.a.x0 + 30, this.a.x1 - 30); }
  /** 그림에 딸린 자리(세계) */
  at(k) { const [a, f] = this.pose(), q = anchor(this.sheet, a, f, k) || [0, -78]; return [this.px + q[0] * this.face, this.fy + q[1]]; }
  canHook() { return this.alive && this.bit <= 0 && !['shift', 'hop', 'vault', 'sun'].includes(this.st); }
  hookAt() { return { x: this.px, y: this.fy - 58 }; }
  /** 맞아도 겨누기를 멈추지 않지만, 방향이 굳기 전에 케우스가 물면 활이 흐트러진다. 리라를 타기 전에도 마찬가지다 */
  onHook(stage) { this.bit = A.bite; if (['draw', 'pick'].includes(this.st) && !this.fixed || this.st === 'lyre' && this.stT < this.wait - .16) { this.let(); this.set('flinch'); sfx('slack'); } return 'zip'; }
  let() { for (const q of this.quiver) if (q.st === 'lit') q.set('stuck'); this.sel = this.tri = this.harp = this.then = this.gait = null; this.left = 0; this.spun = 0; }

  /** 2페이즈에는 해를 한 번 끌어내리기 전까지 쓰러지지 않는다 */
  hurt(n, kx, ky, { heavy = false, stage }) {
    if (!this.alive || this.st === 'shift') return ''; const back = this.st === 'turned'; if (back) n = Math.round(n * 1.3); this.flash = .08; sfx('hit'); stage.fx.pop(this.px, this.fy - 96, n, back ? '#ffd66b' : heavy ? '#7fe8d6' : '#eafff6'); if (back) stage.fx.sparks(this.px, this.fy - 56, CORD[3], 8, 170);
    const half = this.max / 2; if (this.phase === 1) { this.hp = Math.max(half, this.hp - n); if (this.hp <= half) { this.let(); this.crowd = 0; this.set('shift'); stage.freeze(.14); stage.shake(5); stage.run(stage.def.shift(stage)); return 'hit'; } } else { const low = this.suns ? 0 : this.max * .22; this.hp = Math.max(low, this.hp - n); if (low && this.hp <= low && !['hop', 'vault', 'glide'].includes(this.st)) { this.hurtSum = 0; stage.freeze(.1); stage.shake(4); this.call(stage, stage.player); return 'hit'; } if (!this.hp) { this.fall(stage); return 'hit'; } }
    this.hurtSum += n; if (CALM.includes(this.st) && this.hurtSum >= A.poise) this.away(stage); return 'hit';
  }
  fall(stage) { this.alive = false; this.let(); this.sun = null; this.set('shift'); stage.freeze(.3); stage.shake(8); stage.shots = stage.shots.filter(q => q.stuck); stage.onBossDown(); }

  update(dt, stage) {
    const p = stage.player; this.t += dt; this.stT += dt; this.wingT += dt; this.flash = Math.max(0, this.flash - dt); this.bit = Math.max(0, this.bit - dt); this.free = Math.max(0, this.free - dt); this.hum = this.hum.map(v => Math.max(0, v - dt * 1.5)); this.hpLag += (this.hp - this.hpLag) * Math.min(1, dt * 3); if (this.phase === 2) { this.broke += dt; this.hot = this.broke > .9; }
    if (!this.alive) { this.deadT += dt; this.float(dt); return; } this.quiver = this.quiver.filter(q => q.alive && q.st !== 'fade'); if (this.st === 'hop') { this.leap(dt, stage); return; } if (this.st === 'vault' && !p.dead && !stage.cutscene) { this.vault(dt, stage, p); return; } this.float(dt); if (this.st === 'shift') return;
    if (p.dead || stage.cutscene) { if (this.st !== 'idle') { this.let(); this.sun = null; this.set('idle'); } this.cd = 1; return; }
    this.think(dt, stage, p);
  }
  /** 땅에 두 발로 선다. 2페이즈에 멀리 옮겨 갈 때만 날개로 떠오른다 */
  float(dt) { const up = this.st === 'glide' ? 16 : 0; this.lift += (up - this.lift) * Math.min(1, dt * 7); if (this.lift < .3) this.lift = 0; this.fy = this.a.y - this.lift; }
  think(dt, stage, p) {
    const two = this.two, dx = p.cx - this.px, dist = abs(dx), lvl = p.foot > this.a.y - 74; this.box = null; this.crowd = dist < A.near && lvl ? this.crowd + dt : Math.max(0, this.crowd - dt * 2);
    if (this.st === 'idle' || this.st === 'walk') {
      if (this.hurtSum >= A.poise) { this.away(stage); return; } if (dx * this.face < -12) { this.turn(); return; } if (!this.must && this.crowd > (two ? .42 : .34)) { this.sweep(); return; } this.cd -= dt;
    }
    switch (this.st) {
      case 'idle': {
        if (this.cd <= 0) { this.play(stage, p); return; } if (this.stT < .16) return;
        const go = dist < 118 ? -1 : dist > 236 ? 1 : 0; if (!go) return; if (go < 0 && dist < 100 && this.cd < .4 && this.room(-1) < 60) { this.away(stage); return; } if (this.cd > .3 && this.room(go) > 20 * BEAT + 2) { this.gait = { dir: go, n: 20, i: 0 }; this.set('walk'); } return;                    // 벽에 몰리면 뛰어넘어 자리를 바꾼다
      }
      case 'walk': {                                                   // 시위에서 손을 내리고, 두 걸음을 옮기고, 다시 손을 올린다. 디딘 발이 미끄러지지 않게 그림이 넘어간 만큼만 나아간다
        const g = this.gait; if (this.stT < .12) return; if (g.i < g.n) { const s = Math.min(g.n - g.i, dt * 23 * clamp(.45 + Math.min(g.i, g.n - g.i) * .14, 0, 1)); g.i += s; this.px += g.dir * this.face * BEAT * s; const k = Math.floor((g.i + 3) / 10); if (k !== g.k) { g.k = k; sfx('step', .5); } if (g.i >= g.n) g.end = this.stT; return; } if (this.stT - g.end > .12) { this.gait = null; this.set('idle'); } return;
      }
      case 'turn': if (!this.flipped && this.stT > .08) { this.flipped = 1; this.face *= -1; } if (this.stT > .17) { const f = this.then; this.then = null; this.set('idle'); f?.(); } return;
      case 'draw': {
        if (!this.fixed) {
          if (dx * this.face < -10) { if (this.spun++) { this.let(); this.away(stage); } else this.turn(() => this.nock(stage, p, .72)); return; }                    // 등 뒤로 돌아가면 쏘지 않는다. 몸을 돌려 다시 겨누고, 또 돌아가면 물러난다
          const w = this.want(p), k = Math.min(1, dt * 10); this.target[0] += (w[0] - this.target[0]) * k; this.target[1] += (w[1] - this.target[1]) * k; if (this.stT > this.wait - A.lock) this.fix();
        } else if (this.stT > this.wait) this.loose(stage); return;
      }
      case 'loose': if (this.stT > .34) { if (this.left > 0) { this.left--; if (dx * this.face < -10) this.turn(() => this.nock(stage, p, .72)); else this.nock(stage, p, .66); return; } this.spun = 0; this.set('idle'); this.cd = two ? .35 : .95; } return;
      case 'wind': if (this.stT > .44) { this.set('swing'); this.did = false; this.from = this.px; sfx('swoop'); sfx('swing', .8); } return;
      case 'swing': {
        this.px = this.inside(this.from + this.face * Math.min(1, this.stT / .1) * 16); this.box = { x: this.face > 0 ? this.px - 8 : this.px - 80, y: this.fy - 88, w: 88, h: 78 }; if (!this.did && this.stT < .12 && stage.overlap(this.box, p) && p.damage(A.bow, this.face, stage)) this.did = true;
        if (this.stT > .2) { this.box = null; if (this.did) { this.set('idle'); this.cd = .7; this.crowd = 0; this.away(stage); } else this.set('turned'); } return;                    // 헛치면 몸이 돌아가 등이 드러난다
      }
      case 'turned': if (this.stT > A.turned) { this.crowd = 0; this.face *= -1; this.away(stage); } return;                    // 돌아간 쪽을 그대로 보고 선다
      case 'flinch': if (this.stT > .55) { this.set('idle'); this.cd = .5; } return;
      case 'pick': {                                                   // 깃이 먼저 빛나고, 그 화살과 손 사이로 금빛 선이 보인다
        const q = this.sel; if (!q?.alive) { this.next(stage, p); return; } this.fixed = this.stT > this.wait - .2; if (this.stT > this.wait) this.pluck(stage); return;
      }
      case 'pluck': if (this.stT > .3 && !this.sel) this.next(stage, p); if (this.stT > 2) { this.sel = null; } return;
      case 'grab': if (this.stT > A.grab) { this.set('idle'); this.cd = .25; if (dist < 110) this.away(stage); } return;
      case 'glide': { const d = this.goal - this.px; if (abs(d) < 6) { this.face = this.goal < (this.a.x0 + this.a.x1) / 2 ? 1 : -1; this.set('tri'); this.tri.i = -1; this.aimTri(); return; } this.face = sign(d); this.vx = Math.min(330, this.vx + 900 * dt, 60 + abs(d) * 4); this.px += sign(d) * Math.min(abs(d), this.vx * dt); return; }
      case 'tri': if (this.lift > 1) { this.stT = 0; return; } if (!this.fixed) { if (this.stT > .36) this.fix(); } else if (this.stT > .56) this.loose(stage, true); return;
      case 'call': if (this.stT > .6) { if (this.tri?.harp) { const old = this.old(); this.tri = null; if (old.length > 1) { this.tune(stage, old); return; } } this.next(stage, p); } return;
      case 'tired': if (this.stT > A.tired) { this.set('idle'); this.cd = .3; this.hurtSum = 0; this.away(stage); } return;
      case 'lyre': case 'ring': this.lyre(dt, stage, p); return;
      case 'sun': this.blaze(dt, stage, p); return;
    }
  }
  /** 바라보는 쪽(+1)이나 등 뒤(-1)로 남은 자리 */
  room(d) { return d * this.face > 0 ? this.a.x1 - 30 - this.px : this.px - this.a.x0 - 30; }
  /** 몸을 돌린다. 발을 모았다가 반대로 딛는다 */
  turn(then = null) { this.gait = null; this.then = then; this.flipped = 0; this.set('turn'); sfx('step', .4); }
  old() { return this.quiver.filter(q => q.stuck && !q.stay); }
  /** 다음에 할 일 */
  play(stage, p) {
    this.must = 0; const two = this.two, part = this.hp / this.max; if (two && !this.free && this.suns < (part < .17 ? 2 : part < .36 ? 1 : 0)) { this.call(stage, p); return; }
    const S = two ? SEQ2 : SEQ1, a = S[this.m % S.length], old = this.old(); if (a === 'lyre') { this.m++; if (old.length > 2) this.gather(stage, p, old); else if (two) this.three(stage, p, true); else this.shoot(stage, p, 1); return; }                    // 이을 화살이 모자라면 먼저 채운다
    if (a === 'back' && old.some(q => this.reachable(q))) { this.m++; if (abs(p.cx - this.px) < 120) { this.away(stage); this.then = () => this.rewind(stage, p); } else this.rewind(stage, p); return; }
    this.m++; if (abs(p.cx - this.px) < 104 && a !== 'vault') { this.away(stage); this.then = () => this.act(a, stage, p); return; } this.act(a, stage, p);                    // 붙어 있으면 물러난 다음에 쏜다
  }
  reachable(q) { const d = abs(q.px - this.px); return d < 390 && d > 40; }
  /** 주인공 너머에 꽂힌 화살을 골라 되감는다 */
  rewind(stage, p) {
    const near = this.old().filter(q => this.reachable(q)); if (!near.length) { this.set('idle'); this.cd = .1; return; } const h = [this.px, this.fy - 88], far = q => { const t = q.tail, u = (p.cx - h[0]) / (t[0] - h[0] || 1), y = h[1] + (t[1] - h[1]) * u; return u > .04 && u < 1 ? abs(y - p.cy) : 400 + abs(q.px - p.cx); }; this.sel = near.sort((x, y) => far(x) - far(y))[0]; this.take(stage, .98);
  }
  act(a, stage, p) {
    if (a === 'three') this.three(stage, p); else if (a === 'vault') this.spring(stage, p); else this.shoot(stage, p, a === 'two' ? 1 : 0);
  }

  // ── 쏘기 ──
  /** 겨눌 자리. 떠 있으면 내려설 자리를 겨눈다. 언제나 활보다 앞이다 */
  want(p) {
    let x = p.cx + p.vx * .12, y = 24; if (!p.ground) { const h = Math.max(0, this.a.y - p.foot), t = Math.min(.9, (-p.vy + Math.sqrt(Math.max(0, p.vy * p.vy + 2 * G * h))) / G); x = p.cx + p.vx * t; y = 20; }
    const d = (x - this.px) * this.face; return [clamp(this.px + this.face * Math.max(60, d), this.a.x0 + 8, this.a.x1 - 8), this.a.y - y];                    // 발밑으로는 쏘지 못한다
  }
  shoot(stage, p, more = 0) { this.left = more; this.nock(stage, p, this.two ? .9 : A.aim); }
  /** 시위를 당겨 겨누기 시작한다. 벽을 보고 있으면 자리부터 옮긴다 */
  nock(stage, p, wait) { if (this.room(1) + 22 < 64) { this.let(); this.away(stage); return; } this.wait = wait; this.fixed = false; this.target = this.want(p); this.set('draw'); sfx('bow'); }
  fix() { this.fixed = true; sfx('lock'); this.lockT = this.t; }
  /** 어느 각도로 그린 그림을 쓸지. 활의 자리에서 과녁까지 */
  get ang() { const t = this.target || [this.px + this.face * 100, this.fy - 60]; return aimed((t[0] - this.px) * this.face - 20, t[1] - (this.fy - 76)); }
  tip() { return this.st === 'vault' ? tipOf(this.sheet, 'air' + Math.min(5, this.ang), 2, this.px, this.fy, this.face) : tipOf(this.sheet, 'draw' + this.ang, 4, this.px, this.fy, this.face); }
  fire(stage, speed) {
    const a = this.tip(), [x, y] = this.target, l = Math.hypot(x - a[0], y - a[1]) || 1, q = new Shaft(a[0], a[1], (x - a[0]) / l, (y - a[1]) / l, { speed, dmg: A.shot, hot: this.look === 2 }); this.shotAng = this.ang; stage.shots.push(q); this.quiver.push(q); sfx('loose'); stage.fx.sparks(a[0], a[1], CORD[3], 6, 130); stage.eyes = { x: this.px, until: stage.t + .8 };
    const old = this.old(); if (old.length > A.keep) old[0].keep = 0; return q;
  }
  loose(stage, tri) { const q = this.fire(stage, tri ? 900 : A.speed); if (tri) { this.tri.shots.push(q); if (this.tri.i < 2) { this.aimTri(); return; } this.tri.k = -1; this.set('call'); sfx('wind'); return; } this.set('loose'); }
  sweep() { this.must = 1; this.gait = null; this.set('wind'); this.box = null; sfx('hush'); }

  // ── 뛰기 ──
  /** 주인공에게서 먼 쪽으로 훌쩍 뛴다. 몰려 있으면 머리 위를 넘어간다 */
  away(stage) { const p = stage.player, s = sign(this.px - p.cx) || 1, room = s > 0 ? this.a.x1 - 30 - p.cx : p.cx - this.a.x0 - 30; this.hopTo(this.inside(p.cx + (room > 130 ? s : -s) * (170 + Math.random() * 40))); this.cd = this.must ? .12 : this.two ? .25 : .5; }
  hopTo(x, then = null) { this.gait = null; this.then = then; this.hurtSum = 0; this.x0 = this.px; this.y0 = this.fy; this.x1 = x; this.dur = clamp(abs(x - this.px) / 460, .34, .66); this.high = Math.min(this.look === 2 ? 64 : 72, 38 + abs(x - this.px) * .2); this.set('hop'); sfx(this.look === 2 ? 'flap' : 'jump', .7); }
  leap(dt, stage) {
    const k = clamp((this.stT - .1) / this.dur, 0, 1); if (this.stT < .1) return; this.px = this.x0 + (this.x1 - this.x0) * k; this.fy = this.y0 + (this.a.y - this.y0) * k - Math.sin(k * Math.PI) * this.high; this.lift = this.a.y - this.fy; if (k < 1) return; this.touch(stage);
    if (this.stT > .1 + this.dur + .2) { this.landed = 0; if (stage.cutscene) { this.set('shift'); return; } const f = this.then; this.then = null; this.set('idle'); f?.(); }
  }
  touch(stage) { if (this.landed) return; this.landed = 1; sfx('land'); stage.fx.dust(this.px - 8, this.a.y); stage.fx.dust(this.px + 8, this.a.y); }
  /** 뒤로 뛰어오르며 내려다보고 쏜다. 꼭대기에 머무는 동안 겨눈다 */
  spring(stage, p) {
    const s = this.face, far = clamp(150 - (p.cx - this.px) * s, 0, 90), x1 = this.inside(this.px - s * far); if (abs(x1 - p.cx) < 96) { this.away(stage); return; } this.x0 = this.px; this.x1 = x1; this.high = 66; this.fixed = this.shot = false; this.target = this.want(p); this.set('vault'); sfx(this.look === 2 ? 'flap' : 'jump', .8);
  }
  vault(dt, stage, p) {
    const t = this.stT - .1; if (t < 0) return; const UP = .26, HANG = .84, DOWN = 1.12, y = t < UP ? 1 - (1 - t / UP) ** 2 : t < HANG ? 1 + Math.sin((t - UP) / (HANG - UP) * Math.PI) * .05 : t < DOWN ? 1 - ((t - HANG) / (DOWN - HANG)) ** 2 : 0; this.px = this.x0 + (this.x1 - this.x0) * ease(clamp(t / DOWN, 0, 1)); this.fy = this.a.y - y * this.high; this.lift = y * this.high;
    if (t > .12 && !this.shot) { const w = this.want(p), k = Math.min(1, dt * 10); if (!this.fixed) { this.target[0] += (w[0] - this.target[0]) * k; this.target[1] += (this.a.y - 4 - this.target[1]) * k; if (t > .5) { if ((p.cx - this.px) * this.face < 10) this.shot = -1; else this.fix(); } } else if (t > .76) { this.shot = 1; this.fire(stage, A.speed); } }
    if (t < DOWN) return; this.touch(stage); if (t > DOWN + .22) { this.landed = 0; this.set('idle'); this.cd = this.two ? .3 : .7; }
  }

  // ── 현을 되감는다 ──
  take(stage, wait, k = 0) { const q = this.sel; q.light(); this.note = k; stage.eyes = { x: q.px, until: stage.t + wait + .5 }; const go = () => { this.wait = wait; this.fixed = false; this.set('pick'); sfx('pluck', .28, NOTE[k]); }; (q.px - this.px) * this.face < 0 ? this.turn(go) : go(); }
  pluck(stage) { const q = this.sel; this.set('pluck'); this.hum[this.note] = 1; sfx('pluck', 1, NOTE[this.note]); stage.shake(2); q.pull(() => this.at('hand'), stage, { speed: 640, done: () => { sfx('thunk', .5); stage.fx.sparks(...this.at('hand'), CORD[3], 14, 160); this.sel = null; this.back = 1; } }); this.back = 0; }
  /** 화살을 받은 다음. 세 줄 연주 중이면 다음 현으로, 아니면 받은 손을 거두는 동안 틈이 난다 */
  next(stage, p) {
    const t = this.tri; this.sel = null; if (t) { while (++t.k < 3) { const q = t.shots[t.k]; if (q?.alive && q.stuck) { this.sel = q; this.take(stage, t.k ? .62 : .8, t.k); return; } } this.tri = null; this.set('tired'); this.hurtSum = 0; sfx('slack'); return; }
    if (this.back) { this.back = 0; this.set('grab'); return; } this.set('idle'); this.cd = .4;
  }
  /** 무대 끝으로 날아가 세 발을 쏜다. harp: 하나씩 거두지 않고 한꺼번에 잇는다 */
  three(stage, p, harp = false) {
    const left = p.cx > (this.a.x0 + this.a.x1) / 2, d = left ? 1 : -1; this.goal = left ? this.a.x0 + 44 : this.a.x1 - 44; const near = clamp(abs(p.cx - this.goal) + 34, 130, 352), far = [130, 204, 278, 352].filter(v => abs(v - near) >= 66).sort((a, b) => abs(b - near) - abs(a - near)), two = [far[0], far.slice(1).sort((a, b) => abs(b - far[0]) - abs(a - far[0]))[0] ?? 204];                    // 하나는 주인공 바로 너머에, 둘은 떨어진 자리에
    const spots = [near, ...two].map(v => [this.goal + d * v, 0]); for (let i = 2; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [spots[i], spots[j]] = [spots[j], spots[i]]; } this.tri = { spots, shots: [], i: -1, k: -1, harp }; const go = () => { this.vx = 40; this.set('glide'); sfx('flap'); }; (this.goal - this.px) * this.face < -6 ? this.turn(go) : go();
  }
  /** 서로 다른 자리에 한 발씩 */
  aimTri() { const t = this.tri; t.i++; const [x, up] = t.spots[t.i]; this.target = [x, this.a.y - up + 2]; this.fixed = false; this.set('tri'); sfx('bow', .7, 1 + t.i * .12); }

  // ── 리라: 화살을 메기지 않은 활을 안고, 꽂힌 화살을 모두 현으로 잇는다 ──
  /** 화살들 사이로 자리를 옮긴다. 현이 양옆으로 퍼지게 */
  gather(stage, p, old) {
    const mid = clamp(old.reduce((a, q) => a + q.px, 0) / old.length, this.a.x0 + 100, this.a.x1 - 100), s = sign(mid - p.cx) || 1; let x = abs(mid - p.cx) < 96 ? this.inside(p.cx + s * 96) : mid; if (abs(x - p.cx) < 80) x = this.inside(p.cx - s * 96); if (abs(x - this.px) > 90) this.hopTo(x, () => this.tune(stage, this.old())); else this.tune(stage, old);
  }
  tune(stage, shafts) { if (!shafts.length) { this.set('idle'); this.cd = .3; return; } this.harp = { round: 0, shafts, lines: null, lit: 0 }; this.wait = this.two ? 1.15 : 1.35; this.hurtSum = 0; this.set('lyre'); stage.eyes = { x: this.px, until: stage.t + 2 }; sfx('hush'); }
  /** 현이 지나갈 자리. 첫 번째는 활에서 화살마다 하나씩, 두 번째는 화살끼리 바닥 가까이로 잇는다 */
  get strings() {
    const h = this.harp, L = h.shafts.filter(q => q.alive); if (h.round) { const T = L.map(q => q.tail).sort((a, b) => a[0] - b[0]); return T.slice(1).map((b, i) => [T[i], b]); }
    const n = L.length, X = this.px + this.face * (this.look === 2 ? 15 : 9), Y = this.fy - (this.look === 2 ? 71 : 59) - 2; return [...L].sort((a, b) => abs(a.px - this.px) - abs(b.px - this.px)).map((q, i) => [[X, Y - (n > 1 ? i / (n - 1) : 0) * 22 + 6], q.tail]);          // 가까운 화살은 시위의 아래쪽에, 먼 화살은 위쪽에 건다
  }
  lyre(dt, stage, p) {
    const h = this.harp, t = this.stT; if (!h) { this.set('idle'); return; } h.lines = this.strings;
    if (this.st === 'lyre') { const n = h.shafts.length, k = h.round ? n : Math.min(n, Math.floor((t - .2) / .09)); while (h.lit < k) { h.shafts[h.lit].light(); sfx('pluck', .16, 1 + h.lit++ * .1); } if (t > this.wait) { this.set('ring'); this.hum = [1, 1, 1]; sfx('harp', 1, h.round ? 1.335 : 1); stage.shake(4); h.did = 0; for (const [, b] of h.lines) stage.fx.sparks(b[0], b[1], CORD[3], 8, 150); } return; }
    if (t < .13 && !h.did && !p.dead && h.lines.some(([a, b]) => crosses(a, b, p, 1)) && p.damage(A.harp, sign(p.cx - this.px) || 1, stage)) h.did = 1;
    if (this.two && !h.round && t > .5 && h.shafts.filter(q => q.alive).length > 1) { h.round = 1; this.wait = .8; this.set('lyre'); sfx('hush', .7); return; }                    // 두 번째 울림은 화살끼리
    if (t > .5 && !h.gone) { h.gone = 1; for (const q of h.shafts) if (q.alive) q.set('fade'); } if (t > (this.two ? .95 : 1.25)) { this.harp = null; this.set('idle'); this.cd = .35; }
  }

  // ── 해: 진짜 해에 현을 걸어 무대로 끌어내린다. 천장에 매단 소품 달의 그늘만 안전하다 ──
  call(stage, p) { this.suns++; this.let(); const x = this.a.x0 + 300, go = () => { if (this.face < 0) { this.turn(() => this.reach(stage)); return; } this.reach(stage); }; abs(x - this.px) > 40 ? this.hopTo(x, go) : go(); }
  reach(stage) { this.sun = { part: 'aim', k: 0, hot: 0, heat: 0, S: 0, v: 0, i: 0, end: this.suns > 1 ? 6.4 : 5.2, speed: this.suns > 1 ? 104 : 88 }; this.set('sun'); sfx('bow', 1, .8); stage.eyes = { x: this.px, until: stage.t + 3 }; }
  blaze(dt, stage, p) {
    const s = this.sun, t = this.stT, go = q => { s.part = q; this.stT = 0; }; if (!s) { this.set('idle'); return; } this.hurtSum = 0;
    if (s.part === 'aim') { if (t > .34 && !s.pull) { s.pull = 1; sfx('bow', .8, .9); } if (t > 1.05) { go('shot'); sfx('loose', 1, .8); stage.shake(3); stage.fx.sparks(...this.at('tip'), CORD[4], 14, 200); } return; }
    if (s.part === 'shot') { s.reach = Math.min(1, t / .3); if (t > .62) { sfx('lock', 1, .7); go('turn'); } return; }
    if (s.part === 'turn') { if (!s.flip && t > .08) { s.flip = 1; this.face *= -1; } if (t > .2) { const o = p.cx < 384 ? 1 : -1; s.S = clamp(p.cx + o * 70, s.S0 = this.a.x0 + 120, s.S1 = this.a.x1 - 84); s.go = s.S < 390 ? 1 : -1; go('haul'); sfx('solar'); for (const q of this.old()) { q.set('fade'); stage.fx.sparks(q.px, q.py, '#ff8a26', 8, 120); } } return; }
    if (s.part === 'haul') {                                              // 한 걸음마다 해가 한 뼘씩 내려온다. 디딘 발은 미끄러지지 않는다
      const w = .5 - .5 * Math.cos(s.i / 6 * Math.PI * 2), v = dt * (4.5 + 9 * w); s.i += v; if (this.room(1) > 6) this.px += this.face * HAUL * v; const n = Math.floor(s.i / 6); if (n !== s.n) { s.n = n; if (n) { sfx('thump', .7); stage.shake(3); } } s.k = ease(clamp(s.i / 24, 0, 1)); s.hot = s.k * .42; if (s.i >= 24) { go('hold'); stage.shake(7); sfx('blaze'); } return;
    }
    if (s.part === 'hold') {
      s.k = 1; s.hot = Math.min(1, .42 + t * 1.4); if (t > .45) { const far = s.go > 0 ? s.S1 - s.S : s.S - s.S0; if (far < 14) s.go *= -1; s.v += clamp(s.go * s.speed - s.v, -300 * dt, 300 * dt); s.S += s.v * dt; }                    // 해가 흔들리면 그늘도 따라 움직인다
      const lit = t > .45 && abs(p.cx - s.S) > A.shade && !p.dead; s.heat = clamp(s.heat + (lit ? dt : -dt * 2), 0, .4); if (lit && Math.random() < dt * 40) stage.fx.ember(p.cx + (Math.random() - .5) * 14, p.foot - Math.random() * 40); if (s.heat > .3 && p.damage(A.burn, sign(s.S - p.cx) || 1, stage)) s.heat = 0;
      if (t > s.end) { go('snap'); s.slack = 0; sfx('snap'); sfx('slack', 1, .8); stage.shake(6); } return;
    }
    s.hot = Math.max(0, s.hot - dt * 3); s.k = Math.max(0, s.k - dt * 1.6); s.slack += dt; if (t > .46) { this.fly = s; this.sun = null; this.free = 9; this.set('tired'); this.hurtSum = 0; }                    // 현이 끊기면 앞으로 쏠렸다가 무릎을 꿇는다
  }

  pose() {
    const s = this.st, t = this.stT; if (this.pose_) return this.pose_; if (s === 'idle' && t < .02 && this.was) return this.was; const seq = (...L) => { let k = 0; for (const [until, f] of L) { if (t < until) return f; k = f; } return k; };
    if (s === 'draw' || s === 'tri') { const q = s === 'tri' ? 2 : 1; return ['draw' + this.ang, t * q < .1 ? 0 : t * q < .2 ? 1 : t * q < .34 ? 2 : t * q < .5 ? 3 : 4]; } if (s === 'loose') return ['loose' + (this.shotAng ?? 5), seq([.07, 0], [.22, 1], [9, 2])];
    if (s === 'wind') return ['sweep', t < .2 ? 0 : 1]; if (s === 'swing') return ['sweep', seq([.05, 2], [.12, 3], [9, 4])]; if (s === 'turned') return t < .1 ? ['sweep', 5] : ['spent', t < .22 ? 0 : t < .4 ? 1 : 2 + Math.floor(t * 3.4) % 4]; if (s === 'flinch') return ['hurt', seq([.12, 0], [.36, 1], [9, 2])];
    if (s === 'hop' || s === 'vault') { const d = s === 'hop' ? this.dur : 1.12, u = t - .1, k = u / d; if (u < 0) return ['hop', 0]; if (k >= 1) return ['hop', u - d < .11 ? 4 : 5]; if (u < .06) return ['hop', 1]; if (s === 'hop') return ['hop', k < .56 ? 2 : 3]; if (this.shot < 0 || u < .2 || u > .96) return ['hop', u < .5 ? 2 : 3]; return ['air' + Math.min(5, this.shot ? this.shotAng : this.ang), this.shot ? (u < .84 ? 3 : 4) : u < .3 ? 0 : u < .44 ? 1 : 2]; }
    if (s === 'pick') return ['pluck', this.fixed ? 1 : 0]; if (s === 'pluck') return ['pluck', t < .12 ? 2 : 3]; if (s === 'grab') return ['catch', seq([.08, 0], [.24, 1], [9, 2])]; if (s === 'call') return ['call', Math.floor(this.t * 4) % 2];
    if (s === 'tired') return ['tired', t < .16 || t > A.tired - .14 ? 0 : 1 + Math.floor(this.t * 3) % 4]; if (s === 'glide') return ['glide', Math.floor(this.t * 6) % 2]; if (s === 'turn') return ['turn', t < .08 ? 0 : 1];
    if (s === 'lyre') return ['lyre', t < (this.harp?.round ? .2 : .4) ? 0 : 1]; if (s === 'ring') return ['lyre', seq([.06, 2], [.17, 3], [.42, 4], [9, 5])];
    if (s === 'sun' && this.sun) { const q = this.sun.part; if (q === 'aim') return ['sky', seq([.3, 0], [.62, 1], [9, 2])]; if (q === 'shot') return ['sky', 3]; if (q === 'turn') return ['turn', t < .08 ? 0 : 1]; if (q === 'haul') return ['drag', Math.floor(this.sun.i) % 12]; if (q === 'hold') return ['drag', 12 + Math.floor(this.t * 9) % 2]; return ['drag', 14]; }
    if (s === 'walk' && this.gait) { const g = this.gait; if (t < .12) return ['ease', t < .06 ? 0 : 1]; if (g.i >= g.n) return ['ease', t - g.end < .06 ? 1 : 0]; return ['walk', Math.floor(STAND + g.dir * g.i)]; }
    return [s === 'shift' ? 'stand' : 'idle', Math.floor(this.t * 4) % 4];
  }
  draw(ctx, cam) {
    const [a, f] = this.pose(), x = this.px - cam.x, y = this.fy - cam.y, white = this.flash > 0 ? '_white' : '', s = this.st; if (this.hidden) return;
    if (this.look === 2) {
      shine(ctx, () => { glow(ctx, x, y - 62, 92, '#b0521e', .55 + Math.sin(this.t * 3) * .06); glow(ctx, x, this.a.y - cam.y - 2, 46, '#c8762a', .5); }); const fly = s === 'glide' || s === 'hop' || s === 'vault', q = anchor('apollo2', a, f, 'back') || BACK, d = a === 'spent' ? -1 : 1;
      const [n, i] = this.wingT < .62 ? ['open', Math.floor(this.wingT / .104)] : fly || s === 'sun' && this.sun?.part === 'haul' ? ['beat', Math.floor(this.t * (fly ? 15 : 9)) % 8] : ['flap', Math.floor(this.t * (s === 'tired' || s === 'turned' ? 4 : 6)) % 6]; drawChar(ctx, 'wings', n, i, x + (q[0] - BACK[0] * d) * this.face, y + q[1] - BACK[1], this.face * d, { sheet: white });                    // 날개는 등을 따라간다
    }
    if (this.harp?.lines) this.drawHarp(ctx, cam);
    if (this.tri && !this.tri.harp && ['call', 'pick', 'pluck'].includes(s)) { const h = this.at('hand'); for (const [i, q] of this.tri.shots.entries()) if (q.alive && q.stuck && i > this.tri.k) drawCord(ctx, cam, cord(h, q.tail, 26, 1.6, this.t * 30 + i), .3, .8); }          // 아직 튕기지 않은 현은 늘어져 있다
    if (s === 'pick' && this.sel?.alive) { const h = this.at('hand'), t = this.sel.tail, k = clamp((this.stT - .24) / (this.wait - .34), 0, 1); if (this.stT > .24) { drawPlan(ctx, cam, h, t, k, this.t); drawCord(ctx, cam, cord(h, t, (1 - k) * 22, 1.2 * k, this.t * 60), .35 + k * .3, .8); } shine(ctx, () => { glow(ctx, h[0] - cam.x, h[1] - cam.y, 12 + k * 8, '#ffd66b', .4 + k * .4); glow(ctx, t[0] - cam.x, t[1] - cam.y, 34, '#ffd66b', .9); }); }
    if (s === 'pluck' && this.sel?.alive) { const h = this.at('hand'); drawCord(ctx, cam, cord(h, this.sel.tail, 0, 4 * Math.exp(-this.stT * 6), this.t * 160), 1); shine(ctx, () => glow(ctx, h[0] - cam.x, h[1] - cam.y, 22, '#ffd66b', Math.max(0, 1 - this.stT * 2))); }                    // 현은 몸 뒤로 지나간다. 얼굴을 가리지 않는다
    drawChar(ctx, this.sheet, a, f, x, y, this.face, { sheet: white });
    if (s === 'draw' || s === 'tri' || s === 'vault' && this.stT > .3 && !this.shot) { const b = this.tip(), k = clamp(this.stT / (s === 'tri' ? .34 : s === 'vault' ? .6 : this.wait - A.lock), 0, 1); sight(ctx, cam, b, this.target, k, this.fixed, this.t); shine(ctx, () => glow(ctx, b[0] - cam.x, b[1] - cam.y, this.fixed ? 34 : 12 + k * 14, '#ffd66b', this.fixed ? 1 : .3 + k * .6)); }
    if (s === 'grab' || this.held) { const h = this.at('hand'), k = this.held ? 1 : Math.max(0, 1 - this.stT / A.grab); drawChar(ctx, 'shaft', this.look === 2 ? 'hot' : 'gold', 13, h[0] + 30 * this.face - cam.x, h[1] + 15 - cam.y, this.face); shine(ctx, () => glow(ctx, h[0] + 30 * this.face - cam.x, h[1] + 15 - cam.y, 20, '#ffd66b', k * .8)); }                    // 깃을 잡았으므로 촉은 날아온 쪽을 향한다
  }
  /** 리라의 현. 튕기기 전에는 늘어진 현과 점선이 지나갈 자리를 보여 준다 */
  drawHarp(ctx, cam) {
    const h = this.harp, t = this.stT, wait = this.st === 'lyre', k = wait ? clamp((t - (h.round ? 0 : .2)) / (this.wait - (h.round ? .1 : .3)), 0, 1) : 1; for (const [i, [a, b]] of h.lines.entries()) {
      if (wait) { if (!h.round && i >= h.lit) continue; drawPlan(ctx, cam, a, b, k, this.t + i * .1); drawCord(ctx, cam, cord(a, b, (1 - k) * (h.round ? 10 : 26), 1.4 * k, this.t * 70 + i), .2 + k * .4, .85); shine(ctx, () => glow(ctx, a[0] - cam.x, a[1] - cam.y, 8 + k * 7, '#ffd66b', .25 + k * .35)); continue; }
      const u = clamp((t - .2) / .3, 0, 1); if (u >= 1) continue; drawCord(ctx, cam, cord(a, b, u * 20, 5 * Math.exp(-t * 7), this.t * 170 + i), u ? .4 * (1 - u) : 1, 1 - u); if (t < .2) shine(ctx, () => { for (let j = 1; j < 6; j++) glow(ctx, a[0] + (b[0] - a[0]) * j / 6 - cam.x, a[1] + (b[1] - a[1]) * j / 6 - cam.y, 22, '#ffb84a', .5 * (1 - t / .2)); });
    }
  }
}
