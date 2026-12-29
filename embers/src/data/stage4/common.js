// 4스테이지의 방들이 함께 쓰는 것
import { TILE as T } from '../../game/tuning.js';
import { drawProp, propSize } from '../../core/assets.js';
import { U } from '../../core/view.js';
export { F, H, Plan, aside, folk, road, steps } from '../stage3/common.js';
export { T };

/** 지하 재배단지의 하늘: 바위 천장, 밀밭 언덕, 기둥과 거울. 언덕의 수확선에는 전조등이 돈다 */
export const CAVE = { sky: 4, layers: ['hill', 'ranks'], colossus: false, lights: true };
export const GOLD = { aura: '#6a5030', pool: '#b8904a' };
export const far = (n, x, row, o) => [n, x, row, { far: true, ...o }];
/** 선로 작업자. k: 0 승강기로 올라온 사람, 1 · 2 먼저 올라간 정비반, 3 마지막 작업자 */
export function crew(s, k, x, row, face = 1, o = {}) { const a = s.addActor('crew', x, row, { fixed: true, k, walkAnim: 'walk' + k, stride: 6.67, ...o }); a.face = face; a.pose('stand' + k, -1, 4); return a; }
export const stand = a => a.pose('stand' + a.k, -1, 4);
/** 뛰어가기 / 걸어가기 */
export const dash = (a, x, v = 128) => { a.walkAnim = 'run' + a.k; a.stride = 9.33; return a.walk(x, v); };
export const stroll = (a, x, v = 66) => { a.walkAnim = 'walk' + a.k; a.stride = 6.67; return a.walk(x, v); };
/** 그림의 아랫변을 (x, 바닥 y) 에 맞춰 찍는다. x 는 왼쪽 끝(세계 단위) */
export const put = (ctx, cam, n, x, foot, flip) => drawProp(ctx, n, x - cam.x, foot - propSize(n)[1] - cam.y, flip);
export const wide = n => propSize(n)[0], tall = n => propSize(n)[1];
export const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), ease = k => k * k * (3 - 2 * k);
export const dots = v => v / U;
