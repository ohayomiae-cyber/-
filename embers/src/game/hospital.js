// 2스테이지에서 함께 쓰는 것: 금빛 뱀의 몸, 바닥을 흐르는 금빛 관, 심전도 화면, 이음새가 빛나는 배관
import { drawChar, glow, makeCanvas } from '../core/assets.js';
import { U } from '../core/view.js';
import { sfx } from '../core/audio.js';

export const GOLD = ['#27201e', '#72592e', '#c39446', '#f9db7e', '#fff3b8'];
const discs = new Map(), hypot = Math.hypot, max = Math.max, min = Math.min;
function disc(r, c) { const k = c + r; let d = discs.get(k); if (!d) { const n = Math.ceil(r) * 2 + 1, m = n >> 1, [cv, g] = makeCanvas(n, n); g.fillStyle = c; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (hypot(x - m, y - m) <= r) g.fillRect(x, y, 1, 1); cv.m = m; discs.set(k, d = cv); } return d; }

/** 금빛 뱀의 몸통. pts: 지나는 자리(세계 단위), r: 굵기(도트). 외곽선 → 그늘 → 밝은 면 순서로 겹쳐 마디가 끊기지 않는다 */
export function goldBody(ctx, cam, pts, r = 5, white = false) {
  if (pts.length < 2) return; const g = ctx.g, S = []; let left = 0;
  for (let i = 1; i < pts.length; i++) { const x0 = (pts[i - 1][0] - cam.x) * U, y0 = (pts[i - 1][1] - cam.y) * U, x1 = (pts[i][0] - cam.x) * U, y1 = (pts[i][1] - cam.y) * U, d = hypot(x1 - x0, y1 - y0); for (let k = left; k <= d; k += 2) S.push([Math.round(x0 + (x1 - x0) * k / (d || 1)), Math.round(y0 + (y1 - y0) * k / (d || 1))]); left = (left - d) % 2; if (left < 0) left += 2; }
  const pass = (q, c, dx = 0, dy = 0, f = null) => { const im = disc(q, white === true ? '#fff' : c); S.forEach(([x, y], i) => { if (!f || f(i)) g.drawImage(im, x - im.m + dx, y - im.m + dy); }); };
  pass(r + 1.3, GOLD[0]); if (white === 'dim') { pass(r, '#5e4220'); return; } pass(r, GOLD[1]); pass(max(1, r - 1.6), GOLD[2], -1, -1); if (r > 2) pass(max(.6, r * .28), GOLD[3], -1, -Math.round(r * .45), i => i % 7 < 3);
}
/** 세로 관 (x, y)를 아래에서 위로 감아 오른 몸. 뒤로 도는 부분은 관에 가린다. 머리 쪽 끝을 돌려준다 */
export function goldCoil(ctx, cam, x, y, dir, k, turns = 5.5, pitch = 13, w = 9) {
  const at = u => [x - dir * Math.cos(u * 6.2832) * w, y - pitch * u + Math.sin(u * 6.2832) * 3], half = from => { const e = min(from + .5, turns * k); return e <= from ? null : Array.from({ length: 9 }, (_, i) => at(from + (e - from) * i / 8)); };
  for (let u = .5; u < turns; u++) { const q = half(u); if (q) goldBody(ctx, cam, q, 3, 'dim'); } goldTube(ctx, cam, [[x, y - pitch * turns - 8], [x, y + 8]], 0, 0); for (let u = 0; u < turns; u++) { const q = half(u); if (q) goldBody(ctx, cam, q, 4); } return at(turns * k);
}
/** 두 점 사이를 늘어지거나 휘며 잇는 길 */
export const bend = (a, b, amp, n = 14) => { const dx = b[0] - a[0], dy = b[1] - a[1], d = hypot(dx, dy) || 1; return Array.from({ length: n + 1 }, (_, i) => { const t = i / n, w = Math.sin(t * Math.PI) * amp; return [a[0] + dx * t - dy / d * w, a[1] + dy * t + dx / d * w]; }); };
/** 꿈틀거리는 길 */
export const wriggle = (a, b, amp, waves, ph, n = 26) => { const dx = b[0] - a[0], dy = b[1] - a[1], d = hypot(dx, dy) || 1; return Array.from({ length: n + 1 }, (_, i) => { const t = i / n, w = Math.sin(t * waves * 6.283 + ph) * amp * Math.sin(min(1, t * 4, (1 - t) * 4) * 1.57); return [a[0] + dx * t - dy / d * w, a[1] + dy * t + dx / d * w]; }); };
/** 뱀 머리. dir: [x, y] 바라보는 쪽, size: 's' 배관뱀 | 'b' 보스의 뱀 */
export function goldHead(ctx, cam, x, y, dir, size = 'b', open = false, white = false) {
  const v = Math.abs(dir[1]) > Math.abs(dir[0]) * 1.2, a = size + (open ? 'o' : '') + (v ? dir[1] > 0 ? 'D' : 'U' : ''); drawChar(ctx, 'viper', a, 0, x - cam.x, y - cam.y, v ? 1 : Math.sign(dir[0]) || 1, { sheet: white ? '_white' : '' });
}
/** 꺾인 길을 부드러운 곡선으로 */
export function smooth(pts, n = 8) { const out = [], P = i => pts[Math.max(0, Math.min(pts.length - 1, i))]; for (let i = 0; i < pts.length - 1; i++) { const [a, b, c, d] = [P(i - 1), P(i), P(i + 1), P(i + 2)]; for (let k = 0; k < n; k++) { const t = k / n, f = q => .5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t * t + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t * t * t); out.push([f(0), f(1)]); } } out.push(pts.at(-1)); return out; }
/** 길 위에서 앞에서부터 d 만큼 간 자리 */
export function along(pts, d) { for (let i = 1; i < pts.length; i++) { const [x0, y0] = pts[i - 1], [x1, y1] = pts[i], l = hypot(x1 - x0, y1 - y0); if (d <= l) return [x0 + (x1 - x0) * d / l, y0 + (y1 - y0) * d / l]; d -= l; } return pts.at(-1); }
export const lengthOf = pts => { let n = 0; for (let i = 1; i < pts.length; i++) n += hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); return n; };
/** 길의 앞쪽 d 만큼만 잘라 낸다 */
export function cutPath(pts, d) { const out = [pts[0]]; for (let i = 1; i < pts.length; i++) { const [x0, y0] = out.at(-1), [x1, y1] = pts[i], l = hypot(x1 - x0, y1 - y0); if (d <= l) { out.push([x0 + (x1 - x0) * d / (l || 1), y0 + (y1 - y0) * d / (l || 1)]); return out; } d -= l; out.push(pts[i]); } return out; }

/** 바닥과 벽을 따라가는 금빛 관. 가로세로로만 꺾인다. beat 0..1: 박동의 위상. 밝은 토막이 관을 따라 끝쪽으로 흐른다 */
export function goldTube(ctx, cam, pts, beat, on = 1, r = 2) {
  const seg = (x0, y0, x1, y1, c, w) => { const X = (min(x0, x1) - cam.x), Y = (min(y0, y1) - cam.y), h = w >> 1; ctx.fillStyle = c; ctx.dots(X, Y, -h, -h, Math.round(Math.abs(x1 - x0) * U) + w, Math.round(Math.abs(y1 - y0) * U) + w); }, L = lengthOf(pts);
  for (const [c, w] of [[GOLD[0], r * 2 + 3], ['#5a4526', r * 2 + 1], ['#8a6a38', r]]) for (let i = 1; i < pts.length; i++) seg(...pts[i - 1], ...pts[i], c, w);
  if (on > .02) { ctx.globalAlpha = on; for (let k = 0; k * 150 < L + 150; k++) { const d = (k + beat) * 150 - 40; for (let q = 0; q < 18; q++) { const e = d + q * 2; if (e < 0 || e > L) continue; const [x, y] = along(pts, e), z = q > 5 ? r : r - 1; ctx.fillStyle = q > 14 ? GOLD[4] : q > 8 ? GOLD[3] : GOLD[2]; ctx.dots(x - cam.x, y - cam.y, -z, -z, z * 2 + 1, z * 2 + 1); if (q === 15) { ctx.globalCompositeOperation = 'lighter'; glow(ctx, x - cam.x, y - cam.y, 18, '#c8903a', on * .8); ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = on; } } } ctx.globalAlpha = 1; }
}

// ───────── 심전도 ─────────
/** 한 박동의 모양. u 0..1 */
const wave = u => u < .05 ? 0 : u < .11 ? -.14 : u < .15 ? 0 : u < .17 ? .18 : u < .2 ? -1 : u < .23 ? .42 : u < .26 ? 0 : u < .4 ? -.2 * Math.sin((u - .26) / .14 * Math.PI) : 0;
/** 심전도 화면 하나. (x, y): 화면의 왼쪽 위(세계), w x h 도트 */
export function drawEcg(ctx, x, y, w, h, m, c = '#3fe08a') {
  const mid = Math.round(h * .6), amp = h * .48; let prev = null; ctx.fillStyle = c;
  for (let i = 0; i < w; i++) { const back = (w - i) * .045, v = m.flat ? 0 : wave((((m.ph - back * m.bpm / 60) % 1) + 1) % 1), Y = Math.round(mid + v * amp); if (m.flat && m.ft !== undefined && back > m.ft) { prev = null; continue; } const a = prev === null ? Y : min(prev, Y), b = prev === null ? Y : max(prev, Y); ctx.dots(x, y, i, a, 1, b - a + 1); prev = Y; }
}
/** 심장 하나하나의 박자. stage.hearts 에 둔다: { prop, bpm, ph, flat, x, y, vol, pitch, mute } */
export function addHeart(s, id, o) { const p = s.prop(id), h = { id, p, bpm: 60, ph: Math.random(), vol: 1, pitch: 1, ...o }; if (p) { h.x = p.x + 14; h.y = p.y + 10; } (s.hearts ??= []).push(h); return h; }
export function beatHearts(s, dt) {
  for (const m of s.hearts || []) { if (m.flat) { m.ft = (m.ft || 0) + dt; continue; } m.ph += dt * m.bpm / 60; if (m.ph >= 1) { m.ph %= 1; m.kick = 1; const d = Math.abs((m.x ?? s.player.cx) - (s.manualX ?? s.cx + 213)); if (!m.mute && d < 330) sfx('beep', m.vol * (1 - d / 360) ** 1.5, m.pitch); if (m.vary) m.bpm = m.base + (Math.random() - .5) * m.vary; } m.kick = max(0, (m.kick || 0) - dt * 4); }
}
export function drawHearts(ctx, cam, s) { for (const m of s.hearts || []) if (m.p && !m.p.hide && !m.off) { drawEcg(ctx, m.p.x + 4 / U - cam.x, m.p.y + 4 / U - cam.y, 34, 20, m, m.gold ? '#f0c45e' : '#3fe08a'); } }

// ───────── 이음새 ─────────
/** 배관의 이음새. k: 빛나는 정도, last: 마지막으로 빛난 자리(뱀이 나올 틈) */
export function drawJoint(ctx, cam, j, k, last = false, t = 0) {
  if (k <= .02) return; const x = j[0] - cam.x, y = j[1] - cam.y; ctx.globalAlpha = min(1, k * 1.4); ctx.fillStyle = GOLD[2]; ctx.dots(x, y, -9, -5, 18, 10); ctx.fillStyle = GOLD[3]; ctx.dots(x, y, -8, -4, 16, 8); ctx.fillStyle = GOLD[4]; ctx.dots(x, y, -6, -2, 12, 4); ctx.globalAlpha = 1;
  if (last) { const o = Math.floor(t * 30) % 2; ctx.fillStyle = '#fff'; ctx.dots(x, y, -5 + o, -1, 10, 2); }
  ctx.globalCompositeOperation = 'lighter'; glow(ctx, x, y, last ? 46 : 28, '#e0a040', k); ctx.globalCompositeOperation = 'source-over';
}
/** 벽의 배관 한 줄과 이음새 */
export function drawPipe(ctx, cam, pts, joints) {
  const f = (c, x, y, w, h) => { ctx.fillStyle = c; ctx.fillRect(x - cam.x, y - cam.y, w, h); };
  for (let i = 1; i < pts.length; i++) { const [x0, y0] = pts[i - 1], [x1, y1] = pts[i], v = x0 === x1, a = min(v ? y0 : x0, v ? y1 : x1), l = Math.abs(v ? y1 - y0 : x1 - x0); for (const [o, w, c] of [[-6, 12, '#0b1215'], [-5, 10, '#48645f'], [-3.4, 2, '#b9cdb8'], [-1.4, 1.4, '#7d9a8c'], [2.6, 2.4, '#2a3d40']]) v ? f(c, x0 + o, a - 5, w, l + 10) : f(c, a - 5, y0 + o, l + 10, w); }
  for (const [x, y, dx, dy] of joints) { const side = dy ? 1 : 0, w = side ? 15 : 12, h = side ? 12 : 15; f('#0b1215', x - w / 2 - .7, y - h / 2 - .7, w + 1.4, h + 1.4); f('#5d7a72', x - w / 2, y - h / 2, w, h); f('#b9cdb8', x - w / 2, y - h / 2, w, 1.4); f('#2a3d40', x - w / 2, y + h / 2 - 2, w, 2); f('#0b1215', x - 3.4, y - 2, 6.8, 4); }
}
