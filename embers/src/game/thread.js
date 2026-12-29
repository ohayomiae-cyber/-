// 금빛 현. 화살의 깃, 인형의 손끝, 아폴론의 손가락을 잇는다. 늘어졌을 때는 그냥 지나갈 수 있고, 튕겨서 팽팽해지는 순간에만 벤다
import { glow } from '../core/assets.js';
import { U } from '../core/view.js';

export const CORD = ['#2a1420', '#8a5a1c', '#d9992b', '#ffd66b', '#fffbe0'];
const abs = Math.abs, R = Math.round;
/** a 에서 b 까지의 길. sag: 가운데가 아래로 처지는 깊이, amp: 떨림의 폭, ph: 떨림의 위상 */
export function cord(a, b, sag = 0, amp = 0, ph = 0, n = 18) {
  const dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy) || 1; if (!sag && !amp) return [a, b];
  return Array.from({ length: n + 1 }, (_, i) => { const t = i / n, h = Math.sin(t * Math.PI), w = amp * h * Math.sin(ph + t * 9.4); return [a[0] + dx * t - dy / d * w, a[1] + dy * t + dx / d * w + sag * 4 * t * (1 - t)]; });
}
/** 늘어진 현이 바닥에 닿으면 그 위에 눕는다 */
export const lay = (pts, floor) => pts.map(([x, y]) => [x, Math.min(y, floor)]);
/** 도트 격자 위의 한 칸짜리 줄. 이어진 칸은 한 번에 찍는다 */
function stroke(g, pts, cam, c, w, oy = 0) {
  g.fillStyle = c; const h = w >> 1;
  for (let i = 1; i < pts.length; i++) {
    const x0 = R((pts[i - 1][0] - cam.x) * U), y0 = R((pts[i - 1][1] - cam.y) * U), x1 = R((pts[i][0] - cam.x) * U), y1 = R((pts[i][1] - cam.y) * U), dx = x1 - x0, dy = y1 - y0, n = Math.max(abs(dx), abs(dy), 1), flat = abs(dx) >= abs(dy); let from = 0;
    for (let k = 1; k <= n + 1; k++) { const v = q => flat ? R(y0 + dy * q / n) : R(x0 + dx * q / n); if (k <= n && v(k) === v(from)) continue; const a = from, b = k - 1, s = v(from); if (flat) { const X = R(x0 + dx * a / n), Z = R(x0 + dx * b / n); g.fillRect(Math.min(X, Z) - h, s - h + oy, abs(Z - X) + 1 + (w > 1), w); } else { const Y = R(y0 + dy * a / n), Z = R(y0 + dy * b / n); g.fillRect(s - h, Math.min(Y, Z) - h + oy, w, abs(Z - Y) + 1 + (w > 1)); } from = k; }
  }
}
/** 현을 그린다. k: 밝기 0(늘어짐) .. 1(팽팽함) */
export function drawCord(ctx, cam, pts, k = 0, alpha = 1) {
  const g = ctx.g; g.globalAlpha = alpha; stroke(g, pts, cam, CORD[0], k > .5 ? 4 : 1, k > .5 ? 0 : 1); if (k > .5) stroke(g, pts, cam, CORD[3], 2); stroke(g, pts, cam, k > .8 ? CORD[4] : k > .3 ? CORD[3] : CORD[2], 1); g.globalAlpha = 1;
}
/** 다음에 팽팽해질 자리를 먼저 보여 주는 점선. k: 얼마나 임박했는가 */
export function drawPlan(ctx, cam, a, b, k, t) {
  const d = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.floor(d / 8); for (let i = 1; i < n; i++) { const u = i / n, on = (i + Math.floor(t * 18)) % 5 === 0; ctx.globalAlpha = on ? .7 + k * .3 : .34 + k * .5; ctx.fillStyle = on ? CORD[4] : CORD[3]; const w = k > .7 ? 3 : 2; ctx.dots(a[0] + (b[0] - a[0]) * u - cam.x, a[1] + (b[1] - a[1]) * u - cam.y, -1, -1, w, w); } ctx.globalAlpha = 1;
}
export const shine = (ctx, f) => { ctx.globalCompositeOperation = 'lighter'; f(); ctx.globalCompositeOperation = 'source-over'; };
/** 못처럼 박힌 현의 끝 */
export function peg(ctx, cam, p, k = .5) { const x = p[0] - cam.x, y = p[1] - cam.y; ctx.fillStyle = CORD[0]; ctx.dots(x, y, -3, -3, 7, 7); ctx.fillStyle = CORD[2]; ctx.dots(x, y, -2, -2, 5, 5); ctx.fillStyle = CORD[4]; ctx.dots(x, y, -1, -1, 2, 2); shine(ctx, () => glow(ctx, x, y, 18, '#e0a040', k)); }
/** 선분 ab 가 네모 r 을 지나는가 */
export function crosses(a, b, r, pad = 0) {
  let t0 = 0, t1 = 1; const dx = b[0] - a[0], dy = b[1] - a[1];
  for (const [p, q] of [[-dx, a[0] - r.x + pad], [dx, r.x + r.w + pad - a[0]], [-dy, a[1] - r.y + pad], [dy, r.y + r.h + pad - a[1]]]) { if (!p) { if (q < 0) return false; continue; } const t = q / p; if (p < 0) { if (t > t1) return false; if (t > t0) t0 = t; } else { if (t < t0) return false; if (t < t1) t1 = t; } } return true;
}
/** 길을 막는 현 세 줄. 위에서 내려와 바닥에 박힌다. k: 내려온 정도 0..1 */
export function drawFence(ctx, cam, x, y0, y1, k, t) {
  if (k < .02) return; const y = y0 + (y1 - y0) * k, on = k > .98; for (const [i, o] of [-6, 0, 6].entries()) { const w = on ? .5 + .4 * Math.sin(t * 2.4 + i) : 2.4; drawCord(ctx, cam, cord([x + o, y0], [x + o, y], 0, w, t * (60 + i * 17)), on ? .9 : .6); if (on) peg(ctx, cam, [x + o, y1 - 1], .5); else shine(ctx, () => glow(ctx, x + o - cam.x, y - cam.y, 16, '#ffd66b', .9)); }
  shine(ctx, () => { for (let i = 0; i < 4; i++) glow(ctx, x - cam.x, y1 - 12 - i * 34 - cam.y, 30, '#d9992b', k * (.32 + .1 * Math.sin(t * 5 + i))); });
}
