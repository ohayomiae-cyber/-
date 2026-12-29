// 3스테이지 보스: 아폴론. 한 발의 화살을 두 번 피해야 한다. 날아올 때 한 번, 꽂힌 자리에서 현에 끌려 돌아갈 때 한 번
import { APOLLO as A } from './tuning.js';
import { anchor, drawChar, glow } from '../core/assets.js';
import { Shaft } from './shaft.js';
import { aimed, sight, tipOf } from './bow.js';
import { cord, drawCord, drawPlan, shine, CORD } from './thread.js';
import { sfx } from '../core/audio.js';

const abs = Math.abs, sign = Math.sign, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), NOTE = [1, 1.122, 1.335], G = 1000, BACK = [-14.3, -78.7];
// 2페이즈에서 차례로 쓰는 것. shot: 쏜다, back: 꽂힌 화살 하나를 되감는다, three: 세 발을 쏘고 쏜 순서대로 거둔다
const SEQ = ['shot', 'back', 'three', 'shot', 'shot', 'back', 'three', 'back'], OPEN = ['turned', 'grab', 'tired'];
export class Apollo {
  name = '태양의 신, 아폴론';
  skin = { key: 'P', cool: ['#7a4a1c', '#d9992b', '#ffe9a8'], hot: ['#8a1f1c', '#e2572f', '#ffc46a'], low: ['#c5341f', '#ff8a4a', '#fff0b0'], text: '#f2cf6e', textHot: '#ffb060', strings: true, frame: [['#d8b468', '#8a6a38', '#4a3820'], ['#ffd66b', '#b0522a', '#5a1f1c']] };
  hp = A.hp; hpLag = A.hp; max = A.hp; phase = 1; look = 1; alive = true; hot = false; broke = 0; deadT = 0; flash = 0; hum = [0, 0, 0]; st = 'idle'; stT = 0; t = 0; face = -1; step = 0; cd = 1; crowd = 0; hurtSum = 0; bit = 0; m = 0; left = 0; quiver = []; sel = null; tri = null; wingT = 9; go = 0; w = A.w; h = A.h; lift = 0; hidden = false;
  /** arena: { x0, x1, y }, x: 처음 서 있는 자리 */
  constructor(arena, x) { this.a = arena; this.px = x; this.fy = arena.y; }
  get x() { return this.px - this.w / 2; } get y() { return this.fy - this.h; } get cx() { return this.px; } get cy() { return this.fy - 50; } get foot() { return this.fy; }
  /** 카메라의 가운데. 둘 사이를 비추다가, 현을 튕길 때에는 꽂힌 화살까지 함께 담는다 */
  camX(p) { let c = p.cx + clamp((this.px - p.cx) * .5, -130, 130); if (this.tri) c = this.goal + (this.goal < (this.a.x0 + this.a.x1) / 2 ? 170 : -170); else if (this.sel) c = (this.px + this.sel.px) / 2; return clamp(c, p.cx - 186, p.cx + 186); }
  get sheet() { return this.look === 2 ? 'apollo2' : 'apollo'; }
  set(s) { this.st = s; this.stT = 0; }
  inside(x) { return clamp(x, this.a.x0 + 30, this.a.x1 - 30); }
  /** 그림에 딸린 자리(세계) */
  at(k) { const [a, f] = this.pose(), q = anchor(this.sheet, a, f, k) || [0, -78]; return [this.px + q[0] * this.face, this.fy + q[1]]; }
  canHook() { return this.alive && this.bit <= 0 && !['shift', 'hop'].includes(this.st); }
  hookAt() { return { x: this.px, y: this.fy - 58 }; }
  /** 맞아도 겨누기를 멈추지 않지만, 방향이 굳기 전에 케우스가 물면 활이 흐트러진다 */
  onHook(stage) { this.bit = A.bite; if ((this.st === 'draw' || this.st === 'pick') && !this.fixed) { this.let(); this.set('flinch'); sfx('slack'); } return 'zip'; }
  let() { if (this.sel?.st === 'lit') this.sel.set('stuck'); this.sel = this.tri = null; this.left = 0; }

  hurt(n, kx, ky, { heavy = false, stage }) {
    if (!this.alive || this.st === 'shift') return ''; const back = this.st === 'turned'; if (back) n = Math.round(n * 1.3); this.flash = .08; sfx('hit'); stage.fx.pop(this.px, this.fy - 96, n, back ? '#ffd66b' : heavy ? '#7fe8d6' : '#eafff6'); if (back) stage.fx.sparks(this.px, this.fy - 56, CORD[3], 8, 170);
    const half = this.max / 2; if (this.phase === 1) { this.hp = Math.max(half, this.hp - n); if (this.hp <= half) { this.let(); this.crowd = 0; this.set('shift'); stage.freeze(.14); stage.shake(5); stage.run(stage.def.shift(stage)); return 'hit'; } } else { this.hp = Math.max(0, this.hp - n); if (!this.hp) { this.fall(stage); return 'hit'; } }
    this.hurtSum += n; if (this.st === 'idle' && this.hurtSum >= A.poise) this.away(stage); return 'hit';
  }
  fall(stage) { this.alive = false; this.let(); this.set('shift'); stage.freeze(.3); stage.shake(8); stage.shots = stage.shots.filter(q => q.stuck); stage.onBossDown(); }

  update(dt, stage) {
    const p = stage.player; this.t += dt; this.stT += dt; this.wingT += dt; this.flash = Math.max(0, this.flash - dt); this.bit = Math.max(0, this.bit - dt); this.hum = this.hum.map(v => Math.max(0, v - dt * 1.5)); this.hpLag += (this.hp - this.hpLag) * Math.min(1, dt * 3); if (this.phase === 2) { this.broke += dt; this.hot = this.broke > .9; }
    if (!this.alive) { this.deadT += dt; this.float(dt); return; } this.quiver = this.quiver.filter(q => q.alive); if (this.st === 'hop') { this.leap(dt, stage); return; } this.float(dt); if (this.st === 'shift') return; if (p.dead || stage.cutscene) { if (this.st !== 'idle') { this.let(); this.set('idle'); } this.cd = 1; return; }
    this.think(dt, stage, p);
  }
  /** 2페이즈에는 발이 바닥에 닿지 않는다. 지쳤을 때와 활을 휘두를 때만 내려선다 */
  float(dt) { const up = this.look === 2 && !['tired', 'turned', 'wind', 'swing'].includes(this.st) && !this.down ? 15 + Math.sin(this.t * 2.2) * 4 : 0; this.lift += (up - this.lift) * Math.min(1, dt * 7); this.fy = this.a.y - this.lift; }
  think(dt, stage, p) {
    const two = this.phase === 2, low = this.hp < this.max * (two ? .22 : .76), dx = p.cx - this.px, dist = abs(dx), lvl = p.foot > this.a.y - 74; this.box = null; this.crowd = dist < A.near && lvl ? this.crowd + dt : Math.max(0, this.crowd - dt * 2);
    switch (this.st) {
      case 'idle': {
        this.face = sign(dx) || this.face; if (this.hurtSum >= A.poise) { this.away(stage); return; } if (this.crowd > (two ? .42 : .34)) { this.sweep(); return; } this.cd -= dt; if (this.cd <= 0) { two ? this.play(stage, p) : this.shoot1(p, low && this.m++ % 2 ? 1 : 0); return; }
        this.go = dist < 128 || this.go < 0 && dist < 158 ? -1 : dist > 236 || this.go > 0 && dist > 204 ? 1 : 0; const v = this.go * this.face, nx = this.inside(this.px + v * (two ? 96 : 50) * dt); this.vx = (nx - this.px) / dt; if (abs(this.vx) > 4) this.step += abs(this.vx) * dt / 6.67; this.px = nx; if (v < 0 && abs(this.vx) < 4 && dist < 100 && this.cd < .4) this.away(stage); return;                    // 벽에 몰리면 뛰어넘어 자리를 바꾼다
      }
      case 'draw': {
        const w = this.want(p); if (!this.fixed) { this.face = sign(this.target[0] - this.px) || this.face; const k = Math.min(1, dt * 10); this.target[0] += (w[0] - this.target[0]) * k; this.target[1] += (w[1] - this.target[1]) * k; if (this.stT > this.wait - A.lock) this.fix(); } else if (this.stT > this.wait) this.loose(stage); return;
      }
      case 'loose': if (this.stT > .3) { if (this.left > 0) { this.left--; this.nock(p, .66); return; } this.set('idle'); this.cd = two ? .3 : low ? .75 : .95; } return;
      case 'wind': if (this.stT > .44) { this.set('swing'); this.did = false; this.from = this.px; sfx('swoop'); sfx('swing', .8); } return;
      case 'swing': {
        this.px = this.inside(this.from + this.face * Math.min(1, this.stT / .1) * 16); this.box = { x: this.face > 0 ? this.px - 8 : this.px - 80, y: this.fy - 88, w: 88, h: 78 }; if (!this.did && this.stT < .12 && stage.overlap(this.box, p) && p.damage(A.bow, this.face, stage)) this.did = true;
        if (this.stT > .2) { this.box = null; if (this.did) { this.set('idle'); this.cd = .7; this.crowd = 0; this.away(stage); } else this.set('turned'); } return;                    // 헛치면 몸이 돌아가 등이 드러난다
      }
      case 'turned': if (this.stT > A.turned) { this.crowd = 0; this.away(stage); } return;
      case 'flinch': if (this.stT > .55) { this.set('idle'); this.cd = .5; } return;
      case 'pick': {                                                   // 깃이 먼저 빛나고, 그 화살과 손 사이로 금빛 선이 보인다
        const q = this.sel; if (!q?.alive) { this.next(stage, p); return; } if (!this.tri) this.face = sign(q.px - this.px) || this.face; this.fixed = this.stT > this.wait - .2; if (this.stT > this.wait) this.pluck(stage); return;
      }
      case 'pluck': if (this.stT > .3 && !this.sel) this.next(stage, p); if (this.stT > 2) { this.sel = null; } return;
      case 'grab': if (this.stT > A.grab) { this.set('idle'); this.cd = .25; if (dist < 110) this.away(stage); } return;
      case 'glide': { const d = this.goal - this.px; if (abs(d) < 6) { this.face = this.goal < (this.a.x0 + this.a.x1) / 2 ? 1 : -1; this.set('tri'); this.tri.i = -1; this.aimTri(p); return; } this.face = sign(d); this.px += sign(d) * Math.min(abs(d), 330 * dt); return; }
      case 'tri': if (!this.fixed) { if (this.stT > .34) this.fix(); } else if (this.stT > .52) this.loose(stage, true); return;
      case 'call': if (this.stT > .6) this.next(stage, p); return;
      case 'tired': if (this.stT > A.tired) { this.set('idle'); this.cd = .3; this.hurtSum = 0; this.away(stage); } return;
    }
  }
  /** 겨눌 자리. 떠 있으면 내려설 자리를 겨눈다 */
  want(p) {
    let x = p.cx + p.vx * .12, y = 24; if (!p.ground) { const h = Math.max(0, this.a.y - p.foot), t = Math.min(.9, (-p.vy + Math.sqrt(Math.max(0, p.vy * p.vy + 2 * G * h))) / G); x = p.cx + p.vx * t; y = 20; }
    const d = x - this.px, s = sign(d) || this.face; return [clamp(this.px + s * Math.max(54, abs(d)), this.a.x0 + 8, this.a.x1 - 8), this.a.y - y];                    // 발밑으로는 쏘지 못한다
  }
  shoot1(p, more = 0) { this.left = more; this.nock(p, this.phase === 2 ? .86 : A.aim); }
  /** 시위를 당겨 겨누기 시작한다 */
  nock(p, wait) { this.wait = wait; this.fixed = false; this.target = this.want(p); this.face = sign(this.target[0] - this.px) || this.face; this.set('draw'); sfx('bow'); }
  fix() { this.fixed = true; sfx('lock'); this.lockT = this.t; }
  /** 어느 각도로 그린 그림을 쓸지. 활의 자리에서 과녁까지 */
  get ang() { const t = this.target || [this.px + this.face * 100, this.fy - 60]; return aimed((t[0] - this.px) * this.face - 20, t[1] - (this.fy - 76)); }
  tip() { return tipOf(this.sheet, 'draw' + this.ang, 2, this.px, this.fy, this.face); }
  loose(stage, tri) {
    const a = this.tip(), [x, y] = this.target, l = Math.hypot(x - a[0], y - a[1]) || 1, q = new Shaft(a[0], a[1], (x - a[0]) / l, (y - a[1]) / l, { speed: tri ? 900 : A.speed, dmg: A.shot, hot: this.look === 2 }); this.shotAng = this.ang; stage.shots.push(q); this.quiver.push(q); sfx('loose'); stage.fx.sparks(a[0], a[1], CORD[3], 6, 130); stage.eyes = { x: this.px, until: stage.t + .8 };
    if (tri) { this.tri.shots.push(q); if (this.tri.i < 2) { this.aimTri(stage.player); return; } this.tri.k = -1; this.set('call'); sfx('wind'); return; } this.set('loose'); const old = this.quiver.filter(q => q.stuck && !q.stay); if (old.length > A.keep) old[0].keep = 0;
  }
  sweep() { this.set('wind'); this.box = null; sfx('hush'); }
  /** 주인공에게서 먼 쪽으로 훌쩍 뛴다. 몰려 있으면 머리 위를 넘어간다 */
  away(stage) { const p = stage.player, s = sign(this.px - p.cx) || 1, room = s > 0 ? this.a.x1 - 30 - p.cx : p.cx - this.a.x0 - 30; this.hopTo(this.inside(p.cx + (room > 130 ? s : -s) * (170 + Math.random() * 40))); this.cd = this.phase === 2 ? .25 : .5; }
  hopTo(x) { this.hurtSum = 0; this.x0 = this.px; this.y0 = this.fy; this.x1 = x; this.dur = clamp(abs(x - this.px) / 460, .34, .66); this.high = Math.min(this.look === 2 ? 58 : 72, 38 + abs(x - this.px) * .2); this.set('hop'); sfx('jump', .7); }
  leap(dt, stage) {
    const k = clamp((this.stT - .1) / this.dur, 0, 1), end = this.look === 2 && !this.down ? this.a.y - 15 : this.a.y; if (this.stT < .1) return; this.px = this.x0 + (this.x1 - this.x0) * k; this.fy = this.y0 + (end - this.y0) * k - Math.sin(k * Math.PI) * this.high; this.lift = this.a.y - this.fy; if (k < 1) return;
    if (!this.landed) { this.landed = 1; sfx('land'); stage.fx.dust(this.px - 8, this.a.y); stage.fx.dust(this.px + 8, this.a.y); } if (this.stT > .1 + this.dur + .12) { this.landed = 0; this.face = sign(stage.player.cx - this.px) || this.face; this.set(stage.cutscene ? 'shift' : 'idle'); }
  }

  // ── 2페이즈: 무대에 걸린 현을 직접 연주한다 ──
  play(stage, p) {
    const a = SEQ[this.m % SEQ.length], old = this.quiver.filter(q => q.stuck && !q.stay && abs(q.px - this.px) < 390 && abs(q.px - this.px) > 40); if (a === 'back' && old.length && abs(p.cx - this.px) < 120) { this.away(stage); this.cd = .1; return; } this.m++; if (a === 'three') { this.three(stage, p); return; } if (a === 'shot' || !old.length) { this.shoot1(p); return; }
    const h = [this.px, this.fy - 88], far = q => { const t = q.tail, u = (p.cx - h[0]) / (t[0] - h[0] || 1), y = h[1] + (t[1] - h[1]) * u; return u > .04 && u < 1 ? abs(y - p.cy) : 400 + abs(q.px - p.cx); }; this.sel = old.sort((x, y) => far(x) - far(y))[0]; this.take(stage, .98);          // 주인공 너머에 꽂힌 화살을 고른다
  }
  take(stage, wait, k = 0) { this.wait = wait; this.fixed = false; this.sel.light(); this.note = k; stage.eyes = { x: this.sel.px, until: stage.t + wait + .5 }; this.set('pick'); sfx('pluck', .28, NOTE[k]); if (!this.tri) this.face = sign(this.sel.px - this.px) || this.face; }
  pluck(stage) { const q = this.sel; this.set('pluck'); this.hum[this.note] = 1; sfx('pluck', 1, NOTE[this.note]); stage.shake(2); q.pull(() => this.at('hand'), stage, { speed: 640, done: () => { sfx('thunk', .5); stage.fx.sparks(...this.at('hand'), CORD[3], 14, 160); this.sel = null; this.back = 1; } }); this.back = 0; }
  /** 화살을 받은 다음. 세 줄 연주 중이면 다음 현으로, 아니면 받은 손을 거두는 동안 틈이 난다 */
  next(stage, p) {
    const t = this.tri; this.sel = null; if (t) { while (++t.k < 3) { const q = t.shots[t.k]; if (q?.alive && q.stuck) { this.sel = q; this.take(stage, t.k ? .62 : .8, t.k); return; } } this.tri = null; this.set('tired'); this.hurtSum = 0; sfx('slack'); return; }
    if (this.back) { this.back = 0; this.set('grab'); return; } this.set('idle'); this.cd = .4;
  }
  three(stage, p) {
    const left = p.cx > (this.a.x0 + this.a.x1) / 2, d = left ? 1 : -1; this.goal = left ? this.a.x0 + 44 : this.a.x1 - 44; const near = clamp(abs(p.cx - this.goal) + 34, 130, 352), far = [130, 204, 278, 352].filter(v => abs(v - near) >= 66).sort((a, b) => abs(b - near) - abs(a - near)), two = [far[0], far.slice(1).sort((a, b) => abs(b - far[0]) - abs(a - far[0]))[0] ?? 204];                    // 하나는 주인공 바로 너머에, 둘은 떨어진 자리에
    const spots = [near, ...two].map(v => [this.goal + d * v, 0]); for (let i = 2; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [spots[i], spots[j]] = [spots[j], spots[i]]; } this.tri = { spots, shots: [], i: -1, k: -1 }; this.set('glide'); sfx('flap');
  }
  /** 서로 다른 자리에 한 발씩 */
  aimTri() { const t = this.tri; t.i++; const [x, up] = t.spots[t.i]; this.target = [x, this.a.y - up + 2]; this.fixed = false; this.set('tri'); sfx('bow', .7, 1 + t.i * .12); }

  pose() {
    const s = this.st, t = this.stT, two = this.look === 2; if (this.pose_) return this.pose_;
    if (s === 'draw' || s === 'tri') { const q = s === 'tri' ? 2.4 : 1; return ['draw' + this.ang, t * q < .14 ? 0 : t * q < .34 ? 1 : 2]; } if (s === 'loose') return ['loose' + (this.shotAng ?? 5), t < .1 ? 0 : 1];
    if (s === 'wind') return ['sweep', t < .16 ? 0 : 1]; if (s === 'swing') return ['sweep', t < .1 ? 2 : 3]; if (s === 'turned') return ['spent', Math.floor(this.t * 5) % 4]; if (s === 'flinch') return ['hurt', t < .16 ? 0 : 1];
    if (s === 'hop') return ['hop', t < .1 ? 0 : t < .1 + this.dur ? 1 : 2]; if (s === 'pick') return ['pluck', this.fixed ? 1 : 0]; if (s === 'pluck') return ['pluck', t < .1 ? 2 : 3]; if (s === 'grab') return ['catch', t < .1 ? 0 : 1]; if (s === 'call') return ['call', Math.floor(this.t * 6) % 2]; if (s === 'tired') return ['tired', Math.floor(this.t * 4) % 4]; if (s === 'glide') return ['stand', 0];
    if (!two && s === 'idle' && abs(this.vx || 0) > 8) return ['walk', (this.vx * this.face > 0 ? Math.floor(this.step) : 7 - Math.floor(this.step) % 8) % 8]; return [s === 'shift' ? 'stand' : 'idle', Math.floor(this.t * 4) % 4];
  }
  draw(ctx, cam) {
    const [a, f] = this.pose(), x = this.px - cam.x, y = this.fy - cam.y, white = this.flash > 0 ? '_white' : '', s = this.st; if (this.hidden) return;
    if (this.look === 2) {
      shine(ctx, () => { glow(ctx, x, y - 62, 92, '#b0521e', .55 + Math.sin(this.t * 3) * .06); glow(ctx, x, this.a.y - cam.y - 2, 46, '#c8762a', .5); }); const down = s === 'tired' || s === 'turned' || this.down, up = down || ['idle', 'pluck', 'catch'].includes(a), q = anchor('apollo2', a, f, 'back') || BACK, d = a === 'spent' ? -1 : 1;
      const [n, i] = this.wingT < .62 ? ['open', Math.floor(this.wingT / .104)] : up ? ['flap', Math.floor(this.t * (down ? 5 : 9)) % 6] : ['beat', Math.floor(this.t * (s === 'glide' || s === 'hop' ? 15 : 10)) % 8]; drawChar(ctx, 'wings', n, i, x + (q[0] - BACK[0] * d) * this.face, y + q[1] - BACK[1], this.face * d, { sheet: white });                    // 날개는 등을 따라간다
    }
    if (this.tri && ['call', 'pick', 'pluck'].includes(s)) { const h = this.at('hand'); for (const [i, q] of this.tri.shots.entries()) if (q.alive && q.stuck && i > this.tri.k) drawCord(ctx, cam, cord(h, q.tail, 26, 1.6, this.t * 30 + i), .3, .8); }          // 아직 튕기지 않은 현은 늘어져 있다
    if (s === 'pick' && this.sel?.alive) { const h = this.at('hand'), t = this.sel.tail, k = clamp((this.stT - .24) / (this.wait - .34), 0, 1); if (this.stT > .24) { drawPlan(ctx, cam, h, t, k, this.t); drawCord(ctx, cam, cord(h, t, (1 - k) * 22, 1.2 * k, this.t * 60), .35 + k * .3, .8); } shine(ctx, () => { glow(ctx, h[0] - cam.x, h[1] - cam.y, 12 + k * 8, '#ffd66b', .4 + k * .4); glow(ctx, t[0] - cam.x, t[1] - cam.y, 34, '#ffd66b', .9); }); }
    if (s === 'pluck' && this.sel?.alive) { const h = this.at('hand'); drawCord(ctx, cam, cord(h, this.sel.tail, 0, 4 * Math.exp(-this.stT * 6), this.t * 160), 1); shine(ctx, () => glow(ctx, h[0] - cam.x, h[1] - cam.y, 22, '#ffd66b', Math.max(0, 1 - this.stT * 2))); }                    // 현은 몸 뒤로 지나간다. 얼굴을 가리지 않는다
    drawChar(ctx, this.sheet, a, f, x, y, this.face, { sheet: white });
    if (s === 'draw' || s === 'tri') { const b = this.tip(), k = clamp(this.stT / (s === 'tri' ? .3 : this.wait - A.lock), 0, 1); sight(ctx, cam, b, this.target, k, this.fixed, this.t); shine(ctx, () => glow(ctx, b[0] - cam.x, b[1] - cam.y, this.fixed ? 34 : 12 + k * 14, '#ffd66b', this.fixed ? 1 : .3 + k * .6)); }
    if (s === 'grab' || this.held) { const h = this.at('hand'), k = this.held ? 1 : Math.max(0, 1 - this.stT / A.grab); drawChar(ctx, 'shaft', this.look === 2 ? 'hot' : 'gold', 13, h[0] + 30 * this.face - cam.x, h[1] + 15 - cam.y, this.face); shine(ctx, () => glow(ctx, h[0] + 30 * this.face - cam.x, h[1] + 15 - cam.y, 20, '#ffd66b', k * .8)); }                    // 깃을 잡았으므로 촉은 날아온 쪽을 향한다
  }
}
