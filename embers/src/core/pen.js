// 세계 단위로 그리는 붓. 자리와 크기를 도트 격자에 맞춰 찍으므로 움직이는 것도 번지거나 굵기가 변하지 않는다.
import { U } from './view.js';
const R = v => Math.round(v * U), S = v => v > 0 ? Math.max(1, Math.round(v * U)) : 0;

export class Pen {
  U = U;
  constructor(g) { this.g = g; }
  set fillStyle(v) { this.g.fillStyle = v; } set globalAlpha(v) { this.g.globalAlpha = v; } get globalAlpha() { return this.g.globalAlpha; } set globalCompositeOperation(v) { this.g.globalCompositeOperation = v; }
  save() { this.g.save(); } restore() { this.g.restore(); } beginPath() { this.g.beginPath(); } clip() { this.g.clip(); } fill() { this.g.fill(); }
  translate(x, y) { this.g.translate(R(x), R(y)); }
  fillRect(x, y, w, h) { this.g.fillRect(R(x), R(y), S(w), S(h)); }
  rect(x, y, w, h) { this.g.rect(R(x), R(y), S(w), S(h)); }
  /** 도트 수로 크기를 적는 네모. 자리만 세계 단위 */
  dots(x, y, dx, dy, w, h) { this.g.fillRect(R(x) + dx, R(y) + dy, w, h); }
  drawImage(im, x, y) { this.g.drawImage(im, R(x), R(y)); }
}
