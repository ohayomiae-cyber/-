// 글자 지도를 보고 타일 그림을 골라 512px 조각 캔버스에 미리 그려 둔다.
import { img, atlas, makeCanvas } from '../core/assets.js';
import { TILE as T } from './tuning.js';

const CH = 512;
export class TileArt {
  /** o: { theme: 'city' | 'metro', tact: [[x0, x1]] 점자블록 구간, band: 색띠가 지나는 줄 } */
  constructor(map, o = {}) {
    this.map = map; this.o = o; this.metro = o.theme !== 'city'; this.paint = this.metro ? this.metroPaint : this.cityPaint; this.chunks = []; this.spikes = [];
    for (let x = 0; x < map.pw; x += CH) { const [c, g] = makeCanvas(CH, map.ph); this.chunks.push(c); this.paint(g, x / T, CH / T); }
  }
  put(g, name, x, y) { const i = atlas.tiles[name]; g.drawImage(img.tiles, i % 8 * T, (i >> 3) * T, T, T, x, y, T, T); }
  metroPaint(g, x0, n) {
    const m = this.map, o = this.o, conc = c => c === '#', wall = (x, y) => y >= m.h || conc(m.at(x, y)), rnd = (x, y, k) => ((x * 73856093 ^ y * 19349663) >>> 3) % k;
    for (let y = 0; y < m.h; y++) for (let x = Math.max(0, x0); x < Math.min(m.w, x0 + n); x++) {
      const c = m.at(x, y), X = (x - x0) * T, Y = y * T, p = k => this.put(g, k, X, Y); if (c === '.') continue;
      if (c === ':') { p(y === o.band ? 'wb' + rnd(x, y, 2) : y > o.band + 1 ? 'wl' + rnd(x, y, 2) : 'wt' + rnd(x, y, 4)); if (m.at(x, y - 1) !== ':') { g.fillStyle = 'rgba(6,11,13,.55)'; g.fillRect(X, Y, T, 5); g.fillStyle = 'rgba(6,11,13,.3)'; g.fillRect(X, Y + 5, T, 6); } }
      else if (c === 'v') p('conc' + rnd(x, y, 2));
      else if (c === 'k') { p('carb' + rnd(x, y, 2)); if (rnd(x, y, 5) === 0 && !(rnd(x, y, 2))) { g.fillStyle = '#2f3732'; g.fillRect(X + 3, Y + 9, 9, 1); } }
      else if (c === 'K') { p('carw'); g.fillStyle = '#5c6a5e'; if (m.at(x - 1, y) !== 'K') g.fillRect(X, Y, 2, T); if (m.at(x + 1, y) !== 'K') g.fillRect(X + 14, Y, 2, T); if (m.at(x, y - 1) !== 'K') g.fillRect(X, Y, T, 2); if (m.at(x, y + 1) !== 'K') { g.fillStyle = '#7d8c78'; g.fillRect(X, Y + 13, T, 3); } }
      else if (c === 'C') p('carroof'); else if (c === 'c') p('carfloor'); else if (c === 'E') p('carend');
      else if (c === '=') p(m.at(x - 1, y) !== '=' ? 'mplatL' : m.at(x + 1, y) !== '=' ? 'mplatR' : 'mplatM');
      else if (c === '^') this.spikes.push([x, y]);
      else if (c === '#') {
        let d = 4; for (let r = 1; r < 4 && d === 4; r++) for (let j = -r; j <= r && d === 4; j++) for (let i = -r; i <= r; i++) if (Math.max(Math.abs(i), Math.abs(j)) === r && !wall(x + i, y + j) && x + i >= 0 && x + i < m.w) { d = r; break; }
        if (d >= 4) { g.fillStyle = '#090d10'; g.fillRect(X, Y, T, T); } else p(d === 3 ? 'mdeep' + rnd(x, y, 3) : 'mfill' + rnd(x, y, 5));
        if (!wall(x, y - 1) && y > 0) p((o.tact?.some(([a, b]) => x >= a && x < b) ? 'mtact' : 'mtop') + rnd(x, y, 4));
        if (!wall(x - 1, y) && x > 0) p('mL'); if (!wall(x + 1, y) && x < m.w - 1) p('mR'); if (!wall(x, y + 1)) p('mB');
      }
    }
    for (const r of m.ramps) this.stairs(g, r, x0 * T);
  }
  /** 계단 옆모습 */
  stairs(g, r, ox) {
    const base = Math.max(r.y0, r.y1), W = r.x1 - r.x0, up = r.y1 < r.y0, n = Math.round(W / 8);
    for (let i = 0; i < n; i++) {
      const x = Math.round(r.x0 + i * W / n) - ox, w = Math.ceil(W / n) + 1, t = (up ? i + 1 : n - i) / n, y = Math.round(base - Math.abs(r.y1 - r.y0) * t); g.fillStyle = '#1f2e2f'; g.fillRect(x, y, w, base - y + 1); g.fillStyle = '#8a988a'; g.fillRect(x, y, w, 2); g.fillStyle = '#b98f2e'; g.fillRect(up ? x : x + w - 3, y, 3, 1); g.fillStyle = '#56645f'; g.fillRect(x, y + 2, w, 2); g.fillStyle = '#141d1f'; g.fillRect(up ? x : x + w - 1, y + 2, 1, 7);
      if (i % 3 === 0) { g.fillStyle = '#414e5a'; g.fillRect(x + 3, y - 32, 2, 32); }
    }
    for (let i = 0; i <= W; i++) { const y = Math.round(r.y0 + (r.y1 - r.y0) * i / W); g.fillStyle = '#95a6ac'; g.fillRect(r.x0 + i - ox, y - 37, 1, 2); g.fillStyle = '#28313b'; g.fillRect(r.x0 + i - ox, y - 35, 1, 2); g.fillStyle = '#28313b'; g.fillRect(r.x0 + i - ox, Math.min(base, y + 12), 1, 2); }
  }
  cityPaint(g, x0, n) {
    const m = this.map, wall = (x, y) => y >= m.h || m.at(x, y) === '#', isBack = (x, y) => ':wdp'.includes(m.at(x, y));
    const open = (x, y) => !wall(x, y), rnd = (x, y, k) => ((x * 73856093 ^ y * 19349663) >>> 3) % k;
    for (let y = 0; y < m.h; y++) for (let x = Math.max(0, x0 - 1); x < Math.min(m.w, x0 + n + 1); x++) {
      const c = m.at(x, y), X = (x - x0) * T, Y = y * T, p = k => this.put(g, k, X, Y);
      // 사물이 놓인 칸은 옆 칸을 보고 뒷벽을 잇는다
      const b = isBack(x, y) ? c : c !== '#' && c !== '.' && c !== '^' && (isBack(x - 1, y) || isBack(x + 1, y) || isBack(x, y - 1)) ? ':' : '';
      if (b) { p(b === 'w' ? 'backWin' : b === 'd' ? 'backDark' : b === 'p' ? 'backPipe' : 'back'); if (m.at(x, y - 1) === '.') { g.fillStyle = '#26485a'; g.fillRect(X, Y, T, 1); g.fillStyle = '#16303b'; g.fillRect(X, Y + 1, T, 2); } }
      if (c === '#') {
        let d = 4; for (let r = 1; r < 4 && d === 4; r++) for (let j = -r; j <= r && d === 4; j++) for (let i = -r; i <= r; i++) if (Math.max(Math.abs(i), Math.abs(j)) === r && open(x + i, y + j) && x + i > 0 && x + i < m.w) { d = r; break; }
        if (d >= 4) { g.fillStyle = '#080d13'; g.fillRect(X, Y, T, T); if (rnd(x, y, 9) === 0) p('deep' + rnd(x, y, 3)); }
        else if (d === 3) p('deep' + rnd(x, y, 3)); else p('fill' + rnd(x, y, 5));
        if (open(x, y - 1)) p('top' + rnd(x, y, 4));
        if (open(x - 1, y)) p('L'); if (open(x + 1, y)) p('R'); if (open(x, y + 1)) p('B');
      } else if (c === '=') p(m.at(x - 1, y) !== '=' ? 'platL' : m.at(x + 1, y) !== '=' ? 'platR' : 'platM');
      else if (c === '^' && x >= x0 && x < x0 + n) this.spikes.push([x, y]);
      if (c !== '#') { if (wall(x + 1, y) && open(x + 1, y - 1)) p('capL'); if (wall(x - 1, y) && open(x - 1, y - 1)) p('capR'); }
    }
  }
  draw(ctx, cam, w, t) {
    for (let i = Math.max(0, Math.floor(cam.x / CH)); i <= Math.floor((cam.x + w) / CH) && i < this.chunks.length; i++) ctx.drawImage(this.chunks[i], i * CH - cam.x, -cam.y);
    const f = this.metro ? 'live' + Math.floor(t * 12) % 3 : 'spike' + Math.floor(t * 12) % 2; for (const [x, y] of this.spikes) { const X = x * T - cam.x; if (X > -T && X < w) this.put(ctx, f, X, y * T - cam.y); }
  }
}
