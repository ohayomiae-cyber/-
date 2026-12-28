import { view } from '../core/view.js';
import { drawProp, text, textWidth } from '../core/assets.js';

export const clock = s => `${Math.floor(s / 60)}:${(s % 60).toFixed(1).padStart(4, '0')}`;

export function drawHud(ctx, st) {
  const p = st.player, x = 12, y = 10, W = view.w, f = (c, X, Y, w, h) => { if (w > 0) { ctx.fillStyle = c; ctx.fillRect(X, Y, w, h); } };
  if (st.bars < .5) {
    drawProp(ctx, 'hud', x, y); const w = Math.round(148 * p.hp / 100), lag = Math.round(148 * p.hpLag / 100), low = p.hp <= 30 && Math.floor(st.t * 5) % 2, bx = x + 44, by = y + 14;
    f('#f3ead2', bx, by, lag, 8); f(low ? '#a8321f' : '#17756f', bx, by, w, 8); f(low ? '#e2572f' : '#2fc9b4', bx, by, w, 5); f(low ? '#ffa14a' : '#8ff2e0', bx, by, w, 1); for (let i = 1; i < 5; i++) f('#0b1417', bx + i * 30 - 1, by, 1, 8);
    for (let i = 0; i < 3; i++) f(p.hp > i * 33 ? low ? '#ffa14a' : '#3fe0cb' : '#1c3a3e', x + 16 + i * 6, y + 21, 3, 3);                 // 가면 속 불빛 세 칸
    const pip = (i, on, c, h) => { f('#04070c', bx + i * 26, y + 29, 22, 7); f(on ? c : '#243440', bx + 1 + i * 26, y + 30, 20, 5); if (on) f(h, bx + 1 + i * 26, y + 30, 20, 1); }; pip(0, p.dashCd <= 0 && p.dashes > 0, '#dca233', '#fff3b8'); pip(1, p.snake.state === 'idle', '#a3b8bd', '#ffffff');
  }
  const b = st.boss; if (b && !st.cutscene) { const w = Math.min(400, W - 80), X = Math.round((W - w) / 2), Y = view.h - 28, q = Math.round(w * b.hp / b.max); text(ctx, b.name, W / 2, Y - 21, { font: 'Galmuri11B', align: 'center', color: '#f2cf6e' }); f('#04070c', X - 3, Y - 2, w + 6, 13); f('#6e4416', X - 2, Y - 1, w + 4, 11); f('#10181c', X, Y, w, 9); f('#f3ead2', X, Y + 1, Math.round(w * b.hpLag / b.max), 7); f('#1f4f50', X, Y + 1, q, 7); f('#3f8f86', X, Y + 1, q, 4); f('#8fd8c0', X, Y + 1, q, 1); f('#c4432f', X + (w >> 1) - 1, Y - 1, 2, 11); }
  if (st.msg && !st.title && !st.card) { const a = Math.min(1, st.msg.t * 2), w = textWidth(st.msg.s, 'Galmuri11B'), Y = Math.round(view.h * .2); ctx.globalAlpha = a * .75; f('#04070c', Math.round(W / 2 - w / 2) - 14, Y - 6, w + 28, 26); ctx.globalAlpha = 1; text(ctx, st.msg.s, W / 2, Y, { font: 'Galmuri11B', color: '#efe9cf', align: 'center', alpha: a }); }
  if (st.title) drawCard(ctx, st.title, st.title.t);
}

/** 구역에 들어설 때 뜨는 이름 */
export function drawCard(ctx, def, t) {
  if (t > 3.4) return; const a = Math.min(1, t * 2.5, (3.4 - t) * 2), w = textWidth(def.name, 'Galmuri11B') * 2, cx = view.w >> 1, y = Math.round(view.h * .2), l = Math.round(Math.min(1, t * 1.6) * (w / 2 + 40));
  ctx.globalAlpha = a; ctx.fillStyle = '#b98f2e'; ctx.fillRect(cx - l, y + 48, l * 2, 2); ctx.fillStyle = '#04070c'; ctx.fillRect(cx - l, y + 50, l * 2, 1); ctx.globalAlpha = 1;
  text(ctx, def.zone, cx, y - 2, { color: '#e6c559', align: 'center', alpha: a }); text(ctx, def.name, cx, y + 15, { font: 'Galmuri11B', align: 'center', alpha: a, scale: 2 });
}
