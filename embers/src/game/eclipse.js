// 아폴론의 최강기: 현에 걸려 무대까지 끌려 내려온 해. 빛이 닿는 곳은 모두 타고, 천장 레일에 매달린 소품 달의 그늘만 안전하다. 뜨거운 바람에 달이 레일을 따라 밀려다닌다.
// 시간이 다하면 해가 하얗게 죄어들었다가 터진다. 이때도 달 아래만 안전하다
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
  const p = u?.part, q = u?.q || 0; if (p === 'swell') drawChar(ctx, 'sun', 'swell', q < .82 ? Math.floor(q / .82 * 7) : 6 + Math.floor(s.t * 16) % 2, X, Y, 1); else if (p === 'burst') drawChar(ctx, 'sun', 'burst', Math.min(3, Math.floor(b.stT / .07)), X, Y, 1); else drawChar(ctx, 'sun', 'burn', Math.floor(s.t * 7) % 6, X, Y, 1);
}
/** 배우와 보스보다 앞, 주인공보다 뒤: 해에 건 현, 빛과 그늘 */
export function drawCordToSun(ctx, cam, s) {
  const b = s.boss, u = b?.sun; if (!u || u.part === 'aim') return; const [x, y] = spot(b, u.k), tip = u.part === 'shot' ? b.at('tip') : u.part === 'turn' ? b.at('back') : b.at('hand'), e = [x + (tip[0] > x ? 40 : -40) * u.k * .6, y + 34 * u.k], q = u.part === 'shot' ? clamp(u.reach || 0, 0, 1) : 1, z = [mix(tip[0], e[0], q), mix(tip[1], e[1], q)];
  if (u.part === 'snap') { const c = clamp(u.slack / .4, 0, 1); drawCord(ctx, cam, cord(tip, [mix(z[0], tip[0] - b.face * 30, c), mix(z[1], tip[1] + 30, c)], c * 40, 0, 0), .2, 1 - c); return; }
  drawCord(ctx, cam, cord(tip, z, 0, u.part === 'shot' ? 2.4 * (1 - q) + .6 : .9, s.t * 120), 1); shine(ctx, () => { glow(ctx, z[0] - cam.x, z[1] - cam.y, 26, '#ffd66b', .9); glow(ctx, tip[0] - cam.x, tip[1] - cam.y, 14, '#ffd66b', .6); });
}
/** 무대를 덮는 빛. 달 아래에만 그늘이 남는다 */
export function drawBlaze(ctx, cam, s) {
  const b = s.boss, u = b?.sun; if (!u || !u.S || u.hot < .02) return; const g = ctx.g, W = view.w, H = view.h, beat = u.part === 'swell' ? .5 - .5 * Math.cos((2.2 * u.q + 3.6 * u.q * u.q) * 6.283) : 0, k = u.hot * (1 - beat * .45), fade = y => clamp((y - y0) / 54, 0, 1), y0 = R((s.moon.y + 97 - cam.y) * U), y1 = R((b.a.y - cam.y) * U), c = (u.S - cam.x) * U, half = y => mix(25, APOLLO.shade + 2, clamp((y - y0) / (y1 - y0), 0, 1)) * U;
  const rows = (f, ya = 0, yb = y1) => { for (let y = ya; y < yb; y += 2) f(y, R(c - half(y)), R(c + half(y))); }; g.globalCompositeOperation = 'lighter';
  g.globalAlpha = k * (.32 + .04 * Math.sin(s.t * 19)); g.fillStyle = beat > .5 ? '#d8401c' : '#a8481a'; rows((y, l, r) => { g.fillRect(0, y, Math.max(0, l), 2); g.fillRect(r, y, W - r, 2); }, y0); const lit = g.globalAlpha; for (let y = y0; y < y0 + 54; y += 2) { g.globalAlpha = lit * (1 - fade(y)); const h = half(y); g.fillRect(R(c - h), y, R(c + h) - R(c - h), 2); } g.globalAlpha = lit; g.fillRect(0, 0, W, y0); g.fillRect(0, y1, W, H - y1);
  g.globalAlpha = k * .5; g.fillStyle = '#ffb04a'; g.fillRect(0, y1, Math.max(0, R(c - half(y1))), 3); g.fillRect(R(c + half(y1)), y1, W, 3);                                 // 달아오른 바닥
  g.globalCompositeOperation = 'source-over'; g.fillStyle = NAVY; rows((y, l, r) => { g.globalAlpha = k * .55 * fade(y); g.fillRect(l, y, r - l, 2); }, y0); g.globalAlpha = k * .55; g.fillRect(R(c - half(y1)), y1, R(half(y1) * 2), 6);
  for (const [i, col] of EDGE.entries()) { g.fillStyle = col; rows((y, l, r) => { g.globalAlpha = Math.max(k, u.hot * (u.part === 'swell')) * fade(y) ** 1.5; const w = i ? 1 : 3; g.fillRect(l - (i === 2 ? 2 : i ? 1 : 2), y, w, 2); g.fillRect(r + (i === 2 ? 1 : i ? 0 : -1), y, w, 2); }, y0); }
  g.globalAlpha = 1; shine(ctx, () => { for (let i = 0; i < 11; i++) { const x = b.a.x0 + 20 + i * 44, near = Math.abs(x - u.S); if (near > APOLLO.shade + 6) glow(ctx, x - cam.x, b.a.y - 4 - cam.y, 30, '#e2572f', k * (.35 + .25 * Math.sin(s.t * 9 + i * 2))); } });
}
const FLARE = [[.09, '#fffbe0', 1], [.17, '#fff0b0', .95], [.26, '#ffc23e', .82], [.37, '#ff8a26', .6], [.5, '#a8241f', .42], [.66, '#3a1020', .26]];
/** 해가 터진 순간. 달 아래를 뺀 온 무대가 하얗게 탄다. 배우와 주인공보다 앞에 그린다 */
export function drawNova(ctx, cam, s) {
  if (s.boom === undefined) return; const [, c, a] = FLARE.find(f => s.boom < f[0]) || []; if (!c) return; const g = ctx.g, W = view.w, H = view.h, Y = s.def.floor * 16, y0 = R((s.moon.y + 97 - cam.y) * U), y1 = R((Y - cam.y) * U), C = (s.boomX - cam.x) * U, half = y => mix(25, APOLLO.shade + 2, clamp((y - y0) / (y1 - y0), 0, 1)) * U;
  g.fillStyle = c; g.globalAlpha = a; g.fillRect(0, 0, W, y0); g.fillRect(0, y1, W, H - y1); for (let y = y0; y < y1; y += 2) { const l = R(C - half(y)), r = R(C + half(y)); g.fillRect(0, y, Math.max(0, l), 2); g.fillRect(r, y, W - r, 2); }
  g.fillStyle = NAVY; g.globalAlpha = a * .5; for (let y = y0; y < y1; y += 2) { const l = R(C - half(y)), r = R(C + half(y)); g.fillRect(l, y, r - l, 2); } g.globalAlpha = 1; drawProp(ctx, 'dkMoon', s.moon.x - cam.x, s.moon.y - cam.y);
}
/** 해를 부르는 동안 그를 두르는 불의 고리. 무엇이든 튕겨 낸다. t: 두른 뒤 흐른 시간, hit: 막아 낸 뒤 번쩍이는 시간, k: 남은 정도(현이 끊기면 흩어진다) */
export function drawHalo(ctx, x, y, t, hit, k) {
  const grow = clamp(t / .28, 0, 1), r = (56 + (1 - k) * 34 + (1 - grow) * 40) * U, cy = y - 50, h = clamp(hit / .34, 0, 1), a = grow * k; if (a <= 0) return;
  shine(ctx, () => { glow(ctx, x, cy, 92, '#e2572f', a * (.5 + h * .4)); if (h > 0) glow(ctx, x, cy, 70, '#fff0b0', h * .8); }); ctx.globalAlpha = a;
  const at = (q, d, w, c) => { ctx.fillStyle = c; ctx.dots(x, cy, R(Math.cos(q) * d - w / 2), R(Math.sin(q) * d - w / 2), w, w); }, tongues = f => { for (let i = 0; i < 16; i++) { const q = i / 16 * 6.283 + t * 1.3, n = 6 + i % 2 * 4 + R(Math.sin(t * 17 + i * 2.4) * 2) + R(h * 6); for (let j = 0; j < n; j++) f(q - j * .017, r + 2 + j * 2, Math.max(2, 9 - R(j / n * 8)), j / n); } }, hoop = (w, c) => { for (let i = 0; i < 132; i++) at(i / 132 * 6.283, r, w, c(i)); };
  tongues((q, d, w) => at(q, d, w + 3, '#4a0f18')); hoop(9, () => '#4a0f18'); tongues((q, d, w, j) => at(q, d, w, j < .35 ? '#ffb84a' : j < .7 ? '#f0661e' : '#c02f1c')); hoop(6, () => h > .3 ? '#fff0b0' : '#ffb84a'); hoop(2, i => h > .3 || (i + Math.floor(t * 40)) % 22 < 9 ? '#fffbe0' : '#ffe28a');                    // 고리와 돌아가는 불꽃
  if (h > 0) { ctx.globalAlpha = a * h; for (let i = 0; i < 120; i++) at(i / 120 * 6.283, r + (1 - h) * 60, 3, '#fffbe0'); } ctx.globalAlpha = 1;
}
