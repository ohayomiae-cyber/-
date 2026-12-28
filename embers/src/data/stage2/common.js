// 중앙재생병원의 방들이 함께 쓰는 것
import { TILE as T } from '../../game/tuning.js';
import { Plan } from '../plan.js';
import { addHeart } from '../../game/hospital.js';
import { sfx } from '../../core/audio.js';
import { glow } from '../../core/assets.js';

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
/** 확대한 종이나 그림을 보여 준다. hold 초가 지나거나 버튼을 누르면 다음으로 넘어간다 */
export function* show(s, n, hold = 5, snd = 'ui') { s.photo = { n, t: s.photo ? .2 : 0 }; sfx(snd); yield .4; const p = s.photo; yield () => p.t > hold || s.skip(); }
/** 끊어진 관 하나를 용접한다. tx: 주인공이 설 자리, (x, y): 불꽃이 튀는 자리(세계) */
export function* weldAt(s, tx, x, y, done) {
  const h = s.player; h.auto = { x: tx * T, v: 80 }; yield () => !h.auto; h.face = 1; s.focus = { x: tx * T + 14, foot: F * T }; yield .3; for (let i = 0; i < 26; i++) { h.pose = ['use', Math.floor(i / 3) % 2]; if (i % 4 === 0) sfx('weld'); s.arc = [x - 6 + i * .45, y]; s.fx.sparks(s.arc[0], y, i % 2 ? '#fff3b8' : '#ffb84a', 5, 130); yield .1; } s.arc = null; h.pose = null; done(); s.hot = [x, y, 1]; yield .5;
}
/** 용접 불빛과 식어 가는 자국 */
export function drawWeld(ctx, cam, s) {
  if (!s.arc && !(s.hot?.[2] > 0)) return; ctx.globalCompositeOperation = 'lighter'; if (s.arc) { glow(ctx, s.arc[0] - cam.x, s.arc[1] - cam.y, 90, '#9fd8ff', .9); glow(ctx, s.arc[0] - cam.x, s.arc[1] - cam.y, 20, '#ffffff', 1); } if (s.hot?.[2] > 0) glow(ctx, s.hot[0] - cam.x, s.hot[1] - cam.y, 26, '#ff8a3a', s.hot[2]); ctx.globalCompositeOperation = 'source-over';
}
export const cool = (s, dt) => { if (s.hot?.[2] > 0) s.hot[2] -= dt * .25; };
export { T, Plan };
