// 물과 물에 뜬 것들. 수면은 칸마다 높낮이가 있는 물결이고, 배(Deck)는 그 위에서 흔들리며 옆으로도 움직이는 발판이다.
// 갑판은 위에서만 밟히고, 딛고 선 사람을 싣고 간다. 물에 빠지면 10을 다치고 마지막으로 서 있던 자리로 돌아온다.
import { TILE as T } from './tuning.js';
import { atlas, drawProp, img } from '../core/assets.js';
import { view, U } from '../core/view.js';
import { sfx } from '../core/audio.js';

const abs = Math.abs, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), R = (a, b) => a + Math.random() * (b - a), STEP = 4;          // STEP: 물결 한 칸의 폭
/** 물빛: [먼 물낯, 물낯의 줄, 속(위 → 아래), 앞물의 색, 물마루, 반짝임] */
const LOOK = { canal: { far: '#152a3c', streak: '#2c4f62', deep: ['#11222f', '#0d1b28', '#0a1520', '#08101a'], veil: 'rgba(12,38,50,.62)', edge: '#6fb0b6', shine: '#d6f2e6', foam: ['#eafaf2', '#a9d6d4', '#5fa0a8'] } };

/** 배. at: 그림의 왼쪽 위에서 갑판의 왼쪽 끝까지(도트), w: 갑판의 폭(도트), free: 물 위로 나온 높이, heave: 물결에 흔들리는 정도, lean: 한쪽에 올라섰을 때 기우는 정도, bow: 끝이 휘어 올라간 폭(발은 여기도 디딘다) */
export const HULL = {
  barge: { n: 'qBarge', at: [4, 14], w: 168, free: 17, heave: 1, lean: .5 }, scow: { n: 'qScow', at: [5, 12], w: 132, free: 15, heave: 1.1, lean: .7 }, dinghy: { n: 'qDinghy', at: [10, 12], w: 92, free: 12, heave: 1.4, lean: 1.2 },
  lighter: { n: 'qLighter0', at: [6, 14], w: 240, free: 18, heave: .8, lean: .35 }, lighter2: { n: 'qLighter1', at: [6, 12], w: 240, free: 18, heave: .8, lean: .35 }, ferry: { n: 'qFerry', at: [44, 58], w: 236, free: 20, heave: .8, lean: .3 }, pontoon: { n: 'qPontoon', at: [4, 6], w: 176, free: 16, heave: .5, lean: .2 }, tug: { n: 'qTug', at: [10, 62], w: 178, free: 18, heave: .8, lean: .4 }, raft: { n: 'qRaft', at: [4, 9], w: 264, free: 17, heave: .5, lean: .3 },
};

export class Deck {
  vx = 0; vy = 0; tilt = 0; vt = 0; dx = 0; aim = null; dip = 0; heel = 0; t = Math.random() * 9; held = null; hide = false;          // aim: 가려는 자리 [x, 빠르기], dip: 눌려 가라앉은 깊이, heel: 일부러 기울인 정도(+ 는 오른쪽이 내려감)
  constructor(stage, kind, x, o = {}) { this.s = stage; this.kind = kind; this.k = HULL[kind]; this.w = this.k.w / U; this.x = this.home = x; Object.assign(this, o); this.y = stage.water.y - this.k.free; }
  get x0() { return this.x - this.w / 2; } get x1() { return this.x + this.w / 2; } get cx() { return this.x; }
  /** 갑판의 높이 */
  top(x) { return this.y + this.tilt * clamp(x - this.x, -this.w / 2, this.w / 2); }
  on(b) { return b.deck === this; }
  /** x 로 v 만큼 빠르게 간다 */
  go(x, v = 60) { this.aim = [x, v]; }
  update(dt) {
    this.t += dt; const s = this.s, W = s.water, k = this.k; if (this.nest) this.tip(dt, s); const l = W.at(this.x0 + 8), r = W.at(this.x1 - 8), m = (l + r + W.at(this.x)) / 3; let load = 0, side = 0; for (const b of s.boarders(this)) { const n = b === s.player ? 1 : Math.min(2.4, (b.w || 12) * (b.h || 40) / 640); load += n; side += n * clamp((b.cx - this.x) / this.w * 2, -1, 1); }
    const y = m - k.free + load * 1.1 + this.dip + Math.sin(this.t * 1.3) * k.heave, tilt = clamp((r - l) / this.w * .55 + side * k.lean * .018 + this.heel, -.3, .3) + Math.sin(this.t * .9 + 1) * k.heave * .004;
    this.vy += ((y - this.y) * 90 - this.vy * 11) * dt; this.y += this.vy * dt; this.vt += ((tilt - this.tilt) * 70 - this.vt * 9) * dt; this.tilt += this.vt * dt;
    let v = 0; if (this.aim) { const d = this.aim[0] - this.x; v = clamp(d * 3.2, -this.aim[1], this.aim[1]); if (abs(d) < .3) v = 0; } this.vx += (v - this.vx) * Math.min(1, dt * (this.pull || 5)); this.dx = this.vx * dt; this.x += this.dx; if (abs(this.vx) > 14 && Math.random() < dt * abs(this.vx) * .3) W.foam(this.vx > 0 ? this.x1 + 2 : this.x0 - 2, 1);
  }
  /** 밑에 따개비가 붙은 배: 올라타면 한 번 크게 기울고, 그때 양끝에서 기어오른다 */
  tip(dt, s) {
    const p = s.player; if (!this.tipped) { if (p.deck === this && p.ground && !s.cutscene && (this.tipT = (this.tipT || 0) + dt) > .22) { this.tipped = true; this.tipT = 0; this.way = Math.sign(p.cx - this.x) || 1; sfx('creak'); sfx('row', .8); } return; }
    if (this.tipT > 4) return; this.tipT += dt; this.heel = .2 * this.way * Math.sin(this.tipT * 2.4) * Math.exp(-this.tipT * .75); if (this.tipT > 4) this.heel = 0;
  }
  /** 무거운 것이 떨어졌다. p: 세기 */
  slam(x, p = 1) { this.vy += 60 * p; this.vt += clamp((x - this.x) / this.w * 2, -1, 1) * .9 * p; this.s.water.hit(this.x0 - 4, 70 * p); this.s.water.hit(this.x1 + 4, 70 * p); }
  /** 기운 만큼 세로줄을 어긋나게 찍는다. 도트가 뭉개지지 않는다 */
  draw(ctx, cam) {
    if (this.hide) return; const n = this.prop || this.k.n, q = atlas.props[n], g = ctx.g, [ax, ay] = this.k.at, w = q[2], X = Math.round((this.x - cam.x) * U - this.k.w / 2) - ax, Y = Math.round((this.y - cam.y) * U) - ay; if (X > view.w || X + w < 0) return;
    for (const [n, off, flip, dy = 0] of this.gear || []) { const [, , gw, gh] = atlas.props[n], x = this.x + off; drawProp(ctx, n, x - gw / U / 2 - cam.x, this.top(x) - gh / U + 1 + dy - cam.y, flip); }          // 갑판에 놓인 것: [그림, 가운데에서 떨어진 거리, 뒤집기, 아래로 내린 만큼]
    for (let x = 0; x < w;) { const o = Math.round((x - ax - this.k.w / 2) * this.tilt); let e = x + 1; while (e < w && Math.round((e - ax - this.k.w / 2) * this.tilt) === o) e++; g.drawImage(img.props, q[0] + x, q[1], e - x, q[3], X + x, Y + o, e - x, q[3]); x = e; }
  }
}

export class Water {
  drops = []; bits = []; t = 0; flow = 14; back = true;
  constructor(stage, d) { this.s = stage; this.y = d.y * T; this.c = LOOK[d.look || 'canal']; this.n = Math.ceil(stage.map.pw / STEP) + 2; this.h = new Float32Array(this.n); this.v = new Float32Array(this.n); this.calm = d.calm ?? 1; this.x0 = (d.x0 ?? -9) * T; this.x1 = (d.x1 ?? 1e4) * T; this.lamps = (d.lamps || []).map(([x, c, r = 1]) => ({ x: x * T, c, r })); this.bed = d.bed ? d.bed * T : 0; }
  /** 그 자리의 수면 높이 */
  at(x) { const i = clamp(x / STEP, 0, this.n - 1.01), k = i | 0; return this.y + this.h[k] + (this.h[k + 1] - this.h[k]) * (i - k) + Math.sin(x * .031 + this.t * 1.5) * 1.1 * this.calm + Math.sin(x * .083 - this.t * 2.3) * .5 * this.calm; }
  /** 물을 때린다. p: 아래로 누르는 빠르기(음수면 솟는다), r: 반폭 */
  hit(x, p, r = 14) { const a = Math.max(0, Math.round((x - r) / STEP)), b = Math.min(this.n - 1, Math.round((x + r) / STEP)); for (let i = a; i <= b; i++) this.v[i] += p * Math.cos((i - x / STEP) / (r / STEP) * 1.5); }
  /** 물이 튄다. p: 세기 */
  splash(x, p = 1, up = 1) { this.hit(x, 130 * p, 10 + 12 * p); this.spray(x, this.at(x) - 1, Math.round(16 * p), 150 * Math.sqrt(p) * up, 60 + 60 * p); sfx(p > 1.6 ? 'plunge' : 'splash', Math.min(1, .35 + p * .35)); }
  spray(x, y, n, v = 150, side = 70) { for (let i = 0; i < n; i++) this.drops.push({ x: x + R(-6, 6), y, vx: R(-side, side), vy: -R(.35, 1) * v, c: this.c.foam[i % 3], z: Math.random() < .45 ? 3 : 2 }); if (this.drops.length > 420) this.drops.splice(0, this.drops.length - 420); }
  foam(x, n = 2) { for (let i = 0; i < n; i++) this.bits.push({ x: x + R(-7, 7), l: R(.5, 1.3), w: 2 + Math.random() * 5 | 0 }); if (this.bits.length > 160) this.bits.splice(0, this.bits.length - 160); }
  update(dt) {
    this.t += dt; const { h, v, n } = this; for (let i = 1; i < n - 1; i++) v[i] += ((h[i - 1] + h[i + 1] - 2 * h[i]) * 620 - h[i] * 34 - v[i] * 2.1) * dt; for (let i = 1; i < n - 1; i++) h[i] = clamp(h[i] + v[i] * dt, -26, 26);
    for (const d of this.drops) { d.vy += 620 * dt; d.x += d.vx * dt; d.y += d.vy * dt; if (d.vy > 0 && d.y > this.at(d.x)) { d.dead = 1; if (Math.random() < .25) this.foam(d.x, 1); } } this.drops = this.drops.filter(d => !d.dead); for (const b of this.bits) { b.l -= dt; b.x += this.flow * dt * .5; } this.bits = this.bits.filter(b => b.l > 0);
  }
  /** 뒤쪽 물: 발판과 배보다 먼저 그린다 */
  drawBack(ctx, cam) {
    const g = ctx.g, W = view.w, H = view.h, c = this.c, y = Math.round((this.y - cam.y) * U), a = Math.max(0, Math.round((this.x0 - cam.x) * U)), b = Math.min(W, Math.round((this.x1 - cam.x) * U)); if (b <= a || y - 16 > H) return;
    g.fillStyle = c.far; g.fillRect(a, y - 15, b - a, 18); g.fillStyle = c.streak; g.fillRect(a, y - 15, b - a, 1); for (let i = 0; i < 26; i++) { const r = i * 7919 % 97 / 97, q = i * 104729 % 89 / 89, d = r * r * 13 + 2, w = 8 + q * 30 | 0, k = .5 + d / 26, x = ((i * 173.3 + this.t * this.flow * (.4 + d * .05) - cam.x * U * k) % (W + 80) + W + 80) % (W + 80) - 40; g.globalAlpha = .35 + .35 * Math.sin(this.t * 1.2 + i * 1.9); g.fillRect(clamp(Math.round(x), a, b), y - 15 + Math.round(d), Math.max(0, Math.min(w, b - x) | 0), 1); } g.globalAlpha = 1;
    const deep = c.deep, hh = 14; deep.forEach((q, i) => { g.fillStyle = q; g.fillRect(a, y + 3 + i * hh, b - a, i === deep.length - 1 ? H : hh); });
  }
  /** 앞쪽 물: 배의 밑동과 물에 잠긴 것을 덮는다 */
  drawFront(ctx, cam) {
    const g = ctx.g, W = view.w, H = view.h, c = this.c, a = Math.max(0, Math.round((this.x0 - cam.x) * U)), b = Math.min(W, Math.round((this.x1 - cam.x) * U)); if (b <= a) return; const ys = this.ys ??= []; for (let x = a; x < b; x++) ys[x] = Math.round((this.at(cam.x + x / U) - cam.y) * U);
    const run = f => { for (let x = a; x < b;) { let e = x + 1; while (e < b && ys[e] === ys[x]) e++; f(x, ys[x], e - x); x = e; } }; g.fillStyle = c.veil; run((x, y, w) => g.fillRect(x, y, w, H - y)); g.fillStyle = 'rgba(6,16,26,.5)'; run((x, y, w) => g.fillRect(x, y + 34, w, H)); g.fillStyle = 'rgba(4,10,18,.45)'; run((x, y, w) => g.fillRect(x, y + 74, w, H));
    for (const l of this.lamps) this.glint(g, cam, l.x, l.c, l.r, ys, a, b);
    g.fillStyle = c.edge; run((x, y, w) => g.fillRect(x, y, w, 1)); g.fillStyle = 'rgba(4,12,20,.55)'; run((x, y, w) => g.fillRect(x, y + 1, w, 1)); g.fillStyle = c.shine; const o = Math.floor(cam.x * U); for (let x = a; x < b; x++) { const q = x + o, s = Math.sin(q * .043 - this.t * 1.7) + Math.sin(q * .017 + this.t * .9); if (s > 1.35) g.fillRect(x, ys[x], 1, 1); }
    g.fillStyle = c.streak; for (let i = 0; i < 22; i++) { const r = i * 7919 % 97 / 97, d = 6 + r * 46, x = ((i * 131.7 + this.t * this.flow * 1.4 - cam.x * U) % (W + 60) + W + 60) % (W + 60) - 30, w = 6 + (i * 37 % 20); if (x < a || x + w > b) continue; g.globalAlpha = (.5 + .5 * Math.sin(this.t * 1.6 + i)) * .55; g.fillRect(Math.round(x), (ys[clamp(Math.round(x), a, b - 1)] || 0) + Math.round(d), w, 1); } g.globalAlpha = 1;
    g.fillStyle = c.foam[1]; for (const q of this.bits) { const x = Math.round((q.x - cam.x) * U); if (x < a || x >= b) continue; g.globalAlpha = Math.min(1, q.l * 1.6); g.fillRect(x, ys[x] - 1, q.w, 2); } g.globalAlpha = 1; for (const d of this.drops) { g.fillStyle = d.c; g.fillRect(Math.round((d.x - cam.x) * U), Math.round((d.y - cam.y) * U), d.z, d.z); }
  }
  /** 물에 비친 불빛 한 줄기 */
  glint(g, cam, x, color, r, ys, a, b) {
    const X = (x - cam.x) * U; if (X < a - 30 || X > b + 30) return; g.fillStyle = color; const y0 = ys[clamp(Math.round(X), a, b - 1)]; for (let j = 0; j < 15; j++) { const w = Math.round((15 - j * .7 + Math.sin(this.t * 3 + j * 1.9) * 5) * r), q = Math.round(X + Math.sin(this.t * 2.1 + j * 1.3) * (1.5 + j * .5) - w / 2); if (w < 1) continue; g.globalAlpha = (.5 - j * .03) * (.75 + .25 * Math.sin(this.t * 5 + j)); const l = Math.max(a, q), e = Math.min(b, q + w); if (e > l) g.fillRect(l, y0 + 3 + j * 4, e - l, 2); } g.globalAlpha = 1;
  }
}

// ───────── 밧줄 ─────────
/** 늘어진 줄의 점들. sag: 가운데가 처지는 깊이(세계 단위) */
export const hang = (a, b, sag, n = 18) => Array.from({ length: n + 1 }, (_, i) => { const t = i / n; return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t + sag * 4 * t * (1 - t)]; });
const TWIST = [['#1a120f', '#4a3a2c', '#7a6446', '#a88e62', '#d2ba86'], ['#1a120f', '#3a4238', '#5c6a56', '#869376', '#b6bd96'], ['#ffffff', '#ffffff', '#ffffff', '#ffffff', '#ffffff'], ['#3a1408', '#a8401c', '#e8742c', '#ffb84a', '#fff3b8']];          // 마른 삼줄, 물에 젖은 줄, 맞은 순간, 달아오른 줄
/** 꼬인 밧줄. P: 세계 단위의 점들, w: 굵기(도트) */
export function cord(ctx, cam, P, w = 5, tone = 0, off = 0) {
  const g = ctx.g, c = TWIST[tone], q = []; let s = off; for (let k = 0; k + 1 < P.length; k++) { const ax = (P[k][0] - cam.x) * U, ay = (P[k][1] - cam.y) * U, bx = (P[k + 1][0] - cam.x) * U, by = (P[k + 1][1] - cam.y) * U, l = Math.hypot(bx - ax, by - ay), n = Math.max(1, Math.round(l)); for (let i = 0; i < n; i++) q.push([ax + (bx - ax) * i / n, ay + (by - ay) * i / n, -(by - ay) / (l || 1), (bx - ax) / (l || 1), s++]); }
  const r = w / 2; g.fillStyle = c[0]; for (const [x, y] of q) if (x > -9 && x < view.w + 9) g.fillRect(Math.round(x - r) - 1, Math.round(y - r) - 1, w + 2, w + 2);
  for (const [x, y, nx, ny, d] of q) { if (x < -9 || x > view.w + 9) continue; for (let v = -r + .5; v < r; v++) { const m = ((d + v * 1.5) % 8 + 8) % 8, k = m < 1.6 ? 1 : v * (nx * .4 - ny) > r * .3 ? (m < 5 ? 4 : 3) : v * (nx * .4 - ny) < -r * .45 ? 2 : 3; g.fillStyle = c[k]; g.fillRect(Math.round(x + nx * v - .5), Math.round(y + ny * v - .5), 1, 1); } }
}
/** 기둥에 묶인 매듭: 줄이 세 번 감겨 있다 */
export function hitch(ctx, cam, x, y, w = 13, tone = 0, n = 3) { for (let i = 0; i < n; i++) cord(ctx, cam, [[x - w / 2, y + i * 3.6 + 1.2], [x, y + i * 3.6 + 2.4], [x + w / 2, y + i * 3.6]], 5, tone, i * 3); }
