// 5스테이지 중간보스: 계류장의 잠수부. 폐선 밑의 잔해를 끌어 올리던 잠수복이고, 안에는 물과 공기뿐이다.
// 물속을 오가다가 틈새에서 인양 갈고리를 던지고, 뱃전을 잡고 뛰어올라 납 신발로 찍고, 공기 호스로 두 배를 끌어당겨 맞부딪친다. 등 뒤의 호스 연결부가 약하다.
import { DIVER as A } from './tuning.js';
import { anchor, drawChar, drawProp, glow, propSize } from '../core/assets.js';
import { cord, hang } from './water.js';
import { view, U } from '../core/view.js';
import { shine } from './thread.js';
import { sfx } from '../core/audio.js';
import { drip } from './river.js';

const abs = Math.abs, sign = Math.sign, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), ease = k => k * k * (3 - 2 * k), R = (a, b) => a + Math.random() * (b - a);
// hook: 갈고리, leap: 뱃전을 잡고 뛰어올라 찍기, wrap: 호스로 두 배를 당기기, heap: 건져 올린 잔해 던지기
const SEQ1 = ['hook', 'leap', 'heap', 'wrap', 'leap', 'hook', 'wrap'], SEQ2 = ['leap', 'hook', 'wrap', 'heap', 'leap', 'wrap', 'hook'];
const DEEP = 34.7, OPEN = ['down', 'stuck', 'lean', 'knock'], TALL = 72;          // DEEP: 물에 서서 상반신을 내놓았을 때 갑판에서 발까지, TALL: 갑판에 섰을 때 잠수모 아래까지

/** 물 밑에서 건져 던진 잔해. 떨어질 자리에 그늘이 먼저 진다. 폐타이어는 두 번 더 튄다 */
export class Junk {
  w = 22; h = 22; alive = true; t = 0; n = 0;
  constructor(x, y, tx, ty, kind, T = .92) { Object.assign(this, { px: x, py: y, tx, ty, kind, T, g: 900 }); this.vx = (tx - x) / T; this.vy = (ty - 12 - y) / T - this.g * T / 2; this.sync(); }
  sync() { this.x = this.px - 11; this.y = this.py - 11; } get cx() { return this.px; } get cy() { return this.py; }
  parry(stage) { this.alive = false; this.burst(stage); sfx('crack', .6); return true; }
  burst(stage) { const c = [['#8a4a30', '#5c2c20', '#c07848'], ['#6e5648', '#463630', '#967a62'], ['#232a34', '#11151c', '#4a5562']][this.kind]; for (let i = 0; i < 12; i++) stage.fx.p.push({ x: this.px + R(-8, 8), y: this.py + R(-6, 6), vx: R(-130, 130), vy: R(-190, -30), g: 700, l: R(.4, .9), c: c[i % 3], z: i % 3 ? 2 : 4, solid: 1 }); }
  update(dt, stage) {
    this.t += dt; const p = stage.player; this.vy += this.g * dt; this.px += this.vx * dt; this.py += this.vy * dt; this.sync(); const f = stage.map.floor(this.px, this.py - 14), W = stage.water;
    if (!p.dead && stage.overlap({ x: this.px - 9, y: this.py - 9, w: 18, h: 18 }, p) && p.damage(A.junk, sign(this.vx) || 1, stage)) { this.alive = false; this.burst(stage); return; }
    if (this.vy > 0 && this.py > f - 11) { const d = stage.map.deckAt(this.px, this.py - 14, 20); d?.slam(this.px, .35); sfx(this.kind === 2 ? 'bump' : 'clang', .6); if (this.kind === 2 && this.n++ < 2) { this.py = f - 11; this.vy = -230 + this.n * 50; this.vx = sign(this.vx || 1) * 92; stage.fx.dust(this.px, f); return; } this.alive = false; this.burst(stage); return; }
    if (this.py > W.at(this.px) + 4) { this.alive = false; W.splash(this.px, .7); }
  }
  draw(ctx, cam) {
    const n = 'qJunk' + this.kind, [w, h] = propSize(n), g = ctx.g, x = Math.round((this.px - cam.x) * U), y = Math.round((this.py - cam.y) * U), q = Math.floor(this.t * 6) % 4; if (this.t < this.T && !this.n) { const k = this.t / this.T, r = 6 + k * 11, X = this.tx - cam.x, Y = this.ty - cam.y; ctx.fillStyle = `rgba(4,8,16,${.25 + k * .45})`; ctx.fillRect(X - r, Y - 1, r * 2, 2); ctx.fillRect(X - r * .7, Y + 1, r * 1.4, 1); ctx.fillStyle = '#ffa23c'; ctx.globalAlpha = .35 + .45 * k; for (const s of [-1, 1]) ctx.dots(X + s * r, Y - 2, s < 0 ? 0 : -2, 0, 2, 4); ctx.globalAlpha = 1; }
    g.save(); g.translate(x, y); g.rotate(q * Math.PI / 2 * (sign(this.vx) || 1)); drawProp(g, n, -Math.round(w * U / 2), -Math.round(h * U / 2)); g.restore();
  }
}

/** 마디가 진 공기 호스 */
const RUB = ['#1a0d10', '#4a1f1f', '#7c3b30', '#a85c42', '#d08a5e'];
export function hose(ctx, cam, P, w = 7) {
  const g = ctx.g, q = [], r = w / 2; for (let k = 0; k + 1 < P.length; k++) { const ax = (P[k][0] - cam.x) * U, ay = (P[k][1] - cam.y) * U, bx = (P[k + 1][0] - cam.x) * U, by = (P[k + 1][1] - cam.y) * U, n = Math.max(1, Math.round(Math.hypot(bx - ax, by - ay))); for (let i = 0; i < n; i++) q.push([ax + (bx - ax) * i / n, ay + (by - ay) * i / n]); }
  const N = q.length, on = x => x > -9 && x < view.w + 9; g.fillStyle = RUB[0]; for (const [x, y] of q) if (on(x)) g.fillRect(Math.round(x - r) - 1, Math.round(y - r) - 1, w + 2, w + 2);
  // 비스듬한 곳은 두 도트씩 겹쳐 찍어 빈틈이 생기지 않게 한다. 빛은 왼쪽 위에서 온다
  for (let i = 0; i < N; i++) { const [x, y] = q[i]; if (!on(x)) continue; const a = q[Math.max(0, i - 4)], b = q[Math.min(N - 1, i + 4)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; let nx = -(b[1] - a[1]) / l, ny = (b[0] - a[0]) / l; if (nx * .4 + ny > 0) { nx = -nx; ny = -ny; } const z = abs(nx) > .16 && abs(ny) > .16 ? 2 : 1, ring = i % 5 < 2; for (let v = -r + .5; v < r - z + 1; v++) { const u = v + (z - 1) / 2; g.fillStyle = RUB[u > r * .35 ? ring ? 3 : 4 : u > -r * .3 ? ring ? 1 : 3 : ring ? 1 : 2]; g.fillRect(Math.round(x + nx * u - z / 2), Math.round(y + ny * u - z / 2), z, z); } }
}

export class Diver {
  name = '계류장의 잠수부'; mini = true;
  skin = { key: 'D', cool: ['#17504e', '#2f9a90', '#c8f4e4'], hot: ['#8a2f18', '#e0702c', '#ffd08a'], edge: ['#7a5420', '#d0a048', '#1c1208'], edge2: ['#a8441c', '#f39a3c', '#2a1008'], text: '#f0d8a0', tube: 1, sink: 13 };
  hp = A.hp; hpLag = A.hp; max = A.hp; phase = 1; alive = true; hidden = true; hot = false; deadT = 0; flash = 0; st = 'still'; stT = 0; t = 0; face = -1; bit = 0; cd = 1; m = 0; leak = 0; deck = null; off = 0; pull = 0; tie = 0; hk = null; shade = null; swung = false; breath = 0; again = 0; look = 0;
  /** a: { x0, x1, y, C }, decks: [왼쪽 배, 오른쪽 배] */
  constructor(a, decks) { this.a = a; this.d = decks; this.base = decks.map(d => d.x); this.px = a.C; this.fy = a.y + 90; }
  get two() { return this.phase === 2; } get WY() { return this.a.y + 18; }
  /** 물에 서서 상반신만 내놓고 있는가 */
  get wet() { return ['surface', 'aim', 'throw', 'reel', 'let', 'heap', 'sink', 'grab'].includes(this.st); }
  get w() { return this.st === 'down' ? 74 : 40; } get h() { return this.st === 'down' ? 48 : this.wet ? TALL : 98; } get x() { return this.px - this.w / 2 + (this.st === 'down' ? this.face * 10 : 0); } get y() { return this.st === 'down' ? this.fy - 48 : this.wet ? this.fy - 104 : this.fy - 98; }
  get cx() { return this.px; } get cy() { return this.y + this.h / 2; } get foot() { return this.wet ? this.a.y : this.fy; }
  get gap() { return (this.d[0].x1 + this.d[1].x0) / 2; }
  camX(p) { return clamp((p.cx + this.a.C * 2.4) / 3.4, p.cx - 190, p.cx + 190); }
  set(s) { this.st = s; this.stT = 0; this.did = 0; this.box = null; }
  at(k) { const [a, f] = this.pose(), q = anchor('diver', a, f, k) || [0, -60]; return [this.px + q[0] * this.face, this.fy + q[1]]; }
  side(x) { return x < this.gap ? 0 : 1; }
  /** 갈고리가 지나간 배의 바깥쪽 난간은 붙잡고 버틸 수 있다 */
  rail(d) { return (this.st === 'throw' || this.st === 'reel') && this.on === d; }

  canHook() { return this.alive && this.bit <= 0 && !this.hidden && ['aim', 'throw', 'reel', 'heap', 'grab', ...OPEN].includes(this.st); }
  hookAt() { return { x: this.px + this.face * 4, y: this.st === 'down' ? this.fy - 26 : this.fy - 74 }; }
  onHook() { this.bit = A.bite; return 'zip'; }

  /** 등 뒤나 머리 위에서 때리면 호스 연결부가 맞는다 */
  behind(p) { const v = this.at('valve'); return (p.cx - this.px) * this.face < -6 || p.foot < v[1] + 20; }
  hurt(n, kx, ky, { heavy = false, stage }) {
    if (!this.alive || this.hidden || ['still', 'rage', 'cut', 'show', 'fly'].includes(this.st)) return ''; const open = OPEN.includes(this.st), v = open && this.behind(stage.player), at = v ? this.at('valve') : [this.cx, this.cy]; n = Math.max(1, Math.round(n * (v ? A.valve : open ? A.weak : 1))); this.flash = .08; sfx('hit'); sfx(v ? 'airleak' : 'brass', v ? .5 : .3, v ? 1.3 : 1); stage.fx.pop(this.px, this.y - 12, n, v ? '#ffd66b' : heavy ? '#7fe8d6' : '#eafff6'); stage.fx.sparks(at[0], at[1], v ? '#e8f4f0' : '#f0c45e', v ? 12 : 5, 160); if (v) this.steam(stage, 7);
    this.hp = Math.max(0, this.hp - n); if (!this.hp) { this.alive = false; this.calm(stage); this.last = this.st; this.set('cut'); stage.freeze(.24); stage.shake(8); stage.onBossDown(); return 'hit'; }
    if (this.phase === 1 && this.hp <= this.max / 2) { this.hp = this.max / 2; this.phase = 2; this.rage(stage); return 'hit'; }
    if (v && this.st !== 'knock') { this.leak += n; if (this.leak >= A.leak) { this.leak = 0; if (this.st === 'lean') this.free(stage); this.set('knock'); sfx('airleak'); sfx('brass', .8, .8); stage.shake(4); stage.freeze(.08); } } return 'hit';
  }
  steam(stage, n = 4, v = 1) { const [x, y] = this.at('valve'); for (let i = 0; i < n; i++) stage.fx.p.push({ x: x + R(-3, 3), y: y + R(-3, 3), vx: -this.face * R(30, 150) * v, vy: R(-90, 10), g: -60, l: R(.3, .8), c: ['#eaf4f0', '#b8cccc', '#8aa0a4'][i % 3], z: 3 + (i % 3) }); }
  /** 하던 일을 모두 멈춘다 */
  calm(stage) { stage.shots = []; this.hk = null; this.shade = null; this.tie = 0; this.pull = 0; this.free(stage); }
  /** 두 배를 제자리로 돌려보낸다 */
  free() { this.d.forEach((d, i) => { d.heel = 0; d.dip = 0; d.pull = 0; d.go(this.base[i], 44); }); this.tie = 0; }
  rage(stage) { this.calm(stage); if (this.wet) this.fy = this.a.y + DEEP; this.set('rage'); this.m = 0; stage.freeze(.16); stage.shake(6); sfx('airleak'); sfx('brass', .9, .7); }

  update(dt, stage) {
    const p = stage.player; this.t += dt; this.stT += dt; this.flash = Math.max(0, this.flash - dt); this.bit = Math.max(0, this.bit - dt); this.hpLag += (this.hp - this.hpLag) * Math.min(1, dt * 3); this.stage = stage; this.ride(); this.look = 0;
    if (!this.alive) { this.deadT += dt; return; } if (['still', 'cut', 'show'].includes(this.st)) return;
    if (!this.hidden && Math.random() < dt * (this.wet ? 9 : 4)) drip(stage, this.px + R(-16, 16), this.fy - R(20, 90), 1, 14);
    if (this.st === 'rage') { this.steam(stage, Math.random() < dt * 60 ? 2 : 0, 1.4); if (this.stT > .55 && !this.hot) { this.hot = true; sfx('horn', .4, .6); sfx('airleak', 1, .8); stage.shake(5); this.steam(stage, 26, 1.6); } if (this.stT > 1.7) this.deck ? this.plunge(stage) : this.sinkDown(); return; }
    if (p.dead || stage.cutscene) { if (this.st !== 'under') { this.calm(stage); if (this.deck) return this.plunge(stage); this.set('under'); } this.hidden = true; this.goal = this.a.C; this.cd = 1.2; this.swim(dt, stage); return; }
    this.think(dt, stage, p);
  }
  /** 갑판에 서 있으면 배와 함께 움직인다 */
  ride() { if (this.deck) { this.px = this.deck.x + this.off; this.fy = this.deck.top(this.px); } }
  stand(d, x) { this.deck = d; this.off = clamp(x - d.x, -d.w / 2 + 22, d.w / 2 - 22); this.ride(); }
  leave() { this.deck = null; }

  // ── 물속 ──
  swim(dt, stage) {
    const v = this.two ? 330 : 270, d = this.goal - this.px; this.px += clamp(d * 7, -v, v) * dt; this.fy = this.a.y + 96; const W = stage.water; if (Math.random() < dt * (10 + abs(d) * .3)) { W.foam(this.px + R(-14, 14), 1); W.spray(this.px + R(-10, 10), W.at(this.px) - 1, 1, 42, 14); } if (abs(d) > 24 && Math.random() < dt * 16) W.hit(this.px, -26, 14); if ((this.breath -= dt) < 0) { this.breath = 1.5; sfx('sonar', .22, 1.2); } return abs(d) < 4;
  }
  /** 물속으로 들어가 다음 공격을 할 자리로 간다 */
  play(stage, p) {
    const seq = this.two ? SEQ2 : SEQ1, k = this.next = seq[this.m++ % seq.length], i = this.side(p.cx), D = this.d[i]; this.hidden = true; this.leave(); this.set('under'); this.again = 0;
    if (k === 'leap') this.mount(D, p); else if (k === 'wrap') { this.on = this.d[1 - i]; this.goal = this.gap; } else { this.on = D; this.goal = this.gap; }
  }
  /** 어느 배의 어느 쪽 뱃전을 잡을지 */
  mount(D, p) { this.on = D; this.sd = p.cx < D.x ? 1 : -1; this.goal = D.x + this.sd * (D.w / 2 + 25); }
  /** 갑판에서 가까운 물로 뛰어든다 */
  plunge(stage) { const D = this.deck, g = this.gap; this.leave(); this.from = [this.px, this.fy]; this.to = abs(this.px - g) < 120 || !D ? g : D === this.d[0] ? D.x0 - 20 : D.x1 + 20; if (abs(this.to - this.px) > 6) this.face = sign(this.to - this.px); this.set('plunge'); sfx('swoop', .5, .7); D?.slam(this.px, .5); this.hidden = false; }
  sinkDown() { this.set('sink'); this.sy = this.fy; sfx('drops', .8); }

  think(dt, stage, p) {
    const two = this.two, Y = this.a.y, W = stage.water; this.box = null;
    switch (this.st) {
      case 'under': {
        const there = this.swim(dt, stage); this.cd -= dt; if (!there || this.cd > 0) return; const k = this.next; if (!k) { this.play(stage, p); return; }
        if (k === 'leap') { this.set('grab'); this.hidden = false; this.face = -this.sd; this.on.slam(this.on.x + this.sd * 80, .7); W.splash(this.px, .8, .7); sfx('clamp', .8, .7); sfx('creak'); return; }
        this.set('surface'); this.hidden = false; this.face = sign(p.cx - this.px) || 1; W.splash(this.px, 1.2); return;
      }
      case 'surface': {                                                // 틈새에서 잠수모부터 올라온다
        const k = ease(clamp(this.stT / .36, 0, 1)); this.px = this.gap; this.fy = Y + 96 - (96 - DEEP) * k; if (k < 1) return; if (this.next === 'wrap') { this.set('climb'); this.from = [this.px, this.fy]; W.splash(this.px, .9); sfx('swoop', .5, .7); return; } this.n = 0; this.set(this.next === 'heap' ? 'heap' : 'aim'); if (this.st === 'aim') sfx('servo', .7, .6); return;
      }
      // ── 인양 갈고리 ──
      case 'aim': {                                                    // 유리창의 불빛이 따라오다가 멎으면 그쪽으로 날아온다
        const T = two ? .62 : .84, lock = .22; this.px = this.gap; this.look = 1; if (this.stT < T - lock) { if (abs(p.cx - this.px) > 6) this.face = sign(p.cx - this.px); this.aimAt = [p.cx, clamp(p.foot - 16, Y - 46, Y - 12)]; } else if (!this.did) { this.did = 1; sfx('latch', .7); } if (this.stT < T) return;
        this.on = this.d[this.face < 0 ? 0 : 1]; const h = [this.px + this.face * 24, this.fy - 46], a = clamp(Math.atan2(this.aimAt[1] - h[1], abs(this.aimAt[0] - h[0])), -.34, .1); this.hk = { x: h[0], y: h[1], dx: Math.cos(a) * this.face, dy: Math.sin(a), dir: this.face, st: 'fly', n: a < -.17 ? 1 : 0, d: 0 }; this.set('throw'); sfx('swing', 1, .7); sfx('rail', .3, .7); return;
      }
      case 'throw': this.px = this.gap; this.fly(dt, stage, p); return;
      case 'reel': this.reel(dt, stage, p); return;
      case 'let': {                                                    // 갈고리가 뜯겨 돌아온다. 절반이 닳은 뒤에는 돌아오는 갈고리도 피해야 한다
        this.px = this.gap; const h = this.hk; if (h && this.stT > (two ? .34 : .1)) { if (!this.did) { this.did = 1; sfx('snap', .7); sfx('rail', .4); stage.fx.sparks(h.x, h.y, '#f0c45e', 10, 160); } const [hx, hy] = this.at('hand'), dx = hx - h.x, dy = hy - h.y, d = Math.hypot(dx, dy), v = 560 * dt; h.st = 'back'; if (d <= v) { this.hk = null; } else { h.x += dx / d * v; h.y += dy / d * v; if (two && !h.hit && !p.dead && stage.overlap({ x: h.x - 9, y: h.y - 8, w: 18, h: 16 }, p) && p.damage(A.back, sign(dx), stage)) h.hit = 1; } }
        if (!this.hk && this.stT > .5) { if (two && !this.again) { this.again = 1; this.set('aim'); sfx('servo', .7, .7); return; } this.sinkDown(); this.rest(); } return;
      }
      case 'haul': {                                                   // 줄에 끌려 갑판 위로 넘어온다
        const k = clamp(this.stT / .56, 0, 1), [x0, y0] = this.from, x1 = this.on.x + this.face * 12; this.px = x0 + (x1 - x0) * k; this.fy = y0 + (this.on.top(x1) - y0) * k - Math.sin(k * Math.PI) * 52; if (k < 1) return; this.stand(this.on, x1); this.set('down'); this.thud(stage, 1.6); return;
      }
      case 'down': if (this.stT > A.down) { this.set('rise'); sfx('creak', .5); } return;
      case 'rise': if (this.stT > .5) { this.plunge(stage); this.rest(); } return;
      // ── 잠수화 착지 ──
      case 'grab': {                                                   // 잡은 쪽 뱃전이 먼저 가라앉는다
        const D = this.on, T = two ? .74 : .98, e = D.x + this.sd * D.w / 2; D.heel = this.sd * .21 * ease(clamp(this.stT / .3, 0, 1)); D.dip = 3; this.px = e + this.sd * 25; this.fy = D.top(e) + 21; if (Math.random() < dt * 14) W.foam(this.px, 2); if (this.stT < T) return;
        this.vault(stage, p, D); return;
      }
      case 'fly': {                                                    // 화면 위로 사라졌다가 그늘이 멎은 자리로 떨어진다
        const T = two ? .92 : 1.08, fall = .17, s = this.shade; if (this.stT < .4) { this.fy = this.from[1] - this.stT * 1050; this.px += (s.x - this.px) * Math.min(1, dt * 4); } else this.hidden = this.stT < T - fall; s.k = clamp(this.stT / T, 0, 1); const D = this.on; s.off += D.dx * 0; if (this.stT < T - .36) { const w = clamp(p.cx + p.vx * .12, D.x0 + 28, D.x1 - 28); s.x += clamp((w - s.x) * 9 * dt, -340 * dt, 340 * dt); s.r = s.x - D.x; } else s.x = D.x + s.r; if (this.stT > T - fall) { this.px = s.x; const y = D.top(s.x); this.fy = y - 300 * (1 - clamp((this.stT - T + fall) / fall, 0, 1)); } if (this.stT < T) return;
        this.stomp(stage, p, D, s.x); return;
      }
      case 'stuck': if (this.stT > A.stuck) { if (two && !this.again) { this.again = 1; const i = this.side(p.cx); this.on = this.d[i]; this.set('crouch'); sfx('creak', .8); return; } this.set('rise'); } return;
      case 'crouch': if (this.stT > .34) { const D = this.deck; D.slam(this.px, .8); this.vault(stage, p, this.on); } return;
      // ── 호스 감아 당기기 ──
      case 'climb': {                                                  // 맞은편 배로 올라서서 등을 돌린다
        const D = this.on, s = D === this.d[0] ? 1 : -1, k = clamp(this.stT / .5, 0, 1), x1 = D.x + s * (D.w / 2 - 40), y1 = D.top(x1); this.face = -s; this.px = this.from[0] + (x1 - this.from[0]) * k; this.fy = this.from[1] + (y1 - this.from[1]) * k - Math.sin(k * Math.PI) * 40; if (k < 1) return; this.stand(D, x1); this.set('wind'); D.slam(x1, 1); sfx('thud', .8); stage.shake(2.5); return;
      }
      case 'wind': {                                                   // 호스를 어깨 너머로 끌어와 두 기둥에 건다
        const T = two ? .62 : .8; this.tie = clamp((this.stT - .2) / (T - .2), 0, 1); if (!this.did && this.stT > .2) { this.did = 1; sfx('lash', .8); } if (this.stT < T) return; this.set('pull'); this.d.forEach((d, i) => { d.pull = 3; d.go(this.base[i] + (i ? -7 : 7), 16); }); sfx('taut'); sfx('creak'); stage.shake(1.5); return;
      }
      case 'pull': this.squeeze(stage, p); return;
      case 'lean': {                                                   // 줄을 당긴 채 숨을 고른다. 등이 훤히 드러나 있다
        if (Math.random() < dt * 12) this.steam(stage, 1, .5); if (this.stT > A.lean) { this.free(stage); sfx('slack', .7); this.plunge(stage); this.rest(); } return;
      }
      case 'knock': if (Math.random() < dt * 40) this.steam(stage, 1); if (this.stT > A.knock) { this.plunge(stage); this.rest(); } return;
      // ── 잔해 던지기 ──
      case 'heap': {
        this.px = this.gap; const c = two ? .56 : .7, N = two ? 5 : 3, k = this.stT; if (abs(p.cx - this.px) > 10) this.face = sign(p.cx - this.px); if (!this.did && k > c * .62) { this.did = 1; const [x, y] = this.at('hand'), i = this.n, off = [0, -46, 46, 0, 30][i % 5], tx = clamp(p.cx + p.vx * .35 + off, this.a.x0 + 10, this.a.x1 - 10); stage.shots.push(new Junk(x, y - 10, tx, stage.map.floor(tx, Y - 60), (i + this.m) % 3)); sfx('swing', .9, .8); drip(stage, x, y, 6, 60); } if (k < c) return; this.stT = 0; this.did = 0; sfx('row', .5); W.foam(this.px, 3); if (++this.n >= N) { this.sinkDown(); this.rest(.5); } return;
      }
      case 'sink': { const k = clamp(this.stT / .32, 0, 1); this.px = this.gap; this.fy = this.sy + (Y + 96 - this.sy) * k * k; if (k >= 1) { this.hidden = true; W.foam(this.px, 6); this.play(stage, p); } return; }
      case 'plunge': { const T = .56, k = clamp(this.stT / T, 0, 1), [x0, y0] = this.from; this.px = x0 + (this.to - x0) * k; this.fy = y0 + (Y + 62 - y0) * k - Math.sin(k * Math.PI) * 46; if (k < 1) return; W.splash(this.px, 1.7); W.foam(this.px, 12); this.hidden = true; this.play(stage, p); return; }
    }
  }
  rest(t = this.two ? .35 : .75) { this.cd = t; }
  thud(stage, p = 1.4) { stage.shake(5 + p); sfx('thud'); sfx('clang', .7, .6); this.deck?.slam(this.px, p); for (let i = -3; i < 4; i++) stage.fx.dust(this.px + i * 14, this.fy); }

  // ── 갈고리 ──
  fly(dt, stage, p) {
    const h = this.hk, D = this.on, v = this.two ? 640 : 560; h.x += h.dx * v * dt; h.y += h.dy * v * dt; h.d += v * dt;
    if (!h.hit && !p.dead && stage.overlap({ x: h.x - 10, y: h.y - 9, w: 20, h: 18 }, p) && p.damage(A.hook, -h.dir, stage)) { h.hit = 1; p.vx = -h.dir * 290; p.vy = -140; sfx('clamp'); this.set('let'); return; }                                                  // 허리에 걸리면 그대로 끌려간다
    const e = h.dir < 0 ? D.x0 + 9 : D.x1 - 9; if ((h.x - e) * h.dir < 0 && h.y < D.top(h.x) - 2) return;
    h.x = (h.x - e) * h.dir < 0 ? h.x : e; h.st = 'stuck'; h.D = D; h.off = h.x - D.x; h.up = clamp(D.top(h.x) - h.y, 6, 38); this.set('reel'); this.brT = 0; this.swung = 0; sfx('clang'); sfx('taut', .8); stage.shake(3); stage.fx.sparks(h.x, h.y, '#f0c45e', 14, 190); D.slam(h.x, .8);
  }
  /** 줄을 되감는다. 배가 물 쪽으로 기울어 미끄러진다. 맞은편 난간을 붙잡고 버티면 도리어 잠수부가 끌려 나온다 */
  reel(dt, stage, p) {
    const h = this.hk, D = h.D, k = ease(clamp(this.stT / .45, 0, 1)), in_ = -h.dir, held = p.snake.state === 'brace', T = this.two ? 1.9 : 2.1; this.px = this.gap; this.face = h.dir; h.x = D.x + h.off; h.y = D.top(h.x) - h.up; D.heel = in_ * .22 * k * (held ? .6 : 1); D.go(this.base[D === this.d[0] ? 0 : 1] + in_ * 12, 26); if ((this.winch = (this.winch || 0) - dt) < 0) { this.winch = .27; sfx('row', .5, .8); sfx('creak', .25); }
    if (held) { this.brT += dt; if (this.brT > A.brace) { p.snake.release(); this.yank(stage, D, h); return; } } else { this.brT = 0; if (p.deck === D && p.ground && p.dashT <= 0 && !p.dead) { stage.map.move(p, in_ * A.slide * k * dt, 0); if (Math.random() < dt * 22) stage.fx.dust(p.cx + h.dir * 6, p.foot); } }
    if (!this.swung && !p.dead && abs(p.cx - this.px) < 58 && p.foot > this.a.y - 56) { this.swung = .001; sfx('swing', 1, .8); } else if (this.swung && this.swung < 9) { this.swung += dt; if (this.swung > .3) { this.swung = 9; const b = this.box = { x: this.px - 58, y: this.a.y - 62, w: 116, h: 70 }; if (stage.overlap(b, p) && p.damage(A.swat, sign(p.cx - this.px) || h.dir, stage)) { p.vx = (sign(p.cx - this.px) || h.dir) * 330; p.vy = -220; stage.shake(4); } } }          // 물가까지 미끄러지면 팔을 휘둘러 쳐 낸다
    if (this.stT > T) { D.heel = 0; D.go(this.base[D === this.d[0] ? 0 : 1], 34); this.again = this.two ? this.again : 1; this.set('let'); }
  }
  yank(stage, D, h) { this.hk = null; D.heel = 0; D.go(this.base[D === this.d[0] ? 0 : 1], 44); this.from = [this.px, this.fy]; this.face = h.dir; this.set('haul'); stage.freeze(.1); stage.shake(6); sfx('snap'); sfx('surge', .7); stage.water.splash(this.px, 2); }

  // ── 찍기 ──
  vault(stage, p, D) { const W = stage.water; D.heel = 0; D.dip = 0; if (!this.deck) W.splash(this.px, 2, 1.3); this.leave(); this.on = D; this.from = [this.px, this.fy]; this.shade = { x: clamp(this.px, D.x0 + 28, D.x1 - 28), k: 0, off: 0, r: 0 }; if (abs(p.cx - this.px) > 8) this.face = sign(p.cx - this.px); this.set('fly'); sfx('swoop', 1, .7); sfx('surge', .6); }
  stomp(stage, p, D, x) {
    this.shade = null; this.hidden = false; if (abs(p.cx - x) > 4) this.face = sign(p.cx - x); this.stand(D, x); this.set('stuck'); this.thud(stage, 2.4); sfx('quake', .8); this.leak = 0; const near = abs(p.cx - x) < 26 && p.foot > this.fy - 60; if (!p.dead && (near || p.deck === D && p.ground) && p.damage(A.stomp, sign(p.cx - x) || -this.face, stage)) { p.vy = -230; } for (const s of [-1, 1]) { stage.water.splash(s < 0 ? D.x0 - 6 : D.x1 + 6, 1.3); for (let i = 1; i < 6; i++) stage.fx.dust(x + s * i * 15, D.top(x + s * i * 15)); }
  }
  /** 두 배가 끌려와 맞부딪친다. 갑판에 서 있으면 튕겨 나간다 */
  squeeze(stage, p) {
    const [a, b] = this.d, T = this.two ? .74 : .95, C = this.a.C; if (this.stT > T && !this.did) { this.did = 1; a.pull = b.pull = 6; a.go(C - a.w / 2 - .5, 300); b.go(C + b.w / 2 + .5, 300); sfx('surge', .8); sfx('row', 1, .7); }
    if (this.stT > .1 && Math.random() < .08) sfx('creak', .3, R(.8, 1.2)); if (this.did === 1 && b.x0 - a.x1 < 3) {
      this.did = 2; this.bumpT = this.stT; stage.shake(8); stage.freeze(.06); sfx('bump'); sfx('crash', .7); sfx('quake', .6); a.vx = -30; b.vx = 30; a.slam(a.x1, 1.8); b.slam(b.x0, 1.8); stage.water.splash(C, 2.6, 1.25); for (let i = 0; i < 16; i++) stage.fx.p.push({ x: C + R(-6, 6), y: this.a.y - R(0, 10), vx: R(-190, 190), vy: R(-240, -60), g: 700, l: R(.4, .9), c: ['#a88e62', '#6e5648', '#c07848'][i % 3], z: i % 3 ? 2 : 4, solid: 1 });
      const mid = abs(p.cx - C) < 16 && p.foot > this.a.y - 6; if (!p.dead && (mid || p.ground && p.deck) && p.damage(A.crash, sign(p.cx - C) || 1, stage)) { p.vx = (sign(p.cx - C) || 1) * 210; p.vy = -260; }
    }
    if (this.did === 2 && this.stT > this.bumpT + .3) { if (this.two && !this.again) { this.again = 1; this.set('pull'); this.stT = .1; a.pull = b.pull = 4; a.go(this.base[0] + 12, 90); b.go(this.base[1] - 12, 90); sfx('slack', .6); return; } this.leak = 0; this.set('lean'); sfx('breathOut2', .7, .7); }
  }

  // ── 그리기 ──
  pose() {
    const t = this.stT, T = this.t; if (this.act) return this.act; switch (this.st) {
      case 'surface': return ['idle', T * 5]; case 'aim': return ['aim', t < .3 ? 0 : 1]; case 'throw': return ['throw', t < .07 ? 0 : 1];
      case 'reel': return this.swung && this.swung < 9 ? ['throw', this.swung < .16 ? 0 : 1] : ['reel', Math.floor(t * 7) % 4]; case 'let': return this.hk ? ['throw', 2] : ['reel', 1];
      case 'haul': return ['dragged', t < .4 ? 0 : 1]; case 'down': return ['dragged', t < .12 ? 1 : 2]; case 'rise': return ['land', t < .26 ? 1 : 2];
      case 'grab': return ['rise', t > (this.two ? .74 : .98) - .16 ? 1 : 0]; case 'fly': return ['drop', this.stT < .4 ? 0 : 1]; case 'stuck': return ['land', t < A.stuck * .55 ? 0 : 1]; case 'crouch': return ['land', 0];
      case 'climb': return t < .26 ? ['rise', 1] : ['land', 1]; case 'wind': return ['wrap', t < .3 ? 0 : 1]; case 'pull': return ['wrap', this.did ? 3 : 2 + Math.floor(t * 5) % 2]; case 'lean': return ['wrap', 4];
      case 'knock': return ['knock', t < .16 ? 0 : 1 + Math.floor(t * 7) % 2]; case 'heap': { const c = this.two ? .56 : .7; return t < c * .5 ? ['reel', Math.floor(t * 9) % 4] : t < c * .62 ? ['throw', 0] : ['throw', t < c * .85 ? 1 : 2]; }
      case 'plunge': return ['drop', 0]; case 'rage': return ['knock', t < .16 ? 0 : 1 + Math.floor(t * 9) % 2]; case 'cut': return ['knock', 0];
    } return ['idle', T * 5];
  }
  /** 두 기둥: 배의 안쪽 끝에 하나씩 */
  posts() { const [a, b] = this.d; return [[a.x1 - 14, a.top(a.x1 - 14)], [b.x0 + 14, b.top(b.x0 + 14)]]; }
  draw(ctx, cam) {
    const W = this.stage?.water; if (this.st === 'still') return; const g = ctx.g, Y = this.a.y;
    if (this.tie > 0) {                                                // 두 기둥을 지나 손까지 이어진 호스
      const P = this.posts(), near = this.on === this.d[0] ? P[0] : P[1], far = near === P[0] ? P[1] : P[0], flat = this.act?.[0] === 'fold', [hx, hy] = flat ? [this.px + sign(near[0] - this.px) * 22, this.fy - 5] : this.at('hand2'), k = this.tie, tight = this.tight || this.st === 'pull' || this.st === 'lean', q = (a, b, u) => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u], n = [near[0], near[1] - 15], f = [far[0], far[1] - 15], sag = tight ? 1 : 13; hose(ctx, cam, flat ? [[hx, hy], [hx + (n[0] - hx) * .4, this.fy - 3], [hx + (n[0] - hx) * .75, this.fy - 3], [n[0], n[1] + 8]] : hang([hx, hy], n, sag * .6, 8)); const e = q(n, f, clamp(k * 1.4 - .2, 0, 1)); hose(ctx, cam, hang(n, e, sag * (e[0] === f[0] ? 1 : .4), 10)); for (const c of k >= .85 ? [n, f] : [n]) for (let i = 0; i < 3; i++) hose(ctx, cam, [[c[0] - 7, c[1] - 3 + i * 4], [c[0], c[1] - 2 + i * 4], [c[0] + 7, c[1] - 3 + i * 4]], 6);
    }
    const h = this.hk; if (h) { const [x, y] = this.at('hand'), tight = this.st === 'reel'; cord(ctx, cam, hang([x, y], [h.x - h.dx * 9, h.y - h.dy * 9], tight ? .6 : h.st === 'back' ? 5 : 2, 14), 4, 1); }
    if (this.shade) { const s = this.shade, D = this.on, y = D.top(s.x) - cam.y, x = s.x - cam.x, r = 10 + s.k * 18; ctx.fillStyle = `rgba(4,8,16,${.2 + s.k * .5})`; ctx.fillRect(x - r, y - 1, r * 2, 2); ctx.fillRect(x - r * .75, y + 1, r * 1.5, 1.4); ctx.fillStyle = '#ffa23c'; ctx.globalAlpha = .4 + .5 * s.k; for (const d of [-1, 1]) { ctx.dots(x + d * r, y - 3, d < 0 ? 0 : -2, 0, 2, 7); ctx.dots(x + d * r, y - 3, d < 0 ? 0 : -6, 0, 6, 2); } ctx.globalAlpha = 1; }
    if (this.hidden) {                                                 // 물 밑을 지나가는 잠수모의 불빛
      if (this.st === 'under' && W) shine(ctx, () => { const c = this.next === 'hook' || this.next === 'heap' ? '#62d2ba' : '#ffa23c', y = this.WY + 20 - cam.y, x = this.px - cam.x; glow(ctx, x, y, 34, c, .5 + .2 * Math.sin(this.t * 7)); glow(ctx, x, y, 10, '#fff3c4', .5); }); return;
    }
    const [a, f] = this.pose(); if (this.deck && a !== 'fold') this.tail(ctx, cam); drawChar(ctx, 'diver', a, f, this.px - cam.x, this.fy - cam.y, this.face, { sheet: this.flash > 0 ? '_white' : '' });
    if (h) drawProp(ctx, 'qHook' + (h.st === 'fly' ? h.n : 0), h.x - 21.3 - cam.x, h.y - 21.3 - cam.y, h.dir < 0);
    if (this.carry >= 0 && this.st === 'show') { const [x, y] = this.at('hand'), n = 'qJunk' + this.carry, [w, q] = propSize(n); drawProp(ctx, n, x - w / 2 - cam.x, y - q / 2 + 6 - cam.y); }
    if (this.st === 'heap' && !this.did && this.stT < (this.two ? .35 : .43)) { const [x, y] = this.at('hand'), n = 'qJunk' + ((this.n + this.m) % 3), [w, q] = propSize(n); drawProp(ctx, n, x - w / 2 - cam.x, y - q / 2 + 8 - this.stT * 22 - cam.y); }
    const [ex, ey] = this.at('eye'); if (a === 'knock' && this.st !== 'rage' || a === 'fold') return; shine(ctx, () => {
      const fire = this.hot || this.lit || ['aim', 'throw', 'fly', 'wind', 'pull', 'lean'].includes(this.st), c = fire ? '#ffa23c' : '#62d2ba'; glow(ctx, ex - cam.x, ey - cam.y, 20, c, .55); if (this.hot) glow(ctx, ex - cam.x, ey - cam.y, 44, '#d2481e', .25 + .12 * Math.sin(this.t * 11));
      if (this.look && this.aimAt) { const T = this.two ? .62 : .84, k = clamp(this.stT / .3, 0, 1), lock = this.stT > T - .22, x0 = (ex - cam.x) * U, y0 = (ey - cam.y) * U, x1 = (this.aimAt[0] - cam.x) * U, y1 = (this.aimAt[1] - 14 - cam.y) * U, d = Math.hypot(x1 - x0, y1 - y0) || 1, nx = -(y1 - y0) / d, ny = (x1 - x0) / d, w = lock ? 9 : 24, L = 1.35; g.globalAlpha = k * (lock ? .34 : .16); g.fillStyle = '#ffa23c'; g.beginPath(); g.moveTo(x0 + nx * 5, y0 + ny * 5); g.lineTo(x0 + (x1 - x0) * L + nx * w, y0 + (y1 - y0) * L + ny * w); g.lineTo(x0 + (x1 - x0) * L - nx * w, y0 + (y1 - y0) * L - ny * w); g.lineTo(x0 - nx * 5, y0 - ny * 5); g.fill(); g.globalAlpha = 1; }                                            // 잠수모의 불빛이 겨누는 자리
    });
  }
  /** 갑판에 끌리는 공기 호스의 나머지. 가까운 뱃전을 넘어 물속으로 들어간다 */
  tail(ctx, cam) { const D = this.deck, s = -this.face, x0 = this.px + s * 33, y0 = this.fy - 16, e = s < 0 ? D.x0 - 3 : D.x1 + 3; if (['stuck', 'crouch', 'haul'].includes(this.st) && this.stT < .1 || (e - x0) * s < 4) return; const m = x0 + s * Math.min(16, (e - x0) * s * .5), t = x => D.top(x) - 2.6, P = [[x0, y0], [x0 + s * 5, y0 + 8], [m, t(m)]]; for (let i = 1; i <= 6; i++) { const x = m + (e - m) * i / 6; P.push([x, t(x) - Math.max(0, Math.sin(i * 2.1)) * 1.2]); } P.push([e + s * 3, this.a.y + 6], [e + s * 4, this.a.y + 40]); hose(ctx, cam, P, 7); }
}
