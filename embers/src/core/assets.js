// 이미지 · 아틀라스 · 폰트 로딩, 그리고 도트 전용 그리기 함수들
const base = new URL('../../assets/', import.meta.url);
import { U } from './view.js';
export const img = {};
export let atlas = null;

/** 처음 받아 둔 그림(아직 펼치지 않은 PNG). img 에는 펼친 것이 있으면 펼친 것, 없으면 이것이 들어 있다 */
const raw = {}, url = n => new URL(n + '.png', base);
const FONTS = [['Galmuri7', 'Galmuri7'], ['Galmuri9', 'Galmuri9'], ['Galmuri11', 'Galmuri11'], ['Galmuri11B', 'Galmuri11-Bold']];

/** names: 받을 그림, first: 첫 화면에서 바로 쓸 그림 */
export async function loadAssets(names, first, onProgress) {
  let done = 0; const total = names.length + FONTS.length + 1, tick = () => onProgress?.(++done / total);
  const image = n => new Promise((ok, no) => { const i = new Image(); i.onload = () => { img[n] = raw[n] = i; tick(); ok(); }; i.onerror = () => no(new Error(n + '.png')); i.src = url(n); });
  await Promise.all([
    fetch(new URL('atlas.json', base)).then(r => r.json()).then(j => { atlas = j; tick(); }),
    ...names.map(image),
    ...FONTS.map(([n, f]) => new FontFace(n, `url(${new URL('fonts/' + f + '.woff2', base)})`).load().then(f => document.fonts.add(f)).catch(() => { }).then(tick)),
  ]);
  shelf.take(first, true); for (const t0 = performance.now(); !shelf.ready(first, false) && performance.now() - t0 < 8000;) await new Promise(r => setTimeout(r, 16));
}

// ── 그림 선반: PNG 는 켤 때 모두 받아 두지만, 펼친 그림은 도트마다 4바이트라 전부 올려 두면 느린 기기가 버티지 못한다. 그래서 지금 있는 스테이지에서 쓰는 것만 펼쳐 둔다. ──
// 펼치는 일은 게임과 따로 돌아가므로 화면이 멈추지 않는다. 선반에 없는 그림을 찍어도 브라우저가 그 자리에서 펼쳐 그리므로 잠깐 느려질 뿐 틀리지는 않는다.
const state = new Map(); let want = new Set(), line = [], busy = 0, lanes = 1, cold = [];            // state: 그림마다 'busy' | 'open' | 'fail', cold: 펼쳤지만 아직 그래픽 장치에 올리지 않은 것
const unfold = async n => { try { const r = await fetch(url(n), { cache: 'force-cache' }); if (!r.ok) throw r; return await createImageBitmap(await r.blob()); } catch { try { return await createImageBitmap(raw[n]); } catch { return null; } } };
function pump() {
  while (busy < lanes && line.length) { const n = line.shift(); if (state.has(n) || !raw[n]) continue; busy++; state.set(n, 'busy'); unfold(n).then(b => { busy--; if (!b) state.set(n, 'fail'); else if (!want.has(n)) { b.close(); state.delete(n); } else { img[n] = b; state.set(n, 'open'); cold.push(n); } pump(); }); }
}
export const shelf = {
  /** 이 그림들을 펼친다. rush: 지금 기다리고 있으니 여럿을 한꺼번에. 아니면 하나씩 천천히 */
  take(names, rush = false) { const q = names.filter(n => !state.has(n)); for (const n of names) want.add(n); if (rush) { lanes = 4; line = [...q, ...line.filter(n => !q.includes(n))]; } else { lanes = busy || line.length ? lanes : 1; line.push(...q.filter(n => !line.includes(n))); } pump(); },
  ready: (names, warm = true) => names.every(n => /open|fail/.test(state.get(n))) && !(warm && cold.some(n => names.includes(n))),
  /** 이 그림들만 남기고 나머지는 내린다. 내린 그림으로 만든 사본도 함께 버린다 */
  keep(names) {
    want = new Set(names); line = line.filter(n => want.has(n)); cold = cold.filter(n => want.has(n)); let out = 0; for (const [n, s] of state) if (s === 'open' && !want.has(n)) { img[n].close(); img[n] = raw[n]; state.delete(n); out++; } if (!out) return;
    stains.clear(); glows.clear(); rims.clear(); for (const [k, [n, c]] of washes) if (!want.has(n)) { washes.delete(k); for (const q in img) if (img[q] === c) delete img[q]; }
  },
  /** 펼친 그림을 한 점씩 찍어 그래픽 장치에 미리 올린다. 싸우다가 처음 나오는 그림 때문에 멈추지 않게 */
  warm(ctx, n = 2) { while (n-- > 0 && cold.length) { const k = cold.shift(); if (state.get(k) === 'open') ctx.drawImage(img[k], 0, 0, 1, 1, 0, 0, 1, 1); } },
  get opened() { return [...state].filter(q => q[1] === 'open').map(q => q[0]); },
};

export function makeCanvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.imageSmoothingEnabled = false; return [c, x]; }

/** 그림 전체에 한 가지 색을 옅게 덮은 사본. 평평한 색면은 그대로 평평하다 */
const washes = new Map();
export function wash(name, color, a) { const k = name + color + a; let c = washes.get(k)?.[1]; if (!c) { const s = img[name]; let x;[c, x] = makeCanvas(s.width, s.height); x.drawImage(s, 0, 0); x.globalCompositeOperation = 'source-atop'; x.globalAlpha = a; x.fillStyle = color; x.fillRect(0, 0, c.width, c.height); washes.set(k, [name, c]); } return c; }

/** 한 가지 색으로 물들인 장면: 맞은 순간의 흰색, 소환진에서 나올 때의 색, 잔상. 찍을 때 그 장면만 만들고 한동안 다시 쓴다 */
const TEAL = '#1f7f80', DYES = { white: {}, sign: { gateman: '#8f2419', signal: '#8f2419', shade: '#5a4f8c', coat: TEAL, barnacle: TEAL, hawser: TEAL, docker: TEAL, brakeman: TEAL, semaphor: TEAL }, ghost: { hero: '#1f8f8c', janus: '#4a4478', janus2: '#a02a2c' }, dim: {} }, PLAIN = { white: '#ffffff', sign: '#8a6428', dim: '#170a26' }, stains = new Map();
function stain(name, sheet, sx, sy, w, h) {
  const key = name + sheet + sx + ',' + sy; let c = stains.get(key); if (c) { stains.delete(key); stains.set(key, c); return c; }
  const kind = sheet.slice(1); let x;[c, x] = makeCanvas(w + 1, h + 1); x.drawImage(img[name], sx, sy, w, h, 0, 0, w, h); x.globalCompositeOperation = 'source-atop'; if (kind === 'dim') x.globalAlpha = .5; x.fillStyle = DYES[kind][name] || PLAIN[kind]; x.fillRect(0, 0, w, h);
  stains.set(key, c); if (stains.size > 160) stains.delete(stains.keys().next().value); return c;
}

function tint(src, color) {
  const [c, x] = makeCanvas(src.width, src.height);
  x.drawImage(src, 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = color; x.fillRect(0, 0, c.width, c.height);
  return c;
}

// ctx 자리에 Pen 이 오면 좌표는 세계 단위, 캔버스가 오면 도트 단위다. 그림의 크기는 언제나 원래 도트 그대로다.
const at = (c, v) => Math.round(v * (c.U || 1)), pen = c => c.g || c;

/** 코드가 부른 장면 번호 → 실제 그림의 몇 번째 장인지. 그림 장수가 기대(base)와 달라도 고르게 나눠 쓴다 */
export function frameOf(name, anim, frame) {
  const a = atlas.chars[name].anims[anim], n = a.base || a.n, f = /^(run|walk|idle|stand)/.test(anim) ? ((frame | 0) % n + n) % n : Math.max(0, Math.min(n - 1, frame | 0)); return n === a.n ? f : Math.min(a.n - 1, Math.floor((f + .5) * a.n / n));
}
/** 손, 눈, 등불처럼 그림에 딸린 자리. 발 기준 세계 단위 */
export function anchor(name, anim, frame, key) { return atlas.chars[name].anims[anim].pts?.[frameOf(name, anim, frame)]?.[key]; }
export const frames = (name, anim) => { const a = atlas.chars[name].anims[anim]; return a.base || a.n; };
export const propSize = n => atlas.props[n].slice(2, 4).map(v => v / U);

/** 캐릭터 한 장면. (x, y) = 발 중앙. 장면마다 크기가 달라도 된다. turn: 90도 단위 회전(공중제비), pivot: 도는 가운데가 발에서 얼마나 위인가(도트) */
export function drawChar(ctx, name, anim, frame, x, y, face, { sheet = '', alpha = 1, turn = 0, pivot = 44 } = {}) {
  const [sx, sy, w, h, ox, oy] = atlas.chars[name].anims[anim].f[frameOf(name, anim, frame)], g = pen(ctx);
  g.save(); g.globalAlpha = alpha; g.translate(at(ctx, x), at(ctx, y)); if (face < 0) g.scale(-1, 1); if (turn) { g.translate(0, -pivot); g.rotate(turn * Math.PI / 2); g.translate(0, pivot); }
  if (!sheet || img[name + sheet]) g.drawImage(img[name + sheet], sx, sy, w, h, -ox, -oy, w, h); else g.drawImage(stain(name, sheet, sx, sy, w, h), 0, 0, w, h, -ox, -oy, w, h); g.restore();
}

export function drawProp(ctx, name, x, y, flip = false) { const [sx, sy, w, h, pg] = atlas.props[name], g = pen(ctx), X = at(ctx, x), Y = at(ctx, y); if (!flip) { g.drawImage(img[pg], sx, sy, w, h, X, Y, w, h); return; } g.save(); g.translate(X + w, Y); g.scale(-1, 1); g.drawImage(img[pg], sx, sy, w, h, 0, 0, w, h); g.restore(); }

/** 소품의 바깥에 밝은 테두리를 한 도트 두르고, 배경에 묻히지 않게 어두운 줄을 한 번 더 두른다. 안쪽 구멍과 좁은 틈에는 그리지 않아 모양이 그대로 남는다 */
const rims = new Map();
export function drawRim(ctx, name, x, y, color, edge = '#04070c') {
  const M = 5, key = name + color + edge; let c = rims.get(key);
  if (!c) {
    const [sx, sy, sw, sh, pg] = atlas.props[name], w = sw + M * 2, h = sh + M * 2; let g;[c, g] = makeCanvas(w, h); g.drawImage(img[pg], sx, sy, sw, sh, M, M, sw, sh); const px = g.getImageData(0, 0, w, h).data;
    const near = (m, v) => m.map((q, i) => { const X = i % w; return q === v || X && m[i - 1] === v || X < w - 1 && m[i + 1] === v || m[i - w] === v || m[i + w] === v ? v : q; }); let m = new Uint8Array(w * h).map((_, i) => px[i * 4 + 3] ? 1 : 0); m = near(near(near(near(m, 1), 1), 0), 0);
    const out = new Uint8Array(w * h), todo = [0]; while (todo.length) { const i = todo.pop(); if (i < 0 || i >= w * h || out[i] || m[i]) continue; out[i] = 1; const X = i % w; if (X) todo.push(i - 1); if (X < w - 1) todo.push(i + 1); todo.push(i - w, i + w); }
    let q = out.map(v => 1 - v); for (const s of [color, edge]) { const n = near(q, 1); g.fillStyle = s; n.forEach((v, i) => { if (v && !q[i]) g.fillRect(i % w, i / w | 0, 1, 1); }); q = n; } rims.set(key, c);
  }
  pen(ctx).drawImage(c, at(ctx, x) - M, at(ctx, y) - M);
}

/** 이펙트 프레임. (x, y) = 중심 */
export function drawFx(ctx, name, frame, x, y, face = 1) {
  const f = atlas.fx[name]; if (frame >= f.n) return; const g = pen(ctx);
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
  const g = pen(ctx); g.globalAlpha = alpha; g.drawImage(t, at(ctx, x) + Math.round(dx), at(ctx, y), w, t.height * scale); g.globalAlpha = 1;
  return w - 4 * scale;
}
export const textWidth = (str, font = 'Galmuri11') => { const [, x] = makeCanvas(1, 1); x.font = `${SIZE[font]}px ${font}`; return Math.ceil(x.measureText(str).width); };

// ── 빛: 점을 흩뿌리지 않는 매끄러운 원. 도트 격자 위에서만 계산한다 ──
const glows = new Map();
export function glow(ctx, x, y, r, color, alpha = 1) {
  r = at(ctx, r); const key = color + r; let g = glows.get(key);
  if (!g) {
    let gx;[g, gx] = makeCanvas(r * 2, r * 2); const d = gx.createImageData(r * 2, r * 2), n = parseInt(color.slice(1), 16);
    const px = new Uint32Array(d.data.buffer), W = r * 2, c = (n & 255) << 16 | n & 0xff00 | n >> 16; px.fill(c);          // 네 귀퉁이가 똑같으므로 한 귀퉁이만 계산한다
    for (let j = 0; j < r; j++) for (let i = 0; i < r; i++) { const q = Math.sqrt((i - r + .5) ** 2 + (j - r + .5) ** 2) / r; if (q >= 1) continue; const v = (Math.round((1 - q) ** 1.7 * .62 * 255) << 24 | c) >>> 0; px[j * W + i] = px[j * W + W - 1 - i] = px[(W - 1 - j) * W + i] = px[(W - 1 - j) * W + W - 1 - i] = v; }
    gx.putImageData(d, 0, 0); glows.set(key, g);
  }
  const c = pen(ctx); c.globalAlpha = Math.min(1, alpha); c.drawImage(g, at(ctx, x) - r, at(ctx, y) - r); c.globalAlpha = 1;
}
