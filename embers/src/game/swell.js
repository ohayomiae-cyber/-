// 큰 물의 도트: 앞으로 말리는 물마루와 솟구치는 물기둥. 처음 쓸 때 한 번 찍어 두고 쓴다
import { makeCanvas } from '../core/assets.js';

const FOAM = '#eafaf2', PALE = '#a9d6d4', MID = '#5fa0a8', DEEP = '#33646e', DARK = '#1b3f4a', INK = '#0c1c26';
const rng = s => () => (s = (s * 16807) % 2147483647) / 2147483647, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const curls = [], plumes = [];
export const CURL = { w: 190, h: 104, lip: 14, top: 58 };
/** 왼쪽으로 말리는 물마루의 한 장(0..3). 속이 빈 말림, 결을 따라 도는 줄, 앞끝에 부서지는 거품 */
export function curl(f) {
  if (curls[f]) return curls[f]; const { w, h, lip, top: TX } = CURL, [c, g] = makeCanvas(w, h), R = rng(17 + f * 31), put = (x, y, q) => { g.fillStyle = q; g.fillRect(x, h - 1 - y, 1, 1); }, H = 88, wob = x => Math.sin(x * .21 + f * 1.57) * 1.6 + Math.sin(x * .47 - f * 1.57) * 1;
  const top = x => x >= TX ? H * (1 - (x - TX) / (w - TX)) ** 1.55 + wob(x) : H - ((TX - x) / (TX - lip)) ** 2 * 40 + wob(x) * .6, under = x => top(x) - 5 - (x - lip) / (TX - lip) * 25, front = y => y < 64 ? 8 + 42 * Math.sin(clamp(y / 46) * Math.PI / 2) - Math.max(0, y - 46) * .5 : 0, CX = 34, CY = 40;
  for (let x = 0; x < w; x++) for (let y = 0; y < h; y++) {
    const t = x < lip ? -1 : top(x), body = y <= t && (x >= front(y) || x < TX && y >= under(x)), hole = !body && x < TX && ((x - 35) / 19) ** 2 + ((y - 38) / 25) ** 2 < 1; if (!body) { if (hole) put(x, y, y > under(x) - 3 ? INK : '#12303c'); continue; }
    const d = t - y, r = Math.hypot(x - CX, (y - CY) * .94), a = Math.atan2(y - CY, x - CX), rr = r / 6.4 + Math.sin(a * 2.4 + f * .5) * .3, k = Math.floor(rr), line = rr - k, dash = line < .34 && Math.sin(a * 5 + k * 2.1 + f * 1.57) > -.25; let q = r < 27 ? MID : r < 34 && line > .5 ? MID : r < 62 ? DEEP : DARK; if (dash && r < 96) q = r < 30 ? PALE : r < 60 ? MID : DEEP; else if (line > .8 && r > 30 && r < 62) q = DARK; if (d < 9 && x < TX + 60) q = d < 4 + Math.sin(x * .8 + f * 2) * 1.6 ? FOAM : PALE; else if (d < 3) q = PALE; if (x > TX + 60 && d < 2) q = MID; put(x, y, q);
  }
  for (let i = 0; i < 46; i++) { const u = R(), x = lip + 2 + u * 34, y = top(x) - 4 - R() * (10 - u * 6) + R() * 7, z = 1 + R() * 3 | 0; g.fillStyle = [FOAM, FOAM, PALE][i % 3]; g.fillRect(Math.round(x - R() * 14), Math.round(h - 1 - y), z + 1, z); }          // 앞끝에서 떨어지는 물방울
  for (let i = 0; i < 26; i++) { const x = 4 + R() * 40, z = 2 + R() * 3 | 0; g.fillStyle = i % 3 ? FOAM : PALE; g.fillRect(Math.round(x), h - z - (R() * 6 | 0), z + 2, z); } return curls[f] = c;
}
export const PLUME = { w: 86, h: 224 };
/** 솟구치는 물기둥 하나(0..3): 끝이 갈라져 부서지는 물의 혀 */
export function plume(n) {
  if (plumes[n]) return plumes[n]; const { w, h } = PLUME, [c, g] = makeCanvas(w, h), R = rng(91 + n * 57), cx = w / 2, W = [24, 19, 27, 21][n], lean = [5, -6, -3, 4][n], put = (x, y, z, k, q) => { g.fillStyle = q; g.fillRect(Math.round(x), Math.round(y), z, k); };
  const tongue = (x0, y0, hw, tip, front) => { for (let y = y0; y < h; y++) { const u = (y - y0) / (h - y0), q = Math.min(1, u * 3.4), k = hw * q ** .44 * (.74 + .3 * u) + Math.sin(y * .17 + n * 2 + x0) * 1.7 * q + (u < .16 ? Math.sin(y * 1.9 + x0) * 2.4 : 0), o = x0 + tip * (1 - u) ** 2.2 + Math.sin(y * .045 + n) * 2; for (let x = -Math.round(k); x <= k; x++) { const e = k - Math.abs(x), v = Math.sin((x - tip * u) * .62 + n * 2 + x0), l = Math.sin(y * .06 + Math.round(x / 3) * 2.4 + n); let c = v > .72 && l > -.5 ? PALE : v < -.7 && l < .4 ? DEEP : MID; if (!front) c = c === PALE ? MID : c === MID ? DEEP : DARK; if (e < 1.6) c = front ? PALE : MID; if (u < .3 && e < 3 + Math.sin(y * .7) * 2) c = FOAM; if (u < .1 && Math.sin(x * .9 + y * .6) > -.5) c = FOAM; put(cx + o + x, y, 1, 1, c); } } };
  tongue(-W * .55, 62, W * .62, -9, false); tongue(W * .6, 78, W * .55, 10, false); tongue(0, 22, W, lean, true);
  for (const [x0, y0, tip] of [[0, 22, lean], [-W * .55, 62, -9], [W * .6, 78, 10]]) for (let i = 0; i < 15; i++) { const a = R(), z = 1 + R() * 4 | 0; put(cx + x0 + tip * 1.2 + (R() - .5) * (14 + a * 34), y0 - 18 + a * 52, z, Math.max(1, z - (i & 1)), i % 3 ? FOAM : PALE); } return plumes[n] = c;
}
