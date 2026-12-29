// 수확 열차. 판차 · 깔때기차 · 기관차를 이어 그린다. 바퀴 대신 전차처럼 무한궤도로 달린다. 자리는 세계 단위, 앞은 오른쪽
import { drawProp, glow } from '../core/assets.js';
import { U } from '../core/view.js';

export const CAR = 336 / U, ENG = 384 / U, GAP = 48 / U, DECK = 84 / U, ROOF = 72 / U;          // 차 한 칸, 기관차, 칸 사이의 길이 / 레일에서 갑판, 갑판에서 깔때기차 지붕까지의 높이
const TREADS = { car: [['hvTread', 10], ['hvTread', 194]], eng: [['hvLong', 14]] };          // 짐차는 앞뒤로 하나씩, 기관차는 길게 하나
/** kinds: 뒤에서부터 ['flat' | 'hop', …]. 맨 앞에는 기관차가 붙는다. 각 칸의 왼쪽 끝 */
export function layout(kinds, x) { const at = []; for (const k of kinds) { at.push([k, x]); x += CAR + GAP; } at.push(['eng', x]); return at; }
/** 눈이 따라갈 수 있는 궤도의 빠르기(초당 세계 단위) */
export const WIND = 120;
export const length = kinds => kinds.length * (CAR + GAP) + ENG;
/** 한 칸. rail: 레일의 y, turn: 궤도가 감긴 거리(세계 단위). 너무 빨리 감으면 거꾸로 도는 것처럼 보이므로 부르는 쪽에서 WIND 를 넘기지 않게 한다 */
export function drawCar(ctx, cam, kind, x, rail, turn, first = false) {
  const X = x - cam.x, Y = rail - cam.y; if (X > 460 / U * 1.6 + 260 || X < -300) return; const n = Math.floor(turn * U / 3) & 3, h = { flat: 84, hop: 156, eng: 206 }[kind] / U;
  if (!first) drawProp(ctx, 'hvLink', X - GAP + 1 / U, Y - 56 / U); drawProp(ctx, { flat: 'hvFlat', hop: 'hvHop', eng: 'hvEng' }[kind], X, Y - h); for (const [q, w] of TREADS[kind === 'eng' ? 'eng' : 'car']) drawProp(ctx, q + n, X + w / U, Y - 51 / U);
  if (kind === 'eng') drawProp(ctx, 'hvReel' + (Math.floor(turn / 7) & 3), X + 323 / U, Y - 83 / U);
}
export function drawTrain(ctx, cam, kinds, x, rail, turn, flick = 1) {
  const at = layout(kinds, x); at.forEach(([k, q], i) => drawCar(ctx, cam, k, q, rail, turn, !i)); const [, e] = at.at(-1), X = e + 326 / U - cam.x, Y = rail - 112 / U - cam.y;
  ctx.globalCompositeOperation = 'lighter'; glow(ctx, X, Y, 60, '#ffd98a', .9 * flick); for (let i = 1; i < 5; i++) glow(ctx, X + i * 34, Y + i * 5, 34 + i * 12, '#e0a840', (.4 - i * .07) * flick); ctx.globalCompositeOperation = 'source-over';
}
