// 6스테이지의 배경: 밤의 폐화물 부두. 흰 달과 물 건너 도시, 갠트리 크레인, 쌓인 컨테이너와 조명탑, 철조망과 전선. 가는 비가 내린다. 차량 보관소 안에서는 골함석 벽과 천창이 보인다.
import { img, wash } from '../core/assets.js';
import { view, U } from '../core/view.js';

// k, ky: 가로 · 세로 시차, up: 화면 바닥에서 그림 윗변까지(도트)
const LAYER = { far: { im: 'y_far', k: .1, ky: .22, up: 402, base: '#0b1120' }, mid: { im: 'y_mid', k: .26, ky: .42, up: 428, base: '#0b1120' }, near: { im: 'y_near', k: .5, ky: .68, up: 440, base: '#05070e' }, shed: { im: 'y_shed', k: .4, ky: .6, up: 436, base: '#0a0e18' } };
export class Freight {
  t = 0; dim = 0; drops = null;                                             // dim: 배경을 어둡게 하는 정도(보스가 눈을 모두 뜰 때)
  /** def.air: { layers: ['far', 'mid', 'near'], sx: 먼 하늘이 밀린 정도(도트), dx: 층이 밀린 정도, rain: 비의 세기 0..1, wash: [색, 짙기] } */
  constructor(def, stage) { this.d = { layers: ['far', 'mid', 'near'], sx: 260, dx: 0, rain: .6, ...def.air }; this.stage = stage; }
  update(dt) { this.t += dt; }
  pic(n) { const w = this.d.wash; return w ? wash(n, w[0], w[1]) : img[n]; }
  draw({ g }, cam) {
    const W = view.w, H = view.h, rise = (cam.y0 - cam.y) * U, X = cam.x * U; if (this.d.layers[0] !== 'shed') { const f = this.pic('y_sky'); g.drawImage(f, -Math.round(Math.max(0, Math.min(f.width - W, this.d.sx + X * .016))), Math.round(H - f.height + Math.min(Math.max(0, f.height - H), rise * .1))); }
    for (const n of this.d.layers) { const l = LAYER[n], im = this.pic(l.im), y = Math.round(H - l.up + rise * l.ky); let x = -Math.round(X * l.k + this.d.dx) % im.width; if (x > 0) x -= im.width; for (; x < W; x += im.width) g.drawImage(im, x, y); if (y + im.height < H) { g.fillStyle = l.base; g.fillRect(0, y + im.height, W, H); } }
    if (this.dim > .01) { g.globalAlpha = this.dim; g.fillStyle = '#060812'; g.fillRect(0, 0, W, H); g.globalAlpha = 1; } this.stage.def.air0?.(g, cam, this.stage);
  }
  /** 가는 빗줄기 */
  drawFront({ g }, cam) {
    const n = Math.round(view.w * view.h / 3400 * this.d.rain); if (!n) return; const D = this.drops ??= Array.from({ length: 160 }, () => [Math.random(), Math.random(), .75 + Math.random() * .5]); g.fillStyle = '#9fc0cc'; g.globalAlpha = .2; const dx = cam.x * U, dy = cam.y * U;
    for (let i = 0; i < Math.min(n, D.length); i++) { const [a, b, v] = D[i], w = view.w + 40, h = view.h + 40, y = ((b * h + this.t * 620 * v - dy) % h + h) % h - 20, x = ((a * w - this.t * 110 * v - dx) % w + w) % w - 20, X = Math.round(x), Y = Math.round(y); g.fillRect(X, Y, 1, 5); g.fillRect(X - 1, Y + 5, 1, 5); } g.globalAlpha = 1;
  }
}
