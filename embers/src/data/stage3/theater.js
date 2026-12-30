// ④ 빈 야외무대. 방음문 안쪽에서는 추격 내내 들리던 소리가 없다. 무대 한가운데에서 돌아보면 아폴론은 이미 객석 맨 뒷줄에 서 있고, 지붕으로 뛰어올랐다가 무대로 뛰어내린다
import { F, H, Plan, T, aside, flyTo, steps } from './common.js';
import { Apollo } from '../../game/apollo.js';
import { Shaft } from '../../game/shaft.js';
import { CORD, cord, drawCord, lay, shine } from '../../game/thread.js';
import { drawBlaze, drawCordToSun, drawNova, drawSun } from '../../game/eclipse.js';
import { drawChar, drawProp, glow } from '../../core/assets.js';
import { U } from '../../core/view.js';
import { ambience, sfx } from '../../core/audio.js';
import { drawGift, gift } from './gift.js';
import { Stage } from '../../game/stage.js';
import icu from '../stage2/icu.js';

const W = 48, L = 9, R = 38, C = 24, FY = F * T, ARENA = { x0: L * T, x1: (R + 1) * T, y: FY }, DEEP = 135, MOON = [28.6, 5], PERCH = [MOON[0] + 76 / 24, MOON[1] + 109 / 24], ZONE = '태양의 신', NAME = '아폴론';
const p = new Plan(W, H).box(0, F, W - 1, H - 1, '#').box(0, 0, L - 1, F - 1, '#').box(R + 1, 0, W - 1, F - 1, '#').box(L, 5, R, 6, 'C').box(L, 0, R, 4, '#');
const abs = Math.abs, sign = Math.sign, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), ease = k => k * k * (3 - 2 * k);
const air = s => s.back.d, MAN = b => ({ get cx() { return b.cx; }, get foot() { return b.fy; }, get top() { return b.fy - 112; } });

/** 객석 맨 뒷줄에 서 있는 먼 그림자. leap 을 켜면 무릎을 굽혔다가 무대 지붕으로 뛰어오른다 */
class Watcher {
  path = 'seats'; t = 0; leap = 0; gone = false;
  constructor(s) { this.s = s; s.back.hunter = this; }
  update(dt) { this.t += dt; if (this.leap && (this.leap += dt) > 1.1) this.gone = true; }
  draw(g, cam) { if (this.gone) return; const [X, Y] = this.s.back.spot('seats', cam), y = Y + 262 - 430 * 187 / 900, k = Math.max(0, this.leap - .34), a = this.leap ? ['leap', this.leap < .26 ? 0 : k < .05 ? 1 : 2] : ['stand', Math.floor(this.t * 3) % 4]; drawChar(g, 'stair', ...a, X + 450, Math.round(y - 620 * k + 180 * k * k), 1); }
}
/** 용접면을 내려 쓰면 창 너머로만 보인다. k: 내려온 정도, shut: 창이 닫힌 정도 */
function visor(g, W, H, k, shut, t) {
  const y0 = Math.round(-(1 - k) * (H + 60)), w = Math.round(Math.min(W * .76, 540) / 2) * 2, h = Math.round(H * .5), x = (W - w) / 2, y = y0 + Math.round(H * .29), cut = 14, m = (c, a, b, d, e) => { g.fillStyle = c; g.fillRect(a, b, d, e); };
  g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.globalCompositeOperation = 'multiply'; m('#58c98a', x, y, w, h); g.globalCompositeOperation = 'lighter'; g.globalAlpha = .07; for (let j = 0; j < h; j++) m('#c8ffe0', x + w * .16 + (h - j) * .6, y + j, 40, 1), m('#c8ffe0', x + w * .16 + 58 + (h - j) * .6, y + j, 10, 1); g.restore();
  const I = '#0a0d11', E = '#161c22', S = '#28313a', D = '#3a4651'; m(I, 0, y0 - 40, W, y - y0 + 40); m(I, 0, y + h, W, H * 2); m(I, 0, y, x, h); m(I, x + w, y, W, h); for (let i = 0; i < cut; i++) for (const [a, b] of [[x, y + i], [x + w - cut + i, y + i], [x, y + h - 1 - i], [x + w - cut + i, y + h - 1 - i]]) m(I, a, b, cut - i, 1);
  for (const [c, o] of [[E, 16], [S, 7]]) { m(c, x - o + 8, y - o, w + o * 2 - 16, 3); m(c, x - o + 8, y + h + o - 3, w + o * 2 - 16, 3); m(c, x - o, y - o + 8, 3, h + o * 2 - 16); m(c, x + w + o - 3, y - o + 8, 3, h + o * 2 - 16); } m(D, x + 14, y + h + 4, w - 28, 1); for (const [a, b] of [[x - 34, y - 26], [x + w + 26, y - 26], [x - 34, y + h + 18], [x + w + 26, y + h + 18]]) { m('#05070a', a - 1, b - 1, 10, 10); m(S, a, b, 8, 8); m(D, a + 1, b + 1, 5, 2); }
  if (shut > 0) { const q = Math.ceil(h / 2 * shut); m('#05070a', x, y, w, q); m('#05070a', x, y + h - q, w, q); }
}

function* meet(s) {
  const h = s.player, w = s.walker, k = s.crow; h.vx = 0; s.flags.saw = 1; s.focus = { x: C * T, foot: FY }; h.auto = { x: (C - 4.6) * T, v: 70 }; yield () => !h.auto; yield .5; h.face = -1; yield .8; sfx('caw', .7); k.pose('caw', 0); yield .15; k.pose('caw', 1); yield .3; k.pose('back', -1, 3); h.face = 1; w.gone = false; yield 2;            // 까마귀가 돌아본 쪽, 맨 뒷줄에 그가 이미 서 있다
  h.pose = ['use', 0]; yield .3; h.hide = true; s.view = { k: 0, shut: 0 }; const was = s.t, v = s.view; while (v.k < 1) { v.k = Math.min(1, (s.t - was) / .3); yield .008; } sfx('clamp'); s.shake(3); yield .35; sfx('breathIn', .8); yield 1; sfx('breathOut', .7); yield .3; w.leap = .001; yield .34; sfx('jump', .7); sfx('swoop', .7); yield .75;          // 용접면 창 너머에서 그가 지붕 위로 뛰어오른다
  while (v.shut < 1) { v.shut = Math.min(1, v.shut + .14); yield .012; } yield .16; s.view = null; h.hide = false; h.pose = null; s.eyeK = 1; yield .35;
  for (const [i, x] of [C - 3, C + 1.6, C + 6.4].entries()) { sfx('thump', .7 + i * .2); s.shake(2 + i); for (let n = 0; n < 16; n++) s.fx.p.push({ x: x * T + (Math.random() - .5) * 60, y: 7 * T + Math.random() * 6, vx: (Math.random() - .5) * 16, vy: 10 + Math.random() * 30, g: 150, l: .7 + Math.random() * .6, c: Math.random() < .5 ? '#6f5a76' : '#a88f9a', z: 1 + (Math.random() * 2 | 0) }); if (!i) k.pose('look', -1, 2); yield .42; }                    // 지붕을 딛는 소리가 머리 위를 지나간다
  yield .3; yield* s.say(h, '여긴 아무도 없어. 이제 피할 이유도 없어.', 1.9); yield .45;
  const b = s.boss = new Apollo(ARENA, (C + 6.6) * T); b.face = -1; b.descend(1.05); yield () => b.st === 'crash'; h.pose = ['land', 0]; yield .45; h.pose = null; yield () => b.st === 'shift'; yield .3; s.title = { t: 0, zone: ZONE, name: NAME }; sfx('bow'); yield 1.9; begin(s);
}
/** 해가 죄어들기 시작하면 까마귀가 먼저 달 그늘로 내려와 숨는다. 다 끝나면 달 위로 돌아간다 */
function cover(s, dt, u) {
  const k = s.crow, on = u && (u.part === 'swell' || u.part === 'burst'); if (on && !k.hid) { k.hid = .001; k.busy = 1; k.pose('fly', -1, 14); sfx('caw', .8); sfx('flap', .5); } if (!k.hid) return; const was = k.hid; k.hid = clamp(k.hid + (on ? dt / .55 : -dt / .8), 0, 1);
  const e = ease(k.hid), x = s.moon.x - s.moonX + PERCH[0] * T; k.x = x + (s.moon.x + 37 - 16 - x) * e; k.y = PERCH[1] * T + (FY - PERCH[1] * T) * e - Math.sin(k.hid * Math.PI) * 18; if (!on && was === 1) { k.pose('fly', -1, 14); sfx('flap', .5); } if (k.hid === 1 && was < 1) { k.face = 1; k.pose('land', 1); } if (!k.hid) { k.busy = 0; k.face = -1; k.x = x; k.y = PERCH[1] * T; k.pose('perch', -1, 1.2); }
}
function begin(s) { const b = s.boss ??= new Apollo(ARENA, (C + 6.6) * T); s.flags.met = 1; b.face = -1; b.set('idle'); b.cd = 1; s.saved = true; }

/** 체력이 반 남았다. 활을 내린 아폴론이 손가락을 한 번 튕기자, 피했던 화살이 등 뒤에서 뽑혀 그의 손으로 돌아간다 */
function* shift(s) {
  const h = s.player, b = s.boss, X0 = ARENA.x0 + 34, X1 = ARENA.x1 - 34, room = e => e > 0 ? X1 - h.cx : h.cx - X0; h.vx = 0; s.shots = s.shots.filter(q => q.stuck); yield .3; yield () => h.ground;
  let q = null, e = 0; for (const a of b.quiver) { const d = sign(h.cx - a.px), gap = abs(h.cx - a.px); if (!a.stuck || a.py < FY - 26 || gap < 40 || room(d) < 130) continue; if (!q || abs(gap - 90) < abs(abs(h.cx - q.px) - 90)) { q = a; e = d; } } if (!q) e = room(1) > room(-1) ? 1 : -1;                    // 주인공 너머 바닥에 꽂힌 화살을 고른다
  const x = clamp(h.cx + e * 168, X0, X1); s.focus = { x: (h.cx + x) / 2, foot: FY }; if (abs(b.px - x) > 24) { b.hopTo(x); yield () => b.st === 'shift'; } b.face = -e; h.face = e; yield .5;
  if (!q) { b.target = [h.cx - e * 96, FY - 1]; b.set('draw'); b.wait = 9; sfx('bow'); yield .55; const a = b.tip(), l = Math.hypot(b.target[0] - a[0], b.target[1] - a[1]); q = new Shaft(a[0], a[1], (b.target[0] - a[0]) / l, (b.target[1] - a[1]) / l, { speed: 820, harmless: true }); b.quiver.push(q); s.shots.push(q); b.shotAng = b.ang; b.set('loose'); sfx('loose'); h.pose = ['land', 0]; yield () => q.stuck; yield .3; h.pose = null; b.set('shift'); }
  q.stay = 1; yield 1; h.face = -e; s.eyes = { x: q.px, until: s.t + 3.4 }; s.focus = { x: q.px + e * 34, foot: FY }; yield 1.3; sfx('pluck', .22); q.light(); yield .8; h.face = e; s.focus = { x: (h.cx + b.px) / 2, foot: FY }; b.pose_ = ['pluck', 0]; yield .75; b.pose_ = ['pluck', 1]; yield .5;
  b.pose_ = ['pluck', 2]; b.sel = q; b.set('pluck'); b.pose_ = null; sfx('pluck'); s.shake(3); q.pull(() => b.at('hand'), s, { speed: 560, done: () => { sfx('thunk', .7); s.fx.sparks(...b.at('hand'), CORD[3], 18, 180); } }); yield () => !q.alive || abs(q.px - h.cx) < 62; h.pose = ['land', 0]; yield () => !q.alive; b.sel = null; b.set('shift'); b.held = 1; b.pose_ = ['catch', 0]; yield .08; b.pose_ = ['catch', 1]; yield .16; b.pose_ = ['catch', 2]; yield .3; h.pose = null; h.face = e; yield .9;
  s.focus = { x: b.px - e * 60, foot: FY }; s.rise = 0; sfx('wind'); b.pose_ = ['call', 0]; b.held = 0; while (s.rise < 1) { b.pose_ = ['call', Math.floor(s.t * 7) % 2]; s.fx.ember(b.px + (Math.random() - .5) * 60, FY - Math.random() * 70); yield .05; }                    // 등 뒤에서 해가 떠오른다
  s.glare = 1; b.look = 2; b.wingT = 0; b.pose_ = null; b.flash = .16; s.fx.wave(b.px, FY - 64); sfx('blaze'); sfx('wings'); s.shake(8); yield 1.5; b.phase = 2; b.broke = 0; b.m = 0; b.hurtSum = 0; b.hum = [1, 1, 1]; b.set('idle'); b.cd = 1; s.saved = 'used';
}

const DOWN = '#5f2223 #7d3327 #3f161c #d9992b #ffd66b'.split(' ');
const feathers = (s, x, y, n) => { for (let i = 0; i < n; i++) s.fx.p.push({ x: x + (Math.random() - .5) * 110, y: y + (Math.random() - .5) * 70, vx: (Math.random() - .5) * 90, vy: -50 + Math.random() * 60, g: 26 + Math.random() * 34, l: 1.1 + Math.random() * 1.7, c: DOWN[Math.random() * 5 | 0], z: 1 + (Math.random() * 3 | 0) }); };
/** 활이 손에서 떨어지고 팽팽했던 현들이 차례로 느슨해진다. 까마귀는 그가 아들의 침상 곁에서 그랬던 것처럼 한참을 기다린다 */
function* down(s) {
  const h = s.player, b = s.boss, k = s.crow; s.msg = s.aside = null; h.vx = 0; s.flags.over = 1; b.down = 1; b.pose_ = ['hurt', 0]; s.cords = b.quiver.filter(q => q.alive && q.stuck).slice(-5).map(q => ({ q, go: 0, k: 0 })); for (const c of s.cords) { c.q.stay = 1; c.q.bare = true; } s.focus = { x: b.px, foot: FY }; yield .2; s.glare = 1.2; b.look = 1; b.px = clamp(b.px, ARENA.x0 + 112, ARENA.x1 - 112); b.face = sign(h.cx - b.px) || 1; h.place(b.px + b.face * 100, FY); h.face = -b.face; s.focus.x = b.px; s.snap(); feathers(s, b.px - b.face * 14, b.fy - 78, 90); sfx('wings'); yield .9;                    // 눈부신 사이에 둘이 떨어진다. 몸이 겹치지 않는다
  b.pose_ = ['hurt', 1]; yield .3; b.pose_ = ['hurt', 2]; yield .3; b.pose_ = ['tired', 0]; yield .22; for (let i = 0; i < 4; i++) { b.pose_ = ['tired', 1 + i % 4]; yield .3; } const a = s.addActor('apollo', b.px / T, F, { fixed: true }); a.face = b.face; a.pose('drop', 0); s.boss = null; s.man = a; yield .32; a.pose('drop', 1); s.bow = { x: a.x + a.face * 22, y: FY - 34, v: 0, i: 0 }; yield () => s.bow.i; yield .5;
  for (const [i, c] of s.cords.entries()) { c.go = 1; sfx('slack', .9, 1 - i * .07); yield .62; } yield .5; a.pose('sit', -1, 2); yield 1.2; k.busy = 1; yield* flyTo(k, a.x - a.face * 38, FY, 1.9, 34); k.face = a.face; k.pose('look', -1, 2); yield 3.6;
  h.auto = { x: clamp(a.x + a.face * 76, ARENA.x0 + 20, ARENA.x1 - 20), v: 70 }; yield () => !h.auto; h.face = -a.face; yield .9; yield* s.say(a, '대답을 못 들었구나.', 2); yield 1.1; yield* s.say(h, '.....', 1.5); yield .4;
  yield* recall(s); yield 1.3; yield* s.say(a, '마지막까지 의사였군.', 2.6); yield 2; h.pose = null; yield .6; yield* gift(s, clamp(a.x + a.face * 136, ARENA.x0 + 20, ARENA.x1 - 20)); s.focus = null; s.saved = true;
}
/** 주인공이 들려준 이야기는 글로 적지 않는다. 그날 집중치료실에서 본 마지막 모습만 소리 없이 지나가고, 무대로 돌아오면 아침이 되어 있다. 서 있던 주인공은 그의 앞에 무릎을 꿇고 있다 */
function* recall(s) {
  const dim = function* (to, dur) { const from = s.dim || 0, t0 = s.t; while (s.dim !== to) { yield .008; s.dim = from + (to - from) * clamp((s.t - t0) / dur, 0, 1); } }; ambience('none'); yield* dim(1, .9);
  const q = s.past = new Stage({ ...icu, enter: null }, { flags: { over: 1 } }), m = q.actors.find(a => a.sheet === 'asclepius'); q.cutscene = true; q.bars = 1; q.fade = 0; for (const v of q.hearts) v.mute = 1; m.pose('clock', 0); q.player.place(m.x - 7.4 * T, m.y); q.player.face = 1; q.focus = { x: m.x, foot: m.y - 26 }; q.snap();
  yield* dim(0, .9); for (let i = 0; i < 2; i++) { sfx('tick', .3, .7); yield .7; } q.focus.foot = m.y; m.pose('close', -1, 1.2); yield 2.2; yield* dim(1, .9);                    // 벽시계를 올려다보고, 환자의 눈을 감겨 준다
  s.past = null; morning(s); s.player.pose = ['down', 0]; s.crow.pose('perch', -1, 1); ambience('dawn'); yield .4; sfx('chirp', .5); yield* dim(0, 1.2);
}
/** 신의 커다란 해가 물러난 자리에 여느 아침 하늘이 온다. 돌아가는 길과 같은 하늘이다 */
const morning = s => { s.rise = 1; s.day = 1; s.back.d.sky = 3; s.back.d.wash = null; };
/** 들어왔던 쪽으로 나간다 */
function* exit(s) { const h = s.player; h.auto = { x: (L + .4) * T, v: 110 }; s.fadeTo = 1; yield .55; s.leave('shopsBack'); yield 9; }

const CUR = [L * T, 7 * T];
export const theater = {
  id: 'theater', tune: 'apollo', theme: 'dawn', skin: 'stage', amb: 'none', floor: F, rows: p.rows, start: [L + 1.4, F], aura: '#5a3a4a', pool: '#8a5a4a', air: { sky: 2, low: DEEP, colossus: false, layers: ['seats'], seats: [C - .5, 26], sx: 325, wash: ['#1c1a44', .3] },
  signs: [['thCurL', L, 7, { far: true }], ['thCurR', R - 4, 7, { far: true }], ['thSpot1', 14, 7], ['thSpot0', 18.6, 7], ['thSpot1', 23, 7], ['thSpot0', 27, 7], ['dkMoon', ...MOON]],
  mark: s => s.flags.over ? [L + 2, 12.6] : null,
  setup(s) {
    const f = s.flags, h = s.player; s.bounds = [ARENA.x0, ARENA.x1]; s.walker = new Watcher(s); s.walker.gone = true; s.crow = s.addActor('crow', ...PERCH, { fixed: true }); s.crow.face = -1; s.crow.pose('perch', -1, 1.2); s.cords = []; s.glare = 0; s.eyeK = 0; s.moon = s.props.find(q => q.n === 'dkMoon'); s.moonX = s.moon.x; s.actors.push({ behind: true, sheet: '', update() {}, draw: (ctx, cam) => drawSun(ctx, cam, s) });
    s.actors.push({ front: true, sheet: '', update() {}, draw: (ctx, cam) => { drawNova(ctx, cam, s); if (!f.saw && !f.met && !f.over && h.cx < (L + 7) * T) drawProp(ctx, 'thCurL', CUR[0] - cam.x, CUR[1] - cam.y); if (s.eyeK > 0) shine(ctx, () => { const x = h.cx + h.face * 6 - cam.x, y = h.foot - 51 - cam.y; glow(ctx, x, y, 26, '#2fe08a', s.eyeK); glow(ctx, x, y, 8, '#c8ffe0', s.eyeK); }); } });                    // 막 뒤에서 걸어 나온다
    if (f.over) { morning(s); const a = s.man = s.addActor('apollo', C + 5, F, { fixed: true }); a.face = -1; a.pose('sit', -1, 2); s.bow = { x: a.x - 22, y: FY, v: 0, i: 1 }; s.crow.busy = 1; s.crow.x = a.x + 38; s.crow.y = FY; s.crow.pose('look', -1, 2); h.place((C - 1) * T, FY); } else if (f.met) h.place((C - 6) * T, FY);
  },
  *enter(s) { ambience(s.flags.over ? 'dawn' : 'none'); s.fadeTo = 0; if (s.flags.met && !s.flags.over) { yield .3; const b = s.boss = new Apollo(ARENA, (C + 6.6) * T); b.face = -1; b.descend(.3); s.title = { t: 0, zone: ZONE, name: NAME }; yield () => b.st === 'shift'; begin(s); return; } yield .3; },
  tick(s, dt) {
    const h = s.player, b = s.boss, f = s.flags, x = h.cx / T, d = air(s), k = s.crow, w = s.bow; steps(s, dt); s.past?.update(dt); s.walker.update(dt); if (s.rise !== undefined && s.rise < 1) s.rise = Math.min(1, s.rise + dt / 2); d.low = Math.round((DEEP - (b ? 26 * (1 - b.hp / b.max) : 0)) * (1 - ease(s.rise ?? 0))); if (s.glare > .5) d.wash = null; s.glare = Math.max(0, s.glare - dt * 1.1); s.eyeK = Math.max(0, s.eyeK - dt * .5);
    if (w && !w.i) { w.v += 620 * dt; w.y += w.v * dt; if (w.y >= FY) { w.y = FY; w.i = 1; sfx('clink'); sfx('slack', .7); s.fx.dust(w.x, FY); } } for (const c of s.cords) if (c.go) c.k = Math.min(1, c.k + dt * 1.7);
    const u = b?.sun; s.sunk = u ? u.k : Math.max(0, (s.sunk || 0) - dt * 1.4); s.up = clamp((s.up || 0) + (u ? dt * 1.15 : s.sunk > 0 ? 0 : -dt * .6), 0, 1); d.low -= Math.round(186 * ease(s.up)) + (s.day ? 128 : 0); { const x = u?.S ? s.moonX + (u.S - 37.3 - s.moonX) * (u.part === 'haul' ? u.k : 1) : s.moon.x + clamp(s.moonX - s.moon.x, -70 * dt, 70 * dt), far = x - s.moon.x; s.moon.x = x; if (!k.busy && !k.hid) k.x += far; if (abs(far) > dt * 20 && s.t % .5 < dt) sfx('clink', .25); if (u?.part === 'hold' && !u.caw) { u.caw = 1; sfx('caw', .8); } }
    if (s.boom !== undefined && (s.boom += dt) > .7) s.boom = undefined; cover(s, dt, u);                    // 소품 달은 천장 레일에 매달려 있어서 뜨거운 바람에 밀려다닌다. 까마귀도 그 위에 앉은 채다
    if (b?.alive && ['draw', 'tri', 'vault'].includes(b.st)) s.eyes = { x: b.px, until: s.t + .3 }; if (!k.busy) { const e = s.eyes?.until > s.t && s.eyes, a = e ? (e.x - k.x) * k.face >= 0 ? 'look' : 'back' : 'perch'; if (!s.cutscene && a !== k.anim) k.pose(a, -1, a === 'perch' ? 1.2 : 3); }                    // 까마귀는 화살이 올 쪽을 먼저 돌아본다
    if (s.cutscene || h.dead) return; if (!f.saw && !f.met && x > C - 5.4) s.run(meet(s)); if (f.over && x < L + 2.2) s.run(exit(s));
  },
  mid(ctx, cam, s) {
    const w = s.bow, a = s.boss?.down ? s.boss.at('grip') : w ? [w.x, w.y - 4] : null; if (a) for (const c of s.cords) drawCord(ctx, cam, lay(cord(a, c.q.tail, c.k * 70, c.go ? 0 : .7, s.t * 90), FY - 1), c.go ? 0 : .95, c.go ? .8 : 1); if (w) drawChar(ctx, 'shaft', 'bow', w.i, w.x - cam.x, w.y - cam.y, 1);
  },
  fore(ctx, cam, s) { drawBlaze(ctx, cam, s); drawCordToSun(ctx, cam, s); },
  last(ctx, cam, s) { drawGift(ctx, cam, s); },
  over(g, s, W, H) {
    const veil = (how, c, a) => { g.globalCompositeOperation = how; g.globalAlpha = a; g.fillStyle = c; g.fillRect(0, 0, W, H); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; }; if (s.day) veil('soft-light', '#ffc48a', .4); if (s.past) { s.past.draw(g); veil('saturation', '#808080', .6); } if (s.dim) veil('source-over', '#04070c', s.dim);
    if (s.view) visor(g, W, H, ease(s.view.k), s.view.shut); if (s.glare > .01) { g.globalAlpha = Math.min(1, s.glare); g.fillStyle = '#fff0c0'; g.fillRect(0, 0, W, H); g.globalAlpha = 1; }
  },
  shift, down,
};
