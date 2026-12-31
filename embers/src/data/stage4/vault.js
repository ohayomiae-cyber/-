// ⑤ 종자 보관고. 왼쪽 선로에는 사다리를 오르는 마지막 작업자, 오른쪽 선로 끝에는 내년에 뿌릴 씨앗, 가운데에는 손으로 당기는 분기기와 데메테르.
// 손잡이를 당기는 것은 플레이어다. 열차가 온실을 들이받은 이 방에서 그대로 싸우고, 살아 돌아온 작업자가 흩어진 낟알을 줍는 것으로 끝난다
import { CAVE, F, T, aside, clamp, crew, ease, put, steps, stroll } from './common.js';
import { FY, HOUSE, L, LAD, MOUTH, PORT, POST, R, SW, THINGS, TOP, drawBeds, drawCome, drawPost, rows } from './yard.js';
import { FORK, PANES, SNAP, Smash, drawFork } from './crash.js';
import { Demeter } from '../../game/demeter.js';
import { chaff, powder } from '../../game/harvest.js';
import { CAR, ENG, GAP, WIND, drawCar } from '../../game/harvester.js';
import { drawReap } from '../../game/gather.js';
import { Ribs } from '../../game/reaping.js';
import { drawChar, drawProp, glow, propSize } from '../../core/assets.js';
import { U, view } from '../../core/view.js';
import { ambience, sfx } from '../../core/audio.js';

const ARENA = { x0: L * T, x1: (R + 1) * T, y: FY }, NAME = '데메테르', sign = Math.sign, abs = Math.abs;
const KNOB = [SW + 11 / U, FY - 83 / U], STOP = HOUSE + 5 * T - ENG + 58 / U, SACK = 24.4 * T, HER = 26.9 * T;          // 손잡이 끝, 기관차가 멈춘 자리, 터진 포대, 데메테르가 무릎을 꿇는 자리
const between = (s, x) => ({ get x() { return (s.player.cx + x) / 2; }, foot: FY });

/** 점검 고리에서 내려선다. 한 화면에 왼쪽 선로의 사람과 오른쪽 선로의 온실이 함께 보인다. 데메테르가 왜 분기기를 돌리지 않는지를 여기서 듣는다 */
function* arrive(s) {
  const h = s.player, w = s.her, d = s.last; s.flags.saw = 1; h.place(16 * T, FY - 176); h.face = 1; h.pose = ['fall', 0]; s.focus = { x: 17.2 * T, foot: FY }; s.snap(); s.fadeTo = 0; yield () => h.ground; h.pose = ['down', 0]; sfx('thud'); s.shake(3); s.fx.dust(h.cx, FY); yield .4; h.pose = ['land', 1]; yield .2; h.pose = null; yield .5;
  h.face = -1; s.focus = { x: LAD + 5 * T, foot: FY }; yield .8; d.slip = .5; sfx('clink', .6); yield .7; yield* s.say(d, '데메테르 님, 제발요! 차가 와요!', 1.4);
  h.face = 1; s.focus = { x: 19 * T, foot: FY }; yield .6; yield* s.say(h, '저 사람 안 보여? 분기기부터 돌려!', 1.4); yield .5; yield* s.say(w, '보인다. 아까부터 보고 있었다.', 1.6); yield .3;
  w.face = 1; s.focus = { x: HOUSE + 5 * T, foot: FY }; yield .8; yield* s.say(w, '이쪽으로 돌리면 온실이 무너진다. 내년에 뿌릴 씨앗이 모두 이 안에 있다.', 2); w.face = -1; yield .3; yield* s.say(w, '한 사람을 살리자고 내년 농사를 버릴 수는 없다. 나는 돌리지 않는다.', 2.2);
  s.focus = { x: 17.2 * T, foot: FY }; s.come = .001; sfx('horn', .6); s.shake(1.5); yield 1.3; h.face = -1; yield .5; h.face = 1; yield* s.say(h, '그럼 내가 돌릴게.', 1.3); s.focus = null; s.flags.asked = 1;
}
const DT = 1 / 120, NOSE = ENG, SAFE = 7.2 * T, WALL = 300;                                       // 대본의 한 걸음, 기관차의 길이, 굴 왼쪽의 안전한 자리, 짚 울타리가 서는 자리
/** dur 초 동안 매 순간 f(0 → 1) */
function* during(dur, f) { for (let t = 0; t < dur; t += DT) { f(t / dur); yield DT * .9; } f(1); }
/** 손잡이를 당긴다. ① 선로가 온실 쪽으로 이어진다 ② 데메테르가 온실 앞을 막아선다 ③ 열차가 울타리와 온실을 뚫고, 데메테르가 튕겨 나간다 ④ 씨앗이 전부 쏟아진다 ⑤ 왼쪽에서는 마지막 작업자가 살아서 올라간다 */
function* pull(s) {
  const h = s.player, w = s.her, d = s.last, m = s.smash; h.vx = 0; h.vy = Math.max(0, h.vy); s.flags.thrown = 1; s.tie = 1; sfx('clamp'); s.fx.sparks(...KNOB, '#ffd9a0', 12, 150); s.focus = { x: 18.4 * T, foot: FY }; yield () => h.ground; h.face = sign(SW + 37 - h.cx) || 1; h.pose = ['throw', 1]; yield .3; h.pose = ['drag', 0]; s.lever = 1; sfx('creak'); yield .35; h.pose = ['drag', 1]; s.lever = 2; s.arrow = 1; sfx('lever'); sfx('clang'); s.shake(4); yield .3;
  // ① 위에서 내려다본 분기기
  s.fork = { t: 0 }; yield SNAP; sfx('lever'); sfx('clang', 1, .8); yield .2; for (let i = 0; i < 6; i++) { sfx('clack', .6 + i * .06); yield (FORK - SNAP - .2) / 6; } s.fork = null; s.tie = 0; h.pose = null;
  // ② 주인공은 굴 왼쪽으로 비키고, 데메테르는 온실 앞을 막는다
  s.come = Math.max(s.come, 4.5); s.rush = 1; sfx('horn'); s.shake(3); s.focus = { x: 18 * T, foot: FY }; h.auto = { x: SAFE, v: 235 }; w.face = -1; w.pose('turn', 0); yield .25; yield* s.say(w, '안 된다! 그쪽은 온실이다!', .55);
  s.focus = { x: 20 * T, foot: FY }; w.pose('knock', 0); yield .26; w.pose('knock', 1); sfx('thunk'); s.shake(5); s.fx.dust(WALL + 14, FY); m.wall = { x: WALL, k: 0 }; m.grow(0); yield .13; m.grow(1); yield .13; m.grow(2); yield .16; w.pose('brace', 0); sfx('horn'); yield .4; yield () => !h.auto; h.face = 1;
  // ③ 울타리에 걸려 느려졌다가, 그대로 뚫는다
  const q = s.run_ = { x: -NOSE + PORT, spin: 0 }, nose = () => q.x + NOSE, skid = n => { for (let i = 0; i < n; i++) s.fx.sparks(q.x + 60 + Math.random() * 170, FY - 2, '#ffb84a', 2, 200); }; s.come = 0; s.rush = 0; s.flashy = .45; sfx('train', 1); sfx('brake'); s.shake(6); s.focus = { get x() { return Math.max(20 * T, nose() + 34); }, foot: FY }; const x0 = q.x, x1 = WALL - 18 - NOSE;
  yield* during((x1 - x0) / 470, k => { q.x = x0 + (x1 - x0) * k; q.spin += WIND * DT; if (Math.random() < .3) skid(1); });
  s.freeze(.1); s.shake(11); s.flashy = .3; sfx('crash', .8); sfx('straw'); sfx('thump'); m.wall.k = 3; chaff(s, WALL - 6, FY - 50, 40, 1, 170); w.pose('brace', 1); const her = w.x;
  yield* during(1.05, k => { const e = 1 - (1 - k) ** 2, g = 30 * e; q.x = x1 + g; m.wall.x = WALL + g * .9; w.x = her + 13 * e; q.spin += WIND * DT; w.frame = 1 + Math.floor(k * 9) % 2; s.shake(3.2); if (Math.random() < .35) skid(1); if (Math.random() < .3) chaff(s, m.wall.x + 4, FY - 20 - Math.random() * 60, 1, 1, 90); if (Math.random() < .12) s.fx.dust(w.x + 10, FY); if (k > .45 && !m.crack) { m.crack = 1; sfx('crack', .7); } if (k > .8 && m.crack < 2) { m.crack = 2; sfx('crack'); } });
  s.freeze(.14); s.shake(13); s.flashy = .35; sfx('snap'); sfx('crash'); m.wall.k = 4; chaff(s, m.wall.x + 6, FY - 60, 60, 1, 260); w.pose('reel', 1); aside(s, hurled(s, w)); const x2 = q.x, len = STOP - x2;
  yield* during(1.25, k => { q.x = x2 + len * (1 - (1 - k) ** 2); q.spin += WIND * DT * (1 - k); while (m.n < PANES - 3 && nose() + 12 > HOUSE + m.n * 47 / U) m.pane(); if (Math.random() < .5 * (1 - k)) skid(1); s.shake(4 * (1 - k)); });
  // ④ 남은 칸이 혼자 무너지고, 선반의 씨앗이 바닥으로 쏟아진다
  s.flags.hit = 1; s.dim = 0; q.steam = 2.6; sfx('thump'); sfx('steam'); s.shake(12); for (let i = 0; i < 9; i++) s.fx.dust(HOUSE + i * 22, FY); while (m.n < PANES) { yield .19; m.pane(); } s.focus = { x: 28.4 * T, foot: FY }; m.pour = DT; ambience('none'); for (let i = 0; i < 4; i++) { sfx('grain', 1 - i * .16); yield .42; }
  m.drop(HOUSE + 192, 0); w.face = 1; w.pose('kneel', 4); yield .8; w.pose('kneel', 0); yield .4; for (const i of [1, 2, 1, 2]) { w.pose('kneel', i); if (i === 2) sfx('seed'); yield .24; } w.pose('kneel', 3); yield .5; yield* s.say(w, '내년에 뿌릴 씨앗이…… 전부…….', 1.6); yield .4;
  // ⑤ 열차가 오지 않는 왼쪽 선로
  ambience('rail'); h.face = -1; s.focus = { x: LAD + 5 * T, foot: FY }; yield 1; yield* s.say(h, '이제 차는 안 와. 천천히 올라가.', 1); yield* climb(s, d); s.focus = { x: LAD + 5 * T, foot: FY - 3.6 * T }; yield .5; yield* s.say(d, '……살았다.', 1.6); yield .3; h.face = 1; yield .7;
  s.fadeTo = 1; yield .8; s.quiet = 1; for (let i = 0; i < 2; i++) { sfx('grain', .8 - i * .3); yield .4; }
  m.settle(); w.x = HER; w.y = FY; w.face = -1; w.pose('kneel', 1); h.place(18.6 * T, FY); h.face = 1; s.focus = { x: 23.4 * T, foot: FY }; s.snap(); aside(s, gleanBy(s, w)); s.fadeTo = 0; yield 2.6; s.flags.wreck = 1; yield* swat(s);
}
/** 울타리와 함께 튕겨 나가, 무너지는 온실 앞에 한 무릎으로 떨어진다. 얼굴은 끝까지 열차를 본다 */
function* hurled(s, w) {
  const x0 = w.x, x1 = 30.4 * T; yield* during(.62, k => { w.x = x0 + (x1 - x0) * k; w.y = FY - Math.sin(k * Math.PI) * 38; if (k > .9) w.pose('skid', 0); }); w.y = FY; w.pose('skid', 0); sfx('thud'); s.shake(5); s.fx.dust(w.x, FY); yield* during(.45, k => { w.x = x1 + 30 * (1 - (1 - k) ** 2); if (Math.random() < .3 * (1 - k)) s.fx.dust(w.x - 12, FY); }); w.pose('skid', 1); yield .55; w.pose('skid', 2);
}
/** 남은 단을 오른다. 위에서 두 사람이 끌어올려 셋이 함께 통로 안으로 들어간다 */
function* climb(s, d) { const go = v => { let was = s.t; return () => { d.y = Math.max(TOP, d.y - (s.t - was) * v); was = s.t; return d.y <= TOP; }; }; d.go = 0; d.pose('climb3', -1, 9); yield go(52); d.x = LAD; d.pose('climb3', 0); sfx('step', .6); yield .3; const [a, c] = s.gang; for (const q of [a, c]) stand(q); d.x = LAD - 2; d.pose('stand3', -1, 3); yield .9; }
const stand = a => a.pose('stand' + a.k, -1, 4);
/** 데메테르가 낟알을 쓸어 모은다 */
function* gleanBy(s, w) { let i = 0; while (!s.swat) { w.pose('kneel', [0, 1, 2, 1, 2, 3, 3][i++ % 7]); if (i % 7 === 6) sfx('seed', .9); yield .34; } }
function* swat(s) {
  const h = s.player, w = s.her; h.auto = { x: 23.9 * T, v: 58 }; yield () => !h.auto; h.face = 1; yield .5; yield* s.say(h, '나도 같이 주울게.', 1); h.pose = ['lean', 0]; yield .95; s.swat = 1; w.pose('swat', 0); yield .16; w.pose('swat', 1); sfx('swing'); sfx('thunk'); s.shake(3); s.fx.spark(h.cx + 18, FY - 30); chaff(s, h.cx + 16, FY - 26, 6, -1, 60); h.pose = ['land', 0]; let v = -120, was = s.t; while (v < -4) { const dt = s.t - was; was = s.t; h.x += v * dt; v += 420 * dt; yield .008; } yield .2; w.pose('swat', 2); yield .5; h.pose = null; yield 1;
  yield* s.say(w, '그 손으로 돌렸지. 어느 쪽에 무엇이 있는지 알면서도.', 2.4); yield .7; yield* s.say(h, '알았어. 거기 아직 한 사람이 있었어.', 2.3); yield .7;
  yield* s.say(w, '그 한 사람 때문에 내년 밭이 모두 비었다.', 2); yield .4; yield* s.say(w, '밭을 망친 손은 내가 거두겠다.', 1.8); yield .5; yield* rise(s, w);
}
/** 낫을 고쳐 쥔다. 여기서 처음으로 체력 막대가 뜬다 */
function* rise(s, w) { w.pose('grip', 0); sfx('straw', .5); yield .5; w.pose('grip', 1); sfx('clink', .5); yield .4; w.pose('grip', 2); sfx('scythe', .7); s.shake(4); chaff(s, w.x, FY - 8, 30, 0, 150); s.fx.wave(w.x, FY - 40); s.title = { t: 0, zone: '수확의 여신', name: NAME }; ambience('vault'); yield 1.8; begin(s, w.x, w.face); }
function begin(s, x = HER, face = -1) { if (s.her) s.actors = s.actors.filter(a => a !== s.her); s.her = null; const b = s.boss ??= new Demeter(ARENA, x); b.face = face; b.set('idle'); b.cd = .7; s.flags.met = 1; s.saved = true; }

/** 체력이 반 남았다. 관의 이삭이 자라 눈과 턱을 덮고, 깨진 온실에서 밀려온 볏짚이 두 다리부터 감아 올라 거신이 된다 */
function* shift(s) {
  const h = s.player, b = s.boss, shots = s.shots; for (const q of shots) if (q.far) q.far = 0; h.vx = 0; s.focus = { get x() { return b.px + clamp((h.cx - b.px) * .3, -60, 60); }, foot: FY }; b.pose_ = ['hurt', 0]; yield .5; yield () => h.ground; h.face = sign(b.px - h.cx) || 1;
  b.pose_ = ['shift', 0]; sfx('rustle'); yield .8; b.pose_ = ['shift', 1]; sfx('straw'); chaff(s, b.px, FY - 92, 8, 0, 50); yield .6; b.pose_ = ['shift', 2]; sfx('straw'); chaff(s, b.px, FY - 92, 12, 0, 70); yield .8;
  s.flow = { t: 0, to: b.px }; sfx('gust'); sfx('rustle'); s.shake(3); const x0 = b.px, x1 = clamp(b.px, ARENA.x0 + 66, ARENA.x1 - 66); let was = s.t, k = 0; aside(s, back(s, h, b)); while (k < 1) { k = Math.min(1, k + (s.t - was) / .9); was = s.t; b.px = x0 + (x1 - x0) * ease(k); s.flow.to = b.px; yield .008; }                    // 짚이 온실에서 바닥을 타고 밀려온다
  for (const [i, t] of [[3, .55], [4, .5], [5, .42], [6, .36], [7, .5]]) { b.pose_ = ['shift', i]; sfx('straw'); sfx('creak', .5, .7 + i * .06); s.shake(2 + (i - 3) * 1.2); chaff(s, b.px + (i % 2 ? 40 : -40), FY - 10 - i * 8, 16, 0, 110); yield t; }
  s.flow = null; b.look = 2; b.pose_ = ['loom', 0]; b.flash = .14; sfx('giant'); s.shake(10); s.fx.wave(b.px, FY - 70); chaff(s, b.px, FY - 60, 40, 0, 230); for (let i = 0; i < 9; i++) { b.pose_ = ['loom', i % 4]; yield .16; } b.pose_ = null; b.phase = 2; b.broke = 0; b.m = 0; b.hurtSum = 0; b.set('idle'); b.cd = 1.1; s.saved = 'used';
}
/** 밀려오는 짚에 떠밀려 거신에게서 떨어진다 */
function* back(s, h, b) { const d = sign(h.cx - b.px) || (b.px > (ARENA.x0 + ARENA.x1) / 2 ? -1 : 1); let to = b.px + d * 138; if (to < ARENA.x0 + 20 || to > ARENA.x1 - 20) to = b.px - d * 138; to = clamp(to, ARENA.x0 + 20, ARENA.x1 - 20); if (abs(h.cx - b.px) > 120) return; h.pose = ['land', 0]; const x0 = h.cx; let was = s.t, k = 0; while (k < 1) { k = Math.min(1, k + (s.t - was) / .55); was = s.t; h.x = x0 + (to - x0) * ease(k) - h.w / 2; if (Math.random() < .3) s.fx.dust(h.cx, FY); yield .008; } h.face = sign(b.px - h.cx) || 1; yield .2; h.pose = null; }

/** 가슴의 X 자가 느슨해지고 거대한 팔다리가 바닥에 풀어진다 */
function* down(s) {
  const h = s.player, b = s.boss; s.flags.over = 1; s.msg = s.aside = null; h.vx = 0; b.st = 'shift'; b.pose_ = ['hurt', 0]; s.focus = { get x() { return s.boss ? b.px : s.her.x; }, foot: FY }; yield .5; yield () => h.ground; s.flashy = 1.2; b.px = clamp(b.px, 20 * T, 27 * T); b.face = -1; h.place(b.px + 92, FY); h.face = -1; s.snap(); sfx('giant', .6); yield .3;
  for (const [f, t] of [[['spent', 0], .5], [['spent', 3], .5], [['melt', 0], .7], [['melt', 1], .55]]) { b.pose_ = f; sfx('straw'); s.shake(3); chaff(s, b.px, FY - 30, 14, 0, 100); yield t; }
  s.pile = { x: b.px, f: 2 }; const w = s.her = s.addActor('demeter', b.px / T, F, { fixed: true }); w.face = -1; w.pose('kneel', 4); s.boss = null; chaff(s, w.x, FY - 20, 40, 0, 150); sfx('grain'); s.saved = true; yield .5; s.pile.f = 3; sfx('grain', .7); yield 2.2; w.pose('kneel', 3); yield 1.6;
  yield* learn(s, w); s.flags.reap = 1; yield .6; yield* glean(s, w);
}
/** 케우스가 데메테르의 낫을 보고, 스스로 낫처럼 몸을 휘어 본다 */
function* learn(s, w) {
  const h = s.player; s.focus = { x: (h.cx + w.x) / 2 - 6, foot: FY }; h.face = -1; yield .5; h.pose = ['throw', 0]; const g = s.lesson = { k: 0, bend: 0, t: 0 }; let was = s.t; const go = (k, to, dur) => { const d = (s.t - was) / dur; was = s.t; g[k] = g[k] < to ? Math.min(to, g[k] + d) : Math.max(to, g[k] - d); return g[k] !== to; };
  sfx('snake', .7); while (go('k', 1, .7)) yield .008; yield .7; was = s.t; sfx('clink', .7); while (go('bend', 1, .8)) yield .008; yield .8; was = s.t; sfx('swoop'); while (go('k', 0, .3)) yield .008; g.bend = 0; h.face = 1; h.pose = null; yield .5;                    // 곧게 내밀었다가, 낫의 날처럼 안으로 굽는다
  h.pose = ['atk3', 1]; yield .16; sfx('scythe', 1, .8); h.pose = ['atk3', 2]; was = s.t; s.reap = { t: 0 }; for (let i = 0; i < 34; i++) { const x = h.cx + 40 + Math.random() * 110; s.fx.p.push({ x, y: FY - 4 - Math.random() * 40, vx: -(x - h.cx - 24) * 2.1, vy: -20 - Math.random() * 40, g: 90, l: .5 + Math.random() * .3, c: ['#f0c45e', '#ffe9a8', '#a8702c'][i % 3], z: 1 + i % 2 }); } while (s.reap.t < .62) { h.pose = ['atk3', s.reap.t < .4 ? 3 : 4]; yield .008; } s.reap = null; h.pose = ['atk3', 5]; yield .2; h.pose = null; yield .5; s.title = { t: 0, zone: '데메테르의 수확낫', name: '거두기' }; sfx('harp', .5); yield 3;
  s.say2('3연격의 마지막 공격을 길게 누르면 흩어진 작은 적을 앞으로 모은다', 3.6); yield 3.8; s.say2('대기실의 특수 모루에서 케우스에 더하면 5스테이지부터 쓸 수 있습니다', 4); yield 3.2; h.face = -1;
}
/** 마지막으로 올라갔던 작업자가 내려와, 작업복을 벗어 펴고 멀쩡한 낟알부터 골라 담는다. 아무도 말하지 않는다 */
function* glean(s, w) {
  const d = s.last, h = s.player; s.calm = 1; ambience('none'); s.focus = { x: LAD + 5 * T, foot: FY }; w.pose('kneel', 3); yield 1.3; d.x = LAD; d.y = TOP; d.alpha = d.alphaTo = 1; d.face = 1; d.pose('climb3', -1, 6); let was = s.t; yield () => { d.y = Math.min(FY, d.y + (s.t - was) * 42); was = s.t; return d.y >= FY; }; d.y = FY; stand(d); yield .5;
  const X = w.x - 62; s.focus = { get x() { return clamp(d.x + 40, LAD + 5 * T, w.x - 20); }, foot: FY }; yield stroll(d, X - 16, 50); stand(d); yield .5; w.pose('kneel', 4); yield 1.1;
  for (let i = 0; i < 4; i++) { d.pose('strip3', i); if (i === 1) sfx('rustle', .8); yield .34; } s.coat = { x: X + 14, n: 0 }; sfx('rustle', .6); d.pose('pick3', 0); yield .8;
  s.focus = { x: w.x - 30, foot: FY }; for (let i = 0; i < 15; i++) { d.pose('pick3', [0, 1, 2, 3, 2, 1][i % 6] % s.frames('crew', 'pick3')); if (i % 3 === 2) { sfx('seed'); s.coat.n = i > 9 ? 2 : i > 3 ? 1 : 0; } if (i === 5) w.pose('kneel', 3); if (i === 11) { s.fadeTo = 0; } yield .36; }
  aside(s, (function* () { for (let i = 0; ; i++) { d.pose('pick3', [0, 1, 2, 3, 2, 1][i % 6] % s.frames('crew', 'pick3')); if (i % 3 === 2) sfx('seed'); yield .36; } })()); yield 1.4; s.slow = 1; yield 2.6; s.fadeTo = 1; yield 2.6; s.done = true; yield 1e9;
}

export const vault = {
  id: 'vault', tune: 'demeter', theme: 'dawn', skin: 'vault', amb: 'rail', floor: F, rows, start: [16, F], air: { ...CAVE, layers: [], lights: false, sky: 4 }, aura: '#5a4a34', pool: '#a8843e',
  props: THINGS,
  lamps: [], next: 'vault', nextFlags: { met: 1, hit: 1, thrown: 1, saw: 1 },
  hints: [{ x: 19.2, y: 8.6, label: '분기기를 당긴다', kb: '{hook}', pad: 'RB', touch: '케우스', far: 16, when: s => s.flags.asked && !s.flags.thrown }],
  mark: s => s.flags.asked && !s.flags.thrown ? [KNOB[0] / T, 10.2] : null,
  setup(s) {
    const f = s.flags; if (f.met) f.thrown = f.saw = f.asked = 1; f.hit = f.thrown ? 1 : 0; s.smash = new Smash(s); s.ribs = new Ribs(s, [-226, -138, -50, 50, 138, 226].map(d => (ARENA.x0 + ARENA.x1) / 2 + d), 3 * T); s.bounds = [ARENA.x0, ARENA.x1]; s.lever = f.thrown ? 2 : 0; s.arrow = f.thrown ? 1 : 0; s.come = 0; s.flashy = 0; s.gang = [crew(s, 1, 0, 0, -1), crew(s, 2, 0, 0, -1)]; s.gang.forEach((a, i) => { a.x = LAD + (i ? -28 : 28); a.face = i ? 1 : -1; a.y = TOP; a.pose('reach' + a.k, 2); });          // 두 사람이 양쪽에서 사다리로 손을 내민다
    const d = s.last = crew(s, 3, 0, 0, 1); d.x = LAD; d.y = FY - 34; d.go = 1; d.pose('climb3', -1, 3);
    if (f.hit) { s.smash.settle(); s.run_ = { x: STOP, spin: 0 }; } if (f.thrown) { d.go = 0; d.y = TOP; if (f.met) for (const a of [...s.gang, d]) a.alpha = a.alphaTo = 0; }
    if (f.over) { const w = s.her = s.addActor('demeter', 23, F, { fixed: true }); w.face = -1; w.pose('kneel', 3); s.pile = { x: w.x, f: 3 }; s.player.place(w.x + 92, FY); s.player.face = -1; } else { const w = s.her = s.addActor('demeter', f.thrown ? HER / T : POST, F, { fixed: true }); w.face = -1; w.pose('idle', -1, 5); } if (f.thrown && !f.over) s.player.place(20 * T, FY);
    s.hooks.push({ kind: 'lever', x: KNOB[0], y: KNOB[1], thru: 1, on: () => !!f.asked && !f.thrown, onHook: () => { s.run(pull(s)); return 'ring'; } });
  },
  *enter(s) {
    const f = s.flags; if (f.over) { s.fadeTo = 0; s.focus = { x: s.her.x, foot: FY }; s.snap(); yield .8; if (!f.reap) { yield* learn(s, s.her); f.reap = 1; yield .6; } yield* glean(s, s.her); return; } if (f.met) { s.player.place(19 * T, FY); s.fadeTo = 0; s.focus = { x: 23 * T, foot: FY }; s.snap(); yield .4; yield* rise(s, s.her); return; } if (f.thrown) { s.her.pose('kneel', 1); s.fadeTo = 0; aside(s, gleanBy(s, s.her)); s.focus = { x: 23.4 * T, foot: FY }; s.snap(); yield .8; yield* swat(s); return; } yield* arrive(s);
  },
  tick(s, dt) {
    steps(s, dt); s.smash.update(dt); s.ribs.update(dt); if (s.fork) s.fork.t += dt; const h = s.player, d = s.last; s.flashy = Math.max(0, s.flashy - dt * 1.6); if (s.reap) s.reap.t += dt; if (s.lesson) s.lesson.t += dt; if (d.go) { d.slip = Math.max(0, (d.slip || 0) - dt); if (d.y < FY - 46) d.slip = .5; d.y = clamp(d.y + (d.slip ? 44 : -4) * dt, FY - 50, FY - 14); d.fps = d.slip ? 0 : 2; }                    // 지친 사람은 몇 단 오르다 도로 미끄러진다
    const q = s.run_; if (q?.steam > 0) { q.steam -= dt; for (const [a, y] of [[46, 108], [222, 60]]) if (Math.random() < dt * 34) s.fx.p.push({ x: q.x + a + Math.random() * 8, y: FY - y, vx: -10 + Math.random() * 26, vy: -30 - Math.random() * 46, g: -16, l: .5 + Math.random() * .9, c: ['#b6bfcc', '#8d95a8', '#5a6278'][Math.random() * 3 | 0], z: 3 }); }          // 멈춘 기관차에서 김이 샌다
    if (s.come) { s.come += dt * (s.rush ? 3 : 1); s.shake(Math.min(1.6, s.come * .14)); if (s.t - (s.ck || 0) > .32) { s.ck = s.t; sfx('clack', Math.min(1, .3 + s.come * .07)); } if (s.t - (s.hn || s.t - 2) > 4.6) { s.hn = s.t; sfx('horn', .7); } } if (s.flags.hit && !s.flags.over && Math.random() < dt * 2.2) powder(s, HOUSE + 30 + Math.random() * 170, FY - 60 - Math.random() * 60, 1, 8);
    if (s.flow) { s.flow.t += dt; const a = HOUSE + 90, e = s.flow.to, g = sign(e - a) || 1; for (let i = 0; i < 5; i++) if (Math.random() < dt * 70) { const x = a + (e - a) * Math.random(); s.fx.p.push({ x, y: FY - 2 - Math.random() * 22, vx: g * (150 + Math.random() * 160), vy: -20 - Math.random() * 50, g: 160, l: .3 + Math.random() * .4, c: ['#6e4a22', '#c0893a', '#f0c45e', '#fff3c4'][i % 4], z: 2 + i % 2 }); } }
    if (s.lid === undefined && s.flags.met && s.gang[0].alphaTo) { s.lid = 1; for (const a of [...s.gang, d]) a.alphaTo = 0; }
  },
  mid(ctx, cam, s) {
    const y = FY - cam.y, f = s.flags, m = s.smash; s.ribs.draw(ctx, cam); m.house(ctx, cam); drawBeds(ctx, cam); drawCome(ctx, cam, s.come, s.t);
    if (s.run_) { const q = s.run_, x = q.x, turn = q.spin; ctx.save(); ctx.beginPath(); ctx.rect(PORT + 34 / U - cam.x, 0, 900, y + 20); ctx.clip(); drawCar(ctx, cam, 'hop', x - GAP - CAR, FY + 1, turn, true); drawCar(ctx, cam, 'eng', x, FY + 1, turn); for (let i = 0; i < 6; i++) { ctx.globalAlpha = .78 - i * .13; ctx.fillStyle = '#0a0a12'; ctx.fillRect(PORT + (34 + i * 22) / U - cam.x, y - 128, 22 / U, 128); } ctx.restore(); }
    if (m.n) { ctx.save(); ctx.beginPath(); ctx.rect(HOUSE - 34 - cam.x, 0, 600, y + 20); ctx.clip(); put(ctx, cam, 'vtWreck', s.run_.x + NOSE - 79, FY + 2); ctx.restore(); } m.piles(ctx, cam);
    if (f.hit) { s.dim = Math.min(1, (s.dim ?? 1) + .01); ctx.globalAlpha = .4 * s.dim; ctx.fillStyle = '#0b0d14'; ctx.fillRect(0, 0, view.ww, y); ctx.globalAlpha = 1; } if (s.run_) { ctx.globalCompositeOperation = 'lighter'; glow(ctx, s.run_.x + 326 / U - cam.x, y - 111 / U, 34, '#ffd98a', .8); ctx.globalCompositeOperation = 'source-over'; } if (m.heap > .5) { put(ctx, cam, 'vtGrain1', HOUSE - 30, FY + 1); put(ctx, cam, 'vtGrain0', HOUSE + 96, FY + 1); } if (m.heap === 1 && f.wreck | f.met | s.quiet) put(ctx, cam, 'vtTorn', SACK, FY + 1, true);
    drawPost(ctx, cam, s.lever, s.arrow, s.t); if (f.asked && !f.thrown) { ctx.globalCompositeOperation = 'lighter'; glow(ctx, KNOB[0] - cam.x, KNOB[1] - cam.y, 26 + Math.sin(s.t * 6) * 5, '#ff7a5a', .8); ctx.globalCompositeOperation = 'source-over'; } m.front(ctx, cam, s.t);
    if (s.pile) drawChar(ctx, 'demeter2', 'melt', s.pile.f, s.pile.x - cam.x, y, -1); if (s.coat) put(ctx, cam, 'vtCoat' + s.coat.n, s.coat.x - 32, FY + 1);
  },
  fore(ctx, cam, s) { const h = s.player; if (s.tie) h.snake.body(ctx, cam, h.hand(), { x: SW + [11, 55, 99][s.lever] / U, y: FY - [83, 91, 83][s.lever] / U }, t => Math.sin(t * Math.PI) * 2, 1); if (s.lesson?.k > 0) { const g = s.lesson, q = h.hand(), k = ease(g.k), e = { x: q.x + h.face * (46 - 4 * g.bend) * k, y: q.y - (6 - 12 * g.bend) * k }; h.snake.body(ctx, cam, q, e, t => Math.sin(t * Math.PI) * (g.bend * -30 * h.face + Math.sin(g.t * 3) * 1.5), 1); } if (s.reap) drawReap(ctx, cam, h, s.reap.t / .62); },
  over(g, s, W, H) { if (s.fork) drawFork(g, s.fork, W, H); if (s.flashy > .01) { g.globalAlpha = Math.min(1, s.flashy); g.fillStyle = '#fff6d8'; g.fillRect(0, 0, W, H); g.globalAlpha = 1; } },
  shift, down,
};
