// 글자 지도를 보고 타일 그림을 골라 512px 조각 캔버스에 미리 그려 둔다.
import { img, atlas, makeCanvas } from '../core/assets.js';
import { Pen } from '../core/pen.js';
import { U } from '../core/view.js';
import { TILE as T } from './tuning.js';

/** 칸마다 고른 난수: 무늬가 줄지어 반복되지 않게 섞는다 */
const pick = (x, y, k) => { let h = Math.imul(x + 101, 374761393) ^ Math.imul(y + 57, 668265263); h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) % k; };
const CH = 512, D = T * U;            // D: 타일 한 칸의 도트 수(24)
export class TileArt {
  /** o: { theme: 'city' | 'metro', tact: [[x0, x1]] 점자블록 구간, band: 색띠가 지나는 줄 } */
  constructor(map, o = {}) {
    this.map = map; this.o = o; this.metro = o.theme !== 'city'; this.paint = o.theme === 'freight' ? this.freightPaint : o.theme === 'canal' ? this.canalPaint : o.theme === 'dawn' ? this.dawnPaint : this.metro ? this.metroPaint : this.cityPaint; this.chunks = []; this.spikes = [];
    for (let x = 0; x < map.pw; x += CH) { const [c, g] = makeCanvas(CH * U, map.ph * U); this.chunks.push(c); this.paint(new Pen(g), x / T, CH / T); }
  }
  put(g, name, x, y) { const i = atlas.tiles[name]; g.g.drawImage(img.tiles, i % 8 * D, (i >> 3) * D, D, D, Math.round(x * U), Math.round(y * U), D, D); }
  metroPaint(g, x0, n) {
    const m = this.map, o = this.o, conc = c => c === '#', wall = (x, y) => y >= m.h || conc(m.at(x, y)), rnd = pick;
    for (let y = 0; y < m.h; y++) for (let x = Math.max(0, x0); x < Math.min(m.w, x0 + n); x++) {
      const c = m.at(x, y), X = (x - x0) * T, Y = y * T, p = k => this.put(g, k, X, Y); if (c === '.') continue; if (o.skin && (c === ':' || c === '#')) { this.ward(g, c, x, y, p, wall, rnd, X, Y); continue; }
      if (c === ':') { p(y === o.band ? 'wb' + rnd(x, y, 2) : y > o.band + 1 ? 'wl' + rnd(x, y, 2) : 'wt' + rnd(x, y, 4)); if (m.at(x, y - 1) !== ':') { g.fillStyle = 'rgba(6,11,13,.55)'; g.fillRect(X, Y, T, 5); g.fillStyle = 'rgba(6,11,13,.3)'; g.fillRect(X, Y + 5, T, 6); } }
      else if (c === 'v') p('conc' + rnd(x, y, 2));
      else if (c === 'p') p('pl' + (rnd(x, y, 7) < 4 ? 0 : rnd(x, y, 4))); else if (c === 'q') p('pdt'); else if (c === 'Q') p('pd' + (rnd(x, y, 6) ? 0 : 1)); else if (c === 'h') p('hs' + (rnd(x, y, 5) < 3 ? y & 1 : rnd(x, y, 4)));
      else if (c === 'k') { p('carb' + rnd(x, y, 2)); if (rnd(x, y, 5) === 0 && !(rnd(x, y, 2))) { g.fillStyle = '#2f3732'; g.fillRect(X + 3, Y + 9, 9, 1); } }
      else if (c === 'K') { p('carw'); g.fillStyle = '#5c6a5e'; if (m.at(x - 1, y) !== 'K') g.fillRect(X, Y, 2, T); if (m.at(x + 1, y) !== 'K') g.fillRect(X + 14, Y, 2, T); if (m.at(x, y - 1) !== 'K') g.fillRect(X, Y, T, 2); if (m.at(x, y + 1) !== 'K') { g.fillStyle = '#7d8c78'; g.fillRect(X, Y + 13, T, 3); } }
      else if (c === 'C') p('carroof'); else if (c === 'c') p('carfloor'); else if (c === 'E') p('carend');
      else if (c === '=') p(m.at(x - 1, y) !== '=' ? 'mplatL' : m.at(x + 1, y) !== '=' ? 'mplatR' : 'mplatM');
      else if (c === '^') this.spikes.push([x, y]);
      else if (c === '~') { g.fillStyle = '#12211f'; g.fillRect(X, Y, T, T); g.fillStyle = '#1a302f'; g.fillRect(X, Y + 5, T, T - 5); g.fillStyle = '#3d615c'; g.fillRect(X, Y + 5, T, 1); if (rnd(x, y, 3)) { g.fillStyle = '#29474a'; g.fillRect(X + rnd(x, y, 7), Y + 9, 6, 1); } }                  // 전류가 끊긴 물
      else if (c === '#') {
        let d = 4; for (let r = 1; r < 4 && d === 4; r++) for (let j = -r; j <= r && d === 4; j++) for (let i = -r; i <= r; i++) if (Math.max(Math.abs(i), Math.abs(j)) === r && !wall(x + i, y + j) && x + i >= 0 && x + i < m.w) { d = r; break; }
        if (d >= 4) { g.fillStyle = '#090d10'; g.fillRect(X, Y, T, T); } else p(d === 3 ? 'mdeep' + rnd(x, y, 3) : 'mfill' + rnd(x, y, 5));
        if (!wall(x, y - 1) && y > 0) p(o.rail?.some(([a, b]) => x >= a && x < b) ? 'mrail' + rnd(x, y, 4) : (o.tact?.some(([a, b]) => x >= a && x < b) ? 'mtact' : 'mtop') + rnd(x, y, 4));
        if (!wall(x - 1, y) && x > 0) p('mL'); if (!wall(x + 1, y) && x < m.w - 1) p('mR'); if (!wall(x, y + 1)) p('mB');
      }
    }
    for (const r of m.ramps) this.stairs(g, r, x0 * T);
  }
  /** 5스테이지: 젖은 돌과 쇠격자. ':' 뒷벽, 'C' 철길의 들보(위에 매달릴 수 있다) */
  /** 6스테이지. '#' 콘크리트(def.rails 구간은 선로), 'C' 컨테이너(가로 일곱 칸, 세로 세 칸이 하나), '=' 작업 발판, ':' 사무소의 안벽. o.hues: 컨테이너의 색 [[x0, x1, 색]] */
  freightPaint(g, x0, n) {
    const m = this.map, o = this.o, box = (x, y) => m.at(x, y) === 'C' && x >= 0 && x < m.w, wall = (x, y) => y >= m.h || x < 0 || x >= m.w || '#C'.includes(m.at(x, y)), con = (x, y) => y >= m.h || x < 0 || x >= m.w || m.at(x, y) === '#', rnd = pick, on = (x, y) => (o.rails || []).concat(o.tracks || []).some(([a, b, r]) => r === y && x >= Math.floor(a) && x < Math.ceil(b));
    for (let y = 0; y < m.h; y++) for (let x = Math.max(0, x0); x < Math.min(m.w, x0 + n); x++) {
      const c = m.at(x, y), X = (x - x0) * T, Y = y * T, p = k => this.put(g, k, X, Y); if (c === '.') continue;
      if (c === ':' || c === '=' && m.at(x, y - 1) === ':') { p('yw' + (y === o.band ? 3 : y > o.band ? (wall(x, y + 1) ? 5 : 4) : rnd(x, y, 17) ? 0 : 1 + rnd(x, y + 5, 2))); if (wall(x, y - 1)) { g.fillStyle = 'rgba(5,8,16,.5)'; g.fillRect(X, Y, T, 5); g.fillStyle = 'rgba(5,8,16,.25)'; g.fillRect(X, Y + 5, T, 6); } if (c === ':') continue; }
      if (c === '=') { if (!o.bare?.some(([a, b, r]) => r === y && x >= a && x < b)) p('yg' + (m.at(x - 1, y) !== '=' ? 'L' : m.at(x + 1, y) !== '=' ? 'R' : 'M')); continue; }
      if (c === 'C') { let l = 0, d = 0; while (box(x - l - 1, y)) l++; while (box(x, y + d + 1)) d++; const e = !box(x + 1, y), q = l % 7, r = d % 3, bx = x - q, by = Math.floor(d / 3), col = (o.hues || []).find(([a, b]) => x >= a && x < b)?.[2] || 'rbgow'[rnd(bx, y + d - by * 3 + by * 7, 5)]; p('yb' + col + (q === 0 ? 'L' : q === 6 || e ? 'R' : 'M') + (r === 0 ? 'b' : r === 2 || !box(x, y - 1) ? 't' : 'c')); continue; }
      if (c !== '#') continue; const up = !con(x, y - 1) && y > 0, d = [1, 2].find(r => !con(x - r, y) || !con(x + r, y) || !con(x, y - r) || !con(x, y + r)); if (up) p(o.skin === 'office' ? 'yd' + (x & 1) : on(x, y) ? 'yr' + (rnd(x, y, 9) ? 0 : 1) : 'yt' + rnd(x, y, 4)); else if (d) p('yf' + rnd(x, y, 4)); else { g.fillStyle = '#0b0e17'; g.fillRect(X, Y, T, T); if (!rnd(x, y, 5)) { g.fillStyle = '#141925'; g.fillRect(X + 3, Y + 7, 9, 1); } }
      if (!con(x - 1, y)) p('yL'); if (!con(x + 1, y)) p('yR'); if (!con(x, y + 1)) p('yB'); if (up && box(x, y - 1)) { g.fillStyle = 'rgba(5,8,16,.45)'; g.fillRect(X, Y, T, 3); }
    }
    for (const r of m.ramps) this.stairs(g, r, x0 * T);
  }
  canalPaint(g, x0, n) {
    const m = this.map, o = this.o, wall = (x, y) => y >= m.h || x < 0 || x >= m.w || '#C'.includes(m.at(x, y)), rnd = pick;
    for (let y = 0; y < m.h; y++) for (let x = Math.max(0, x0); x < Math.min(m.w, x0 + n); x++) {
      const c = m.at(x, y), X = (x - x0) * T, Y = y * T, p = k => this.put(g, k, X, Y); if (c === '.') continue; if (c === ':' || c === '=' && m.at(x, y - 1) === ':') { p('nw' + (y === o.band ? 3 : rnd(x, y, 13) ? 0 : 1 + rnd(x, y + 5, 2))); if (wall(x, y - 1)) { g.fillStyle = 'rgba(5,8,16,.5)'; g.fillRect(X, Y, T, 5); g.fillStyle = 'rgba(5,8,16,.25)'; g.fillRect(X, Y + 5, T, 6); } if (c === ':') continue; }
      if (c === '=') { if (!o.bare?.some(([a, b, r]) => r === y && x >= a && x < b)) p('ng' + (m.at(x - 1, y) !== '=' ? 'L' : m.at(x + 1, y) !== '=' ? 'R' : 'M')); continue; } if (c === 'C') { p(m.at(x, y + 1) === 'C' ? 'nf0' : 'nb' + (x % 5 ? 0 : 1)); continue; }
      if (c !== '#') continue; const top = !wall(x, y - 1) && y > 0, d = [1, 2].find(r => !wall(x - r, y) || !wall(x + r, y) || !wall(x, y - r) || !wall(x, y + r)); if (top) p('nt' + rnd(x, y, 4)); else if (d) p('nf' + (rnd(x, y, 6) ? 0 : 1 + rnd(x, y + 9, 2))); else { g.fillStyle = '#0a0e18'; g.fillRect(X, Y, T, T); if (!rnd(x, y, 5)) { g.fillStyle = '#131a29'; g.fillRect(X + 3, Y + 7, 9, 1); } }
      if (!wall(x - 1, y)) p('nL'); if (!wall(x + 1, y)) p('nR'); if (!wall(x, y + 1)) p('nB');
    }
    for (const r of m.ramps) this.stairs(g, r, x0 * T);
  }
  /** 3스테이지. o.skin: 'street' 상가 | 'plaza' 광장 | 'stage' 무대 | 'dock' 하역장. 4스테이지: 'farm' 지하 밀밭 | 'sift' 선별동 | 'vault' 종자 보관고. o.bare: 그림(차양, 짐차 …)이 대신하는 발판 [[x0, x1, 줄]] */
  dawnPaint(g, x0, n) {
    const m = this.map, o = this.o, F = o.floor, wall = (x, y) => y >= m.h || x < 0 || x >= m.w || '#'.includes(m.at(x, y)), [T0, T1, T2] = { street: ['dt', 'dc', 'df'], plaza: ['pt', 'pc', 'df'], stage: ['st', 'sc', 'sf'], dock: ['kt', 'kf', 'kf'], farm: ['gt', 'gc', 'gf'], sift: ['ht', 'hc', 'hf'], vault: ['vt', 'hc', 'hf'] }[o.skin], barn = ['farm', 'sift', 'vault'].includes(o.skin), rim = barn ? 'gk' : 'dk', rnd = pick;
    for (let y = 0; y < m.h; y++) for (let x = Math.max(0, x0); x < Math.min(m.w, x0 + n); x++) {
      const c = m.at(x, y), X = (x - x0) * T, Y = y * T, p = k => this.put(g, k, X, Y); if (c === '.') continue;
      if (c === ':' || c === '=' && (o.skin === 'dock' || barn && m.at(x, y - 1) === ':')) { p(o.skin === 'vault' ? 'vw' + (y === o.band ? 3 : rnd(x, y, 9) ? 0 : 1 + rnd(x, y + 5, 2)) : barn ? 'gw' + (x % 9 === 4 ? 4 : y === o.band ? 3 : rnd(x, y, 9) ? 0 : 1 + rnd(x, y + 5, 2)) : x % 9 === 4 ? 'kb' : 'kw' + (y === o.band ? 1 : rnd(x, y, 31) ? 0 : 2)); if (wall(x, y - 1)) { g.fillStyle = 'rgba(10,7,20,.45)'; g.fillRect(X, Y, T, 5); g.fillStyle = 'rgba(10,7,20,.22)'; g.fillRect(X, Y + 5, T, 6); } if (c === ':') continue; }
      if (c === 'r') { p(y === o.dado ? 'rr' : y > o.dado ? 'rd' + (wall(x, y + 1) ? 1 : 0) : 'rw' + (rnd(x, y, 11) ? 0 : 1)); if (wall(x, y - 1)) { g.fillStyle = 'rgba(10,7,20,.4)'; g.fillRect(X, Y, T, 6); } continue; }                    // 분장실 복도의 벽지. o.dado: 허리띠가 지나는 줄
      if (c === '=') { if (!o.bare?.some(([a, b, r]) => r === y && x >= a && x < b)) p((barn ? 'gd' : 'bd') + (m.at(x - 1, y) !== '=' ? 'L' : m.at(x + 1, y) !== '=' ? 'R' : 'M')); continue; }
      if (c === 'C') { p('tr' + ((x & 1) + (m.at(x, y - 1) === 'C' ? 2 : 0))); continue; }                                        // 무대 지붕의 뼈대
      if (c !== '#') continue; const top = !wall(x, y - 1) && y > 0, second = !top && !wall(x, y - 2) && y > 1;
      if (o.skin === 'stage' && y < F) p('sw' + (y % 6 === 2 ? 1 : 0)); else if (top) p(T0 + rnd(x, y, 4)); else if (o.skin === 'dock') p('kf' + (rnd(x, y, 7) ? 0 : 1 + rnd(x, y + 9, 2))); else if (second) p(T1 + (o.skin === 'street' ? [0, 1, 2, 0, 0, 0][x % 6] : x & 1)); else p(T2);
      if (!wall(x - 1, y)) p(rim + 'L'); if (!wall(x + 1, y)) p(rim + 'R'); if (!wall(x, y + 1)) p(rim + 'B');
    }
    for (const r of m.ramps) this.stairs(g, r, x0 * T);
  }
  /** 병원의 벽과 바닥. o.skin: 'x' 밝은 병동, 'y' 불 꺼진 집중치료실 */
  ward(g, c, x, y, p, wall, rnd, X, Y) {
    const m = this.map, o = this.o, s = o.skin; if (c === ':') { p(s + (y === o.band ? 'b' + (x % 3 ? 0 : 1) : wall(x, y + 1) ? 's' : y > o.band ? 'l' + (rnd(x, y, 6) ? 0 : 1) : 'w' + (x % 4 ? rnd(x, y, 23) ? 0 : 2 : 1))); if (wall(x, y - 1)) { g.fillStyle = 'rgba(6,11,13,.45)'; g.fillRect(X, Y, T, 4); g.fillStyle = 'rgba(6,11,13,.22)'; g.fillRect(X, Y + 4, T, 5); } return; }
    p('xf' + (rnd(x, y, 5) ? 0 : 1)); if (!wall(x, y - 1) && y > 0) p('xt' + (rnd(x, y, 3) ? x & 1 : 2 + (x & 1))); else if (!wall(x, y + 1)) p('xc'); if (!wall(x - 1, y) && x > 0) p('xL'); if (!wall(x + 1, y) && x < m.w - 1) p('xR');
  }
  /** 계단 옆모습. 도트 단위로 그린다 */
  stairs(pen, r, ox) {
    const g = pen.g, X0 = (r.x0 - ox) * U, W = (r.x1 - r.x0) * U, base = Math.max(r.y0, r.y1) * U, H = Math.abs(r.y1 - r.y0) * U, up = r.y1 < r.y0, n = Math.round(W / 12), f = (c, x, y, w, h) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), w, h); }, rail = i => base - (up ? i : W - i) * H / W;
    for (let i = 0; i < n; i++) {
      const a = Math.round(X0 + i * W / n), b = Math.round(X0 + (i + 1) * W / n), w = b - a, y = Math.round(base - H * (up ? i + 1 : n - i) / n), nose = up ? a : b - 4, side = up ? b - 2 : a;
      f('#1f2e2f', a, y, w, base - y + 1); f('#273839', a, y + 6, w, 5); f('#9aa898', a, y, w, 2); f('#5d6c66', a, y + 2, w, 3); f('#c99e38', nose, y, 4, 2); f('#141d1f', a, y + 5, w, 1); f('#141d1f', side, y + 5, 2, Math.max(0, base - y - 5));
      if (i % 4 === 1) { f('#0a1013', a + 4, y - 50, 5, 50); f('#414e5a', a + 5, y - 50, 3, 50); f('#657682', a + 5, y - 50, 1, 50); }
    }
    for (let i = 0; i < W; i++) { const y = rail(i); f('#0a1013', X0 + i, y - 57, 1, 6); f('#b3c1c4', X0 + i, y - 56, 1, 1); f('#7f9096', X0 + i, y - 55, 1, 2); f('#3c4853', X0 + i, y - 53, 1, 1); f('#0a1013', X0 + i, y - 32, 1, 3); f('#4d5b67', X0 + i, y - 31, 1, 1); }
  }
  cityPaint(g, x0, n) {
    const m = this.map, wall = (x, y) => y >= m.h || m.at(x, y) === '#', isBack = (x, y) => ':wdp'.includes(m.at(x, y));
    const open = (x, y) => !wall(x, y), rnd = pick;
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
    for (let i = Math.max(0, Math.floor(cam.x / CH)); i <= Math.floor((cam.x + w) / CH) && i < this.chunks.length; i++) if (this.chunks[i]) ctx.drawImage(this.chunks[i], i * CH - cam.x, -cam.y);
    const f = 'live' + Math.floor(t * 12) % 3; for (const [x, y] of this.spikes) { const X = x * T - cam.x; if (X > -T && X < w) this.put(ctx, f, X, y * T - cam.y); }
  }
}
