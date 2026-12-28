// 이미지 · 아틀라스 · 폰트 로딩, 그리고 도트 전용 그리기 함수들
const base = new URL('../../assets/', import.meta.url);
export const img = {};
export let atlas = null;

const IMAGES = ['hero', 'mate', 'shade', 'soul', 'gateman', 'janus', 'tiles', 'props', 'fx', 'm_plat', 'm_tunnel', 'm_hall', 'sky', 'sky_lit', 'colossus', 'far', 'mid', 'near', 'fore'];
const FONTS = [['Galmuri7', 'Galmuri7'], ['Galmuri9', 'Galmuri9'], ['Galmuri11', 'Galmuri11'], ['Galmuri11B', 'Galmuri11-Bold']];

export async function loadAssets(onProgress) {
  let done = 0; const total = IMAGES.length + FONTS.length + 1, tick = () => onProgress?.(++done / total);
  const image = n => new Promise((ok, no) => { const i = new Image(); i.onload = () => { img[n] = i; tick(); ok(); }; i.onerror = () => no(new Error(n + '.png')); i.src = new URL(n + '.png', base); });
  await Promise.all([
    fetch(new URL('atlas.json', base)).then(r => r.json()).then(j => { atlas = j; tick(); }),
    ...IMAGES.map(image),
    ...FONTS.map(([n, f]) => new FontFace(n, `url(${new URL('fonts/' + f + '.woff2', base)})`).load().then(f => document.fonts.add(f)).catch(() => { }).then(tick)),
  ]);
  for (const n of ['hero', 'gateman', 'janus', 'shade']) img[n + '_white'] = tint(img[n], '#ffffff');
  img.hero_ghost = tint(img.hero, '#1f8f8c'); img.janus_ghost = tint(img.janus, '#4a4478');
}

export function makeCanvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.imageSmoothingEnabled = false; return [c, x]; }

function tint(src, color) {
  const [c, x] = makeCanvas(src.width, src.height);
  x.drawImage(src, 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = color; x.fillRect(0, 0, c.width, c.height);
  return c;
}

/** 캐릭터 프레임. (x, y) = 발 중앙. turn: 90도 단위 회전(공중제비) */
export function drawChar(ctx, name, anim, frame, x, y, face, { sheet = '', alpha = 1, turn = 0 } = {}) {
  const c = atlas.chars[name], a = c.anims[anim], f = /^(run|walk|idle|stand)/.test(anim) ? (frame | 0) % a.n : Math.max(0, Math.min(a.n - 1, frame | 0));      // 도는 동작은 되풀이, 나머지는 마지막 장면에서 멈춤
  ctx.save(); ctx.globalAlpha = alpha; ctx.translate(Math.round(x), Math.round(y));
  if (face < 0) ctx.scale(-1, 1);
  if (turn) { ctx.translate(0, -27); ctx.rotate(turn * Math.PI / 2); ctx.translate(0, 27); }
  ctx.drawImage(img[name + sheet], f * c.w, a.row * c.h, c.w, c.h, -c.ox, -c.oy, c.w, c.h);
  ctx.restore();
}

export function drawProp(ctx, name, x, y, flip = false) { const p = atlas.props[name]; if (flip) { ctx.save(); ctx.translate(Math.round(x) + p[2], Math.round(y)); ctx.scale(-1, 1); ctx.drawImage(img.props, p[0], p[1], p[2], p[3], 0, 0, p[2], p[3]); ctx.restore(); return; } ctx.drawImage(img.props, p[0], p[1], p[2], p[3], Math.round(x), Math.round(y), p[2], p[3]); }

/** 이펙트 프레임. (x, y) = 중심 */
export function drawFx(ctx, name, frame, x, y, face = 1, ang = 0) {
  const f = atlas.fx[name]; if (frame >= f.n) return;
  ctx.save(); ctx.translate(Math.round(x), Math.round(y)); if (face < 0) ctx.scale(-1, 1); if (ang) ctx.rotate(ang);
  ctx.drawImage(img.fx, f.x + (frame | 0) * f.w, f.y, f.w, f.h, -(f.w >> 1), -(f.h >> 1), f.w, f.h); ctx.restore();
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
  ctx.globalAlpha = alpha; ctx.drawImage(t, Math.round(x + dx), Math.round(y), w, t.height * scale); ctx.globalAlpha = 1;
  return w - 4 * scale;
}
export const textWidth = (str, font = 'Galmuri11') => { const [, x] = makeCanvas(1, 1); x.font = `${SIZE[font]}px ${font}`; return Math.ceil(x.measureText(str).width); };

// ── 빛: 계단식으로 끊은 원형 광원 ──
const glows = new Map(), BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
export function glow(ctx, x, y, r, color, alpha = 1) {
  const key = color + r; let g = glows.get(key);
  if (!g) {
    let gx;[g, gx] = makeCanvas(r * 2, r * 2); const d = gx.createImageData(r * 2, r * 2), n = parseInt(color.slice(1), 16);
    for (let j = 0; j < r * 2; j++) for (let i = 0; i < r * 2; i++) {
      const q = Math.max(0, 1 - Math.hypot(i - r + .5, j - r + .5) / r), v = Math.floor(q * q * 5 + BAYER[(j & 3) * 4 + (i & 3)] / 16 * .9) / 5, k = (j * r * 2 + i) * 4;
      d.data[k] = n >> 16; d.data[k + 1] = n >> 8 & 255; d.data[k + 2] = n & 255; d.data[k + 3] = v * 150;
    }
    gx.putImageData(d, 0, 0); glows.set(key, g);
  }
  ctx.globalAlpha = alpha; ctx.drawImage(g, Math.round(x - r), Math.round(y - r)); ctx.globalAlpha = 1;
}
