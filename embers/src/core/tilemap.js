// 타일 충돌과 광선 검사
import { TILE } from '../game/tuning.js';

const SOLID = new Set(['#', 'C', 'c', 'E', 'S', 'D']);     // 콘크리트 · 객차 지붕/바닥/끝벽 · 내려온 셔터 · 그림이 따로 있는 열차의 갑판

export class TileMap {
  /** ramps: 계단 [{x0, y0, x1, y1}] (px). 위에서만 밟힌다. */
  constructor(rows, ramps = []) { this.rows = rows.map(r => [...r]); this.ramps = ramps; this.h = rows.length; this.w = rows[0].length; this.pw = this.w * TILE; this.ph = this.h * TILE; }
  at(x, y) { if (x < 0 || x >= this.w) return '#'; if (y < 0 || y >= this.h) return '.'; return this.rows[y][x]; }
  set(x, y, c) { this.rows[y][x] = c; }
  rampY(x, y, up = 6) { let best = null; for (const r of this.ramps) if (x >= r.x0 && x <= r.x1) { const v = r.y0 + (r.y1 - r.y0) * (x - r.x0) / (r.x1 - r.x0); if (y <= v + up && (best === null || v < best)) best = v; } return best; }
  /** (x, y) 아래의 바닥 높이 */
  floor(x, y) { const r = this.rampY(x, y, 20); let j = Math.floor(y / TILE), i = Math.floor(x / TILE); while (j < this.h && !this.solid(i, j) && this.at(i, j) !== '=') j++; return r !== null ? Math.min(r, j * TILE) : j * TILE; }
  solid(x, y) { return SOLID.has(this.at(x, y)); }
  solidPx(x, y) { return this.solid(Math.floor(x / TILE), Math.floor(y / TILE)); }

  /** 사각형이 고체 타일과 겹치는가 */
  hits(x, y, w, h) {
    const x0 = Math.floor(x / TILE), x1 = Math.floor((x + w - .001) / TILE), y0 = Math.floor(y / TILE), y1 = Math.floor((y + h - .001) / TILE);
    for (let j = y0; j <= y1; j++) for (let i = x0; i <= x1; i++) if (this.solid(i, j)) return true;
    return false;
  }

  /** b = {x, y, w, h, vx, vy} (x, y 는 왼쪽 위). 부딪힌 방향을 돌려준다. */
  move(b, dx, dy, { drop = false } = {}) {
    const r = { left: false, right: false, up: false, down: false, oneway: false };
    if (dx) {
      b.x += dx; const top = Math.floor((b.y + b.h - .001) / TILE) * TILE - b.h;
      if (b.y - top < (b.onRamp ? 9 : 5) && this.hits(b.x, b.y, b.w, b.h) && !this.hits(b.x, top, b.w, b.h)) b.y = top;      // 계단 맨 윗단이나 발판 모서리에 발끝이 걸리면 올라선다
      if (this.hits(b.x, b.y, b.w, b.h)) {
        if (dx > 0) { b.x = Math.floor((b.x + b.w - .001) / TILE) * TILE - b.w; r.right = true; } else { b.x = (Math.floor(b.x / TILE) + 1) * TILE; r.left = true; }
      }
    }
    if (dy) {
      const foot = b.y + b.h; b.y += dy;
      if (this.hits(b.x, b.y, b.w, b.h)) {
        if (dy > 0) { b.y = Math.floor((b.y + b.h - .001) / TILE) * TILE - b.h; r.down = true; }
        else {
          // 모서리에 살짝 걸리면 옆으로 밀어 준다
          let ok = false;
          for (let n = 1; n <= 4 && !ok; n++) for (const s of [n, -n]) if (!this.hits(b.x + s, b.y, b.w, b.h)) { b.x += s; ok = true; break; }
          if (!ok) { b.y = (Math.floor(b.y / TILE) + 1) * TILE; r.up = true; }
        }
      } else if (dy > 0 && !drop) {   // 아래로만 막는 발판
        const j = Math.floor((b.y + b.h - .001) / TILE), top = j * TILE;
        if (foot <= top + .01) for (let i = Math.floor(b.x / TILE); i <= Math.floor((b.x + b.w - .001) / TILE); i++) if (this.at(i, j) === '=') { b.y = top - b.h; r.down = r.oneway = true; break; }
      }
    }
    if (dy >= 0 && !drop && !r.down && this.ramps.length) {
      const y = this.rampY(b.x + b.w / 2, b.y + b.h - dy); if (y !== null && b.y + b.h >= y - (b.onRamp ? 5 : 0)) { b.y = y - b.h; r.down = r.oneway = r.ramp = true; const top = Math.floor((b.y + b.h - .001) / TILE) * TILE - b.h; if (this.hits(b.x, b.y, b.w, b.h) && !this.hits(b.x, top, b.w, b.h)) b.y = top; }
    }
    if (dy) b.onRamp = !!r.ramp;
    return r;
  }

  /** 광선이 처음 닿는 고체 타일. {x, y, tile, nx, ny, d} 또는 null */
  ray(x, y, dx, dy, max) {
    let i = Math.floor(x / TILE), j = Math.floor(y / TILE); const sx = Math.sign(dx), sy = Math.sign(dy);
    let tx = dx ? ((sx > 0 ? i + 1 : i) * TILE - x) / dx : Infinity, ty = dy ? ((sy > 0 ? j + 1 : j) * TILE - y) / dy : Infinity;
    const ux = dx ? TILE / Math.abs(dx) : Infinity, uy = dy ? TILE / Math.abs(dy) : Infinity;
    for (let n = 0; n < 64; n++) {
      let d, nx = 0, ny = 0;
      if (tx < ty) { d = tx; tx += ux; i += sx; nx = -sx; } else { d = ty; ty += uy; j += sy; ny = -sy; }
      if (d > max) return null;
      if (i < 0 || i >= this.w) return null;
      if (this.solid(i, j)) return { x: x + dx * d, y: y + dy * d, tile: this.at(i, j), nx, ny, d };
    }
    return null;
  }
  clear(x0, y0, x1, y1) { const d = Math.hypot(x1 - x0, y1 - y0); return d < 1 || !this.ray(x0, y0, (x1 - x0) / d, (y1 - y0) / d, d - 1); }
}
