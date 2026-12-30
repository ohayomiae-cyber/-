import { input } from '../core/input.js';
import { text, textWidth } from '../core/assets.js';
import { sfx } from '../core/audio.js';

/** items: [{ label: 문자열 또는 () => 문자열, act }]
 *  설정 줄은 value: () => 문자열 과 set(-1 | 1) 을 더 가진다. 좌우 키나 양쪽 화살표로 바꾸고, 확인을 누르면 다음 값으로 간다. */
export class Menu {
  i = 0; boxes = [];
  constructor(items, { back = null, title = '', gap = 24, width = 0, note = null, notes = 0 } = {}) { this.note = note; this.notes = notes; this.items = items; this.back = back; this.title = title; this.gap = gap; this.width = width; }
  get height() { return this.items.length * this.gap; }
  update() {
    const n = this.items.length, d = (input.pressed.down ? 1 : 0) - (input.pressed.up ? 1 : 0), lr = (input.pressed.right ? 1 : 0) - (input.pressed.left ? 1 : 0);
    if (d) { this.i = (this.i + d + n) % n; sfx('ui'); }
    if (lr && this.items[this.i].set) { this.items[this.i].set(lr); sfx('ui'); return; }
    if (input.pressed.pause && this.back) { sfx('ui'); this.back(); return; }
    const over = p => this.boxes.findIndex(b => p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h);
    if (input.tap) { const p = input.tap, k = over(p); input.tap = null; if (k >= 0) { this.i = k; const b = this.boxes[k]; b.mid && p.x < b.mid ? this.change(-1) : this.go(); } return; }
    if (input.aimMode === 'mouse') { const k = over(input.aim); if (k >= 0) this.i = k; }
    if (input.pressed.confirm || input.pressed.jump || input.pressed.attack && input.aimMode !== 'mouse') this.go();
  }
  change(d) { sfx('ui'); this.items[this.i].set(d); }
  go() { const it = this.items[this.i]; if (it.act) { sfx('ui'); it.act(); } else this.change(1); }
  draw(ctx, x, y, t, align = 'left') {
    this.boxes = this.items.map((it, k) => {
      const s = typeof it.label === 'function' ? it.label() : it.label, on = k === this.i, w = this.width || textWidth(s, 'Galmuri11B'), Y = y + k * this.gap, X = align === 'center' ? Math.round(x - w / 2) : x, c = on ? '#ffe9c2' : '#8fa9a6';
      if (on) { const o = Math.round(Math.sin(t * 6)); ctx.fillStyle = '#04070c'; ctx.fillRect(X - 17 + o, Y + 3, 9, 9); ctx.fillStyle = '#f2622a'; ctx.fillRect(X - 16 + o, Y + 4, 7, 7); ctx.fillStyle = '#ffe19a'; ctx.fillRect(X - 14 + o, Y + 6, 3, 3); }
      text(ctx, s, X, Y, { font: 'Galmuri11B', color: c }); if (!it.value) return { x: X - 20, y: Y - 5, w: w + 40, h: this.gap };
      const mid = X + w - 44, v = it.value(); text(ctx, v, mid, Y, { font: 'Galmuri11B', color: on ? '#ffb84a' : '#c9d6d0', align: 'center' });
      for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { ctx.fillStyle = on ? '#f2622a' : '#4b6462'; ctx.fillRect(mid + s * (34 + i), Y + 3 + i, 1, 9 - i * 2); }
      return { x: X - 20, y: Y - 5, w: w + 40, h: this.gap, mid };
    });
  }
}

/** 메뉴 뒤에 까는 판 */
export function panel(ctx, x, y, w, h, alpha = .86) { ctx.globalAlpha = alpha; ctx.fillStyle = '#080c11'; ctx.fillRect(x, y, w, h); ctx.globalAlpha = 1; ctx.fillStyle = '#3a2a22'; for (const [a, b, c, d] of [[0, 0, w, 1], [0, h - 1, w, 1], [0, 0, 1, h], [w - 1, 0, 1, h]]) ctx.fillRect(x + a, y + b, c, d); ctx.fillStyle = '#b5562a'; for (const [a, b] of [[-1, -1], [w - 2, -1], [-1, h - 2], [w - 2, h - 2]]) ctx.fillRect(x + a, y + b, 3, 3); }
