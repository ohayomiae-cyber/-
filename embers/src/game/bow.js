// 활을 겨누는 일: 각도마다 따로 그린 그림을 고르고, 조준선과 과녁을 그린다. 추격(hunter) · 응급실 · 보스전이 함께 쓴다
import { anchor, glow } from '../core/assets.js';
import { U } from '../core/view.js';
import { CORD, shine } from './thread.js';

export const ANG = [-56, -46, -37, -28, -20, -12, -4, 4, 13, 23, 34, 46];            // draw0 … draw11 의 각도. 위가 +
/** (dx, dy) 쪽을 겨누는 그림의 번호. dx 는 바라보는 쪽이 + */
export function aimed(dx, dy, n = ANG.length) { const d = Math.atan2(-dy, Math.max(1, dx)) * 57.296; let i = 0; for (let j = 1; j < n; j++) if (Math.abs(ANG[j] - d) < Math.abs(ANG[i] - d)) i = j; return i; }
/** 촉의 자리(세계). who: { x, y, face } 발의 자리 */
export function tipOf(sheet, anim, frame, x, y, face, key = 'tip') { const q = anchor(sheet, anim, frame, key) || [24, -74]; return [x + q[0] * face, y + q[1]]; }
/** 조준선. k: 얼마나 당겼는가 0..1, fixed: 방향이 굳었는가 */
export function sight(ctx, cam, a, b, k, fixed, t) {
  const d = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.floor(d / 6); for (let i = 1; i < n; i++) { const u = i / n, on = fixed || (i - Math.floor(t * 24)) % 5 === 0; ctx.globalAlpha = on ? .95 : .3 + k * .4; ctx.fillStyle = on ? CORD[4] : CORD[3]; const w = fixed ? 3 : on ? 3 : 2; ctx.dots(a[0] + (b[0] - a[0]) * u - cam.x, a[1] + (b[1] - a[1]) * u - cam.y, -1, -1, w, w); }
  ctx.globalAlpha = 1; mark(ctx, b[0] - cam.x, b[1] - cam.y, fixed ? 3 : 15 - k * 9, fixed);
}
/** 좁아 드는 과녁. 한 점으로 모이면 방향이 굳은 것이다 */
export function mark(ctx, x, y, r, fixed) {
  const q = Math.round(r * U), c = fixed ? CORD[4] : CORD[3]; for (const [i, j] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) for (const [col, o] of [[CORD[0], 1], [c, 0]]) { ctx.fillStyle = col; ctx.dots(x, y, i * q - (i < 0 ? 0 : 4) - o, j * q - 1 - o, 5 + o * 2, 2 + o * 2); ctx.dots(x, y, i * q - 1 - o, j * q - (j < 0 ? 0 : 4) - o, 2 + o * 2, 5 + o * 2); }
  if (fixed) shine(ctx, () => glow(ctx, x, y, 26, '#ffd66b', .9)); ctx.fillStyle = c; ctx.dots(x, y, -1, -1, 3, 3);
}
