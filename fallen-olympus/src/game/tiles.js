// 글자 지도를 보고 타일 그림을 골라 512px 조각 캔버스에 미리 그려 둔다.
import { img, atlas, makeCanvas } from '../core/assets.js';
import { TILE as T } from './tuning.js';

const CH = 512;
export class TileArt {
  constructor(map) {
    this.map = map; this.chunks = []; this.spikes = [];
    for (let x = 0; x < map.pw; x += CH) { const [c, g] = makeCanvas(CH, map.ph); this.chunks.push(c); this.paint(g, x / T, CH / T); }
  }
  put(g, name, x, y) { const i = atlas.tiles[name]; g.drawImage(img.tiles, i % 8 * T, (i >> 3) * T, T, T, x, y, T, T); }
  paint(g, x0, n) {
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
      } else if (c === 'H') p('girder'); else if (c === 'G') p('gold');
      else if (c === '=') p(m.at(x - 1, y) !== '=' ? 'platL' : m.at(x + 1, y) !== '=' ? 'platR' : 'platM');
      else if (c === '^' && x >= x0 && x < x0 + n) this.spikes.push([x, y]);
      if (c !== '#') { if (wall(x + 1, y) && open(x + 1, y - 1)) p('capL'); if (wall(x - 1, y) && open(x - 1, y - 1)) p('capR'); }
    }
  }
  draw(ctx, cam, w, t) {
    for (let i = Math.max(0, Math.floor(cam.x / CH)); i <= Math.floor((cam.x + w) / CH) && i < this.chunks.length; i++) ctx.drawImage(this.chunks[i], i * CH - cam.x, -cam.y);
    const f = 'spike' + Math.floor(t * 12) % 2; for (const [x, y] of this.spikes) { const X = x * T - cam.x; if (X > -T && X < w) this.put(ctx, f, X, y * T - cam.y); }
  }
}
