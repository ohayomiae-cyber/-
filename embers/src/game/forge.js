// 대기실의 모루. 창이 둘이다: 부품으로 장비를 고치는 '모루'와, 12신에게서 얻은 강화를 케우스에 더하는 '특수 모루'(coil.js).
// 모루: 작업 도면 위의 칸을 골라 부품을 하나씩 찍는다. 앞 칸을 찍으면 용접 자국이 이어지며 다음 칸이 열리고, 어느 만큼 찍으면 다음 도면이 펼쳐진다. 찍은 것은 언제든 모두 떼어 다시 찍을 수 있다.
import { input } from '../core/input.js';
import { drawProp, text, textWidth } from '../core/assets.js';
import { sfx } from '../core/audio.js';
import { panel } from './menu.js';
import { Coil, cap, word } from './coil.js';
import { keys } from '../core/keys.js';
import { NODES, PARTS, SHEETS, STATS, barred, fit, lastStage, linked, owned, partsOf, rank, ready, sheets, spare, spent, spread, strip, total } from './gear.js';

const W = 540, H = 290, SHEET = [10, 26];                                      // 판의 크기, 도면(520 x 170)이 놓이는 자리
const AT = { tool: [[180, 30], [134, 82], [226, 82], [180, 134]], suit: [[434, 30], [388, 82], [480, 82], [434, 134]] }, at = k => AT[NODES[k].on][NODES[k].at];
const ALL = Object.keys(NODES), LINKS = ALL.flatMap(k => NODES[k].need.map(q => [q, k])), OVER = { tool: [30, 20], suit: [280, 28] }, NTH = ['첫째 도면', '둘째 도면', '셋째 도면'];
const TABS = [['모루', W / 2 - 40, 24], ['특수 모루', W / 2 + 30, 36]];           // 창 이름, 가운데 자리, 반 너비

/** 창 두 개를 갈아 끼우는 틀. 고르기, 옮기기, 불꽃은 여기서 하고, 무엇이 놓이는가는 창마다 다르다 */
export class Forge {
  t = 0; msg = ''; msgT = 0; bits = []; jolt = 0; at = [0, 0];
  /** env: 저장된 값, change(): 찍거나 떼어 낼 때마다 부른다, page: 먼저 여는 창 */
  constructor({ env, back, change, page = 0 }) { this.env = env; this.back = back; this.change = change; this.pages = [new Plan(this), new Coil(this)]; this.page = page; this.k = this.now.first; }
  get now() { return this.pages[this.page]; }
  get title() { return TABS[this.page][0]; }
  get keys() { return [...this.now.keys, 'tab', 'back']; }
  /** 고를 수 있는 것의 가운데 자리와 크기 */
  spot(k) { const i = k === 'tab' ? this.page : k === 'tab0' ? 0 : k === 'tab1' ? 1 : -1; return i >= 0 ? [TABS[i][1], 12, TABS[i][2], 10] : k === 'back' ? [this.now.back, H - (this.page ? 11 : 13), 34, 10] : this.now.spot(k); }
  over(p) { return ['tab0', 'tab1', ...this.now.keys, 'back'].find(k => { const [x, y, a, b] = this.spot(k); return Math.abs(p.x - this.at[0] - x) <= a && Math.abs(p.y - this.at[1] - y) <= b; }); }
  say(s, good = false) { this.msg = s; this.msgT = 2.4; this.good = good; }
  turn(page) { if (page === this.page) return; const top = this.k === 'tab'; this.page = page; this.msgT = 0; sfx('ui'); this.k = top ? 'tab' : this.now.first; }
  spark(x, y, cols = ['#fff3c4', '#ffce70', '#ff7e36', '#c63628'], n = 34) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, v = 50 + Math.random() * 190; this.bits.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60, l: .25 + Math.random() * .4, c: cols[i % 4], z: i % 4 ? 2 : 3 }); } }
  go() { const k = this.k; if (k === 'back') { sfx('ui'); this.back(); } else if (k === 'tab') this.turn(1 - this.page); else this.now.go(k); }
  /** 누른 쪽에서 가장 가까운 것으로 옮긴다 */
  move(dx, dy) {
    if (this.k === 'tab' && dx) { this.turn(dx > 0 ? 1 : 0); return; } if (this.k === 'tab' && dy > 0) { this.k = this.now.first; sfx('ui'); return; }
    const [x, y] = this.spot(this.k); let best = null, bs = 1e9; for (const k of this.keys) { if (k === this.k) continue; const [a, b] = this.spot(k), u = (a - x) * dx + (b - y) * dy, v = Math.abs((a - x) * dy) + Math.abs((b - y) * dx); if (u < 6) continue; const s = u + v * (dy ? .9 : 2.2); if (s < bs) { bs = s; best = k; } }
    if (best) { this.k = best; this.msgT = 0; sfx('ui'); }
  }
  update(dt = 0) {
    this.t += dt; this.msgT -= dt; this.jolt = Math.max(0, this.jolt - dt); this.now.update(dt); const P = input.pressed;
    for (const b of this.bits) { b.l -= dt; b.vy += 420 * dt; b.x += b.vx * dt; b.y += b.vy * dt; } this.bits = this.bits.filter(b => b.l > 0); if (P.pause) { sfx('ui'); this.back(); return; }
    if (input.tap) { const k = this.over(input.tap), was = this.k; input.tap = null; if (!k) return; if (k.startsWith('tab')) { this.turn(+k[3]); return; } this.k = k; if (input.device === 'touch' && k !== was && this.now.twice(k)) { this.msgT = 0; sfx('ui'); return; } this.go(); return; }          // 손가락으로는 한 번 눌러 고르고, 한 번 더 눌러 찍는다
    if (input.aimMode === 'mouse') { const k = this.over(input.aim); if (k && k !== this.k && !k.startsWith('tab')) { this.k = k; this.msgT = 0; } }
    if (P.use) { this.turn(1 - this.page); return; }
    const dx = (P.right ? 1 : 0) - (P.left ? 1 : 0), dy = (P.down ? 1 : 0) - (P.up ? 1 : 0); if (dx) this.move(dx, 0); else if (dy) this.move(0, dy);
    if (P.confirm || P.jump || P.attack && input.aimMode !== 'mouse') this.go();
  }

  draw(ctx, w, h) {
    const f = (c, x, y, a, b) => { ctx.fillStyle = c; ctx.fillRect(x, y, a, b); }, q = this.jolt > 0 ? Math.round(Math.sin(this.t * 90) * 2) : 0, X = Math.round((w - W) / 2), Y = Math.max(2, Math.round((h - H) / 2)) + q; this.at = [X, Y];
    ctx.globalAlpha = .66; f('#05070b', 0, 0, w, h); ctx.globalAlpha = 1; panel(ctx, X, Y, W, H, .96);
    TABS.forEach(([s, x, a], i) => { const on = i === this.page, own = on && this.k === 'tab'; f(on ? '#3a2018' : '#12181d', X + x - a, Y + 4, a * 2, 18); f(own ? '#ffe9c2' : on ? '#f2622a' : '#26313a', X + x - a, Y + 4, a * 2, own ? 2 : 1); text(ctx, s, X + x, Y + 7, { font: 'Galmuri11B', align: 'center', color: on ? '#ffb84a' : '#8fa9a6' }); if (i && !on && this.now.calls) f(Math.sin(this.t * 6) > -.3 ? '#ffe19a' : '#f2622a', X + x + a - 5, Y + 6, 4, 4); });
    if (input.device !== 'touch') { const s = input.device === 'pad' ? 'Y' : keys.name('use', 'key'), x = X + W - 14 - textWidth('창 바꾸기', 'Galmuri9'); text(ctx, '창 바꾸기', x, Y + 8, { font: 'Galmuri9', color: '#8fa9a6' }); cap(ctx, s, x - 6, Y + 4); }
    this.now.draw(ctx, f, X, Y); const [a, b] = this.spot('back'), on = this.k === 'back'; word(ctx, f, '뒤로', X + a, Y + b, on); for (const b of this.bits) f(b.c, Math.round(X + b.x), Math.round(Y + b.y), b.z, b.z);
  }
}
/** 첫째 창: 부품으로 공구와 작업복을 고친다. 도면이 여러 장이고(접힌 가운데의 번호표로 넘긴다) 앞 장을 어느 만큼 찍으면 다음 장이 펼쳐진다 */
class Plan {
  hot = null; back = W / 2 + 86; sheet = 0; row = 0; fold = 9;                  // sheet: 보고 있는 도면, row: 부품 줄의 쪽, fold: 도면을 넘긴 뒤 지난 시간
  constructor(m) { this.m = m; const e = m.env; while (this.sheet < sheets(e) - 1 && spread(e, this.sheet + 1) && !ready(e, this.sheet)) this.sheet++; const mine = owned(e).map(k => PARTS[k][1]); this.row = Math.floor((Math.max(1, ...mine) - 1) / this.per); }
  get nodes() { return ALL.filter(k => NODES[k].sheet === this.sheet); }
  get first() { return this.nodes.find(k => !barred(this.m.env, k)) || this.nodes[0]; }
  /** 부품 줄 한 쪽에 놓이는 스테이지의 수와 쪽수 */
  get per() { return lastStage() > 5 ? 4 : 5; }
  get rows() { return Math.ceil(lastStage() / this.per); }
  get tabs() { const n = sheets(this.m.env); return n > 1 ? Array.from({ length: n }, (_, i) => 'sheet' + i) : []; }
  get keys() { return [...this.nodes, ...this.tabs, ...(this.rows > 1 ? ['prev', 'next'] : []), 'reset']; }
  get calls() { return this.m.pages[1].news; }
  spot(k) { if (NODES[k]) { const [a, b] = at(k); return [SHEET[0] + a, SHEET[1] + b, 23, 23]; } if (k.startsWith('sheet')) return [SHEET[0] + 261, SHEET[1] + 85 + (+k[5] - (this.tabs.length - 1) / 2) * 30, 13, 14]; if (k === 'prev' || k === 'next') return [k === 'prev' ? 22 : W - 22, 249, 12, 13]; return [W / 2 - 86, H - 13, 62, 10]; }
  twice(k) { return !!NODES[k]; }
  update(dt) { this.fold += dt; if (this.hot && (this.hot.t += dt) > .6) this.hot = null; }
  open(i) { if (i === this.sheet) return; this.sheet = i; this.fold = 0; this.hot = null; this.m.msgT = 0; sfx('paper'); }
  go(k) {
    const m = this.m, e = m.env; if (k.startsWith('sheet')) { this.open(+k[5]); return; } if (k === 'prev' || k === 'next') { this.row = (this.row + (k === 'next' ? 1 : this.rows - 1)) % this.rows; sfx('ui'); return; }
    if (k === 'reset') { if (!spent(e)) { sfx('deny'); m.say('떼어 낼 부품이 없습니다.'); return; } strip(e); this.sheet = 0; sfx('clamp'); sfx('drop', .8); m.jolt = .2; m.say('부품을 모두 떼어 냈다.'); m.change(); return; }
    const no = barred(e, k), had = this.tabs.filter((_, i) => spread(e, i)).length; if (no) { sfx('deny'); m.say(no); return; } fit(e, k); m.change(); m.msgT = 0; this.hot = { k, t: 0 }; m.jolt = .16; sfx('clink'); sfx('weld'); sfx('thump', .45); const [x, y] = this.spot(k); m.spark(x, y);
    const n = this.tabs.filter((_, i) => spread(e, i)).length; if (n > had) { const [a, b] = this.spot('sheet' + (n - 1)); sfx('paper'); m.spark(a, b, ['#fff', '#cfe4ee', '#7fa8c4', '#ffe19a'], 26); m.say(NTH[n - 1] + '이 펼쳐졌습니다.', true); }
  }
  draw(ctx, f, X, Y) {
    const e = this.m.env, sx = X + SHEET[0], sy = Y + SHEET[1], n = spare(e), dim = !spread(e, this.sheet), nodes = this.nodes; drawProp(ctx, 'nut', X + 12, Y + 6); text(ctx, '남은 부품', X + 32, Y + 7, { color: '#c9d6d0' }); text(ctx, n, X + 91, Y + 7, { font: 'Galmuri11B', color: n ? '#ffe19a' : '#8fa9a6' });
    drawProp(ctx, 'plan', sx, sy); text(ctx, '공구 · 기본 공격', sx + 24, sy + 8, { font: 'Galmuri9', color: '#cfe4ee', outline: '#132338' }); text(ctx, '작업복 · 생존력', sx + 276, sy + 8, { font: 'Galmuri9', color: '#cfe4ee', outline: '#132338' });
    for (const k of ALL) if (rank(e, k)) { const [a, b] = OVER[NODES[k].on]; ctx.globalAlpha = NODES[k].sheet === this.sheet ? 1 : .3; drawProp(ctx, 'dw_' + k, sx + a, sy + b); } ctx.globalAlpha = 1;          // 다른 도면에서 고친 자국은 흐리게 비친다
    for (const [a, b] of LINKS) if (NODES[a].sheet === this.sheet) this.link(f, sx, sy, at(a), at(b), rank(e, a) > 0, a === this.hot?.k ? this.hot.t / .45 : 1);
    if (dim) { ctx.globalAlpha = .42; f('#0b1626', sx + 6, sy + 5, 508, 160); ctx.globalAlpha = 1; }
    for (const k of nodes) {
      const node = NODES[k], [a, b] = at(k), r = rank(e, k), x = sx + a, y = sy + b, open = linked(e, k), hot = this.hot?.k === k && this.hot.t < .12; drawProp(ctx, 'plate' + (r >= node.max ? 3 : r ? 2 : open ? 1 : 0), x - 19, y - 19); ctx.globalAlpha = open ? 1 : .35; drawProp(ctx, 'ic_' + k, x - 13, y - 13); ctx.globalAlpha = 1; if (hot) f('#fff3c4', x - 16, y - 16, 33, 33);
      const pw = node.max * 8 - 2; for (let i = 0; i < node.max; i++) { f('#04070c', x - (pw >> 1) + i * 8 - 1, y + 20, 8, 6); f(i < r ? '#ffb84a' : '#3a5a7e', x - (pw >> 1) + i * 8, y + 21, 6, 4); if (i < r) f('#fff3b8', x - (pw >> 1) + i * 8, y + 21, 6, 1); }
      if (k === this.m.k) { const o = Math.round(Math.sin(this.m.t * 6)) > 0 ? 1 : 0; drawProp(ctx, 'platePick', x - 23, y - 23 - o); }
    }
    if (this.fold < .16) { const w = Math.round((1 - this.fold / .16) * 508); f('#0f1c2e', sx + 514 - w, sy + 5, w, 160); f('#3a5a7e', sx + 514 - w, sy + 5, 3, 160); }          // 종이를 넘기는 순간
    this.tabs.forEach((k, i) => this.tab(ctx, f, X, Y, k, i)); this.foot(ctx, f, X, Y);
  }
  /** 도면의 번호표. 아직 펼치지 않은 것은 어둡고, 찍을 수 있는 칸이 남은 다른 도면은 깜박인다 */
  tab(ctx, f, X, Y, k, i) {
    const e = this.m.env, [a, b] = this.spot(k), x = X + a, y = Y + b, on = i === this.sheet, open = spread(e, i), pick = this.m.k === k, call = !on && open && ready(e, i) && Math.sin(this.m.t * 6) > -.2; f('#04070c', x - 12, y - 13, 25, 26); f(pick ? '#ffe9c2' : on ? '#f2622a' : open ? '#7fa8c4' : '#2a4260', x - 11, y - 12, 23, 24); f(on ? '#3a2018' : open ? '#22405e' : '#152436', x - 10, y - 11, 21, 22);
    text(ctx, i + 1, x + 1, y - 7, { font: 'Galmuri11B', align: 'center', color: on ? '#ffb84a' : open ? '#cfe4ee' : '#4a6684' }); if (call) f('#ffe19a', x + 6, y - 11, 4, 4); if (on) { f('#f2622a', x - 15, y - 3, 3, 7); f('#f2622a', x + 13, y - 3, 3, 7); }
  }
  /** 칸을 잇는 선. 이어지기 전에는 점선이고, 앞 칸을 찍으면 용접 자국이 채워진다 */
  link(f, sx, sy, [x0, y0], [x1, y1], on, k) {
    const d = Math.hypot(x1 - x0, y1 - y0), n = Math.floor((d - 46) / 4), at = i => { const q = (23 + i * 4 + 2) / d; return [Math.round(sx + x0 + (x1 - x0) * q), Math.round(sy + y0 + (y1 - y0) * q)]; };
    for (let i = 0; i <= n; i++) { const [x, y] = at(i); if (!on || i / n > k) { if (i % 2) f('#7fa8c4', x - 1, y - 1, 2, 2); } else { f('#04070c', x - 3, y - 3, 7, 7); } } if (on) for (let i = 0; i <= n; i++) if (i / n <= k) { const [x, y] = at(i), lit = k < 1 && i / n > k - .3; f(lit ? '#ffce70' : i % 2 ? '#c5541f' : '#8a3a1c', x - 2, y - 2, 5, 5); f(lit ? '#fffbe0' : i % 2 ? '#ffa14a' : '#c5541f', x - 2, y - 2, 3, 2); }
  }
  foot(ctx, f, X, Y) {
    const m = this.m, e = m.env, k = m.k, y = Y + SHEET[1] + 177, node = NODES[k];
    if (node) {
      const r = rank(e, k), full = r >= node.max, no = barred(e, k), [name, show] = STATS[node.stat]; text(ctx, node.name, X + 14, y, { font: 'Galmuri11B', color: '#ffe9c2' }); text(ctx, `${r} / ${node.max}`, X + 22 + textWidth(node.name, 'Galmuri11B'), y, { color: '#8fa9a6' });
      let x = X + W - 14; const put = (s, color, font = 'Galmuri11B') => { x -= textWidth(s, font); text(ctx, s, x, y, { font, color }); x -= 6; }; if (!full) { put(show(total(e, node.stat, k)), '#ffb84a'); put('→', '#8fa9a6', 'Galmuri11'); } put(show(total(e, node.stat)), full ? '#ffb84a' : '#c9d6d0'); put(name, '#c9d6d0', 'Galmuri11');
      text(ctx, node.about, X + 14, y + 16, { color: '#8fa9a6' }); const s = m.msgT > 0 ? m.msg : no ? spread(e, this.sheet) ? no : `앞의 도면부터 고친다 · ${spent(e)} / ${SHEETS[this.sheet]}` : input.device === 'touch' ? '한 번 더 누르면 고친다' : '부품 하나로 고친다'; text(ctx, s, X + W - 14, y + 16, { color: m.msgT > 0 ? m.good ? '#ffe19a' : '#ff8a6a' : no ? '#8fa9a6' : '#7fe8d6', align: 'right' });
    } else {
      const i = k.startsWith('sheet') ? +k[5] : -1, [a, b] = i >= 0 ? [NTH[i], !spread(e, i) ? this.need(i) + '.' : i === this.sheet ? '지금 보고 있는 도면입니다.' : '이 도면으로 넘긴다.'] : k === 'reset' ? ['찍은 부품을 모두 떼어 낸다', '부품은 없어지지 않습니다. 다른 칸에 다시 찍을 수 있습니다.'] : k === 'prev' || k === 'next' ? ['모은 부품을 넘겨 본다', '스테이지마다 부품이 네 개씩 있습니다.'] : k === 'tab' ? ['부품으로 공구와 작업복을 고친다', '아래에서 칸을 고를 수 있습니다. 옆 창은 특수 모루입니다.'] : ['모루에서 물러난다', '고친 장비는 바로 적용됩니다.']; text(ctx, a, X + 14, y, { font: 'Galmuri11B', color: '#ffe9c2' }); text(ctx, m.msgT > 0 ? m.msg : b, X + 14, y + 16, { color: m.msgT > 0 ? '#ffe19a' : '#8fa9a6' });
    }
    this.finds(ctx, f, X, Y); const [a, b] = this.spot('reset'); word(ctx, f, '모두 떼어 내기', X + a, Y + b, k === 'reset');
  }
  need(i) { return `앞의 도면을 ${SHEETS[i]}번 고치면 펼쳐집니다 · 지금 ${spent(this.m.env)}번`; }
  /** 스테이지마다 찾은 부품과 아직 남은 자리. 다섯 스테이지까지는 한 줄에 놓이고, 더 늘면 네 스테이지씩 양쪽 화살표로 넘긴다 */
  finds(ctx, f, X, Y) {
    const y = Y + SHEET[1] + 213, many = this.rows > 1, mine = owned(this.m.env), from = this.row * this.per + 1, n = Math.min(this.per, lastStage() - from + 1), wide = from + n > 10 ? 6 : 0, w = 104 + wide, x0 = X + (many ? Math.round((W - this.per * w + 6) / 2) : 15);
    for (let j = 0; j < n; j++) { const no = from + j; let x = x0 + j * w; text(ctx, no, x, y + 3, { font: 'Galmuri9', color: '#8fa9a6' }); x += 10 + wide; for (const p of partsOf(no)) { f('#04070c', x, y, 21, 21); f('#1a242b', x + 1, y + 1, 19, 19); if (mine.includes(p)) drawProp(ctx, 'pt_' + p, x, y); else f('#2c3a42', x + 8, y + 8, 5, 5); x += 22; } }
    if (many) for (const [k, s] of [['prev', -1], ['next', 1]]) { const [a, b] = this.spot(k), on = this.m.k === k; for (let i = 0; i < 6; i++) f(on ? '#ffb84a' : '#7fa8c4', X + a + s * (3 - i), Y + b - i, 1, i * 2 + 1); }
  }
}
