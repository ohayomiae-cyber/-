// 6스테이지의 방들이 함께 쓰는 것
import { drawProp, glow } from '../../core/assets.js';
import { U } from '../../core/view.js';
export { F, H, Plan, T, aside, clamp, ease, far, put, road, steps, tall, wide } from '../stage4/common.js';
export { quay } from '../stage5/common.js';
export { drawBuffers, runBuffers } from '../../game/dockers.js';

/** 밤의 부두. 물색과 조명탑의 빛 */
export const NIGHT = { theme: 'freight', amb: 'quay', aura: '#2a4458', pool: '#5a86a0' };
/** 조명탑(뒤에 선다) / 낮은 등 / 사무소와 차고의 벽등 */
export const mast = (x, row, o = {}) => ['yMast', x, row, { far: true, glow: [22, 9, 118, '#7fa9b8', .8], ...o }];
export const lamp = (x, row, o = {}) => ['yLamp', x, row, { far: true, glow: [8.6, 12, 82, '#8fb4bc', .85], ...o }];
/** 조명탑에서 바닥으로 떨어지는 빛 */
export function beam(ctx, cam, x, y, h, w0 = 16, w1 = 120, a = .05) { const g = ctx.g, X = (x - cam.x) * U, Y = (y - cam.y) * U, n = Math.round(h * U / 4); g.fillStyle = '#bfe0e6'; for (let i = 0; i < n; i++) { const k = i / n, w = (w0 + (w1 - w0) * k) * U; g.globalAlpha = a * (1 - k * .8); g.fillRect(Math.round(X - w / 2), Math.round(Y + i * 4), Math.round(w), 4); } g.globalAlpha = 1; }
/** 기중기에 걸린 갈고리: 케우스를 걸 수 있다. (x, y) 는 갈고리의 끝(칸) */
export function crane(s, T, x, y) { s.hooks.push({ kind: 'ring', bare: true, x: x * T, y: y * T - 8, hit: 0, on: () => true }); }
export const cranes = (list, T) => list.map(([x, y]) => ['yCrane', x - 10 / T, y, { far: true }]);
/** 바깥에 선 셔터의 문틀 */
export function gateposts(ctx, cam, s) { const g = ctx.g; for (const q of Object.values(s.shutters)) { const y = Math.round((q.y0 * 16 - cam.y) * U), h = Math.round((q.y1 + 1 - q.y0) * 16 * U); for (const d of [-9, 27]) { const x = Math.round((q.x * 16 - 4 + d - cam.x) * U); g.fillStyle = '#070a12'; g.fillRect(x - 1, y, 8, h); g.fillStyle = '#242e3c'; g.fillRect(x, y, 6, h); g.fillStyle = '#45546a'; g.fillRect(x, y, 1, h); g.fillStyle = '#070a12'; g.fillRect(x - 3, y + h - 6, 12, 6); g.fillStyle = '#45546a'; g.fillRect(x - 2, y + h - 5, 10, 1); } } }
export { drawProp, glow };
