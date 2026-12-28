import { input } from '../core/input.js';
import { text, textWidth } from '../core/assets.js';
import { sfx } from '../core/audio.js';

/** items: [{ label: 문자열 또는 () => 문자열, act }] */
export class Menu {
  i = 0; boxes = [];
  constructor(items) { this.items = items; }
  update() {
    const n = this.items.length, d = (input.pressed.down ? 1 : 0) - (input.pressed.up ? 1 : 0);
    if (d) { this.i = (this.i + d + n) % n; sfx('ui'); }
    const over = p => this.boxes.findIndex(b => p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h);
    if (input.tap) { const k = over(input.tap); input.tap = null; if (k >= 0) { this.i = k; this.go(); } return; }
    if (input.aimMode === 'mouse') { const k = over(input.aim); if (k >= 0) this.i = k; }
    if (input.pressed.confirm || input.pressed.jump || input.pressed.attack && input.aimMode !== 'mouse') this.go();
  }
  go() { sfx('ui'); this.items[this.i].act(); }
  draw(ctx, x, y, t, align = 'left') {
    this.boxes = this.items.map((it, k) => {
      const s = typeof it.label === 'function' ? it.label() : it.label, on = k === this.i, w = textWidth(s, 'Galmuri11B'), Y = y + k * 20, X = align === 'center' ? Math.round(x - w / 2) : x;
      if (on) { const o = Math.round(Math.sin(t * 6)); ctx.fillStyle = '#04070c'; ctx.fillRect(X - 14 + o, Y + 4, 7, 7); ctx.fillStyle = '#2fc9b4'; ctx.fillRect(X - 13 + o, Y + 5, 5, 5); ctx.fillStyle = '#eafff6'; ctx.fillRect(X - 12 + o, Y + 6, 3, 3); }
      text(ctx, s, X, Y, { font: 'Galmuri11B', color: on ? '#eafff6' : '#8fa9a6' }); return { x: X - 18, y: Y - 3, w: w + 36, h: 20 };
    });
  }
}
