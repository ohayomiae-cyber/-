// 아폴론의 최강기: 현에 걸려 무대까지 끌려 내려온 해. 빛이 닿는 곳은 모두 타고, 천장 레일에 매달린 소품 달의 그늘만 안전하다. 뜨거운 바람에 달이 레일을 따라 밀려다닌다
import { drawChar, drawProp, glow, propSize } from '../core/assets.js';
import { U, view } from '../core/view.js';
import { APOLLO } from './tuning.js';
import { cord, drawCord, shine } from './thread.js';

const R = Math.round, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, k) => a + (b - a) * k, NAVY = '#0c0b24', EDGE = ['#8a3a1c', '#ffb84a', '#fff0b0'];
/** 해의 가운데(세계). k: 끌려 내려온 정도 */
const spot = (b, k) => [b.a.x0 + 300 - 48 * k, mix(20, b.a.y - 116, k)];
/** 타일보다 뒤: 어두워지는 하늘과 해 */
export function drawSun(ctx, cam, s) {
  const b = s.boss, u = b?.sun, k = u?.k ?? s.sunk ?? 0; if (!u && !k) return; if (k < .01) return; const [x, y] = spot(b, k), X = x - cam.x, Y = y - cam.y, g = ctx.g; g.fillStyle = '#5a1410'; g.globalAlpha = k * .5; g.fillRect(0, 0, view.w, view.h); g.globalAlpha = 1; shine(ctx, () => { for (const [r, c, a] of [[210, '#a83a12', .8], [140, '#e2782a', .8]]) glow(ctx, X, Y, r, c, a * k); });
  drawChar(ctx, 'sun', 'burn', Math.floor(s.t * 7) % 6, X, Y, 1);
}
/** 배우와 보스보다 앞, 주인공보다 뒤: 해에 건 현, 빛과 그늘 */
export function drawCordToSun(ctx, cam, s) {
  const b = s.boss, u = b?.sun; if (!u || u.part === 'aim') return; const [x, y] = spot(b, u.k), tip = u.part === 'shot' ? b.at('tip') : u.part === 'turn' ? b.at('back') : b.at('hand'), e = [x + (tip[0] > x ? 40 : -40) * u.k * .6, y + 34 * u.k], q = u.part === 'shot' ? clamp(u.reach || 0, 0, 1) : 1, z = [mix(tip[0], e[0], q), mix(tip[1], e[1], q)];
  if (u.part === 'snap') { const c = clamp(u.slack / .4, 0, 1); drawCord(ctx, cam, cord(tip, [mix(z[0], tip[0] - b.face * 30, c), mix(z[1], tip[1] + 30, c)], c * 40, 0, 0), .2, 1 - c); return; }
  drawCord(ctx, cam, cord(tip, z, 0, u.part === 'shot' ? 2.4 * (1 - q) + .6 : .9, s.t * 120), 1); shine(ctx, () => { glow(ctx, z[0] - cam.x, z[1] - cam.y, 26, '#ffd66b', .9); glow(ctx, tip[0] - cam.x, tip[1] - cam.y, 14, '#ffd66b', .6); });
}
/** 무대를 덮는 빛. 달 아래에만 그늘이 남는다 */
export function drawBlaze(ctx, cam, s) {
  const b = s.boss, u = b?.sun; if (!u || !u.S || u.hot < .02) return; const g = ctx.g, W = view.w, H = view.h, k = u.hot, fade = y => clamp((y - y0) / 54, 0, 1), y0 = R((s.moon.y + 97 - cam.y) * U), y1 = R((b.a.y - cam.y) * U), c = (u.S - cam.x) * U, half = y => mix(25, APOLLO.shade + 2, clamp((y - y0) / (y1 - y0), 0, 1)) * U;
  const rows = (f, ya = 0, yb = y1) => { for (let y = ya; y < yb; y += 2) f(y, R(c - half(y)), R(c + half(y))); }; g.globalCompositeOperation = 'lighter';
  g.globalAlpha = k * (.32 + .04 * Math.sin(s.t * 19)); g.fillStyle = '#a8481a'; rows((y, l, r) => { g.fillRect(0, y, Math.max(0, l), 2); g.fillRect(r, y, W - r, 2); }, y0); const lit = g.globalAlpha; for (let y = y0; y < y0 + 54; y += 2) { g.globalAlpha = lit * (1 - fade(y)); const h = half(y); g.fillRect(R(c - h), y, R(c + h) - R(c - h), 2); } g.globalAlpha = lit; g.fillRect(0, 0, W, y0); g.fillRect(0, y1, W, H - y1);
  g.globalAlpha = k * .5; g.fillStyle = '#ffb04a'; g.fillRect(0, y1, Math.max(0, R(c - half(y1))), 3); g.fillRect(R(c + half(y1)), y1, W, 3);                                 // 달아오른 바닥
  g.globalCompositeOperation = 'source-over'; g.fillStyle = NAVY; rows((y, l, r) => { g.globalAlpha = k * .55 * fade(y); g.fillRect(l, y, r - l, 2); }, y0); g.globalAlpha = k * .55; g.fillRect(R(c - half(y1)), y1, R(half(y1) * 2), 6);
  for (const [i, col] of EDGE.entries()) { g.fillStyle = col; rows((y, l, r) => { g.globalAlpha = k * fade(y) ** 1.5; const w = i ? 1 : 3; g.fillRect(l - (i === 2 ? 2 : i ? 1 : 2), y, w, 2); g.fillRect(r + (i === 2 ? 1 : i ? 0 : -1), y, w, 2); }, y0); }
  g.globalAlpha = 1; shine(ctx, () => { for (let i = 0; i < 11; i++) { const x = b.a.x0 + 20 + i * 44, near = Math.abs(x - u.S); if (near > APOLLO.shade + 6) glow(ctx, x - cam.x, b.a.y - 4 - cam.y, 30, '#e2572f', k * (.35 + .25 * Math.sin(s.t * 9 + i * 2))); } });
}
