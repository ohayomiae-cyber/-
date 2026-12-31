// 이미지 · 아틀라스 · 폰트 로딩, 그리고 도트 전용 그리기 함수들
const base = new URL('../../assets/', import.meta.url);
import { U } from './view.js';
export const img = {};
export let atlas = null;

const IMAGES = ['title', 'hero', 'mate', 'pal', 'duo', 'chief', 'shade', 'soul', 'vendor', 'gateman', 'signal', 'janus', 'janus2', 'tiles', 'props', 'fx', 'asclepius', 'sickbed', 'bed', 'stitch', 'drip', 'viper', 'apollo', 'apollo2', 'wings', 'shaft', 'sun', 'crow', 'cymbal', 'puppet', 'hunter', 'stair', 'lykeios', 'm_plat', 'm_tunnel', 'm_hall', 'm_ward', 'm_plant', 'sky', 'sky_lit', 'colossus', 'far', 'mid', 'near', 'fore', 'd_sky0', 'd_sky1', 'd_sky2', 'd_sky3', 'd_colossus', 'd_far', 'd_mid', 'd_near', 'd_row', 'd_hall', 'd_seats', 'demeter', 'demeter2', 'hound', 'farmer', 'moth', 'wheelbot', 'crew', 'wheat', 'd_sky4', 'd_hill', 'd_ranks', 'd_mill', 'c_far', 'c_arch', 'c_near', 'c_dock', 'charon', 'charon2', 'dragon', 'drakemane', 'drakeclaw', 'coat', 'barnacle', 'hawser', 'diver', 'argus', 'argus2', 'docker', 'brakeman', 'semaphor', 'y_sky', 'y_far', 'y_mid', 'y_near', 'y_shed', 'serpent'];
const FONTS = [['Galmuri7', 'Galmuri7'], ['Galmuri9', 'Galmuri9'], ['Galmuri11', 'Galmuri11'], ['Galmuri11B', 'Galmuri11-Bold']];

export async function loadAssets(onProgress) {
  let done = 0; const total = IMAGES.length + FONTS.length + 1, tick = () => onProgress?.(++done / total);
  const image = n => new Promise((ok, no) => { const i = new Image(); i.onload = () => { img[n] = i; tick(); ok(); }; i.onerror = () => no(new Error(n + '.png')); i.src = new URL(n + '.png', base); });
  await Promise.all([
    fetch(new URL('atlas.json', base)).then(r => r.json()).then(j => { atlas = j; tick(); }),
    ...IMAGES.map(image),
    ...FONTS.map(([n, f]) => new FontFace(n, `url(${new URL('fonts/' + f + '.woff2', base)})`).load().then(f => document.fonts.add(f)).catch(() => { }).then(tick)),
  ]);
  for (const n of ['hero', 'gateman', 'signal', 'janus', 'janus2', 'shade', 'bed', 'stitch', 'drip', 'viper', 'apollo', 'apollo2', 'wings', 'crow', 'cymbal', 'puppet', 'lykeios', 'demeter', 'demeter2', 'hound', 'farmer', 'moth', 'wheelbot', 'charon', 'charon2', 'coat', 'barnacle', 'hawser', 'diver', 'argus', 'argus2', 'docker', 'brakeman', 'semaphor', 'serpent']) img[n + '_white'] = tint(img[n], '#ffffff');
  img.drakeclaw_dim = wash('drakeclaw', '#170a26', .5); img.hero_ghost = tint(img.hero, '#1f8f8c'); img.janus_ghost = tint(img.janus, '#4a4478'); img.janus2_ghost = tint(img.janus2, '#a02a2c'); img.gateman_sign = tint(img.gateman, '#8f2419'); img.signal_sign = tint(img.signal, '#8f2419'); img.shade_sign = tint(img.shade, '#5a4f8c'); for (const n of ['bed', 'stitch', 'drip', 'viper', 'crow', 'cymbal', 'puppet', 'hound', 'farmer', 'moth', 'wheelbot']) img[n + '_sign'] = tint(img[n], '#8a6428'); for (const n of ['coat', 'barnacle', 'hawser', 'docker', 'brakeman', 'semaphor']) img[n + '_sign'] = tint(img[n], '#1f7f80');
}

export function makeCanvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.imageSmoothingEnabled = false; return [c, x]; }

/** 그림 전체에 한 가지 색을 옅게 덮은 사본. 평평한 색면은 그대로 평평하다 */
const washes = new Map();
export function wash(name, color, a) { const k = name + color + a; let c = washes.get(k); if (!c) { const s = img[name]; let x;[c, x] = makeCanvas(s.width, s.height); x.drawImage(s, 0, 0); x.globalCompositeOperation = 'source-atop'; x.globalAlpha = a; x.fillStyle = color; x.fillRect(0, 0, c.width, c.height); washes.set(k, c); } return c; }

function tint(src, color) {
  const [c, x] = makeCanvas(src.width, src.height);
  x.drawImage(src, 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = color; x.fillRect(0, 0, c.width, c.height);
  return c;
}

// ctx 자리에 Pen 이 오면 좌표는 세계 단위, 캔버스가 오면 도트 단위다. 그림의 크기는 언제나 원래 도트 그대로다.
const at = (c, v) => Math.round(v * (c.U || 1)), raw = c => c.g || c;

/** 코드가 부른 장면 번호 → 실제 그림의 몇 번째 장인지. 그림 장수가 기대(base)와 달라도 고르게 나눠 쓴다 */
export function frameOf(name, anim, frame) {
  const a = atlas.chars[name].anims[anim], n = a.base || a.n, f = /^(run|walk|idle|stand)/.test(anim) ? ((frame | 0) % n + n) % n : Math.max(0, Math.min(n - 1, frame | 0)); return n === a.n ? f : Math.min(a.n - 1, Math.floor((f + .5) * a.n / n));
}
/** 손, 눈, 등불처럼 그림에 딸린 자리. 발 기준 세계 단위 */
export function anchor(name, anim, frame, key) { return atlas.chars[name].anims[anim].pts?.[frameOf(name, anim, frame)]?.[key]; }
export const frames = (name, anim) => { const a = atlas.chars[name].anims[anim]; return a.base || a.n; };
export const propSize = n => atlas.props[n].slice(2).map(v => v / U);

/** 캐릭터 한 장면. (x, y) = 발 중앙. 장면마다 크기가 달라도 된다. turn: 90도 단위 회전(공중제비), pivot: 도는 가운데가 발에서 얼마나 위인가(도트) */
export function drawChar(ctx, name, anim, frame, x, y, face, { sheet = '', alpha = 1, turn = 0, pivot = 44 } = {}) {
  const [sx, sy, w, h, ox, oy] = atlas.chars[name].anims[anim].f[frameOf(name, anim, frame)], g = raw(ctx);
  g.save(); g.globalAlpha = alpha; g.translate(at(ctx, x), at(ctx, y)); if (face < 0) g.scale(-1, 1); if (turn) { g.translate(0, -pivot); g.rotate(turn * Math.PI / 2); g.translate(0, pivot); }
  g.drawImage(img[name + sheet], sx, sy, w, h, -ox, -oy, w, h); g.restore();
}

export function drawProp(ctx, name, x, y, flip = false) { const [sx, sy, w, h] = atlas.props[name], g = raw(ctx), X = at(ctx, x), Y = at(ctx, y); if (!flip) { g.drawImage(img.props, sx, sy, w, h, X, Y, w, h); return; } g.save(); g.translate(X + w, Y); g.scale(-1, 1); g.drawImage(img.props, sx, sy, w, h, 0, 0, w, h); g.restore(); }

/** 소품의 바깥에 밝은 테두리를 한 도트 두르고, 배경에 묻히지 않게 어두운 줄을 한 번 더 두른다. 안쪽 구멍과 좁은 틈에는 그리지 않아 모양이 그대로 남는다 */
const rims = new Map();
export function drawRim(ctx, name, x, y, color, edge = '#04070c') {
  const M = 5, key = name + color + edge; let c = rims.get(key);
  if (!c) {
    const [sx, sy, sw, sh] = atlas.props[name], w = sw + M * 2, h = sh + M * 2; let g;[c, g] = makeCanvas(w, h); g.drawImage(img.props, sx, sy, sw, sh, M, M, sw, sh); const px = g.getImageData(0, 0, w, h).data;
    const near = (m, v) => m.map((q, i) => { const X = i % w; return q === v || X && m[i - 1] === v || X < w - 1 && m[i + 1] === v || m[i - w] === v || m[i + w] === v ? v : q; }); let m = new Uint8Array(w * h).map((_, i) => px[i * 4 + 3] ? 1 : 0); m = near(near(near(near(m, 1), 1), 0), 0);
    const out = new Uint8Array(w * h), todo = [0]; while (todo.length) { const i = todo.pop(); if (i < 0 || i >= w * h || out[i] || m[i]) continue; out[i] = 1; const X = i % w; if (X) todo.push(i - 1); if (X < w - 1) todo.push(i + 1); todo.push(i - w, i + w); }
    let q = out.map(v => 1 - v); for (const s of [color, edge]) { const n = near(q, 1); g.fillStyle = s; n.forEach((v, i) => { if (v && !q[i]) g.fillRect(i % w, i / w | 0, 1, 1); }); q = n; } rims.set(key, c);
  }
  raw(ctx).drawImage(c, at(ctx, x) - M, at(ctx, y) - M);
}

/** 이펙트 프레임. (x, y) = 중심 */
export function drawFx(ctx, name, frame, x, y, face = 1) {
  const f = atlas.fx[name]; if (frame >= f.n) return; const g = raw(ctx);
  g.save(); g.translate(at(ctx, x), at(ctx, y)); if (face < 0) g.scale(-1, 1); g.drawImage(img.fx, f.x + (frame | 0) * f.w, f.y, f.w, f.h, -(f.w >> 1), -(f.h >> 1), f.w, f.h); g.restore();
}

// ── 글자: 도트 폰트를 1비트로 잘라 캐시 (번짐 없음) ──
const SIZE = { Galmuri7: 8, Galmuri9: 10, Galmuri11: 12, Galmuri11B: 12 }, cache = new Map();
export function text(ctx, str, x, y, { font = 'Galmuri11', color = '#e4e7df', outline = '#04070c', align = 'left', alpha = 1, scale = 1 } = {}) {
  str = String(str); const key = font + color + outline + str; let t = cache.get(key);
  if (!t) {
    const s = SIZE[font], [m, mx] = makeCanvas(1, 1); mx.font = `${s}px ${font}`; const w = Math.ceil(mx.measureText(str).width) + 4, h = s + 6;
    const [a, ax] = makeCanvas(w, h); ax.font = `${s}px ${font}`; ax.textBaseline = 'alphabetic'; ax.fillStyle = color; ax.fillText(str, 2, s);
    const d = ax.getImageData(0, 0, w, h); for (let i = 3; i < d.data.length; i += 4) d.data[i] = d.data[i] > 110 ? 255 : 0; ax.putImageData(d, 0, 0);
    if (outline) { const o = tint(a, outline), [b, bx] = makeCanvas(w, h); for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]]) bx.drawImage(o, i, j); bx.drawImage(a, 0, 0); t = b; } else t = a;
    if (cache.size > 400) cache.clear(); cache.set(key, t);
  }
  const w = t.width * scale, dx = align === 'center' ? -w / 2 : align === 'right' ? -w + 2 : -2 * scale;
  const g = raw(ctx); g.globalAlpha = alpha; g.drawImage(t, at(ctx, x) + Math.round(dx), at(ctx, y), w, t.height * scale); g.globalAlpha = 1;
  return w - 4 * scale;
}
export const textWidth = (str, font = 'Galmuri11') => { const [, x] = makeCanvas(1, 1); x.font = `${SIZE[font]}px ${font}`; return Math.ceil(x.measureText(str).width); };

// ── 빛: 점을 흩뿌리지 않는 매끄러운 원. 도트 격자 위에서만 계산한다 ──
const glows = new Map();
export function glow(ctx, x, y, r, color, alpha = 1) {
  r = at(ctx, r); const key = color + r; let g = glows.get(key);
  if (!g) {
    let gx;[g, gx] = makeCanvas(r * 2, r * 2); const d = gx.createImageData(r * 2, r * 2), n = parseInt(color.slice(1), 16);
    for (let j = 0; j < r * 2; j++) for (let i = 0; i < r * 2; i++) { const q = Math.hypot(i - r + .5, j - r + .5) / r, k = (j * r * 2 + i) * 4; const v = q < 1 ? (1 - q) ** 1.7 * .62 : 0; d.data[k] = n >> 16; d.data[k + 1] = n >> 8 & 255; d.data[k + 2] = n & 255; d.data[k + 3] = Math.round(v * 255); }
    gx.putImageData(d, 0, 0); glows.set(key, g);
  }
  const c = raw(ctx); c.globalAlpha = Math.min(1, alpha); c.drawImage(g, at(ctx, x) - r, at(ctx, y) - r); c.globalAlpha = 1;
}
