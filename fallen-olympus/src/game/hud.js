import { view } from '../core/view.js';
import { drawProp, text, textWidth } from '../core/assets.js';

export const clock = s => `${Math.floor(s / 60)}:${(s % 60).toFixed(1).padStart(4, '0')}`;

export function drawHud(ctx, st) {
  const p = st.player, x = 8, y = 7, W = view.w;
  if (st.bars < .5) {
    drawProp(ctx, 'hud', x, y); const w = Math.round(98 * p.hp / 100), lag = Math.round(98 * p.hpLag / 100), low = p.hp <= 30 && Math.floor(st.t * 5) % 2;
    ctx.fillStyle = '#e6f5ee'; ctx.fillRect(x + 27, y + 10, lag, 5); ctx.fillStyle = low ? '#c4432f' : '#1f8f8c'; ctx.fillRect(x + 27, y + 10, w, 5); ctx.fillStyle = low ? '#f07850' : '#3fe0cb'; ctx.fillRect(x + 27, y + 10, w, 2);
    for (let i = 0; i < 3; i++) { ctx.fillStyle = p.hp > i * 33 ? low ? '#f07850' : '#3fe0cb' : '#1c3a3e'; ctx.fillRect(x + 10 + i * 5, y + 14, 3, 3); }                                          // 가면 속 불빛 세 칸
    const pip = (i, on, c) => { ctx.fillStyle = '#04070c'; ctx.fillRect(x + 27 + i * 17, y + 20, 15, 5); ctx.fillStyle = on ? c : '#243440'; ctx.fillRect(x + 28 + i * 17, y + 21, 13, 3); }; pip(0, p.dashCd <= 0 && p.dashes > 0, '#e6c559'); pip(1, p.snake.state === 'idle', '#dfeae6');
  }
  const b = st.boss; if (b && !st.cutscene) { const w = Math.min(300, W - 60), X = Math.round((W - w) / 2), Y = view.h - 22; text(ctx, b.name, W / 2, Y - 17, { font: 'Galmuri11B', align: 'center', color: '#f2cf6e' }); ctx.fillStyle = '#04070c'; ctx.fillRect(X - 2, Y - 1, w + 4, 9); ctx.fillStyle = '#28313b'; ctx.fillRect(X - 1, Y, w + 2, 7); ctx.fillStyle = '#e6f5ee'; ctx.fillRect(X, Y + 1, Math.round(w * b.hpLag / b.max), 5); ctx.fillStyle = '#7d3f8f'; ctx.fillRect(X, Y + 1, Math.round(w * b.hp / b.max), 5); ctx.fillStyle = '#b678c8'; ctx.fillRect(X, Y + 1, Math.round(w * b.hp / b.max), 2); ctx.fillStyle = '#04070c'; ctx.fillRect(X + (w >> 1), Y, 1, 7); }
  if (st.msg && !st.title && !st.card) { const a = Math.min(1, st.msg.t * 2), w = textWidth(st.msg.s, 'Galmuri11B'), Y = Math.round(view.h * .2); ctx.globalAlpha = a * .7; ctx.fillStyle = '#04070c'; ctx.fillRect(Math.round(W / 2 - w / 2) - 12, Y - 4, w + 24, 24); ctx.globalAlpha = 1; text(ctx, st.msg.s, W / 2, Y, { font: 'Galmuri11B', color: '#efe9cf', align: 'center', alpha: a }); }
  if (st.title) { drawCard(ctx, st.title, st.title.t); }
}

/** 구역에 들어설 때 뜨는 이름 */
export function drawCard(ctx, def, t) {
  if (t > 3.4) return; const a = Math.min(1, t * 2.5, (3.4 - t) * 2), w = textWidth(def.name, 'Galmuri11B') * 2, cx = view.w / 2, y = Math.round(view.h * .2), l = Math.round(Math.min(1, t * 1.6) * (w / 2 + 34));
  ctx.globalAlpha = a; ctx.fillStyle = '#b98f2e'; ctx.fillRect(cx - l, y + 45, l * 2, 1); ctx.fillStyle = '#04070c'; ctx.fillRect(cx - l, y + 46, l * 2, 1); ctx.globalAlpha = 1;
  text(ctx, def.zone, cx, y, { color: '#e6c559', align: 'center', alpha: a }); text(ctx, def.name, cx, y + 15, { font: 'Galmuri11B', align: 'center', alpha: a, scale: 2 });
}
