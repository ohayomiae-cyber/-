// 대기실 오락기의 화면. 글자를 하나씩 골라 비밀 코드를 넣는다. 키보드의 글자 키로 바로 쳐도 되고, 방향키·패드·마우스·손가락으로 글자판을 짚어도 된다.
import { input } from '../core/input.js';
import { drawProp, text } from '../core/assets.js';
import { sfx } from '../core/audio.js';
import { fits, forge } from '../core/lock.js';

const MAX = 8, COLS = 10, CW = 28, CH = 21;                                  // 넣을 수 있는 글자 수, 글자판의 칸 수와 칸의 크기
const KEYS = [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'].map((c, i) => ({ c, x: i % COLS, y: i / COLS | 0, w: 1 })).concat({ c: '지움', x: 6, y: 2, w: 2, del: 1 }, { c: '확인', x: 8, y: 2, w: 2, ok: 1 });

export class Arcade {
  code = ''; i = 0; t = 0; bad = 9; good = -1; bar = 0; work = null; key = null; at = [0, 0]; z = 1;
  /** open(열쇠): 코드가 맞았을 때, back(): 오락기에서 물러날 때 */
  constructor({ open, back }) { this.open = open; this.back = () => { input.typed = null; back(); }; input.typed = []; }
  put(c) { if (this.work || this.good >= 0) return; if (this.code.length < MAX) { this.code += c; this.bad = 9; sfx('tick'); } else sfx('deny', .5); }
  del() { if (this.work || this.good >= 0) return; this.code = this.code.slice(0, -1); sfx('ui'); }
  submit() { if (this.work || this.good >= 0) return; if (!this.code) { sfx('deny'); return; } this.work = forge(this.code); this.key = null; this.bar = 0; this.wait = 0; sfx('servo'); }
  hit(k) { this.i = KEYS.indexOf(k); k.ok ? this.submit() : k.del ? this.del() : this.put(k.c); }
  inside(p) { const [x, y] = this.at, a = p.x / this.z, b = p.y / this.z; return a > x - 32 && a < x + 312 && b > y - 106 && b < y + 130; }
  over(p) { const x = p.x / this.z - this.at[0], y = p.y / this.z - this.at[1]; return KEYS.find(k => x >= k.x * CW && x < (k.x + k.w) * CW && y >= k.y * CH && y < (k.y + 1) * CH); }

  update(dt) {
    this.t += dt; this.bad += dt; if (input.pressed.pause) { sfx('ui'); this.back(); return; }
    if (this.good >= 0) { if ((this.good += dt) > 1.5) { input.typed = null; this.open(this.key); } return; }
    if (this.work) {                                                         // 확인은 조금씩 나누어 계산한다. 금방 끝나도 잠깐은 기다리게 한다
      this.wait += dt; const t0 = performance.now(); while (!this.key && performance.now() - t0 < 6) { const r = this.work.next(); if (r.done) this.key = r.value; else this.bar = r.value; }
      if (this.key && this.wait > 1.1) { this.work = null; if (fits(this.key)) { this.good = 0; sfx('chime'); sfx('blaze', .7); } else { this.bad = 0; this.code = ''; sfx('wrong'); } } input.typed.length = 0; input.tap = null; return;
    }
    for (const c of input.typed.splice(0)) c === '\n' ? this.submit() : c === '\b' ? this.del() : this.put(c); if (this.work) return;
    if (input.tap) { const p = input.tap, k = this.over(p); input.tap = null; if (k) this.hit(k); else if (!this.inside(p)) { sfx('ui'); this.back(); } return; } if (input.aimMode === 'mouse') { const k = this.over(input.aim); if (k) this.i = KEYS.indexOf(k); }
    const dx = (input.pressed.right ? 1 : 0) - (input.pressed.left ? 1 : 0), dy = (input.pressed.down ? 1 : 0) - (input.pressed.up ? 1 : 0);
    if (dx || dy) { const k = KEYS[this.i], y = (k.y + dy + 3) % 3, x = dx > 0 ? (k.x + k.w) % COLS : dx < 0 ? (k.x + COLS - 1) % COLS : k.x; this.i = KEYS.findIndex(q => q.y === y && x >= q.x && x < q.x + q.w); sfx('ui', .6); }
    if (input.pressed.dash) this.del(); if (input.pressed.confirm || input.pressed.jump || input.pressed.attack && input.aimMode !== 'mouse') this.hit(KEYS[this.i]);
  }

  /** 화면 가운데에 오락기를 크게 그린다. 세로로 든 휴대폰에서는 손가락으로 누를 수 있게 두 배로 그린다 */
  draw(ctx, w, h) {
    ctx.globalAlpha = .72; ctx.fillStyle = '#05070b'; ctx.fillRect(0, 0, w, h); ctx.globalAlpha = 1; const z = this.z = input.device === 'touch' && w >= 688 && h >= 472 ? 2 : 1; ctx.save(); ctx.scale(z, z); this.face(ctx, w / z, h / z); ctx.restore();
  }
  /** 유리 안은 (28, 44)에서 288 x 132 */
  face(ctx, w, h) {
    const X = Math.round((w - 344) / 2), Y = Math.round((h - 236) / 2), x = X + 28, y = Y + 44, f = (c, a, b, p, q) => { ctx.fillStyle = c; ctx.fillRect(a, b, p, q); }, mid = X + 172;
    drawProp(ctx, 'arcadeBig', X, Y); const say = (s, dy, color, font = 'Galmuri11') => text(ctx, s, mid, y + dy, { font, color, align: 'center', outline: '' });
    if (this.good >= 0) { f('#24100e', x, y, 288, 132); drawProp(ctx, 'flameBig' + Math.floor(this.t * 9) % 2, mid - 40, y + 10); say('치트 모드가 켜졌습니다', 110, '#ffd9a0', 'Galmuri11B'); return; }
    const shake = this.bad < .4 ? Math.round(Math.sin(this.bad * 60) * 3) : 0; say(this.work ? '코드를 확인하고 있습니다' : this.bad < 2.2 ? '맞지 않는 코드입니다' : '비밀 코드를 넣으십시오', 6, this.work ? '#a3f3ea' : this.bad < 2.2 ? '#ff8a6a' : '#ffe19a', 'Galmuri11B');
    for (let i = 0; i < MAX; i++) { const a = mid - MAX * 13 + i * 26 + 2 + shake, on = i === this.code.length && !this.work, c = this.code[i]; f(this.bad < 2.2 ? '#7c3420' : on ? '#ffb84a' : '#3a4a86', a, y + 46, 22, 2); if (c) text(ctx, c, a + 11, y + 26, { font: 'Galmuri11B', color: '#fff3b8', align: 'center', outline: '' }); else if (on && this.t % .8 < .45) f('#ffb84a', a + 10, y + 28, 2, 14); }
    this.at = [x + 4, y + 62];
    if (this.work) { const n = Math.min(this.bar, this.wait / 1.1); f('#1b2858', mid - 90, y + 84, 180, 10); for (let i = 0; i < 18; i++) if (i / 18 < n) f(i % 2 ? '#4b877c' : '#7dd0a0', mid - 88 + i * 10, y + 86, 8, 6); return; }
    KEYS.forEach((k, i) => { const a = this.at[0] + k.x * CW, b = this.at[1] + k.y * CH, on = i === this.i, W = k.w * CW - 3; f(on ? '#ffb84a' : '#1b2858', a, b, W, CH - 3); f(on ? '#ffe9a8' : '#2c3c78', a, b, W, 1); text(ctx, k.c, a + W / 2, b + 2, { font: k.w > 1 ? 'Galmuri11' : 'Galmuri11B', color: on ? '#3a1a10' : k.w > 1 ? '#a3f3ea' : '#d8e0ff', align: 'center', outline: '' }); });
    const foot = { keyboard: '글자 키로 바로 넣는다 · Esc 로 물러난다', pad: 'A 넣는다 · B 지운다 · Start 물러난다', touch: '글자를 눌러 넣는다 · 바깥을 누르면 물러난다' }[input.device]; this.z > 1 ? text(ctx, '바깥을 누르면 물러난다', X + 150, Y + 202, { font: 'Galmuri9', color: '#d0d8d4', align: 'center' }) : text(ctx, foot, w / 2, Y + 242, { font: 'Galmuri9', color: '#8fa9a6', align: 'center' });
  }
}
