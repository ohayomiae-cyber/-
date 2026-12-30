// ④ 계류장 한복판. 폐선 밑의 잔해를 끌어 올리던 잠수복이 주인공의 허리에 인양 갈고리를 건다. 중간보스 〈계류장의 잠수부〉
import { F, H5, Plan, T, TUNNEL, WET, WL, bulk, clamp, post, quay, steps } from './common.js';
import { Diver, Junk, hose } from '../../game/diver.js';
import { hang } from '../../game/water.js';
import { drip } from '../../game/river.js';
import { drawProp } from '../../core/assets.js';
import { sfx } from '../../core/audio.js';

const W = 56, FY = F * T, C = 27.5 * T, Y = WL * T - 18, ARENA = { x0: 14 * T, x1: 41 * T, y: Y, C }, HALF = 80, TIED = [41 * T - 2 - HALF * 3, 41 * T - 2 - HALF];          // TIED: 묶인 두 배가 떠밀려 오른쪽 부두에 닿은 자리
const p = quay(quay(new Plan(W, H5), 0, 13), 41, W - 1).box(12, 0, 13, F - 8, '#').box(41, 0, 42, F - 8, '#');

/** 물 밑에서 거품 → 납 신발 한 짝 → 잠수모와 공기 호스. 건져 올린 닻을 내버리고 주인공의 허리에 갈고리를 건다 */
function* wake(s) {
  const h = s.player, b = s.suit, [A, B] = b.d, w = s.water, X = C + 12; h.vx = 0; s.focus = { x: C - 26, foot: FY }; h.auto = { x: A.x + 2, v: 84 }; yield () => !h.auto; h.face = 1; yield .4;
  for (let i = 0; i < 10; i++) { w.foam(X, 5); w.spray(X, w.at(X) - 1, 2, 46, 13); if (i % 3 === 0) sfx('drops', .7); yield .15; }
  const q = s.shoe = { x: X, y: w.at(X) + 12 }, x1 = B.x0 + 13; w.splash(X, .7); sfx('row', .7); let t0 = s.t; while (s.t - t0 < .5) { const k = (s.t - t0) / .5; q.x = X + (x1 - X) * k; q.y = w.at(X) + 12 + (B.top(x1) - w.at(X) - 12) * k - Math.sin(k * Math.PI) * 34; yield .008; }
  q.on = B; q.off = x1 - B.x; B.slam(x1, 2.4); B.heel = -.15; sfx('clang', .9, .6); sfx('thud'); s.shake(4); s.fx.dust(x1, B.top(x1)); drip(s, x1, B.top(x1) - 4, 8, 60); yield .95;
  // 뱃전이 가라앉으며 잠수모와 호스가 올라온다
  Object.assign(b, { st: 'show', hidden: false, face: 1, px: C + 2, carry: 0 }); b.act = ['idle', 0]; sfx('surge', .7); w.splash(C, 1.6); t0 = s.t; while (s.t - t0 < 1.15) { const k = (s.t - t0) / 1.15; b.fy = Y + 96 - 61.3 * k * (2 - k); b.act = ['idle', (s.t * 5) % 6]; if (Math.random() < .3) drip(s, b.px + (Math.random() - .5) * 34, b.fy - 80, 1, 18); yield .008; } s.shoe = null; B.heel = 0; w.splash(x1 - 10, .6); sfx('breathOut2', .6, .7);
  t0 = s.t; while (s.t - t0 < .9) { b.act = ['idle', (s.t * 5) % 6]; yield .008; } b.act = ['throw', 0]; yield .22; b.act = ['throw', 1]; b.carry = -1; { const [x, y] = b.at('hand'); s.shots.push(new Junk(x, y - 10, B.x1 + 12, Y + 24, 0, .95)); } sfx('swing', 1, .7); yield .45; b.act = ['throw', 2]; yield .75;          // 건져 올린 닻을 내버린다
  b.act = ['turn', 0]; sfx('creak', .5); yield .28; b.face = -1; b.act = ['aim', 0]; yield .3; b.act = ['aim', 1]; b.lit = 1; sfx('servo', .8, .6); sfx('sonar', .5, 1.4); yield 1.05;
  // 허리에 갈고리가 걸려 물가까지 끌려간다
  const go = [b.px - 24, b.fy - 46], hit = () => [h.cx + 6, h.foot - 27]; b.act = ['throw', 0]; yield .1; b.act = ['throw', 1]; sfx('swing', 1, .7); b.hk = { x: go[0], y: go[1], dx: -1, dy: 0, dir: -1, st: 'fly', n: 0, d: 0 }; t0 = s.t; while (s.t - t0 < .2) { const k = (s.t - t0) / .2, e = hit(); b.hk.x = go[0] + (e[0] - go[0]) * k; b.hk.y = go[1] + (e[1] - go[1]) * k; yield .008; }
  b.hk.st = 'stuck'; sfx('clamp'); sfx('hurt', .6); s.shake(4); s.freeze(.06); s.fx.sparks(...hit(), '#f0c45e', 14, 170); h.pose = ['hurt', 0]; A.heel = .12; sfx('taut'); t0 = s.t; const x0 = h.x, far = C - 70 - h.cx; while (s.t - t0 < .8) { const k = (s.t - t0) / .8; h.x = x0 + far * k * k; [b.hk.x, b.hk.y] = hit(); b.act = ['reel', Math.floor(s.t * 9) % 4]; if (Math.random() < .3) s.fx.dust(h.cx - 8, h.foot); if (Math.floor(k * 4) !== Math.floor((k - .02) * 4)) sfx('row', .5, .8); yield .008; }
  h.pose = ['atk1', 1]; sfx('swing'); yield .07; h.pose = ['atk1', 2]; sfx('parry'); s.freeze(.1); s.shake(5); s.fx.sparks(...hit(), '#dff', 18, 240); A.heel = 0; b.hk.st = 'back'; b.act = ['throw', 2]; t0 = s.t; const [ex, ey] = hit(), hx = h.x; while (s.t - t0 < .34) { const k = (s.t - t0) / .34, [x, y] = b.at('hand'); b.hk.x = ex + (x - ex) * k; b.hk.y = ey + (y - ey) * k - Math.sin(k * Math.PI) * 26; h.x = hx - 46 * k * (2 - k); h.pose = k < .5 ? ['atk1', 3] : ['land', 0]; yield .008; }
  b.hk = null; h.pose = null; h.face = 1; b.act = ['aim', 1]; sfx('brass', .7, .7); s.title = { t: 0, zone: '폐계류장', name: '계류장의 잠수부' }; yield .7; t0 = s.t; while (s.t - t0 < .5) { const k = (s.t - t0) / .5; b.fy = Y + 34.7 + 62 * k * k; yield .008; } w.splash(b.px, 1.3); b.hidden = true; yield .9; begin(s);
}
function begin(s) {
  const b = s.boss = s.suit; b.act = null; b.lit = 0; b.hidden = true; b.next = null; b.set('under'); b.goal = C; b.cd = .5; b.px = C; b.fy = Y + 96; s.shut('L', s.t < 1); s.shut('R', s.t < 1); s.flags.dmet = 1; s.bounds = [ARENA.x0, ARENA.x1]; s.focus = null; s.saved = true;
}

/** 호스로 두 배를 끌어 묶은 채 연결부가 풀린다. 묶인 배는 물살에 떠밀려 오른쪽 부두까지 이어지는 다리가 된다 */
function* down(s) {
  const h = s.player, b = s.suit, [A, B] = b.d, w = s.water; s.msg = s.aside = null; h.vx = 0; s.flags.dived = 1; const deck = b.deck, x0 = b.px, y0 = Math.min(b.fy, Y + 34), D = deck || (b.px < C - 90 ? A : B), side = D === A ? 1 : -1, x1 = deck ? b.px : D.x + side * 34; b.hidden = false; b.face = deck ? b.face : -side; b.act = ['knock', 0]; s.focus = { get x() { return (b.px + C) / 2; }, foot: FY }; b.steam(s, 18, 1.3); sfx('airleak'); yield .55;
  if (!deck) { b.act = ['dragged', 0]; sfx('surge', .8); w.splash(x0, 1.8); let t0 = s.t; while (s.t - t0 < .6) { const k = (s.t - t0) / .6; b.px = x0 + (x1 - x0) * k; b.fy = y0 + (D.top(x1) - y0) * k - Math.sin(k * Math.PI) * 46; yield .008; } b.stand(D, x1); b.act = ['dragged', 1]; b.thud(s, 1.6); yield .5; }
  // 마지막 힘으로 두 배를 끌어당긴다
  b.on = D; b.face = D === A ? 1 : -1; b.act = ['wrap', 0]; sfx('lash', .8); let t0 = s.t; while (s.t - t0 < .5) { b.tie = Math.min(1, (s.t - t0) / .5); yield .008; } b.act = ['wrap', 2]; b.tight = 1; sfx('taut'); sfx('creak'); A.pull = B.pull = 3; A.go(C - HALF - .5, 70); B.go(C + HALF + .5, 70); t0 = s.t; while (B.x0 - A.x1 > 3 && s.t - t0 < 3) { b.act = ['wrap', 2 + Math.floor(s.t * 6) % 2]; b.steam(s, Math.random() < .4 ? 1 : 0, 1); if (Math.random() < .05) sfx('creak', .4); yield .03; }
  sfx('bump'); sfx('thud', .7); s.shake(4); A.slam(A.x1, 1); B.slam(B.x0, 1); w.splash(C, 1.4); A.vx = B.vx = 0; b.act = ['wrap', 4]; yield .7;
  b.act = ['knock', 0]; sfx('snap'); sfx('airleak'); sfx('brass', .8, .6); s.shake(5); s.freeze(.1); b.steam(s, 40, 1.8); { const [x, y] = b.at('valve'); s.fx.sparks(x, y, '#f0c45e', 16, 200); } t0 = s.t; while (s.t - t0 < 1.5) { b.act = ['knock', 1 + Math.floor(s.t * 11) % 2]; b.steam(s, 2, 1.5 - (s.t - t0) * .6); yield .03; }
  sfx('breathOut2', .8, .6); for (const [i, t] of [[0, .3], [1, .34], [2, .42]]) { b.act = ['fold', i]; sfx('cloth', .8); b.steam(s, 5 - i, .7); if (i === 2) { sfx('clang', .5, .7); s.shake(2); D.slam(b.px, .8); s.fx.dust(b.px - 12, b.fy); s.fx.dust(b.px + 14, b.fy); } yield t; } b.act = ['fold', 3]; b.st = 'cut'; s.boss = null; b.limp = 1; yield 1.1;
  // 묶인 배가 떠밀려 간다
  sfx('row', .7); A.pull = B.pull = 2; A.go(TIED[0], 46); B.go(TIED[1], 46); s.focus = { x: C + 60, foot: FY }; yield () => B.x1 > 41 * T - 5; sfx('bump', .9); s.shake(2); B.slam(B.x1, .7); w.splash(41 * T - 2, .8); yield .6; s.open('L'); s.open('R'); h.face = 1; yield .8; s.bounds = null; s.focus = null; s.saved = true;
}
/** 이미 이긴 뒤: 두 배가 묶여 다리가 되어 있다 */
function tied(s) { const b = s.suit, [A, B] = b.d; [A, B].forEach((d, i) => { d.x = d.home = TIED[i]; d.go(TIED[i], 46); }); b.base = [...TIED]; b.on = B; b.stand(B, B.x - 34); b.face = -1; b.st = 'cut'; b.act = ['fold', 3]; b.alive = b.hidden = false; b.tie = b.tight = b.limp = 1; }

export const diver = {
  id: 'diver', parts: [['brass', 45, F, { when: s => s.flags.dived, drop: 120 }]], tune: 'diver', theme: 'canal', amb: 'canal', floor: F, rows: p.rows, start: [2.4, F], air: { ...TUNNEL, dx: 640 }, ...WET,
  water: { y: WL, x0: 14, x1: 41, lamps: [[11, '#ffcf7a'], [43.6, '#ffcf7a']] }, boats: [['lighter', 20.5], ['lighter2', 34.5]],
  props: [post(8.6), ['qPump', 3.6, F], bulk(20, 9), bulk(33.4, 9), ['qCoil', 1.2, F], ['qDrum1', 47, F], post(43.4), ['qSignC', 50, F], ['qPile', 27.1, 22, { far: true }]],
  rings: [[27, 8.4]], cps: [[11, F]], shutters: [['L', 13, F - 7, F - 1, true], ['R', 41, F - 7, F - 1, true]],
  mark: s => s.flags.dived && !s.cutscene ? [48.4, 9.6] : null,
  setup(s) {
    const [A, B] = s.decks, G = 69; A.gear = [['qGrip', -G], ['qPost', 66]]; B.gear = [['qPost', -66, true], ['qGrip', G, true]]; const b = s.suit = new Diver(ARENA, [A, B]); b.stage = s;
    for (const [d, o] of [[A, -G], [B, G]]) s.hooks.push({ kind: 'rail', get x() { return d.x + o; }, get y() { return d.top(d.x + o) - 37; }, on: () => s.boss === b && b.alive && b.rail(d), onHook: () => { sfx('clamp'); return 'brace'; } });
    if (s.flags.dived) { tied(s); s.player.place(A.x, A.top(A.x)); } else if (s.flags.dmet) s.player.place(A.x - 16, A.top(A.x));
  },
  *enter(s) { s.fadeTo = 0; if (s.flags.dmet && !s.flags.dived) { yield .3; begin(s); return; } yield .2; },
  tick(s, dt) {
    steps(s, dt); const h = s.player, b = s.suit; if (s.boss !== b) { b.t += dt; b.ride(); if (b.limp) b.fy = b.deck.top(b.px); } if (s.shoe?.on) { s.shoe.x = s.shoe.on.x + s.shoe.off; s.shoe.y = s.shoe.on.top(s.shoe.x); }
    if (s.cutscene || h.dead) return; if (!s.flags.dmet && !s.flags.dived && h.deck === b.d[0] && h.cx > b.d[0].x - 48) s.run(wake(s)); if (s.flags.dived && h.cx > (W - 2.4) * T) s.leave('lane');
  },
  mid(ctx, cam, s) { hose(ctx, cam, [[4.6 * T, FY - 8], [6 * T, FY - 3], [9 * T, FY - 3], [13.4 * T, FY - 3], [14.2 * T, FY + 3], [14.3 * T, FY + 40]], 7); const q = s.shoe; if (q) drawProp(ctx, 'qShoe', q.x - 12 - cam.x, q.y - 16 - cam.y); },
  fore(ctx, cam, s) { if (s.boss !== s.suit) s.suit.draw(ctx, cam); },
  down,
};
