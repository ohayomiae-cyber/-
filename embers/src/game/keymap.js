// 조작표이자 키 바꾸기 화면. 칸을 고르고 확인을 누르면 다음에 누르는 키나 마우스 단추가 그 자리에 들어간다.
import { input } from '../core/input.js';
import { ACTIONS, PADS, keys, label } from '../core/keys.js';
import { text, textWidth } from '../core/assets.js';
import { sfx } from '../core/audio.js';
import { panel } from './menu.js';

const W = 430, ROW = 16, COL = [22, 104, 204, 320], CW = 92, N = ACTIONS.length;
const NOTES = [['매달렸을 때', '케우스 키로 놓고, 위·아래로 줄 길이를 바꾼다'], ['적을 물었을 때', '케우스 키로 돌진하고, 위·아래로 용접한다'], ['발판에서', '아래를 누른 채 점프하면 내려간다']];
const named = a => ACTIONS.find(q => q[0] === a)[1];

export class Keymap {
  title = '조작 · 키 바꾸기'; i = 0; c = 0; wait = false; msg = ''; msgT = 0; t = 0; boxes = [];
  /** save: 바뀔 때마다 부른다 */
  constructor({ back, save }) { this.back = () => { this.stop(); back(); }; this.save = save; }
  say(s) { this.msg = s; this.msgT = 2.6; }
  listen() { this.wait = true; this.msg = ''; sfx('ui'); input.grab = code => this.take(code); }
  stop() { this.wait = false; input.grab = null; }
  take(code) {
    this.stop(); if (code === 'Escape') { sfx('ui'); return; } const a = ACTIONS[this.i][0], was = label(code), from = label(code) && code !== 'Enter' && code !== 'Backquote' ? keys.set(a, this.c, code) : undefined;
    if (from === undefined) { sfx('deny'); this.say('이 키는 쓸 수 없습니다.'); return; } if (from === false) { sfx('deny'); this.say(`${was} 키를 옮기면 그 동작에 남는 키가 없습니다.`); return; }
    sfx('latch'); if (from) this.say(`${was} 키를 쓰던 ‘${named(from)}’ 동작과 서로 바꾸었습니다.`); this.save();
  }
  reset() { sfx('ui'); keys.load(); this.save(); this.say('키 배치를 처음으로 되돌렸습니다.'); }
  go() { if (this.i < N) this.listen(); else if (this.i === N) this.reset(); else { sfx('ui'); this.back(); } }
  update(dt = 0) {
    this.t += dt; this.msgT -= dt; const P = input.pressed; if (this.wait) { if (input.tap || P.pause || input.device !== 'keyboard' && input.any) { this.stop(); input.tap = null; } return; }
    const d = (P.down ? 1 : 0) - (P.up ? 1 : 0), lr = (P.right ? 1 : 0) - (P.left ? 1 : 0), over = p => this.boxes.find(b => p.x >= b.x && p.x < b.x + b.w && p.y >= b.y && p.y < b.y + b.h);
    if (d) { this.i = (this.i + d + N + 2) % (N + 2); sfx('ui'); } if (lr) { if (this.i < N) this.c = 1 - this.c; else this.i = this.i === N ? N + 1 : N; sfx('ui'); } if (P.pause) { sfx('ui'); this.back(); return; }
    if (P.erase && this.i < N) { if (keys.clear(ACTIONS[this.i][0], this.c)) { sfx('ui'); this.save(); } else sfx('deny'); return; }
    if (input.tap) { const b = over(input.tap); input.tap = null; if (b) { this.i = b.i; if (b.c !== undefined) this.c = b.c; this.go(); } return; } if (input.aimMode === 'mouse') { const b = over(input.aim); if (b) { this.i = b.i; if (b.c !== undefined) this.c = b.c; } }
    if (P.confirm || P.jump || P.attack && input.aimMode !== 'mouse') this.go();
  }
  draw(ctx, w, h) {
    const H = 38 + 15 + N * ROW + 8 + NOTES.length * 13 + 25, X = Math.round((w - W) / 2), Y = Math.max(2, Math.round((h - H) / 2)), y0 = Y + 53, f = (c, x, y, a, b) => { ctx.fillStyle = c; ctx.fillRect(x, y, a, b); }; this.boxes = []; ctx.globalAlpha = .6; f('#05070b', 0, 0, w, h); ctx.globalAlpha = 1; panel(ctx, X, Y, W, H, .94);
    text(ctx, this.title, w / 2, Y + 9, { font: 'Galmuri11B', align: 'center', color: '#ffb84a', scale: 2 }); ['동작', '키 1', '키 2', '게임패드'].forEach((s, k) => text(ctx, s, X + COL[k] + (k === 1 || k === 2 ? CW / 2 : 0), Y + 38, { font: 'Galmuri9', color: '#8fa9a6', align: k === 1 || k === 2 ? 'center' : 'left' }));
    ACTIONS.forEach(([a, name], i) => {
      const y = y0 + i * ROW, on = i === this.i; text(ctx, name, X + COL[0], y, { font: 'Galmuri11B', color: on ? '#ffe9c2' : '#ffb84a' }); text(ctx, PADS[a], X + COL[3], y, { color: '#8fa9a6' });
      for (const c of [0, 1]) { const x = X + COL[1 + c], me = on && this.c === c, busy = me && this.wait, s = busy ? '새 키' : keys.codes[a][c] ? label(keys.codes[a][c]) : '-'; f(me ? '#f2622a' : '#233238', x, y - 1, CW, ROW - 2); f(busy ? '#3a1a10' : me ? '#3a2016' : '#111a1f', x + 1, y, CW - 2, ROW - 4); if (!busy || this.t % .6 < .4) text(ctx, s, x + CW / 2, y - 1, { font: textWidth(s, 'Galmuri11B') > CW - 6 ? 'Galmuri9' : 'Galmuri11B', color: busy ? '#ffb84a' : me ? '#ffe9c2' : '#c9d6d0', align: 'center', outline: '' }); this.boxes.push({ x, y: y - 1, w: CW, h: ROW, i, c }); }
    });
    const y1 = y0 + N * ROW + 7; if (this.wait || this.msgT > 0) { text(ctx, this.wait ? '새 키나 마우스 단추를 누르십시오.' : this.msg, w / 2, y1 + 6, { color: '#ffe19a', align: 'center' }); if (this.wait) text(ctx, 'Esc 키를 누르면 그만둡니다.', w / 2, y1 + 23, { font: 'Galmuri9', color: '#8fa9a6', align: 'center' }); }
    else NOTES.forEach(([k, s], i) => { text(ctx, k, X + COL[0], y1 + i * 13, { font: 'Galmuri9', color: '#8fa9a6' }); text(ctx, s, X + COL[1], y1 + i * 13, { font: 'Galmuri9', color: '#c9d6d0' }); });
    [['기본값으로', w / 2 - 80], ['뒤로', w / 2 + 80]].forEach(([s, x], k) => { const on = this.i === N + k, y = y1 + NOTES.length * 13 + 4; text(ctx, s, x, y, { font: 'Galmuri11B', color: on ? '#ffe9c2' : '#8fa9a6', align: 'center' }); if (on) { f('#f2622a', Math.round(x - textWidth(s, 'Galmuri11B') / 2) - 14, y + 4, 7, 7); f('#ffe19a', Math.round(x - textWidth(s, 'Galmuri11B') / 2) - 12, y + 6, 3, 3); } this.boxes.push({ x: x - 60, y: y - 4, w: 120, h: 20, i: N + k }); });
  }
}
