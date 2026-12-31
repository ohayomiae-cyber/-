import { U, view } from '../core/view.js';
import { drawProp, propSize, text, textWidth } from '../core/assets.js';
import { drawEcg } from './hospital.js';

export const clock = s => `${Math.floor(s / 60)}:${(s % 60).toFixed(1).padStart(4, '0')}`;

/** 네모들이 옆으로 번지며 화면을 덮는다 */
export function wipe(ctx, fade) { if (fade < .02) return; const n = 20, { w, h } = view, k = fade * 1.25; ctx.fillStyle = '#05090f'; for (let y = 0; y < h; y += n) for (let x = 0; x < w; x += n) { const s = Math.round(n * Math.max(0, Math.min(1, k * 1.6 - (x / w) * .6))); if (s > 0) ctx.fillRect(x + (n - s >> 1), y + (n - s >> 1), s, s); } }

export function drawHud(ctx, st) {
  const p = st.player, x = 12, y = 10, W = view.w, f = (c, X, Y, w, h) => { if (w > 0) { ctx.fillStyle = c; ctx.fillRect(X, Y, w, h); } };
  if (st.bars < .5 && !st.def.calm) {
    const L = Math.round(1.48 * p.max), ext = L - 148, part = (a, b, X) => { ctx.save(); ctx.beginPath(); ctx.rect(x + a, y, b - a, 60); ctx.clip(); drawProp(ctx, 'hud', X, y); ctx.restore(); }; part(0, 150, x); if (ext) part(150, 150 + ext, x + ext); part(150 + ext, 240 + ext, x + ext);          // 체력이 늘면 막대도 길어진다
    const w = Math.round(L * p.hp / p.max), lag = Math.round(L * p.hpLag / p.max), low = p.hp <= p.max * .3 && Math.floor(st.t * 5) % 2, ch = st.env.cheats, god = ch?.god, bx = x + 44, by = y + 14;
    f('#f3ead2', bx, by, lag, 8); f(god ? '#8a5a16' : low ? '#a8321f' : '#17756f', bx, by, w, 8); f(god ? '#dca233' : low ? '#e2572f' : '#2fc9b4', bx, by, w, 5); f(god ? '#fff3b8' : low ? '#ffa14a' : '#8ff2e0', bx, by, w, 1); if (god || ch?.power > 1) text(ctx, [god && '무적', ch.power > 1 && `공격력 ${ch.power}배`].filter(Boolean).join(' · '), bx + L + 12, by - 1, { font: 'Galmuri9', color: '#ffe19a' }); for (let i = 1; i * 30 < L - 4; i++) f('#0b1417', bx + i * 30 - 1, by, 1, 8);
    for (let i = 0; i < 3; i++) f(p.hp > i * p.max * .33 ? low ? '#ffa14a' : '#3fe0cb' : '#1c3a3e', x + 16 + i * 6, y + 21, 3, 3);                 // 가면 속 불빛 세 칸
    const pip = (i, on, c, h) => { f('#04070c', bx + i * 26, y + 29, 22, 7); f(on ? c : '#243440', bx + 1 + i * 26, y + 30, 20, 5); if (on) f(h, bx + 1 + i * 26, y + 30, 20, 1); }; pip(0, p.dashCd <= 0 && p.dashes > 0, '#dca233', '#fff3b8'); pip(1, p.snake.state === 'idle', '#a3b8bd', '#ffffff');
  }
  if (st.flags.pulse && (st.bars < .5 || st.showPulse) && !st.noPulse) drawPulse(ctx, st, f);
  if (st.boss && (!st.cutscene || !st.boss.alive)) (st.boss.mini ? drawMini : drawBoss)(ctx, st, st.boss, f);
  if (st.msg && !st.title && !st.card) {
    const a = Math.min(1, st.msg.t * 2), font = 'Galmuri11B', lines = st.wrap(st.msg.s, W - 44, font), w = Math.max(...lines.map(l => textWidth(l, font))), H = 9 + lines.length * 17, X0 = Math.round(W / 2 - w / 2) - 14, Y0 = Math.round(view.h * .2), all = [...st.caps || [], ...st.bubble ? [st.bubble] : []], free = y => y >= 40 && y < view.h - 110 && !all.some(c => X0 < c.x + c.w && X0 + w + 28 > c.x && y - 8 < c.y + c.h && y + H - 4 > c.y), want = [Y0, ...all.flatMap(c => [c.y - H + 1, c.y + c.h + 11])].filter(free).sort((p, q) => Math.abs(p - Y0) - Math.abs(q - Y0))[0] ?? Y0, Y = st.msg.y = Math.round(st.msg.y === undefined ? want : st.msg.y + (want - st.msg.y) * .3); ctx.globalAlpha = a * .75; f('#04070c', X0, Y - 6, w + 28, H); ctx.globalAlpha = 1;
    lines.forEach((l, i) => text(ctx, l, W / 2, Y + i * 17, { font, color: '#efe9cf', align: 'center', alpha: a }));
  }
  if (st.title) drawCard(ctx, st.title, st.title.t);
}

/** 구역에 들어설 때 뜨는 이름 */
export function drawCard(ctx, def, t) {
  if (t > 3.4) return; const a = Math.min(1, t * 2.5, (3.4 - t) * 2), w = textWidth(def.name, 'Galmuri11B') * 2, cx = view.w >> 1, y = Math.round(view.h * .2) - (def.up || 0), l = Math.round(Math.min(1, t * 1.6) * (w / 2 + 40));
  ctx.fillStyle = '#04070c'; const m = l + 48; for (let x = -m; x < m; x += 8) { ctx.globalAlpha = a * .8 * Math.min(1, Math.ceil((m - Math.abs(x + 4)) / 16) / 6); ctx.fillRect(cx + x, y - 8, 8, 63); }          // 뒤의 간판이나 기계에 글자가 묻히지 않게 어두운 띠를 깐다. 양 끝으로 갈수록 옅다
  ctx.globalAlpha = a; ctx.fillStyle = '#b98f2e'; ctx.fillRect(cx - l, y + 48, l * 2, 2); ctx.fillStyle = '#04070c'; ctx.fillRect(cx - l, y + 50, l * 2, 1); ctx.globalAlpha = 1;
  text(ctx, def.zone, cx, y - 2, { color: '#e6c559', align: 'center', alpha: a }); text(ctx, def.name, cx, y + 15, { font: 'Galmuri11B', align: 'center', alpha: a, scale: 2 });
}

const dot = g => ({ set fillStyle(v) { g.fillStyle = v; }, dots: (x, y, dx, dy, w, h) => g.fillRect(x + dx, y + dy, w, h) });          // 화면에 바로 찍는 붓
/** 동료에게서 떼어 온 휴대용 심박계 */
function drawPulse(ctx, st, f) {
  const x = 14, y = 52, v = Math.round(st.pulseV ??= st.flags.pulse || 60), low = v < 40, m = st.hearts.find(h => h.id === 'mine'), k = m?.kick || 0; f('#04070c', x, y, 78, 24); f('#c9c6b0', x + 1, y + 1, 76, 22); f('#efe9d2', x + 1, y + 1, 76, 1); f('#8f8a70', x + 1, y + 21, 76, 2); f('#06120f', x + 4, y + 4, 70, 16);
  if (m) drawEcg(dot(ctx), x + 6, y + 5, 38, 14, m, low ? '#ff8a5a' : '#3fe08a'); const c = k > .3 ? '#ff6a4a' : '#8a2f22', X = x + 47, Y = y + 9; f(c, X, Y, 2, 3); f(c, X + 3, Y, 2, 3); f(c, X, Y + 1, 5, 2); f(c, X + 1, Y + 3, 3, 1); f(c, X + 2, Y + 4, 1, 1); text(ctx, v, x + 72, y + 6, { font: 'Galmuri11B', color: low ? '#ff9a6a' : '#9ff5c8', outline: '', align: 'right' });
}
/** 중간보스의 체력: 한 줄뿐이고, 가운데에 현이 걸려 있다. 절반이 닳으면 현이 다시 그를 끌어올리고 줄이 금빛으로 바뀐다 */
function drawMini(ctx, st, b, f) {
  const T = st.t - (b.barT ??= st.t), sk = b.skin, gone = b.alive ? 0 : b.deadT; if (gone > 1.05) return; const open = ease(T / .45), trem = b.st === 'rage' ? [-1, 1, 0, 1][Math.floor(st.t * 40) % 4] : b.flash > 0 ? Math.floor(st.t * 50) % 2 ? 1 : -1 : 0, H = 8, w = Math.min(300, view.w - 150), hw = Math.round(w / 2 * open), cx = (view.w >> 1) + trem, X = cx - hw, L = hw * 2, Y = view.h - 31 + Math.round((1 - open) * 50 + Math.max(0, gone - .45) ** 2 * 260), S = sk.key + (b.hot ? '2' : ''), k = Math.round(T * 60);
  drawProp(ctx, 'bossFace' + S, cx - 66, Y - 51 + (sk.sink || 0)); f('#0b0a12', X - 3, Y - 3, L + 6, H + 6); const rim = b.hot ? sk.edge2 || ['#b8691a', '#f3b011', '#2a1408'] : sk.edge || ['#4a4570', '#7a74aa', '#15131f']; f(rim[0], X - 2, Y - 2, L + 4, H + 4); f(rim[1], X - 2, Y - 2, L + 4, 1); f('#0b0a12', X - 1, Y - 1, L + 2, H + 2); f(rim[2], X, Y, L, H);
  const v = clamp(b.hp / b.max) * ease((T - .4) / .6), c = b.hot ? sk.hot : sk.cool, q = Math.round(L * v); if (T > 1) f('#f3ead2', X, Y, Math.round(L * clamp(b.hpLag / b.max)), H); f(c[0], X, Y, q, H); f(c[1], X, Y, q, H - 3); f(c[2], X, Y, q, 1); if (q > 2) f('#ffffff', X + q - 2, Y, 2, H - 3);
  if (sk.belt) { const o = Math.floor((st.t * (b.hot ? 46 : 18)) % 9); for (let x = o; x < q - 1; x += 9) { f(c[0], X + x, Y + 1, 2, H - 2); f(c[2], X + x + 2, Y + 1, 1, H - 4); } }          // 선별기의 줄은 돌아가는 벨트다
  else if (sk.tube) {                                                                                                // 잠수부의 줄은 공기 호스다. 방울이 흘러가고, 연결부가 헐거워진 뒤에는 끝에서 김이 샌다
    const n = Math.max(1, q - 4), o = st.t * (b.hot ? 74 : 24); for (let i = 0; i < 16; i++) { const x = (i * 53 + o * (1 + i % 3 * .35)) % n | 0, z = 1 + i % 3; f(i % 2 ? c[2] : c[1], X + x, Y + 1 + i * 5 % 4, z, z); } for (let i = 1; i < 10; i++) f(rim[2], X + Math.round(L * i / 10), Y, 1, i === 5 ? H : 3);
    if (b.hot && T > 1) for (let i = 0; i < 8; i++) { const u = (st.t * 1.9 + i / 8) % 1; f(['#f4faf6', '#b8cccc', '#8aa0a4'][i % 3], X + q + Math.round(u * 26), Y + 2 + i % 3 - Math.round(u * u * 16), 4 - Math.round(u * 3), 4 - Math.round(u * 3)); }
  } else if (b.hot) { let u = null; for (let x = 0; x < q; x++) { const h = Math.round(Math.sin(x * .11) * Math.sin(st.t * 52) * (.8 + (b.flash > 0 ? 2 : 0)) * Math.min(1, Math.sin(x / Math.max(1, q) * Math.PI) * 3)); u ??= h; f('#fffbe0', X + x, Y + 3 + Math.min(h, u), 1, Math.abs(h - u) + 1); u = h; } } else { f('#0b0a12', cx - 2, Y - 2, 5, H + 4); f('#d9992b', cx - 1, Y - 1, 3, H + 2); f('#ffd66b', cx, Y - 1, 1, H + 2); }
  drawProp(ctx, 'bossJaw' + S, X - 25, Y - 12); drawProp(ctx, 'bossJaw' + S, X + L - 12, Y - 12, true); if (gone) for (let i = 0; i < 30; i++) { const r = i * 61 % 30 / 30, y = Y + i % 6 - (50 + i * 29 % 30 * 4) * gone + 420 * gone * gone; if (gone < .5 + r * .5) f(sk.hot[i % 3], X + Math.round(L * (i + .5) / 30 + (r - .5) * 120 * gone), Math.round(y), 3 + i % 3, 2 + i % 3); }
  if (open < 1 || gone) return; text(ctx, b.name, cx, Y + H + 4, { font: 'Galmuri11B', align: 'center', color: b.hot ? '#ffd66b' : sk.text || '#c9c6e8' });
}
/** 보스 체력: 한 줄이 한 페이즈다. 청록 줄이 깨지면 밑에 깔려 있던 붉은 줄이 다시 차오른다. 틀은 역장의 집게와 얼굴 */
const COOL = ['#1d5560', '#37909a', '#a5ece6'], HOT = ['#8f2019', '#e2472b', '#ffb060'], clamp = v => Math.max(0, Math.min(1, v)), ease = v => 1 - (1 - clamp(v)) ** 3;
function drawBoss(ctx, st, b, f) {
  const T = st.t - (b.barT ??= st.t), H = 10, W = view.w, two = b.phase === 2, hot = b.hot ?? b.look === 'janus2', sk = b.skin || { key: '', cool: COOL, hot: HOT, low: ['#c5341f', '#ff8a4a', '#ffe19a'], text: '#f2cf6e', textHot: '#ff9a62' }, half = b.max / 2, S = sk.key + (hot ? '2' : ''), gone = b.alive ? 0 : b.deadT; if (gone > 1.05) return;
  const open = ease(T / .45), trem = b.st === 'shift' && !hot ? [-1, 1, 0, 1][Math.floor(st.t * 40) % 4] : b.flash > 0 ? Math.floor(st.t * 50) % 2 ? 1 : -1 : 0, w = Math.min(420, W - 72), hw = Math.round(w / 2 * open), cx = (W >> 1) + trem, X = cx - hw, Y = view.h - 32 + Math.round((1 - open) * 50 + Math.max(0, gone - .45) ** 2 * 260), L = hw * 2;
  const [fw, fh] = propSize('bossFace' + S).map(v => Math.round(v * U)); drawProp(ctx, 'bossFace' + S, cx - (fw < 110 ? 52 : fw >> 1), Y + 4 - fh);
  const [edge, brass, shade] = sk.frame ? sk.frame[hot ? 1 : 0] : sk.parts ? hot ? ['#a8c4b4', '#5f7a74', '#33454a'] : ['#c9a45e', '#8a6a38', '#4a3820'] : hot ? ['#f6b052', '#e4963e', '#8c4628'] : ['#b08c47', '#a98644', '#6e572e']; f('#12151d', X - 4, Y - 4, L + 8, H + 8); f(brass, X - 3, Y - 3, L + 6, H + 6); f(edge, X - 3, Y - 3, L + 6, 1); f(shade, X - 3, Y + H + 1, L + 6, 2); f('#12151d', X - 1, Y - 1, L + 2, H + 2);
  const line = (v, c, x = X) => { const q = Math.round(L * v); f(c[0], x, Y, q, H); f(c[1], x, Y, q, H - 4); f(c[2], x, Y, q, 1); return q; };
  f(sk.parts ? two ? '#0a1c18' : '#123a30' : two ? '#1c0c12' : '#3c141c', X, Y, L, H); if (!two) f(sk.parts ? '#1d5a48' : '#561c24', X, Y, L, 2);                                             // 아직 남은 다음 줄이 밑에 비친다
  const rise = ease((T - .4) / .6), v = two ? hot ? clamp(b.hp / half) * ease((b.broke - .95) / .8) : 0 : clamp((b.hp - half) / half) * rise, lag = two ? clamp(b.hpLag / half) : clamp((b.hpLag - half) / half); if (rise >= 1 && (!two || b.broke > 1.8)) f('#f3ead2', X, Y, Math.round(L * lag), H);
  const low = two && v < .25 && Math.floor(st.t * 6) % 2, q = line(v, two ? low ? sk.low : sk.hot : sk.cool); if (q > 2) f(two ? '#ffe9b0' : '#eafffb', X + q - 2, Y, 2, H - 3);
  if (two && !hot && b.broke < .1) f('#ffffff', X, Y, L, H); for (let i = 1; i < 10; i++) f('#12151d', X + Math.round(L * i / 10), Y, 1, 3); if (two && sk.parts) { for (let i = 1; i < sk.parts; i++) f('#12151d', X + Math.round(L * i / sk.parts) - 1, Y - 1, 3, H + 2); let u = 0; for (let x = 1; x < q - 1; x++) { const w = ((x / 74 - st.t * 1.1) % 1 + 1) % 1, h = w < .06 ? Math.round(w / .06 * 9) : w < .12 ? Math.round((1 - (w - .06) / .06) * 9) : w > .3 && w < .42 ? 2 : 0; f('#9ff5c8', X + x, Y - 1 - Math.max(h, u), 1, Math.abs(h - u) + 1); u = h; } }          // 둘째 줄은 병동 넷의 박동이다
  else if (sk.strings) for (let j = 0, n = two ? 3 : 1; j < n; j++) {                                                // 아폴론의 줄은 팽팽한 현이다. 1페이즈에는 한 줄, 2페이즈에는 세 줄. 맞거나 튕기면 크게 떨린다
    const a = .7 + (b.hum?.[j] || 0) * 4 + (b.flash > 0 ? 2.4 : 0), y0 = Y + (n < 2 ? 4 : 1 + j * 4); let u = null; for (let x = 0; x < q; x++) { const k = Math.sin(x / Math.max(1, q) * Math.PI), h = Math.round(Math.sin(x * (.09 + j * .03)) * Math.sin(st.t * (44 + j * 13)) * a * Math.min(1, k * 3)); u ??= h; f('#4a1a1c', X + x, y0 + Math.min(h, u) + 1, 1, Math.abs(h - u) + 1); f(two ? ['#fff3b8', '#ffd66b', '#ffb060'][j] : '#fffbe0', X + x, y0 + Math.min(h, u), 1, Math.abs(h - u) + 1); u = h; }
  } else if (sk.wheat && !two) for (let x = 5; x < q - 3; x += 9) {                                                    // 데메테르의 줄에서는 밀이 자란다. 베인 만큼 이삭이 없어진다
    const o = Math.round(Math.sin(st.t * 1.7 - x * .045) * 1.2), h = 6 + x * 7 % 4; f('#12151d', X + x - 1, Y - h, 3, h); f('#7a9a3c', X + x, Y - h + 1, 1, h - 1); for (const [i, c] of [[0, '#ffe9a8'], [1, '#f0c45e'], [2, '#c0893a']]) { f('#12151d', X + x + o - 2, Y - h - 4 + i * 2, 5, 3); f(c, X + x + o - 1, Y - h - 3 + i * 2, 3, 1); f(c, X + x + o, Y - h - 4 + i * 2, 1, 2); }
  } else if (sk.wheat) for (let x = 0; x < q - 1; x += 7) { for (let i = 0; i < H - 1; i++) { const u = X + x + 6 - Math.round(i * .7); if (u < X + q - 1) { f('#6e4a22', u, Y + i, 1, 1); if (u + 1 < X + q - 1) f('#ffe9a8', u + 1, Y + i, 1, 1); } } const h = 1 + (x * 5 + (b.flash > 0 ? Math.floor(st.t * 30) : 0)) % 3; f('#12151d', X + x + 2, Y - h - 1, 2, h + 1); f('#dca23c', X + x + 2, Y - h, 1, h); }          // 둘째 줄은 꼰 짚이다
  else if (sk.tide) { const wave = (x, j) => Math.round((Math.sin(x * .052 - st.t * (two ? 4.6 : 1.7) + j * 2) + Math.sin(x * .021 + st.t * 1.1 + j)) * (two ? 1.9 : 1.2) + (b.flash > 0 ? Math.sin(x * .4 + st.t * 60) * 1.6 : 0)); for (let x = 0; x < q; x++) { const h = 3 + wave(x, 0), g = 1 + wave(x + 40, 1); f('#12151d', X + x, Y - h - 1, 1, 1); f(two ? '#d4454f' : '#7a5fd0', X + x, Y - h, 1, h + 1); f(two ? '#ffcfa0' : '#d2c4ff', X + x, Y - h, 1, 1); f(two ? '#8f2a4c' : '#4b3a94', X + x, Y + 4 - Math.min(2, g), 1, 2 + g); } }          // 카론의 줄에는 물이 찰랑인다. 2페이즈에는 거꾸로 거세게 흐른다
  else if (two) for (let x = 1; x < q - 2; x += 3) { const h = Math.round(Math.abs(Math.sin(x * .37 + st.t * 7) + Math.sin(x * .91 - st.t * 5.3)) * 2.3 - .6); if (h > 0) { f('#e2472b', X + x, Y - h, 3, h); if (h > 2) f('#ffb060', X + x + 1, Y - h + 2, 1, h - 2); } }       // 붉은 줄은 타오른다
  drawProp(ctx, 'bossJaw' + S, X - 16, Y - 11); drawProp(ctx, 'bossJaw' + S, X + L - 15, Y - 11, true);
  const shard = (t, c) => { for (let i = 0; i < 44; i++) { const r = i * 61 % 44 / 44, k = i * 29 % 44 / 44, z = 2 + i % 4, y = Y + 2 + i % 7 - (50 + k * 120) * t + 420 * t * t; if (t < .5 + r * .5) f(c[i % 3], X + Math.round(L * (i + .5) / 44 + (r - .5) * 130 * t), Math.round(y), z + 1, z); } };
  if (two && b.broke < 1) shard(b.broke, sk.cool); if (gone) shard(gone, sk.hot);
  if (open < 1 || gone) return; const n = textWidth(b.name, 'Galmuri11B') / 2; text(ctx, b.name, cx, Y + H + 3, { font: 'Galmuri11B', align: 'center', color: hot ? sk.textHot : sk.text });
  for (const [s, on, c] of [[-1, !two, sk.cool], [1, 1, sk.hot]]) { const x = Math.round(cx + s * (n + 13)), y = Y + H + 11; for (let i = -4; i <= 4; i++) f('#12151d', x - 4 + Math.abs(i), y + i, 9 - Math.abs(i) * 2, 1); for (let i = -3; i <= 3; i++) f(on ? i < 0 ? c[2] : c[1] : '#39414a', x - 3 + Math.abs(i), y + i, 7 - Math.abs(i) * 2, 1); }      // 남은 줄
}
