// 종자 보관고의 배치. 열차에서 경고종을 울렸을 때 미리 비춰 주는 곳과, 나중에 실제로 내려서는 방이 똑같은 자리다
// 왼쪽은 사람이 일하는 정비 선로와 사다리, 가운데는 수확선의 굴과 분기기, 오른쪽은 내년 씨앗을 넣어 둔 온실
import { F, H, Plan, T, clamp, put } from './common.js';
import { drawProp, glow, propSize } from '../../core/assets.js';
import { U } from '../../core/view.js';
import { TileMap } from '../../core/tilemap.js';
import { TileArt } from '../../game/tiles.js';

export const W = 40, FY = F * T, L = 3, R = 36, ZONE = '종자 보관고';
export const SIGN = [129 / U, 127 / U];                                             // 온실 이름판의 왼쪽 끝과 아랫변
export const LAD = 5.6 * T, TOP = FY - 128, PORT = 7.4 * T, MOUTH = PORT + 125 / U, SW = 16.9 * T, HOUSE = 21.6 * T, POST = 21.2;          // 사다리, 옆 통로의 바닥, 터널 입구와 그 가운데, 분기기, 온실, 데메테르가 서 있는 자리(칸)
const p = new Plan(W, H).box(0, F, W - 1, H - 1, '#').box(0, 0, L - 1, F - 1, '#').box(R + 1, 0, W - 1, F - 1, '#').box(L, 0, R, 2, '#').box(L, 3, R, F - 1, ':');
export const rows = p.rows;
export const THINGS = [['vtPortal', PORT / T, F], ['vtShelf0', R - 1.2 - 5, F, { id: 'shelf' }], ['vtHatch', (LAD - 50) / T, (TOP + 5) / T], ['vtLadder', (LAD - 14.6) / T, F], ['vtHouse0', HOUSE / T, F, { id: 'house' }], ['vtSign0', (HOUSE + SIGN[0]) / T, (FY - SIGN[1]) / T, { id: 'sign' }]];
/** 바닥의 레일 */
export function drawBeds(ctx, cam) { const w = propSize('vtBed')[0]; for (let x = L * T; x < (R + 1) * T; x += w) drawProp(ctx, 'vtBed', x - cam.x, FY - cam.y - 1); }
/** 굴 안에서 다가오는 열차. come: 다가온 시간 */
export function drawCome(ctx, cam, come, t) {
  if (!come) return; const y = FY - cam.y, k = clamp(come / 9), i = k < .22 ? 0 : k < .5 ? 1 : k < .82 ? 2 : 3, [w, hh] = propSize('vtFront' + i), X = MOUTH - cam.x, Y = y - 6 - [13, 6, 1, 0][i], j = Math.floor(t * 14) % 2 / U; ctx.globalCompositeOperation = 'lighter'; glow(ctx, X, Y - hh * .4, 50 + k * 110, '#e0b060', .5 + k * .3); ctx.globalCompositeOperation = 'source-over'; drawProp(ctx, 'vtFront' + i, X - w / 2, Y - hh + j);
  ctx.globalCompositeOperation = 'lighter'; for (const q of [-.25, .25]) glow(ctx, X + w * q, Y - hh * .46, 14 + i * 12, '#fff3c8', 1); glow(ctx, X - 60 * k, y - 4, 70 * k + 10, '#ffd98a', .5 * k); ctx.globalCompositeOperation = 'source-over';
}
/** 분기기와 그 위의 방향등, 사다리 끝의 불빛. lever: 0 왼쪽 … 2 오른쪽, arrow: 0 왼쪽, 1 오른쪽 */
export function drawPost(ctx, cam, lever, arrow, t) {
  const y = FY - cam.y; for (const q of [14, 46]) { ctx.fillStyle = '#0e0b14'; ctx.fillRect(SW + 6 + q - cam.x, 48 - cam.y, 2.7, y - 116 - 48 + cam.y); ctx.fillStyle = '#4a5468'; ctx.fillRect(SW + 6.7 + q - cam.x, 48 - cam.y, .7, y - 116 - 48 + cam.y); } drawProp(ctx, 'vtArrow' + arrow, SW + 6 - cam.x, y - 116); put(ctx, cam, 'vtSwitch' + lever, SW, FY + 1);
  ctx.globalCompositeOperation = 'lighter'; glow(ctx, SW + (arrow ? 51 : 23) - cam.x, y - 105, 22, '#4ad08a', Math.floor(t * 3) % 2 || arrow ? .8 : .3); glow(ctx, LAD - cam.x, TOP - 26 - cam.y, 74, '#e0a840', .5); ctx.globalCompositeOperation = 'source-over';
}
/** 다른 방에서 이 방을 통째로 비춘다. (x, y): 이 방의 왼쪽 위가 놓이는 자리 */
export function yard(x, y) { const art = new TileArt(new TileMap(rows), { theme: 'dawn', skin: 'vault', floor: F }); return (ctx, cam, w, q, t) => { const c = { x: cam.x - x, y: cam.y - y }; art.draw(ctx, c, w, t); for (const [n, X, row] of THINGS) drawProp(ctx, n, Math.round(X * T) - c.x, row * T - propSize(n)[1] + 1 / U - c.y); drawBeds(ctx, c); drawCome(ctx, c, q.come, t); drawPost(ctx, c, 0, 0, t); }; }
