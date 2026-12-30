// 대기실의 모루. 작업 도면 위의 칸을 골라 부품을 하나씩 찍는다. 앞 칸을 찍으면 용접 자국이 이어지며 다음 칸이 열리고, 찍은 것은 언제든 모두 떼어 다시 찍을 수 있다.
import { input } from '../core/input.js';
import { drawProp, text, textWidth } from '../core/assets.js';
import { sfx } from '../core/audio.js';
import { panel } from './menu.js';
import { NODES, PARTS, barred, fit, linked, partsOf, rank, spare, spent } from './gear.js';

const W = 540, H = 290, SHEET = [10, 26], STAGES = 5;                          // 판의 크기, 도면(520 x 170)이 놓이는 자리
const AT = { power: [180, 30], pace: [134, 82], reach: [226, 82], last: [180, 134], hp: [434, 30], guard: [388, 82], mend: [480, 82], calm: [434, 134] };
const LINKS = Object.entries(NODES).flatMap(([k, n]) => n.need.map(q => [q, k])), OVER = { tool: [30, 20], suit: [280, 28] };
const KEYS = [...Object.keys(NODES), 'reset', 'back'];

export class Forge {
  title = '모루'; k = 'power'; t = 0; msg = ''; msgT = 0; bits = []; hot = null; jolt = 0; at = [0, 0];
  /** env: 저장된 값, change(): 찍거나 떼어 낼 때마다 부른다 */
  constructor({ env, back, change }) { this.env = env; this.back = back; this.change = change; }
  /** 고를 수 있는 것의 가운데 자리와 크기 */
  spot(k) { if (AT[k]) return [SHEET[0] + AT[k][0], SHEET[1] + AT[k][1], 23, 23]; return k === 'reset' ? [W / 2 - 86, H - 13, 62, 10] : [W / 2 + 86, H - 13, 40, 10]; }
  over(p) { return KEYS.find(k => { const [x, y, a, b] = this.spot(k); return Math.abs(p.x - this.at[0] - x) <= a && Math.abs(p.y - this.at[1] - y) <= b; }); }
  say(s) { this.msg = s; this.msgT = 2.4; }
  go() {
    const e = this.env, k = this.k; if (k === 'back') { sfx('ui'); this.back(); return; }
    if (k === 'reset') { if (!spent(e)) { sfx('deny'); this.say('떼어 낼 부품이 없다.'); return; } e.gear = {}; sfx('clamp'); sfx('drop', .8); this.jolt = .2; this.say('부품을 모두 떼어 냈다.'); this.change(); return; }
    const no = barred(e, k); if (no) { sfx('deny'); this.say(no); return; } fit(e, k); this.change(); this.msgT = 0; this.hot = { k, t: 0 }; this.jolt = .16; sfx('clink'); sfx('weld'); sfx('thump', .45);
    const [x, y] = this.spot(k); for (let i = 0; i < 34; i++) { const a = Math.random() * 6.28, v = 50 + Math.random() * 190; this.bits.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60, l: .25 + Math.random() * .4, c: ['#fff3c4', '#ffce70', '#ff7e36', '#c63628'][i % 4], z: i % 4 ? 2 : 3 }); }
  }
  /** 누른 쪽에서 가장 가까운 것으로 옮긴다 */
  move(dx, dy) {
    const [x, y] = this.spot(this.k); let best = null, bs = 1e9; for (const k of KEYS) { if (k === this.k) continue; const [a, b] = this.spot(k), u = (a - x) * dx + (b - y) * dy, v = Math.abs((a - x) * dy) + Math.abs((b - y) * dx); if (u < 6) continue; const s = u + v * (dy ? .9 : 2.2); if (s < bs) { bs = s; best = k; } }
    if (best) { this.k = best; this.msgT = 0; sfx('ui'); }
  }
  update(dt = 0) {
    this.t += dt; this.msgT -= dt; this.jolt = Math.max(0, this.jolt - dt); if (this.hot && (this.hot.t += dt) > .6) this.hot = null; const P = input.pressed;
    for (const b of this.bits) { b.l -= dt; b.vy += 420 * dt; b.x += b.vx * dt; b.y += b.vy * dt; } this.bits = this.bits.filter(b => b.l > 0); if (P.pause) { sfx('ui'); this.back(); return; }
    if (input.tap) { const k = this.over(input.tap), was = this.k; input.tap = null; if (!k) return; this.k = k; if (input.device === 'touch' && k !== was && AT[k]) { this.msgT = 0; sfx('ui'); return; } this.go(); return; }          // 손가락으로는 한 번 눌러 고르고, 한 번 더 눌러 찍는다
    if (input.aimMode === 'mouse') { const k = this.over(input.aim); if (k && k !== this.k) { this.k = k; this.msgT = 0; } }
    const dx = (P.right ? 1 : 0) - (P.left ? 1 : 0), dy = (P.down ? 1 : 0) - (P.up ? 1 : 0); if (dx) this.move(dx, 0); else if (dy) this.move(0, dy);
    if (P.confirm || P.jump || P.attack && input.aimMode !== 'mouse') this.go();
  }

  draw(ctx, w, h) {
    const e = this.env, f = (c, x, y, a, b) => { ctx.fillStyle = c; ctx.fillRect(x, y, a, b); }, q = this.jolt > 0 ? Math.round(Math.sin(this.t * 90) * 2) : 0, X = Math.round((w - W) / 2), Y = Math.max(2, Math.round((h - H) / 2)) + q; this.at = [X, Y];
    ctx.globalAlpha = .66; f('#05070b', 0, 0, w, h); ctx.globalAlpha = 1; panel(ctx, X, Y, W, H, .96); const sx = X + SHEET[0], sy = Y + SHEET[1], n = spare(e);
    text(ctx, this.title, X + W / 2, Y + 7, { font: 'Galmuri11B', align: 'center', color: '#ffb84a' }); drawProp(ctx, 'nut', X + 12, Y + 6); text(ctx, '남은 부품', X + 32, Y + 7, { color: '#c9d6d0' }); text(ctx, n, X + 91, Y + 7, { font: 'Galmuri11B', color: n ? '#ffe19a' : '#8fa9a6' });
    drawProp(ctx, 'plan', sx, sy); text(ctx, '공구 · 기본 공격', sx + 24, sy + 8, { font: 'Galmuri9', color: '#cfe4ee', outline: '#132338' }); text(ctx, '작업복 · 생존력', sx + 276, sy + 8, { font: 'Galmuri9', color: '#cfe4ee', outline: '#132338' });
    for (const k of Object.keys(NODES)) if (rank(e, k)) { const [a, b] = OVER[NODES[k].on]; drawProp(ctx, 'dw_' + k, sx + a, sy + b); }
    for (const [a, b] of LINKS) this.link(f, sx, sy, AT[a], AT[b], rank(e, a) > 0, a === this.hot?.k ? this.hot.t / .45 : 1);
    for (const [k, node] of Object.entries(NODES)) {
      const [a, b] = AT[k], r = rank(e, k), x = sx + a, y = sy + b, open = linked(e, k), hot = this.hot?.k === k && this.hot.t < .12; drawProp(ctx, 'plate' + (r >= node.max ? 3 : r ? 2 : open ? 1 : 0), x - 19, y - 19); ctx.globalAlpha = open ? 1 : .35; drawProp(ctx, 'ic_' + k, x - 13, y - 13); ctx.globalAlpha = 1; if (hot) f('#fff3c4', x - 16, y - 16, 33, 33);
      const pw = node.max * 8 - 2; for (let i = 0; i < node.max; i++) { f('#04070c', x - (pw >> 1) + i * 8 - 1, y + 20, 8, 6); f(i < r ? '#ffb84a' : '#3a5a7e', x - (pw >> 1) + i * 8, y + 21, 6, 4); if (i < r) f('#fff3b8', x - (pw >> 1) + i * 8, y + 21, 6, 1); }
      if (k === this.k) { const o = Math.round(Math.sin(this.t * 6)) > 0 ? 1 : 0; ctx.save(); ctx.translate(0, 0); drawProp(ctx, 'platePick', x - 23, y - 23 - o); ctx.restore(); }
    }
    this.foot(ctx, f, X, Y); for (const b of this.bits) f(b.c, Math.round(X + b.x), Math.round(Y + b.y), b.z, b.z);
  }
  /** 칸을 잇는 선. 이어지기 전에는 점선이고, 앞 칸을 찍으면 용접 자국이 채워진다 */
  link(f, sx, sy, [x0, y0], [x1, y1], on, k) {
    const d = Math.hypot(x1 - x0, y1 - y0), n = Math.floor((d - 46) / 4), at = i => { const q = (23 + i * 4 + 2) / d; return [Math.round(sx + x0 + (x1 - x0) * q), Math.round(sy + y0 + (y1 - y0) * q)]; };
    for (let i = 0; i <= n; i++) { const [x, y] = at(i); if (!on || i / n > k) { if (i % 2) f('#7fa8c4', x - 1, y - 1, 2, 2); } else { f('#04070c', x - 3, y - 3, 7, 7); } } if (on) for (let i = 0; i <= n; i++) if (i / n <= k) { const [x, y] = at(i), lit = k < 1 && i / n > k - .3; f(lit ? '#ffce70' : i % 2 ? '#c5541f' : '#8a3a1c', x - 2, y - 2, 5, 5); f(lit ? '#fffbe0' : i % 2 ? '#ffa14a' : '#c5541f', x - 2, y - 2, 3, 2); }
  }
  foot(ctx, f, X, Y) {
    const e = this.env, k = this.k, y = Y + SHEET[1] + 177, node = NODES[k];
    if (node) {
      const r = rank(e, k), full = r >= node.max, no = barred(e, k); text(ctx, node.name, X + 14, y, { font: 'Galmuri11B', color: '#ffe9c2' }); text(ctx, `${r} / ${node.max}`, X + 22 + textWidth(node.name, 'Galmuri11B'), y, { color: '#8fa9a6' });
      let x = X + W - 14; const put = (s, color, font = 'Galmuri11B') => { x -= textWidth(s, font); text(ctx, s, x, y, { font, color }); x -= 6; }; if (!full) { put(node.at(r + 1), '#ffb84a'); put('→', '#8fa9a6', 'Galmuri11'); } put(node.at(r), full ? '#ffb84a' : '#c9d6d0'); put(node.stat, '#c9d6d0', 'Galmuri11');
      text(ctx, node.about, X + 14, y + 16, { color: '#8fa9a6' }); const s = this.msgT > 0 ? this.msg : no || (input.device === 'touch' ? '한 번 더 누르면 고친다' : '부품 하나로 고친다'); text(ctx, s, X + W - 14, y + 16, { color: this.msgT > 0 ? '#ff8a6a' : no ? '#8fa9a6' : '#7fe8d6', align: 'right' });
    } else { text(ctx, k === 'reset' ? '찍은 부품을 모두 떼어 낸다' : '모루에서 물러난다', X + 14, y, { font: 'Galmuri11B', color: '#ffe9c2' }); text(ctx, this.msgT > 0 ? this.msg : k === 'reset' ? '부품은 없어지지 않는다. 다른 칸에 다시 찍을 수 있다.' : '고친 장비는 바로 몸에 걸친다.', X + 14, y + 16, { color: this.msgT > 0 ? '#ffe19a' : '#8fa9a6' }); }
    const y1 = y + 36; for (let no = 1, x = X + 15; no <= STAGES; no++) { text(ctx, no, x, y1 + 3, { font: 'Galmuri9', color: '#8fa9a6' }); x += 10; for (const p of partsOf(no)) { f('#04070c', x, y1, 21, 21); f('#1a242b', x + 1, y1 + 1, 19, 19); if (e.parts?.includes(p)) drawProp(ctx, 'pt_' + p, x, y1); else f('#2c3a42', x + 8, y1 + 8, 5, 5); x += 22; } x += 6; }          // 스테이지마다 찾은 부품과 아직 남은 자리
    for (const [q, s] of [['reset', '모두 떼어 내기'], ['back', '뒤로']]) { const [a, b] = this.spot(q), on = q === k, w = textWidth(s, 'Galmuri11B'); text(ctx, s, X + a, Y + b - 7, { font: 'Galmuri11B', color: on ? '#ffe9c2' : '#8fa9a6', align: 'center' }); if (on) { f('#f2622a', Math.round(X + a - w / 2) - 14, Y + b - 3, 7, 7); f('#ffe19a', Math.round(X + a - w / 2) - 12, Y + b - 1, 3, 3); } }
  }
}
