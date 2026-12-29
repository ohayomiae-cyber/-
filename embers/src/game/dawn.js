// 동트는 도시. 1스테이지와 같은 거리를 새벽빛으로 다시 본다. 길 건너 옥상(row)에는 아폴론의 그림자가 달린다.
import { img, atlas, wash } from '../core/assets.js';
import { view, U } from '../core/view.js';
import { TILE as T } from './tuning.js';

// k, ky: 가로 · 세로 시차, up: 화면 바닥에서 그림 윗변까지(도트), fill: 그림 아래를 채울 색. row 는 바닥선에 맞춘다
const LAYER = { far: { im: 'd_far', k: .1, ky: .05, up: 300, fill: '#463a6c' }, mid: { im: 'd_mid', k: .24, ky: .13, up: 300, fill: '#322a55' }, near: { im: 'd_near', k: .46, ky: .3, up: 190, fill: '#241e3f' }, row: { im: 'd_row', k: .62, ky: .72, fill: '#33294f' }, hall: { im: 'd_hall', k: .5, ky: .6, fill: '#211b3e', at: 1 }, seats: { im: 'd_seats', k: .8, ky: 1, fill: '#1d1430', at: 1 } };
export const ROW_K = LAYER.row.k;
export class Dawn {
  /** def.air: { sky: 0..3, layers: ['far', 'mid', …], wash: [색, 짙기], sx: 하늘이 옆으로 밀린 정도, low: 아직 덜 떠오른 해의 깊이(도트) } */
  constructor(def, stage) { this.d = { sky: 0, layers: ['far', 'mid', 'near'], ...def.air }; this.floor = def.floor * T; this.stage = stage; this.hunter = null; this.t = 0; }
  update(dt) { this.t += dt; }
  pic(n) { const w = this.d.wash; return w ? wash(n, w[0], w[1]) : img[n]; }
  /** 옥상 층의 윗변이 화면에서 놓이는 높이 */
  rowTop(cam) { return Math.round((this.floor - cam.y0) * U - atlas.roof.h + (cam.y0 - cam.y) * U * LAYER.row.ky); }
  /** 옥상 층의 x(도트)에서 지붕의 높이. 건물 사이라면 null */
  roof(x) { const { w, at } = atlas.roof, q = ((x % w) + w) % w; for (const [a, b, h] of at) if (q >= a && q <= b) return h; return null; }
  /** 아폴론이 딛고 다니는 층. x, y: 그림의 왼쪽 위가 화면에서 놓이는 자리, h: 그림의 높이, roof(x): 그 자리에서 딛는 높이(그림 아랫변부터. 없으면 null) */
  lane(n) {
    if (n === 'row') return { x: cam => -cam.x * U * ROW_K, y: cam => this.rowTop(cam), h: atlas.roof.h, roof: x => this.roof(x) };
    const im = img[LAYER[n].im], C = im.width / 2; return { x: cam => this.spot(n, cam)[0], y: cam => this.spot(n, cam)[1], h: im.height, roof: x => { const d = (x - C) / 420; return Math.abs(d) < .97 ? im.height - 201 - 20 * (1 - Math.sqrt(1 - d * d)) : null; } };          // hall: 둥근 바깥벽 위
  }
  draw({ g }, cam) {
    const W = view.w, H = view.h, rise = (cam.y0 - cam.y) * U, X = cam.x * U, s = img['d_sky' + this.d.sky], sx = this.d.sx ?? 330; g.drawImage(s, -Math.round(Math.max(0, Math.min(s.width - W, sx + X * .018))), Math.round(H - s.height + Math.min(Math.max(0, s.height - H), rise * .02 + (this.d.low || 0))));
    if (this.d.colossus !== false) g.drawImage(this.pic('d_colossus'), Math.round(W * .56 - 108 - X * .034 + (this.d.cx || 0)), Math.round(H - 393 + rise * .035 + Math.max(0, 405 - H) * .6));
    this.d.layers.forEach((n, i) => {
      const l = LAYER[n], im = this.pic(l.im); if (l.at) { this.stand(g, cam, n, l, im); if (this.hunter?.path === n) this.hunter.draw(g, cam); return; }
      const y = n === 'row' ? this.rowTop(cam) : Math.round(H - l.up + rise * l.ky); let x = -Math.round(X * l.k + (n === 'row' ? 0 : i * 135 + (this.d.dx || 0))) % im.width; if (x > 0) x -= im.width; for (; x < W; x += im.width) g.drawImage(im, x, y);
      const b = y + im.height; if (b < H) { g.fillStyle = l.fill; g.fillRect(0, b, W, H - b); } if (this.hunter?.path === n) this.hunter.draw(g, cam);
    });
  }
  /** 한 번만 나오는 층(공연장, 객석). def.air[n] = [가운데의 x(타일), 바닥선에서 내린 도트] */
  spot(n, cam) { const l = LAYER[n], im = img[l.im], [cx, dy = 0] = this.d[n]; return [Math.round((cx * T - cam.x - view.ww / 2) * U * l.k + view.w / 2 - im.width / 2), Math.round((this.floor - cam.y0) * U + (cam.y0 - cam.y) * U * l.ky) - im.height + dy]; }
  stand(g, cam, n, l, im) { const [X, y] = this.spot(n, cam); g.drawImage(im, X, y); g.fillStyle = l.fill; if (y + im.height < view.h) g.fillRect(0, y + im.height, view.w, view.h); }
  drawFront() { }
}
