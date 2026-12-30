// ⑤ 밤나루. 카론에게 그날 밤을 묻고, 점검정의 출항 손잡이를 두 번 당긴다. 보스 〈밤나루의 뱃사공, 카론〉
import { F, H5, Plan, T, TUNNEL, WET, WL, aside, clamp, ease, far, post, quay, steps } from './common.js';
import { Charon } from '../../game/charon.js';
import { murk } from '../../game/murk.js';
import { cord, hang, hitch } from '../../game/water.js';
import { drip } from '../../game/river.js';
import { drawChar, drawProp, glow, img, wash } from '../../core/assets.js';
import { U, view } from '../../core/view.js';
import { ambience, sfx } from '../../core/audio.js';

const W = 80, FY = F * T, C = 730, BASE = [C - 146, C, C + 166], PRE = [355, 483, 632], ARENA = { x0: C - 205, x1: C + 245, y: FY, C }, LEVER = -3, KNOB = [C - 73, C + 73];          // PRE: 나루에 붙어 있을 때, BASE: 물 한가운데로 나갔을 때의 배 자리
const p = quay(new Plan(W, H5 + 3), 0, 17);

/** 그날 밤: 정비반이 떠난 뒤 물가로 내려온 자들. 얼굴은 보이지 않는다 */
const PAST = 'past';
function* tell(s, k) { s[PAST] = { k, t: 0, a: s[PAST]?.a || 0 }; s.plate = 1; yield .5; }
function* back(s) { s[PAST].out = 1; yield .5; s[PAST] = null; s.plate = 0; }

/** 물을 푸며 이야기한다. 어디서 내렸느냐는 말에 손이 멈춘다 */
function* meet(s) {
  const h = s.player, b = s.boat, P = b.d[1], T_ = b.d[0], soul = s.soul; h.vx = 0; s.flags.met = 1; s.focus = { get x() { return s.pan ?? h.cx; }, foot: FY }; s.pan = h.cx; const x0 = h.cx, x1 = PRE[2] - 40, t0 = s.t; while (s.t - t0 < 1.8) { s.pan = x0 + (x1 - x0) * ease((s.t - t0) / 1.8); yield .008; }
  soul.walk(-40, 46); sfx('board', .3); yield 2.6; h.auto = { x: PRE[0] + 8, v: 104 }; const t1 = s.t; while (s.t - t1 < 2.2) { s.pan = x1 + (PRE[1] + 30 - x1) * ease((s.t - t1) / 2.2); yield .008; } yield () => !h.auto; h.auto = { x: P.x + 26, v: 96 }; yield () => !h.auto; h.face = 1; yield .5;
  yield* s.say(h, '철길에서 사람이 떨어진 날, 이 밑을 지나갔다며.', 1.5); yield .5; yield* s.say(b, '떨어지는 건 못 봤다. 작업복 입은 사람들이 널 데려가는 건 봤지.', 1.8); yield* s.say(h, '그건 나도 알아.', 1.1); yield* s.say(b, '그 뒤에 온 놈들은 모르잖아.', 1.6); yield .3;
  yield* tell(s, 0); yield* s.say(b, '작업복들이 떠나자마자, 누가 물가까지 내려왔다.', 1.5); yield* s.say(b, '지팡이를 든 남자가 살아 있었느냐고 묻더군.', 1.7); yield* s.say(h, '……뭐라고 했는데.', 1.1); yield* s.say(b, '아무 말도 안 했다.', 1.2); s[PAST].k = 1; sfx('oar', .6); yield .5; yield* s.say(b, '배를 태워 달라기에 태웠고, 다른 나루에서 내려 줬다.', 1.8); yield* back(s); yield .4;
  yield* s.say(h, '그놈들, 어디서 내렸어?', 1.1); s.bail = 0; b.act = ['halt', 0]; sfx('drops', .6); yield 1.4; b.act = ['halt', 1]; yield* s.say(b, '그날 그자들도 나한테 똑같이 물었다. 네가 어느 쪽으로 갔느냐고.', 2); b.act = ['halt', 0]; yield* s.say(h, '…….', 1.1); b.act = ['halt', 1]; yield* s.say(b, '그땐 입을 다물어서 네가 살았지. 오늘은 네가 물으니 말하라고?', 2.1); b.act = ['halt', 0]; yield 1.1; s.bail = 1; yield .9;
  h.face = -1; yield .5; s.focus = null; s.pan = undefined; s.saved = true;
}
/** 손잡이를 처음 당긴다. 카론이 노를 계류 사슬에 꽂아 배를 붙든다 */
function* first(s) {
  const h = s.player, b = s.boat, [A, P, B] = b.d; h.vx = 0; s.flags.tug = 1; h.auto = { x: A.x + LEVER - 13, v: 80 }; yield () => !h.auto; h.face = 1; h.pose = ['use', 0]; yield .2; h.pose = ['use', 1]; s.lever = 1; sfx('latch'); sfx('servo', .7, .6); s.engine = 1; yield .5; h.pose = null; const f = s.focus = { x: h.cx, foot: FY }; A.pull = 3; A.go(PRE[0] - 13, 40); s.water.foam(A.x1, 8); yield .5;
  { const x0 = f.x, x1 = PRE[1] + 60, t0 = s.t; while (s.t - t0 < .8) { f.x = x0 + (x1 - x0) * ease((s.t - t0) / .8); yield .008; } } s.bail = 0; b.act = ['rise', 0]; yield .16; b.act = ['rise', 1]; sfx('cloth'); yield .16; b.act = ['rise', 2]; yield .2; b.act = ['pin', 0]; sfx('swing', .8, .6); yield .26; b.act = ['pin', 1]; sfx('clang'); sfx('chain'); s.shake(5); s.fx.sparks(b.px - 32, B.top(b.px - 32) - 6, '#ffd9a0', 14, 170); s.freeze(.05); B.slam(b.px - 30, 1.1); s.pinned = 1; yield .1; b.act = ['pin', 2];
  A.go(PRE[0], 90); A.slam(A.x1, .8); P.slam(P.x0, .5); sfx('taut'); s.lever = 0; s.engine = 0; sfx('servo', .4, .4); yield .8; { const x0 = f.x, x1 = (PRE[0] + PRE[2]) / 2, t0 = s.t; while (s.t - t0 < .6) { f.x = x0 + (x1 - x0) * ease((s.t - t0) / .6); yield .008; } } h.face = 1; yield .3;
  yield* s.say(h, '말하기 싫으면 내가 가서 볼게.', 1.5); b.act = ['pin', 3]; yield* s.say(b, '내 배에서 내린 사람 뒤로, 여기서 배를 띄우게 둘 순 없다.', 2); b.act = ['pin', 2]; yield .5; s.focus = null; s.saved = true;
}
/** 두 번째로 당긴다. 카론이 노를 빼 홋줄을 후려치고, 배를 물 한가운데로 밀어낸다 */
function* second(s) {
  const h = s.player, b = s.boat, [A, P, B] = b.d; h.vx = 0; h.auto = { x: A.x + LEVER - 13, v: 80 }; yield () => !h.auto; h.face = 1; h.pose = ['use', 0]; yield .16; h.pose = ['use', 1]; s.lever = 1; sfx('latch'); s.engine = 1; sfx('servo', 1, .7); const f = s.focus = { get x() { return s.pan; }, foot: FY }; s.pan = (PRE[0] + PRE[2]) / 2; A.heel = -.06; s.water.foam(A.x1, 10); yield .5; h.pose = null; sfx('taut'); yield .35;
  b.act = ['pin', 0]; s.pinned = 0; sfx('chain'); s.fx.sparks(b.px - 32, B.top(b.px) - 8, '#ffd9a0', 8, 140); yield .2; b.act = ['sweep', 0]; yield .16; b.act = ['sweep', 1]; sfx('creak'); yield .42; b.act = ['sweep', 2]; sfx('swing', 1, .6); b.arc(118, -34, 84, 116); yield .07; b.act = ['sweep', 3]; yield .08; b.act = ['sweep', 4]; sfx('thump'); s.shake(6); B.slam(b.px - 60, 1.6); A.heel = 0; for (let j = 1; j < 5; j++) b.cords.push({ j, t: -j * .12, did: 1 }); yield .5; h.pose = ['jump', 0]; sfx('jump'); const y0 = h.y, t0 = s.t; while (s.t - t0 < .44) { const k = (s.t - t0) / .44; h.y = y0 - 130 * k * (1 - k); h.pose = k < .5 ? ['jump', 1] : ['fall', 0]; yield .008; } h.y = y0; h.pose = ['land', 0]; sfx('land'); s.lever = 0; s.engine = 0; yield .3; h.pose = null;
  b.act = ['push', 0]; yield .2; b.act = ['push', 1]; yield .2; b.act = ['push', 2]; sfx('creak'); yield .3; b.act = ['push', 3]; sfx('oar'); sfx('row'); s.shake(4); s.water.splash(B.x0 - 6, 1.2); [B, P, A].forEach((d, i) => { d.pull = 2.4; d.go(BASE[2 - i], 210); }); yield .08; b.act = ['push', 4]; s.title = { t: 0, zone: '밤나루', name: '밤나루의 뱃사공, 카론' }; const p0 = s.pan, t1 = s.t; while (s.t - t1 < 2) { const k = ease((s.t - t1) / 2); s.pan = p0 + (C + 20 - p0) * k; if (Math.random() < .2) sfx('creak', .1); yield .008; } b.act = ['push', 5]; yield .24; b.act = ['idle', 0]; yield .5; begin(s);
}
function begin(s) { const b = s.boss = s.boat; b.act = null; b.set('idle'); b.cd = 1; b.d.forEach((d, i) => { d.pull = 0; d.go(BASE[i], 80); }); s.flags.cmet = 1; s.bail = 0; s.pan = undefined; s.focus = null; s.bounds = [300, 1250]; s.saved = true; ambience('night'); }

/** 절반: 뱃등을 불어 끈다. 열차의 창문 빛이 훑고 지나가는 동안 모자와 겉천을 벗어 던지고, 굽었던 허리를 편다 */
function* shift(s) {
  const h = s.player, b = s.boat, B = b.d[2]; s.msg = s.aside = null; h.vx = 0; b.act = ['hurt', 0]; s.focus = { get x() { return clamp(b.px - 26, h.cx - 230, h.cx + 230); }, foot: FY }; yield .3; b.act = ['hurt', 1]; yield .4; b.act = ['turn', 0]; yield .1; b.face = 1; b.act = ['turn', 1]; sfx('cloth', .5); yield .12; b.off = 8;
  b.act = ['blow', 0]; yield .35; b.act = ['blow', 1]; sfx('breathOut2', .7, .6); yield .75; sfx('gust', .8, 1.2); for (let i = 0; i < 9; i++) { b.act = ['blow', 2 + i % 2]; if (i === 3) { s.lamp = 0; sfx('tick'); for (let j = 0; j < 12; j++) s.fx.p.push({ x: lampX(s) + Math.random() * 6, y: lampY(s), vx: 10 + Math.random() * 30, vy: -14 - Math.random() * 26, g: -14, l: .8 + Math.random(), c: ['#8d86a8', '#5d5678', '#3a3452'][j % 3], z: 3 }); } yield .08; } s.dark = 1; ambience('none'); sfx('still'); b.act = ['idle', 0]; yield 1.3;
  b.act = ['turn', 0]; yield .1; b.face = -1; b.act = ['turn', 1]; yield .1; s.back.pass(-1, 6, 700); b.act = ['strip', 0]; sfx('straw', .7); yield .6; b.act = ['strip', 1]; sfx('straw'); yield .55; b.act = ['strip', 2]; sfx('swoop'); sfx('cloth', 1); const [ex, ey] = b.at('eye'); s.off = [{ n: 'qCloak', x: b.px + 14, y: b.fy - 84, vx: 96, vy: -120, t: 0, k: 3 }, { n: 'qHat', x: ex, y: ey - 14, vx: 60, vy: -190, t: 0, k: 2 }]; yield .3; b.act = ['strip', 3]; yield .5; sfx('creak', .8); b.act = ['strip', 4]; sfx('thump', .5); yield .5; b.act = ['strip', 5]; sfx('giant'); sfx('roar', .3); s.shake(7); B.slam(b.px, 2); s.water.splash(B.x0 - 4, 1.2); s.water.splash(B.x1 + 4, 1.2); b.phase = 2; yield 1.1; b.act = ['strip', 6]; yield .45; b.look = 2; b.act = null; b.off = 18; b.set('idle'); b.cd = .8; b.m = 0; b.home(60); s.focus = null; ambience('night');
}
/** 무릎을 꿇는다. 노가 사슬에서 빠지고, 점검정과 카론의 배가 저마다 물살에 떠밀린다 */
function* down(s) {
  const h = s.player, b = s.boat, [A, P, B] = b.d, w = s.water; s.msg = s.aside = null; h.vx = 0; s.flags.cwon = 1; w.calm = 1; if (b.face > 0) b.face = -1; b.act = ['hurt', 0]; s.focus = { get x() { return clamp((b.px + h.cx) / 2, h.cx - 170, h.cx + 170); }, foot: FY }; yield .6; b.act = ['hurt', 1]; yield .5; b.act = ['fall', 0]; sfx('creak'); yield .55; b.act = ['fall', 1]; sfx('cloth', .7); yield .5; b.act = ['fall', 2]; sfx('thud'); s.shake(4); B.slam(b.px, 1.6); yield 1.2;
  sfx('clang', .7, .6); sfx('chain'); b.loose = 1; for (let i = 0; i < 10; i++) drip(s, B.x0 + 8, B.top(B.x0) - 8, 1, 90); yield .5; s.saved = true; s.fadeTo = 1; yield .6; yield* farewell(s);
}
/** 떠나는 점검정에서 케우스를 한 번 던져 카론의 배를 기둥에 다시 묶어 준다 */
function* farewell(s) {
  const h = s.player, b = s.boat, [A, P, B] = b.d; s.boss = null; s.bounds = null; s.gone = 0; s.dark = .5; b.loose = 1; b.look = 2; b.face = -1; b.off = 6; b.act = ['sit', 0]; [A, P, B].forEach((d, i) => { d.pull = 0; d.heel = d.dip = 0; d.vx = 0; d.x = [BASE[0], C - 500, BASE[2]][i]; d.go(d.x, 40); }); P.hide = true; P.x = C + 1600; P.go(P.x, 1); h.pose = null; h.place(A.x + 40, A.top(A.x + 40)); h.deck = A; h.face = 1;
  const f = s.focus = { x: 716, foot: FY }; s.snap(); s.engine = 1; A.go(BASE[0] - 26, 9); B.go(BASE[2] + 46, 20); s.fadeTo = 0; yield 1.5; sfx('creak'); yield .7; const at = () => [B.x - 66, B.top(B.x - 66) - 13]; h.pose = ['throw', 0]; yield .16; sfx('snake'); s.tow = { k: 0, to: at }; let t0 = s.t; while (s.t - t0 < .24) { s.tow.k = (s.t - t0) / .24; yield .008; } s.tow.k = 1; sfx('clamp'); s.shake(2); B.slam(B.x0, .6); yield .3;
  h.pose = ['pull', 0]; sfx('taut'); t0 = s.t; B.go(BASE[2] - 4, 46); while (B.x > BASE[2] + 2 && s.t - t0 < 2) { h.pose = ['pull', Math.floor((s.t - t0) * 3) % 2]; yield .03; } s.tie = { k: 0 }; sfx('lash', .6); t0 = s.t; while (s.t - t0 < .3) { s.tie.k = (s.t - t0) / .3; yield .008; } s.tie.k = 1; sfx('clamp', .7); sfx('taut', .6); B.go(BASE[2], 20); yield .3; h.pose = null; t0 = s.t; while (s.t - t0 < .18) { s.tow.k = 1 - (s.t - t0) / .18; yield .008; } s.tow = null; yield .9;
  h.auto = { x: A.x + LEVER + 14, v: 70 }; yield () => !h.auto; h.face = -1; yield .3; h.pose = ['use', 0]; yield .2; h.pose = ['use', 1]; s.lever = 1; sfx('latch'); sfx('servo', .8, .7); s.full = 1; yield .4; h.pose = null; A.pull = 1; A.go(BASE[0] - 44, 7); yield 1.1; b.act = null; s.speak = 1;
  yield* s.say(b, '오른쪽 물길로 가면 바닥에 걸린다.', 1.7); h.face = 1; yield .5; yield* s.say(h, '……왼쪽?', 1.2); yield* s.say(b, '폐화물 부두까지는.', 1.7); yield .7; h.face = -1; yield .4; A.pull = .9; A.go(200, 74); yield 3.4; s.fadeTo = 1; yield 1.1; s.leave('voyage');
}
const lampX = s => s.boat.d[2].x + 36, lampY = s => { const d = s.boat.d[2]; return d.top(d.x + 52) - 66; };

export const ferry = {
  id: 'ferry', theme: 'canal', amb: 'canal', floor: F, rows: p.rows, deep: 48, start: [2.4, F], air: { ...TUNNEL, dx: 210 }, ...WET,
  water: { y: WL, lamps: [[9, '#ffcf7a']] }, boats: [['tug', PRE[0] / T], ['pontoon', PRE[1] / T], ['ferry', PRE[2] / T]],
  props: [['qName', 3.2, F], post(8.6), ['qCoil', 12, F], ['qBuoy', 14.4, F], ...KNOB.flatMap(x => [far('qPier', (x - 32) / T, H5 + 3.4), far('qPier', (x - 32) / T, 8)]), far('qPile', 31, H5 + 1.6), far('qPile', 64, H5 + 1), far('qPile', 70, H5 + 2.4), far('qPile', 20.6, H5 + 2)],
  rings: KNOB.map(x => [x / T, 8.4]), cps: [[6.6, F]],
  uses: [{ x: (PRE[0] + LEVER) / T, y: F, r: 2, h: 6, label: '출항 손잡이를 당긴다', when: s => s.flags.met && !s.flags.tug, act: s => s.run(first(s)) }, { x: (PRE[0] + LEVER) / T, y: F, r: 2, h: 6, label: '출항 손잡이를 한 번 더 당긴다', when: s => s.flags.tug && !s.flags.cmet, act: s => s.run(second(s)) }],
  mark: s => s.flags.met && !s.flags.cmet && !s.cutscene ? [(PRE[0] + LEVER) / T, 12.6] : null,
  setup(s) {
    const [A, P, B] = s.decks, f = s.flags; if (f.cwon) f.cmet = 1; if (f.cmet) f.tug = 1; if (f.tug) f.met = 1; img.soul_pale ??= wash('soul', '#9fd4e0', .46); img.soul_ink ??= wash('soul', '#0a0c18', 1); P.gear = [['qGuide', -46, false, 62], ['qGuide', 46, true, 62]]; A.gear = [['qPost', 46], ['qPost', -76 + 24]]; B.gear = [['qPost', -66, true], ['qPole', 52, true]];
    if (f.cmet) [A, P, B].forEach((d, i) => { d.x = d.home = BASE[i]; d.go(BASE[i], 60); }); const b = s.boat = new Charon(ARENA, [A, P, B], BASE); b.stage = s; s.lamp = 1; s.dark = 0; s.gloom = 0; s.lever = 0; s.off = []; s.bail = f.cmet || f.tug ? 0 : 1; s.pinned = f.tug && !f.cmet ? 1 : 0; if (s.pinned) b.act = ['pin', 2];
    if (!f.met) s.soul = s.addActor('soul', (PRE[2] - 38) / T, F, { fixed: true, folk: 2, walkAnim: 'walk2', stride: 6.67, skin: '_pale', alpha: .82, alphaTo: .82, face: -1 }); if (s.soul) s.soul.pose('stand2', -1, 3); if (f.cmet) s.player.place(A.x, A.top(A.x)); else if (f.met) s.player.place(A.x + 10, A.top(A.x));
  },
  *enter(s) { if (s.flags.cwon) { s.fade = 1; s.lamp = 0; s.gloom = .4; yield* farewell(s); return; } s.fadeTo = 0; if (s.flags.cmet) { s.boat.act = ['idle', 0]; s.focus = { x: C, foot: FY }; s.snap(); yield .5; begin(s); return; } yield .2; },
  tick(s, dt) {
    steps(s, dt); const h = s.player, b = s.boat, B = b.d[2]; if (s.boss !== b) { b.t += dt; b.ride(); for (const a of b.arcs) a.t += dt; b.arcs = b.arcs.filter(a => a.t < .26); for (const c of b.cords) c.t += dt; b.cords = b.cords.filter(c => c.t < .8); }
    if (s.bail && !b.act?.[0]?.match(/halt|pin/)) { const n = s.bt = (s.bt || 0) + dt, seq = [[0, .34], [1, .16], [2, .16], [3, .3], [4, .2], [5, .3]], L = 1.46; let q = n % L, i = 0; while (q > seq[i][1]) q -= seq[i++][1]; const was = b.act; b.act = ['bail', i]; if (was?.[1] !== i && i === 3) { const [x, y] = b.at('tool'); for (let j = 0; j < 14; j++) s.water.drops.push({ x: x + b.face * j, y: y - 4, vx: b.face * (70 + Math.random() * 90), vy: -90 - Math.random() * 60, c: ['#eafaf2', '#a9d6d4', '#5fa0a8'][j % 3], z: 2 }); if (Math.abs(b.px - h.cx) < 420) sfx('drops', .35); } }
    if (s.speak) b.act = null; if (s.flags.cwon && !b.act && b.look === 2 && s.boss !== b) b.act = ['sit', 0]; if (s.speak || s.flags.cwon && s.boss !== b) { const k = s.talk; b.act = [k?.who === b && k.t < k.end ? 'say' : 'sit', Math.floor(s.t * (k?.who === b ? 6 : 2.4)) % 3]; }
    const lit = s.back.train ? .42 : 1, to = (b.flood ? .56 : .78) * s.dark * lit; s.gloom += (to - s.gloom) * Math.min(1, dt * (to > s.gloom ? 3 : 5)); if (s.boss === b && b.two && !s.cutscene && (s.next = (s.next ?? 6) - dt) < 0) { s.next = 11 + Math.random() * 4; s.back.pass(undefined, 5, 820); }
    for (const o of s.off) { o.t += dt; o.vy += (o.n === 'qCloak' ? 120 : 420) * dt; o.vx *= 1 - dt * .8; o.x += o.vx * dt; o.y += o.vy * dt; if (!o.wet && o.y > s.water.y - 4 && o.vy > 0) { o.wet = 1; s.water.splash(o.x, .5); o.vy = 16; o.vx = 8; } if (o.wet) { o.vy = 12; } } s.off = s.off.filter(o => o.y < s.water.y + 60);
    const q = s[PAST]; if (q) { q.t += dt; q.a = clamp((q.a || 0) + (q.out ? -dt : dt) * 2.4); } if (s.engine) { const A = b.d[0]; if (Math.random() < dt * 14) s.fx.p.push({ x: A.x + 41, y: A.top(A.x + 40) - 26, vx: 8 + Math.random() * 14, vy: -30 - Math.random() * 20, g: -10, l: .7 + Math.random() * .6, c: ['#6a7280', '#4a5262', '#343b4a'][Math.random() * 3 | 0], z: 3 }); if (Math.random() < dt * (s.full ? 26 : 12)) s.water.foam(A.x1 + 4, 2); if (s.t - (s.put || 0) > .3) { s.put = s.t; sfx('motor', .16); } }
    if (s.cutscene || h.dead) return; if (!s.flags.met && h.cx > 10 * T && h.ground) s.run(meet(s)); else if (s.flags.tug && !s.flags.cmet) h.x = Math.min(h.x, PRE[1]);
  },
  under(ctx, cam, s) { s.boat.drawBack(ctx, cam); },
  mid(ctx, cam, s) {
    const b = s.boat, B = b.d[2], [A] = b.d; if (!b.loose) b.drawLines(ctx, cam); const lx = lampX(s), ly = lampY(s); drawProp(ctx, s.lamp ? 'qLantern1' : 'qLantern0', lx - 7 - cam.x, ly - cam.y); if (s.lamp) { ctx.globalCompositeOperation = 'lighter'; glow(ctx, lx - cam.x, ly + 10 - cam.y, 96, '#c98a3a', .9); ctx.globalCompositeOperation = 'source-over'; }
    drawProp(ctx, 'qLever' + s.lever, A.x + LEVER - 10 - cam.x, A.top(A.x) - 34 / U + 1 - cam.y); if (s.pinned) { const x = b.px - 31, y = B.top(x); hitch(ctx, cam, x, y - 8, 14); }
    if (s.tie) { const a = [B.x - 66, B.top(B.x - 66) - 13], e = [KNOB[1], FY - 26], k = s.tie.k, q = [a[0] + (e[0] - a[0]) * k, a[1] + (e[1] - a[1]) * k]; cord(ctx, cam, hang(a, q, 5), 5, 0); if (k === 1) hitch(ctx, cam, e[0], e[1] - 4, 46); }
  },
  fore(ctx, cam, s) { const b = s.boat; if (s.boss !== b) b.draw(ctx, cam); for (const o of s.off) { const n = o.n + Math.floor(o.t * (o.k === 2 ? 6 : 5)) % o.k; drawProp(ctx, n, o.x - 40 - cam.x, o.y - 40 - cam.y); } if (s.tow) { const h = s.player, a = h.hand(), e = s.tow.to(), k = ease(s.tow.k); h.snake.body(ctx, cam, a, { x: a.x + (e[0] - a.x) * k, y: a.y + (e[1] - a.y) * k }, t => Math.sin(t * Math.PI) * 9, 1); } },
  top(ctx, cam, s) {
    const b = s.boat, h = s.player, k = s.gloom, g = ctx.g; if (k < .02) return; const A = b.d[0], holes = [{ x: h.cx, y: h.foot - 30, r: 64, a: .9 }, ...s.hooks.filter(q => q.kind === 'ring').map(q => ({ x: q.x, y: q.y, r: 20, a: .6 }))]; if (b.big) holes.push({ x: b.px, y: b.fy - 66, r: 92, a: .82 }); if (b.flood?.d.on) { const q = b.flood.d.part('eye'); holes.push({ x: q.x, y: q.y, r: 84, a: .8 }); } if (b.flood?.wh) holes.push({ x: b.flood.wh.x, y: s.water.y - 40, r: 58 * b.flood.wh.k, a: .6 });
    murk(ctx, cam, k, holes, [{ x: A.x0 + 6, y: A.top(A.x0) - 30, dir: -1, len: 150, w0: 6, w1: 70, a: .8, fall: .08 }]);
    // 어둠 속에서도 발판의 윤곽과 물결은 보인다
    g.fillStyle = '#8fc4cc'; g.globalAlpha = Math.min(1, k * 1.05); for (const d of b.d) { if (d.hide) continue; const x0 = Math.round((d.x0 - cam.x) * U), x1 = Math.round((d.x1 - cam.x) * U); for (let x = x0; x < x1; x += 4) g.fillRect(x, Math.round((d.top(cam.x + x / U) - cam.y) * U), 4, 1); for (const e of [d.x0, d.x1]) g.fillRect(Math.round((e - cam.x) * U), Math.round((d.top(e) - cam.y) * U), 1, 16); }
    const ys = s.water.ys || []; g.fillStyle = '#5f9aa6'; g.globalAlpha = k * .8; for (let x = 0; x < view.w; x++) if (ys[x] !== undefined && (Math.abs((ys[x + 1] ?? ys[x]) - (ys[x - 1] ?? ys[x])) > 0 || (x + Math.floor(s.t * 9)) % 23 < 9)) g.fillRect(x, ys[x], 1, Math.abs((ys[x + 6] ?? ys[x]) - (ys[x - 6] ?? ys[x])) > 2 ? 2 : 1); g.globalAlpha = 1;
    for (const q of s.shots) q.draw(ctx, cam); ctx.globalCompositeOperation = 'lighter'; b.eyes(ctx, cam); ctx.globalCompositeOperation = 'source-over'; if (b.flood) { b.flood.feelers(ctx, cam); if (b.flood.bright > .02) b.flood.d.shine(ctx, cam, b.flood.bright); }
  },
  over(g, s, W_, H_) { const q = s[PAST]; if (q) bygone(g, s, q, W_, H_); },
  shift, down,
};
/** 그날 밤의 물가. k 0: 물가에 선 셋이 카론에게 묻는다, 1: 셋을 태운 배가 떠난다 */
function bygone(g, s, q, W_, H_) {
  g.globalAlpha = q.a; g.fillStyle = '#0b0d1c'; g.fillRect(0, 0, W_, H_); const f = wash('c_far', '#1c1a3c', .45), Y = Math.round(H_ * .62); g.save(); g.beginPath(); g.rect(0, 40, W_, H_ - 80); g.clip(); g.drawImage(f, -Math.round((f.width - W_) / 2), Y - 262); g.fillStyle = '#101a30'; g.fillRect(0, Y + 14, W_, H_); g.fillStyle = '#33507a'; for (let i = 0; i < 40; i++) { const x = (i * 97 + s.t * 9) % W_, y = Y + 18 + i * 31 % 90; g.fillRect(Math.round(x), y, 10 + i * 7 % 26, 1); }
  const on = q.k === 1, bx = Math.round(W_ / 2 + 60 + (on ? 26 + q.t * 9 : 0)), by = Y + Math.round(Math.sin(s.t * 1.4) * 1.6), dark = wash('charon', '#0e0c20', .74), c = (sheet, a, i, x, y, face) => drawChar(g, sheet, a, i, x, y, face, { sheet: sheet === 'soul' ? '_ink' : '' }); g.globalAlpha = q.a; drawProp(g, 'qFerry', bx - 162, by - 58); drawProp(g, 'qPole', bx + 76, by - 130, true); drawProp(g, 'qLantern1', bx + 74, by - 116); img.charon_dusk ??= dark; drawChar(g, 'charon', on ? 'push' : 'idle', on ? 5 : Math.floor(s.t * 5) % 6, bx + 34, by, on ? 1 : -1, { sheet: '_dusk' });
  if (on) [[1, -84, 1], [4, -52, 1], [1, -18, 1]].forEach(([k, x, d], i) => c('soul', 'stand' + k, i * 2, bx + x, by, d)); else { g.fillStyle = '#0a0b18'; g.fillRect(0, Y, bx - 186, H_); g.fillStyle = '#2b3350'; g.fillRect(0, Y, bx - 186, 2); [[1, -300], [4, -262], [1, -216]].forEach(([k, x], i) => c('soul', 'stand' + k, i * 2, bx + x, Y + 1, 1)); }
  g.globalCompositeOperation = 'lighter'; glow(g, bx + 84, by - 102, 120, '#8a5a26', .9 * q.a); g.globalCompositeOperation = 'source-over'; g.restore(); g.globalAlpha = q.a; g.fillStyle = '#04070c'; g.fillRect(0, 0, W_, 40); g.fillRect(0, H_ - 40, W_, 40); g.globalAlpha = 1;
}
