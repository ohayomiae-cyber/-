// 점용접. 케우스가 문 몹이 금속 장비를 들고 있으면 장비에서 주황 불꽃이 튄다. 그때 위나 아래를 누르면 장비를 그 자리에 붙인다. 뱀은 바로 돌아오고, 몹은 장비를 붙잡은 채 잠시 발이 묶인다
// 태양 용접(아폴론을 쓰러뜨리고 3스테이지를 마친 뒤): 쇠붙이가 없으면 몸을 조금 녹여서 바닥에 붙이고, 떠 있으면 금빛 실로 묶는다
import { SNAKE } from './tuning.js';
import { glow } from '../core/assets.js';
import { cord, drawCord, peg } from './thread.js';

const lit = (ctx, f) => { ctx.globalCompositeOperation = 'lighter'; f(); ctx.globalCompositeOperation = 'source-over'; };
/** 식어 가는 쇳물: [바깥, 속, 심]. 0 이 막 붙은 때 */
const HEAT = [['#f2622a', '#ffb84a', '#fffbe0'], ['#c4432f', '#ff8a3a', '#ffd66b'], ['#7c3a2a', '#c4532f', '#ff9a4a'], ['#4a4a58', '#7a8494', '#b8c4cc']];
/** 녹은 살: 쇳물보다 밝은 금빛. 식으면 몹의 색(ash)으로 돌아간다 */
export const SUN = [['#e0872a', '#ffd66b', '#fffbe0'], ['#c4602a', '#f5a83e', '#ffe9a8'], ['#7c3f3a', '#b8662f', '#f0a850']];
/** 녹아 퍼진 모양. 아래에서 위로 한 줄씩, 그 줄의 [왼쪽, 폭]들. leg: 두 정강이를 타고 오른 것, lump: 바닥에 누운 몸이 눌어붙은 것 */
const MELT = {
  leg: [[[-23, 46]], [[-20, 41]], [[-17, 33]], [[-13, 27]], [[-11, 11], [3, 11]], [[-9, 7], [5, 7]]],
  lump: [[[-13, 27]], [[-11, 23]], [[-10, 20]], [[-9, 18]], [[-8, 16]], [[-8, 15]], [[-7, 13]], [[-6, 11]], [[-5, 8]], [[-3, 4]]],
};
const BEAD = [[-2, 4], [-4, 8], [-5, 10], [-6, 12]];          // 줄마다 [왼쪽, 폭]. 바닥에 납작하게 퍼진 방울

/** 용접한 자리. 바닥에 붙은 쇳물 방울이나 허공의 금빛 실 */
export function drawSeam(ctx, cam, f) {
  const age = SNAKE.weld - f.welded - (f.landT || 0), late = f.welded < .7; if (f.hung) return drawHang(ctx, cam, f, age, late); if (!f.seat) return;
  const h = HEAT[late ? Math.floor(f.t * 18) % 2 : age < .35 ? 0 : age < 1.1 ? 1 : age < 2.4 ? 2 : 3];
  if (!f.seams) return drawMelt(ctx, cam, f, age, late);
  for (const o of f.seams) {
    const x = f.cx + f.face * o - cam.x, y = f.foot - cam.y; ctx.fillStyle = '#14100f'; ctx.dots(x, y, -3, -6, 6, 1); BEAD.forEach(([a, w], i) => ctx.dots(x, y, a - 1, i - 5, w + 2, 1)); ctx.dots(x, y, -7, -1, 14, 1);
    BEAD.forEach(([a, w], i) => { ctx.fillStyle = h[0]; ctx.dots(x, y, a, i - 5, w, 1); ctx.fillStyle = h[1]; ctx.dots(x, y, a + 1, i - 5, w - 3, 1); }); ctx.fillStyle = h[2]; ctx.dots(x, y, -2, -4, 3, 1); ctx.dots(x, y, -3, -3, 2, 1);
    lit(ctx, () => { if (age < .22) { glow(ctx, x, y - 4, 80, '#9fd8ff', 1 - age * 4); glow(ctx, x, y - 4, 18, '#ffffff', 1); } glow(ctx, x, y - 3, 26, '#ff8a3a', late ? .9 : Math.max(.12, .95 - age * .4)); });
  }
}
/** 녹아 퍼진 한 덩이. kind: MELT 의 이름, h: [바깥, 속, 심], up: 얼마나 퍼졌는가(0..1), dir: 보는 쪽 */
export function puddle(ctx, x, y, kind, h, up = 1, dir = 1) {
  const R = MELT[kind], n = Math.max(1, Math.ceil(R.length * up)), run = (i, a, w, c) => { ctx.fillStyle = c; ctx.dots(x, y, dir > 0 ? a : 1 - a - w, -1 - i, w, 1); };
  for (let i = 0; i < n; i++) for (const [a, w] of R[i]) run(i, a - 1, w + 2, '#0c0a14'); if (kind !== 'leg') for (const [a, w] of R[n - 1]) run(n, a, w, '#0c0a14');
  for (let i = 0; i < n; i++) for (const [a, w] of R[i]) { run(i, a, w, h[0]); if (i < n - 2 && w > 3) run(i, a + 1, w - 3, h[1]); if (i < 4 && w > 14) run(i, a + 5 + i, Math.max(3, (w >> 2) - i), h[2]); }
}
/** 몸이 녹아 바닥에 눌어붙은 자리 */
function drawMelt(ctx, cam, f, age, late) {
  const h = late ? SUN[Math.floor(f.t * 18) % 2] : age < .4 ? SUN[0] : age < 1.4 ? SUN[1] : age < 2.6 ? SUN[2] : f.ash, y = f.foot - cam.y;
  for (const o of f.melts) {
    const x = f.cx + f.face * o - cam.x; puddle(ctx, x, y, f.melts.length > 1 ? 'lump' : 'leg', h, Math.min(1, .35 + age * 5), f.face);
    lit(ctx, () => { if (age < .25) { glow(ctx, x, y - 6, f.melts.length > 1 ? 50 : 90, '#ffe6a0', 1 - age * 4); glow(ctx, x, y - 6, 22, '#ffffff', 1); } glow(ctx, x, y - 4, 34, '#ffb84a', late ? .8 : Math.max(.08, .9 - age * .3)); });
  }
}
function drawHang(ctx, cam, f, age, late) {
  const h = f.hung, m = f.metal, amp = 3 * Math.exp(-h.t * 2) + (late ? 2 : .3); drawCord(ctx, cam, cord([h.x, h.top], [m.x, m.y], 0, amp, f.t * 60), .95); if (h.roof) peg(ctx, cam, [h.x, h.top], .7);
  lit(ctx, () => { if (age < .22) { glow(ctx, m.x - cam.x, m.y - cam.y, 80, '#ffe6a0', 1 - age * 4); glow(ctx, m.x - cam.x, m.y - cam.y, 18, '#ffffff', 1); } glow(ctx, m.x - cam.x, m.y - cam.y, 22, '#ffd66b', late ? .5 + .5 * (Math.floor(f.t * 18) % 2) : .7); });
}
/** 머리 위의 철골이나 천장. 하늘뿐이면 실은 화면 밖까지 올라간다 */
export function roof(stage, x, y) { const h = stage.map.ray(x, y - 2, 0, -1, 420); return h && h.y > 2 ? { top: h.y, roof: true } : { top: y - 420, roof: false }; }
/** 물고 있는 동안, 붙일 자리가 불꽃으로 보인다. k: 문 지 몇 초 */
export function drawCue(ctx, cam, stage, f, k) {
  if (!f.weldable?.(stage)) return; const m = f.metal, x = m.x - cam.x, y = m.y - cam.y;
  if (f.aloft) { const r = roof(stage, m.x, m.y), e = m.y + (r.top - m.y) * Math.min(1, k / .16); ctx.globalAlpha = .7; drawCord(ctx, cam, cord([m.x, e], [m.x, m.y], 0, 1.6, f.t * 46), .5, .75); if (r.roof && k > .16) peg(ctx, cam, [m.x, r.top], .5); ctx.globalAlpha = 1; }          // 태양 용접: 금빛 실이 먼저 뻗어 묶일 자리를 보여 준다
  lit(ctx, () => { const q = .6 + .4 * Math.sin(f.t * 34); glow(ctx, x, y, f.seams ? 24 : 34, f.aloft || !f.seams ? '#ffc84a' : '#ff8a3a', q); glow(ctx, x, y, 8, '#fff3b8', q); });
}
