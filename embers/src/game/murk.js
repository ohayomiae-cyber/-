// 뱃등이 꺼진 밤나루의 어둠. 화면 위에 어두운 막을 덮고, 불빛이 닿는 자리만 도려낸다. 가장자리는 도트로 층이 진다
import { makeCanvas } from '../core/assets.js';
import { view, U } from '../core/view.js';

let pad = null; const TONE = '#060914', STEP = [[1, .3], [.8, .5], [.6, .75], [.42, 1]];
const paper = () => { if (!pad || pad.w !== view.w || pad.h !== view.h) { const [c, x] = makeCanvas(view.w, view.h); pad = { c, x, w: view.w, h: view.h }; } return pad; };
/** k: 짙기, holes: [{ x, y, r, a }] 세계 단위의 불빛, beams: [{ x, y, dir, len, w0, w1, a }] 옆으로 뻗는 빛줄기 */
export function murk(ctx, cam, k, holes = [], beams = []) {
  if (k < .02) return; const { c, x: g } = paper(); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; g.clearRect(0, 0, view.w, view.h); g.fillStyle = TONE; g.fillRect(0, 0, view.w, view.h); g.globalCompositeOperation = 'destination-out'; g.fillStyle = '#000';
  for (const h of holes) { const X = Math.round((h.x - cam.x) * U), Y = Math.round((h.y - cam.y) * U); for (const [q, a] of STEP) { const r = Math.round(h.r * U * q); g.globalAlpha = a * (h.a ?? 1); for (let j = -r; j < r; j += 2) { const w = Math.round(Math.sqrt(r * r - j * j) / 2) * 2; g.fillRect(X - w, Y + j, w * 2, 2); } } }
  for (const b of beams) { const X = (b.x - cam.x) * U, Y = (b.y - cam.y) * U, L = b.len * U; for (const [q, a] of [[1, .45], [.72, .6], [.46, .8]]) for (let i = 0; i < L; i += 4) { const u = i / L, w = (b.w0 + (b.w1 - b.w0) * u) * U * q; g.globalAlpha = a * (b.a ?? 1) * (1 - u) ** .7; g.fillRect(Math.round(X + b.dir * i - (b.dir < 0 ? 4 : 0)), Math.round((Y - w / 2 + (b.fall || 0) * i) / 2) * 2, 4, Math.round(w)); } }
  g.globalAlpha = 1; ctx.g.globalAlpha = k; ctx.g.drawImage(c, 0, 0); ctx.g.globalAlpha = 1;
}
