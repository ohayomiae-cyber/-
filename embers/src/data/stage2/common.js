// 중앙재생병원의 방들이 함께 쓰는 것
import { TILE as T } from '../../game/tuning.js';
import { Plan } from '../plan.js';
import { addHeart } from '../../game/hospital.js';

export const F = 17, H = 21, BAND = 13;
/** 천장이 낮은 복도 하나 */
export const corridor = (W, top = 8) => new Plan(W, H).box(0, 0, W - 1, H - 1, '#').box(1, top, W - 2, F - 1, ':');
/** 복도에서 들여다보이는 병실: 방, 침대, 감시 장치. dark: 불이 꺼진 방 */
export const bay = (num, x, dark = false) => [[(dark ? 'bayD' : 'bay') + num, x, F, { id: 'b' + num, glow: [90, 44, 74, '#6f8f78', dark ? 0 : .8] }], ['monitor', x + 5.9, F, { id: 'm' + num }]];
/** 병실마다 환자 한 사람과 심장 하나 */
export function patients(s, list) { for (const [num, x, who, o = {}] of list) { const a = s.addActor('sickbed', x + 3.6, F, { fixed: true }); a.pose(who, -1, 1.1); a.room = num; addHeart(s, 'm' + num, { bpm: 54, ph: 0, vol: .5, gold: 1, ...o }); } }
/** 주인공이 차고 온 동료의 심박계 */
export const mine = (s, o = {}) => addHeart(s, 'mine', { bpm: s.flags.pulse || 54, ph: 0, mute: 1, ...o });
/** 말풍선이 침대에 누운 사람을 가리키게 한다 */
export const inBed = (a, dx = 18, top = 62) => ({ get cx() { return a.x + dx; }, get foot() { return a.y; }, get top() { return a.y - top; } });
/** 화면 전체를 천천히 어둡게 */
export const dark = (ctx, k, w, h) => { if (k <= 0) return; ctx.globalAlpha = Math.min(1, k); ctx.fillStyle = '#05090f'; ctx.fillRect(0, 0, w, h); ctx.globalAlpha = 1; };
export { T, Plan };
