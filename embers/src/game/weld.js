// 점용접. 케우스에 걸린 몹이 금속 장비를 들고 있으면 장비에서 주황 불꽃이 튄다. 그때 ↓ + 케우스로 장비를 그 자리에 붙인다. 뱀은 바로 돌아오고, 몹은 장비를 붙잡은 채 잠시 발이 묶인다
import { SNAKE } from './tuning.js';
import { glow } from '../core/assets.js';
import { cord, drawCord, peg } from './thread.js';

const lit = (ctx, f) => { ctx.globalCompositeOperation = 'lighter'; f(); ctx.globalCompositeOperation = 'source-over'; };
/** 식어 가는 쇳물: [바깥, 속, 심]. 0 이 막 붙은 때 */
const HEAT = [['#f2622a', '#ffb84a', '#fffbe0'], ['#c4432f', '#ff8a3a', '#ffd66b'], ['#7c3a2a', '#c4532f', '#ff9a4a'], ['#4a4a58', '#7a8494', '#b8c4cc']];
const BEAD = [[-2, 4], [-4, 8], [-5, 10], [-6, 12]];          // 줄마다 [왼쪽, 폭]. 바닥에 납작하게 퍼진 방울

/** 용접한 자리. 바닥에 붙은 쇳물 방울이나 허공의 금빛 실 */
export function drawSeam(ctx, cam, f) {
  const age = SNAKE.weld - f.welded, late = f.welded < .7; if (f.hung) return drawHang(ctx, cam, f, age, late);
  const h = HEAT[late ? Math.floor(f.t * 18) % 2 : age < .35 ? 0 : age < 1.1 ? 1 : age < 2.4 ? 2 : 3];
  for (const o of f.seams) {
    const x = f.cx + f.face * o - cam.x, y = f.foot - cam.y; ctx.fillStyle = '#14100f'; ctx.dots(x, y, -3, -6, 6, 1); BEAD.forEach(([a, w], i) => ctx.dots(x, y, a - 1, i - 5, w + 2, 1)); ctx.dots(x, y, -7, -1, 14, 1);
    BEAD.forEach(([a, w], i) => { ctx.fillStyle = h[0]; ctx.dots(x, y, a, i - 5, w, 1); ctx.fillStyle = h[1]; ctx.dots(x, y, a + 1, i - 5, w - 3, 1); }); ctx.fillStyle = h[2]; ctx.dots(x, y, -2, -4, 3, 1); ctx.dots(x, y, -3, -3, 2, 1);
    lit(ctx, () => { if (age < .22) { glow(ctx, x, y - 4, 80, '#9fd8ff', 1 - age * 4); glow(ctx, x, y - 4, 18, '#ffffff', 1); } glow(ctx, x, y - 3, 26, '#ff8a3a', late ? .9 : Math.max(.12, .95 - age * .4)); });
  }
}
function drawHang(ctx, cam, f, age, late) {
  const h = f.hung, m = f.metal, amp = 3 * Math.exp(-h.t * 2) + (late ? 2 : .3); drawCord(ctx, cam, cord([h.x, h.top], [m.x, m.y], 0, amp, f.t * 60), .95); if (h.roof) peg(ctx, cam, [h.x, h.top], .7);
  lit(ctx, () => { if (age < .22) { glow(ctx, m.x - cam.x, m.y - cam.y, 80, '#ffe6a0', 1 - age * 4); glow(ctx, m.x - cam.x, m.y - cam.y, 18, '#ffffff', 1); } glow(ctx, m.x - cam.x, m.y - cam.y, 22, '#ffd66b', late ? .5 + .5 * (Math.floor(f.t * 18) % 2) : .7); });
}
/** 머리 위의 철골이나 천장. 하늘뿐이면 실은 화면 밖까지 올라간다 */
export function roof(stage, x, y) { const h = stage.map.ray(x, y - 2, 0, -1, 420); return h && h.y > 2 ? { top: h.y, roof: true } : { top: y - 420, roof: false }; }
/** 걸려 있는 동안, 붙일 수 있는 장비가 불꽃으로 보인다. k: 걸린 지 몇 초 */
export function drawCue(ctx, cam, stage, f, k) {
  if (!f.weldable?.(stage)) return; const m = f.metal, x = m.x - cam.x, y = m.y - cam.y;
  if (f.aloft) { const r = roof(stage, m.x, m.y), e = m.y + (r.top - m.y) * Math.min(1, k / .16); ctx.globalAlpha = .7; drawCord(ctx, cam, cord([m.x, e], [m.x, m.y], 0, 1.6, f.t * 46), .5, .75); if (r.roof && k > .16) peg(ctx, cam, [m.x, r.top], .5); ctx.globalAlpha = 1; }          // 태양 용접: 금빛 실이 먼저 뻗어 묶일 자리를 보여 준다
  lit(ctx, () => { const q = .6 + .4 * Math.sin(f.t * 34); glow(ctx, x, y, 24, f.aloft ? '#ffc84a' : '#ff8a3a', q); glow(ctx, x, y, 8, '#fff3b8', q); });
}
