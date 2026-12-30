// 특수 모루: 모루 위에 똬리를 튼 케우스. 몸에 자리가 열둘이고, 12신에게서 얻은 강화를 여기에 더하거나 뗀다. 얻지 못한 자리는 뚜껑이 닫혀 있다. 규칙은 boons.js
import { input } from '../core/input.js';
import { keys } from '../core/keys.js';
import { drawProp, glow, text, textWidth } from '../core/assets.js';
import { sfx } from '../core/audio.js';
import { BOONS, ORDER, SEATS, added, fresh, toggle, won } from './boons.js';
import { shine } from './thread.js';

// 판(520 x 226)이 놓이는 자리, 똬리의 가운데와 반지름, 첫 자리와 끝 자리의 각도, 머리의 각도. tools/art/boons.py 와 같다
const SHEET = [10, 26], C = [118, 117], R = 80, A0 = 41, A1 = 319, HEAD = 12, TX = 250, TW = 256;
const on = (a, r = R) => [C[0] + Math.sin(a * Math.PI / 180) * r, C[1] - Math.cos(a * Math.PI / 180) * r], angle = i => A0 + (A1 - A0) / (SEATS - 1) * i, clamp = v => Math.max(0, Math.min(1, v));
const RUN = .6, FLARE = .5;                                                   // 불꽃이 자리에서 머리까지 달리는 시간, 머리가 빛나는 시간

export class Coil {
  keys = [...Array.from({ length: SEATS }, (_, i) => 's' + i), 'do']; hot = null; sel = 0;          // sel: 보고 있는 자리
  constructor(m) { this.m = m; }
  get back() { return this.mine ? 330 : 270; }
  /** 보고 있는 자리의 강화. 얻지 못했으면 없다 */
  get mine() { const k = ORDER[this.sel]; return k && won(this.m.env, k) ? k : null; }
  get first() { const k = fresh(this.m.env)[0]; if (k) this.sel = ORDER.indexOf(k); return 's' + this.sel; }
  /** 얻고 나서 아직 더하지 않은 강화가 있는가 */
  get news() { return fresh(this.m.env).length > 0; }
  spot(k) { if (k === 'do') return this.mine ? [210, 279, 46, 10] : [-999, -999, 0, 0]; const [x, y] = on(angle(+k.slice(1))); return [SHEET[0] + x, SHEET[1] + y, 15, 15]; }
  twice(k) { return k !== 'do'; }
  /** 고른 것이 자리면 그 자리를 본다 */
  look() { if (/^s\d/.test(this.m.k)) this.sel = +this.m.k.slice(1); else if (this.m.k === 'do' && !this.mine) this.m.k = 's' + this.sel; }
  update(dt) { this.look();  if (this.hot && (this.hot.t += dt) > RUN + FLARE) this.hot = null; if (this.hot && !this.hot.rang && this.hot.t > RUN) { this.hot.rang = 1; sfx(this.hot.k === 'sun' ? 'harp' : 'scythe', .7); sfx('clink'); this.m.jolt = .14; const [x, y] = on(HEAD - 10); this.m.spark(SHEET[0] + x, SHEET[1] + y, ['#fffbe0', '#ffd66b', '#d9992b', '#ff9a3c'], 20); } }
  go(k) {
    const m = this.m, i = k === 'do' ? this.sel : +k.slice(1), b = ORDER[i], e = m.env; if (!b || !won(e, b)) { sfx('deny'); m.say('아직 더할 강화가 없습니다.'); return; }
    toggle(e, b); m.change(); m.jolt = .16; if (!added(e, b)) { this.hot = null; sfx('clamp'); sfx('slack', .7); m.say(`〈${BOONS[b].name}〉을 케우스에서 뗐다.`.replace('기〉을', '기〉를')); return; }
    const [x, y] = this.spot('s' + i); this.hot = { k: b, i, t: 0 }; sfx('clink'); sfx('weld'); sfx('thump', .6); m.spark(x, y); m.say(`〈${BOONS[b].name}〉을 케우스에 더했다.`.replace('기〉을', '기〉를'));
  }

  draw(ctx, f, X, Y) {
    this.look();
    const m = this.m, e = m.env, sx = X + SHEET[0], sy = Y + SHEET[1], n = ORDER.filter(k => added(e, k)).length, h = this.hot, put = (k, x, y) => drawProp(ctx, k, Math.round(sx + x), Math.round(sy + y)); text(ctx, '더한 강화', X + 14, Y + 7, { color: '#c9d6d0' }); text(ctx, `${n} / ${SEATS}`, X + 72, Y + 7, { font: 'Galmuri11B', color: n ? '#ffe19a' : '#8fa9a6' });
    put('coil', 0, 0); shine(ctx, () => glow(ctx, sx + C[0], sy + C[1], 74, '#c8541e', .2 + Math.sin(m.t * 2.2) * .05));
    for (const k of ORDER) if (added(e, k)) { ctx.globalAlpha = h?.k === k ? clamp((h.t - RUN * .7) / .2) : 1; put('kw_' + k, 0, 0); ctx.globalAlpha = 1; }
    const sel = m.k === 'tab' ? -1 : this.sel, b = ORDER[sel], has = b && won(e, b); for (let i = 0; i < SEATS; i++) {
      const [x, y] = on(angle(i)).map(Math.round), k = ORDER[i], own = k && won(e, k), full = k && added(e, k); put('slot' + (full ? 2 : own ? 1 : 0), x - 14, y - 14); if (own) { ctx.globalAlpha = full ? 1 : .42 + Math.sin(m.t * 4) * .14; const [w, q] = [20, 20]; put('bo_' + k, x - w / 2, y - q / 2); ctx.globalAlpha = 1; } if (h?.i === i && h.t < .12) f('#fff3c4', sx + x - 11, sy + y - 11, 22, 22); if (own && !full) shine(ctx, () => glow(ctx, sx + x, sy + y, 24, '#ff9a3c', .3 + Math.sin(m.t * 4) * .15));
      if (i === sel) put('slotPick', x - 18, y - 18 - (Math.sin(m.t * 6) > 0 ? 1 : 0));
    }
    if (h) { const u = clamp(h.t / RUN), a0 = angle(h.i), a = a0 + (HEAD - a0) * u; shine(ctx, () => { for (let i = 0; i < 7; i++) { const q = a + i * 5; if (q <= a0 && u < 1) { const [x, y] = on(q); glow(ctx, sx + x, sy + y, 20 - i, '#ffb84a', .9 - i * .12); } } const v = clamp((h.t - RUN) / FLARE); if (u >= 1) { const [x, y] = on(HEAD - 10); glow(ctx, sx + x, sy + y, 60, '#ffd66b', (1 - v) * .9); } }); }          // 자리에서 튄 불꽃이 몸을 타고 머리까지 달린다
    if (sel >= 0) { ctx.globalAlpha = !has || added(e, b) ? 1 : .55; put(has ? 'BO_' + b : 'BO_none', C[0] - 32, C[1] - 32); ctx.globalAlpha = 1; } this.tell(ctx, f, sx + TX, sy, sel, has ? BOONS[b] : null, b);
    const s = m.msgT > 0 ? m.msg : has && m.k === 's' + sel && input.device === 'touch' ? '한 번 더 누르면 ' + (added(e, b) ? '뗀다' : '더한다') : ''; if (s) text(ctx, s, X + 270, Y + 255, { align: 'center', color: m.msgT > 0 ? '#ffe19a' : '#8fa9a6' });
    if (this.mine) word(ctx, f, added(e, b) ? '케우스에서 떼기' : '케우스에 더하기', X + 210, Y + 279, m.k === 'do', added(e, b) ? '#8fa9a6' : '#7fe8d6');
  }
  /** 고른 자리의 설명 */
  tell(ctx, f, x, y, sel, q, k) {
    const line = (s, X, Y, o = {}) => text(ctx, s, X, Y, { color: '#c9d6d0', ...o }), para = (s, Y, o) => { wrap(s, TW).forEach((l, i) => line(l, x, Y + i * 17, o)); };
    if (sel < 0) { line('특수 모루', x, y + 14, { font: 'Galmuri11B', color: '#ffe9c2', scale: 2 }); para('올림포스 12신에게서 얻은 강화를 케우스에 더하는 곳입니다. 언제든 다시 뗄 수 있습니다.', y + 74); return; }
    if (!q) { line('빈 자리', x, y + 14, { font: 'Galmuri11B', color: '#8fa9a6', scale: 2 }); line('아직 얻지 못했습니다', x, y + 43, { color: '#5a6c78' }); para('올림포스 12신을 쓰러뜨리면 이 자리에 새 강화를 더할 수 있습니다.', y + 74, { color: '#8fa9a6' }); return; }
    const full = added(this.m.env, k); line(q.name, x, y + 14, { font: 'Galmuri11B', color: full ? '#ffd66b' : '#ffe9c2', scale: 2 }); line(q.god, x, y + 43, { color: '#8fa9a6' }); line(full ? '더했습니다' : '더하지 않았습니다', x + TW, y + 43, { align: 'right', color: full ? '#ffb84a' : '#ff8a6a' });
    para(q.does, y + 74); line(`${q.from}스테이지부터 쓸 수 있습니다`, x, y + 132, { font: 'Galmuri9', color: '#7fe8d6' }); line('쓰는 법', x, y + 160, { font: 'Galmuri9', color: '#8fa9a6' }); let X = x; q.use[input.device].forEach((s, i) => { if (!i) { line(s, X, y + 177); X += textWidth(s, 'Galmuri11') + 7; } else X += cap(ctx, keys.fill(s), X, y + 175, 1) + 5; }); line(q.craft, x, y + 201, { font: 'Galmuri9', color: '#8fa9a6' });
  }
}
/** 글로 된 단추. 고르면 앞에 불씨가 붙는다 */
export function word(ctx, f, s, x, y, on, color = '#8fa9a6') { const w = textWidth(s, 'Galmuri11B'); text(ctx, s, x, y - 7, { font: 'Galmuri11B', color: on ? '#ffe9c2' : color, align: 'center' }); if (on) { f('#f2622a', Math.round(x - w / 2) - 14, y - 3, 7, 7); f('#ffe19a', Math.round(x - w / 2) - 12, y - 1, 3, 3); } }
/** 자판 모양의 단추 이름. side 가 없으면 x 가 오른쪽 끝이다. 너비를 돌려준다 */
export function cap(ctx, s, x, y, side = 0) { const w = textWidth(s, 'Galmuri11B') + 10, X = side ? x : x - w, f = (c, a, b, p, q) => { ctx.fillStyle = c; ctx.fillRect(a, b, p, q); }; f('#04070c', X - 1, y - 1, w + 2, 20); f('#e4e7df', X, y, w, 15); f('#8a94a3', X, y + 15, w, 3); text(ctx, s, X + 5, y + 1, { font: 'Galmuri11B', color: '#17222c', outline: '' }); return w; }
function wrap(s, w) { const out = []; let line = ''; for (const q of s.split(' ')) { const n = line ? line + ' ' + q : q; if (line && textWidth(n, 'Galmuri11') > w) { out.push(line); line = q; } else line = n; } out.push(line); return out; }
