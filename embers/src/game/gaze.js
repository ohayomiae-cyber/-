// 아르고스의 눈. 신호등과 화차의 창문, 외투 안쪽에 박힌 눈이 모두 이 그림을 쓴다.
// 반쯤 뜬 눈은 주인공을 따라다니고(look), 눈꺼풀이 다 벌어지며 동공이 작아진 눈(lock)은 그 자리를 보고 멈춘 것이다. 멈춘 눈은 붉게 달아올라 멀리서도 구별된다.
import { glow } from '../core/assets.js';
import { U } from '../core/view.js';

const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const SKIN = ['#3c2633', '#6b4454', '#9a6d74', '#c49a94'], WHITE = ['#8ea3a6', '#d5ddd2', '#f7f8ee'], CALM = ['#17303c', '#3d6d80', '#7fb4bd'], LOCK = ['#5c1118', '#d8442a', '#ffb04a'], PUPIL = '#0a0810';
export const HOT = '#ff6a3a', COOL = '#9fd2d2';

/** 눈 하나. (x, y): 한가운데(ctx 의 단위 그대로), r: 반지름(도트), open: 눈꺼풀이 벌어진 정도 0..1, look: 동공이 쏠린 쪽 [-1..1, -1..1], lock: 멈춘 정도 0..1, lid: 눈꺼풀까지 그린다(구멍에 박힌 눈) */
export function drawEye(ctx, x, y, r, { open = 1, look = [0, 0], lock = 0, lid = false, white = false } = {}) {
  const g = ctx.g || ctx, X = Math.round(x * (ctx.U || 1)), Y = Math.round(y * (ctx.U || 1)), q = (c, a, b, w, h) => { g.fillStyle = c; g.fillRect(X + a, Y + b, w, h); };
  if (white) { for (let i = -r; i <= r; i++) { const h = Math.round(Math.sqrt(r * r - i * i)); q('#ffffff', i, -h, 1, h * 2 + 1); } return; }
  if (lid) for (let i = -r; i <= r; i++) { const h = Math.round(Math.sqrt(Math.max(0, (r + .4) ** 2 - i * i))); q(SKIN[1], i, -h, 1, h * 2 + 1); if (h > 2) { q(SKIN[2], i, -h + 1, 1, Math.max(1, Math.round(h * .5))); q(SKIN[0], i, h, 1, 1); } }
  const up = r * .86 * open, dn = r * (.5 + .3 * open) * Math.min(1, open * 1.6), pr = Math.max(1, r * (.5 - .14 * lock)), ir = Math.max(1.4, r * (.62 - .1 * lock)), ax = clamp(look[0], -1, 1) * r * .42, ay = clamp(look[1], -1, 1) * r * .3, I = lock > .5 ? LOCK : CALM;
  if (open < .12) { for (let i = -r + 1; i < r; i++) q(SKIN[0], i, Math.round(r * .18 * (1 - (i / r) ** 2)), 1, 1); return; }
  for (let i = -r; i <= r; i++) {
    const k = 1 - (i / (r + .5)) ** 2, a = -Math.round(up * k), b = Math.round(dn * k); if (a >= b && k < .3) { q('#120c16', i, 0, 1, 1); continue; }
    q('#120c16', i, a - 1, 1, 1); q('#120c16', i, b + 1, 1, 1);
    for (let j = a; j <= b; j++) {
      const d = Math.hypot(i - ax, j - ay), c = d < pr * .82 ? PUPIL : d < ir * 1.02 ? (j - ay < -ir * .35 ? I[0] : d < ir * .74 ? I[2] : I[1]) : j <= a + (r > 6 ? 1 : 0) ? WHITE[0] : Math.abs(i) > r * .7 ? WHITE[1] : WHITE[2]; q(c, i, j, 1, 1);
    }
  }
  if (r > 3) q('#ffffff', Math.round(ax) - (r > 6 ? 2 : 1), Math.round(ay) - (r > 6 ? 2 : 1), r > 6 ? 2 : 1, r > 6 ? 2 : 1);
}
/** 눈이 내는 빛. ctx 는 Pen */
export function shineEye(ctx, x, y, r, lock = 0, a = 1) { glow(ctx, x, y, r, lock > .5 ? HOT : COOL, a * (lock > .5 ? .95 : .42)); }
/** (x, y) 의 눈이 (px, py) 를 볼 때 동공이 쏠리는 쪽 */
export function toward(x, y, px, py, near = 46) { const dx = px - x, dy = py - y, d = Math.hypot(dx, dy) || 1, k = Math.min(1, d / near); return [dx / d * k, dy / d * k]; }

/** 혼자 움직이는 눈 하나의 상태: 감김 → 따라봄 → 멈춤. 신호등과 보스의 눈이 함께 쓴다 */
export class Eye {
  open = 0; want = 0; look = [0, 0]; lock = 0; hold = false; blink = 0; bt = 1 + Math.random() * 2;          // want: 벌어지려는 정도, hold: 동공이 멈춰 있다
  constructor(r = 9) { this.r = r; }
  update(dt, x, y, px, py) {
    this.open += (this.want - this.open) * Math.min(1, dt * (this.hold ? 26 : 11)); this.lock += ((this.hold ? 1 : 0) - this.lock) * Math.min(1, dt * 22); this.blink = Math.max(0, this.blink - dt * 6); if (!this.hold && this.want && (this.bt -= dt) < 0) { this.bt = 1.4 + Math.random() * 2.4; this.blink = 1; }
    if (!this.hold && this.want) { const q = toward(x, y, px, py); this.look[0] += (q[0] - this.look[0]) * Math.min(1, dt * 14); this.look[1] += (q[1] - this.look[1]) * Math.min(1, dt * 14); }
  }
  get gap() { return this.open * (1 - (this.blink > .3 && !this.hold ? .8 : 0)); }
  draw(ctx, x, y, o = {}) { drawEye(ctx, x, y, this.r, { open: this.gap, look: this.look, lock: this.lock, ...o }); }
}
