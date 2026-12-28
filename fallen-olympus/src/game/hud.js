import { view } from '../core/view.js';
import { drawProp, drawFx, text, textWidth } from '../core/assets.js';

export const clock = s => `${Math.floor(s / 60)}:${(s % 60).toFixed(1).padStart(4, '0')}`;

export function drawHud(ctx, st) {
  const p = st.player, x = 8, y = 7; drawProp(ctx, 'hud', x, y);
  const w = Math.round(98 * p.hp / 100), lag = Math.round(98 * p.hpLag / 100);
  ctx.fillStyle = '#ffe19a'; ctx.fillRect(x + 24, y + 8, lag, 7); ctx.fillStyle = '#c5341f'; ctx.fillRect(x + 24, y + 8, w, 7); ctx.fillStyle = '#f2622a'; ctx.fillRect(x + 24, y + 8, w, 3); ctx.fillStyle = '#ffa14a'; ctx.fillRect(x + 24, y + 8, w, 1);
  drawFx(ctx, 'flame', Math.floor(st.t * 10) % 6, x + 14, y + 12);
  // 돌진 · 사슬 준비 표시
  const pip = (i, on, c) => { ctx.fillStyle = '#04070c'; ctx.fillRect(x + 31 + i * 17, y + 19, 15, 5); ctx.fillStyle = on ? c : '#243440'; ctx.fillRect(x + 32 + i * 17, y + 20, 13, 3); };
  pip(0, p.dashCd <= 0 && p.dashes > 0, '#a3f3ea'); pip(1, p.chain.state === 'idle', '#cf9a5c');
  drawFx(ctx, 'mote', 0, x + 74, y + 22); text(ctx, st.ichor, x + 80, y + 15, { font: 'Galmuri11B', color: '#f7d264' });

  if (st.msg) { const a = Math.min(1, st.msg.t * 2); text(ctx, st.msg.s, view.w / 2, view.h * .26, { font: 'Galmuri11B', color: '#fff3b8', align: 'center', alpha: a, scale: 2 }); }
  if (st.arena) { const n = st.arena.d.waves.length, cur = Math.max(0, st.arena.wave); for (let i = 0; i < n; i++) { ctx.fillStyle = '#04070c'; ctx.fillRect(view.w / 2 - n * 8 + i * 16, 10, 14, 6); ctx.fillStyle = i < cur ? '#6e4416' : i === cur ? '#f7d264' : '#243440'; ctx.fillRect(view.w / 2 - n * 8 + i * 16 + 1, 11, 12, 4); } }
}

/** 구역에 들어설 때 뜨는 이름 */
export function drawCard(ctx, def, t) {
  if (t > 3.4) return; const a = Math.min(1, t * 2.5, (3.4 - t) * 2), w = textWidth(def.name, 'Galmuri11B') * 2, cx = view.w / 2, y = Math.round(view.h * .2), l = Math.round(Math.min(1, t * 1.6) * (w / 2 + 34));
  ctx.globalAlpha = a; ctx.fillStyle = '#dca233'; ctx.fillRect(cx - l, y + 45, l * 2, 1); ctx.fillStyle = '#04070c'; ctx.fillRect(cx - l, y + 46, l * 2, 1); ctx.globalAlpha = 1;
  text(ctx, def.zone, cx, y, { color: '#dca233', align: 'center', alpha: a }); text(ctx, def.name, cx, y + 15, { font: 'Galmuri11B', align: 'center', alpha: a, scale: 2 });
}
