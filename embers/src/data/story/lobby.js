// 야간 정비반 대기실: 걸어 다니는 로비. 지시서를 읽고 승강기를 타면 스테이지가 시작된다
import { TILE as T } from '../../game/tuning.js';
import { Plan } from '../plan.js';
import { owned, ready, spare } from '../../game/gear.js';
import { BOONS, fresh } from '../../game/boons.js';
import { sfx } from '../../core/audio.js';
import { drawProp, glow, propSize, text } from '../../core/assets.js';
import { U, view } from '../../core/view.js';

const W = 116, H = 21, F = 17, CEIL = 7, YARD = 80, WIN = { x: 5, y: 9, w: 14, h: 4 }, LIFT = 108;
const p = new Plan(W, H).box(0, 0, W - 1, H - 1, '#').box(1, CEIL + 1, YARD, F - 1, 'p').box(YARD + 1, 3, W - 2, F - 1, 'v')
  .box(1, 14, YARD, 14, 'q').box(1, 15, YARD, 16, 'Q').box(WIN.x, WIN.y, WIN.x + WIN.w - 1, WIN.y + WIN.h - 1, '.')
  .box(90, 15, 92, 16, '#').box(93, 13, 95, 13, '=').box(98, F, 103, 18, 'v');                                          // 상자 턱과 발판, 얕은 정비용 구덩이
/** 난로와 모루의 가운데 */
export const STOVE = 71.8, ANVIL = 68.4;
const LAMP = [17, 40, 74, '#a8641e', .95];
/** keep(id): 그 사물을 둘 것인가 */
export const props = (keep = () => true) => [
  ['door0', 1.4, F], ['winframe', WIN.x - .25, WIN.y + WIN.h + .5], ['sofa', 6.6, F], ['lockers1', 20.4, F, { id: 'lockers' }], ['calendar', 28.7, 12.4], ['coats', 31, 12.6], ['bench', 31.4, F], ['orders0', 37.4, 13.6, { id: 'orders' }], ['frameS', 51.4, 12.2], ['desk', 46.6, F],
  ['workbench', 55.4, F, { glow: [122, 40, 40, '#a8842e', .8] }], ['staffLean', 65.2, F], ['anvil', ANVIL - 1.3, F, { id: 'anvil' }], ['stove', STOVE - 1.4, 17, { id: 'stove', glow: [23, 124, 88, '#c8541e', 1] }], ['shelf', 74.7, F],
  ...[10, 24, 35, 49, 62].map(x => ['pendant', x, 10.5, { glow: LAMP }]), ['arcade0', 16.1, F, { id: 'arcade', glow: [39, 50, 62, '#4a62c8', .75] }], ['pipes', 78.4, 5], ['pipes', 88.4, 5], ['pipes', 98.4, 5], ['lift0', LIFT, F, { id: 'lift' }], ['callbox', LIFT - 1.7, 14.4],
].filter(([, , , o]) => keep(o?.id));
export const lights = [[86, 3, 1], [97, 3, 1], [111, 3, 1]];
export const room = { theme: 'lobby', amb: 'room', calm: true, floor: F, rows: p.rows, start: [10, F], band: 99, aura: '#5a3a1c', pool: '#7a5a34' };

const chief = s => s.actors.find(a => a.sheet === 'chief'), pal = s => s.actors.find(a => a.sheet === 'pal');
function* read(s) {
  const h = s.player, c = chief(s), m = pal(s); h.face = -1; h.pose = ['use', 0]; yield .25; s.photo = { n: 'orderBig', t: 0 }; sfx('ui'); yield 1; yield () => (s.photo.t > 5 || s.skip()); s.photo = null; h.pose = null; yield .2; if (s.flags.read) return; s.flags.read = 1; h.face = 1;
  yield* s.say(h, '종점역? 거긴 닫힌 역이잖아.', 1.2); if (!c) return; c.face = -1; yield* s.say(c, '그러니까 이상하지. 사람도 전기도 없는 역에서 문이 열렸다고 나온다.', 1.8); yield* s.say(c, '그것도 매일 밤, 막차가 끊긴 뒤에.', 1.5); yield* s.say(h, '…내려가 볼게.', .9); if (!m) return;
  s.focus = { x: 47 * T, foot: F * T }; yield m.walk(47.6 * T, 86); yield* s.say(m, '나도 간다. 점검은 둘이서 하는 거잖아.', 1.6); c.face = 1; yield* s.say(c, '그래, 둘이 가라. 첫차 전까지는 올라오고.', 1.4); yield* s.say(m, '승강기 잡아 놓고 있을게.', 1.1); m.walk(80 * T, 110); s.flags.wait = 1; s.focus = null; c.face = -1; yield .5;
}
/** 다친 동료를 업고 돌아온 밤. 여기서 병원으로 간다 */
function* carried(s) {
  const h = s.player, c = chief(s), m = pal(s); h.face = -1; h.pose = ['down', 0]; s.focus = { x: 13 * T, foot: F * T }; s.snap(); yield 1.3; yield c.walk(17 * T, 74); c.face = -1; yield* s.say(c, '관제실에서 연락 왔다. 종점역 문 열림 표시, 꺼졌단다.', 1.6); yield* s.say(h, '숨이 자꾸 얕아져.', 1.2); yield .9;
  yield* s.say(c, '제일 가까운 데가 중앙재생병원이다. 승강기로 가면 금방이다. 얼른 업고 가라.', 1.8); h.pose = null; h.face = 1; s.env.call = 1; s.saved = 'store'; yield .2; s.focus = null; c.walk(44.6 * T, 70);
}
/** 데메테르를 만난 다음 야간. 케우스에 낀 볏짚을 빼다가 병원의 용접 자국이 마음에 걸려, 처음으로 먼저 묻는다 */
function* asks(s) {
  const h = s.player, c = chief(s); h.place(58.6 * T, F * T); h.face = -1; s.focus = { x: 54 * T, foot: F * T }; s.snap(); for (let i = 0; i < 4; i++) { h.pose = ['use', 1]; yield .62; h.pose = ['use', 0]; sfx('scrape', .3, 1.9); for (let j = 0; j < 3; j++) s.fx.p.push({ x: 56.6 * T, y: 14.4 * T, vx: -20 + Math.random() * 40, vy: -40, g: 260, l: 1, c: ['#d9a441', '#f2cf72', '#9a6a26'][j], z: 2, solid: 1 }); yield .26; } h.pose = ['use', 1]; yield .3;
  const S = s.photo = { n: 'straw0', t: 0 }; sfx('tap'); yield 1.1; S.n = 'straw1'; sfx('scrape', .6, 1.6); yield 1; S.n = 'straw2'; yield .9; S.n = 'straw3'; sfx('scrape', .6, 1.8); yield 1.3; S.n = 'weld5'; S.t = 0; sfx('sonar', .4, .6); yield .9; S.n = 'weld1'; yield 1.1;
  yield* s.say(h, '병원 배관에 남아 있던 그 자국. 아무리 봐도 내 손이었어.', 1.7); s.photo = null; yield .4; h.pose = null; yield .5; s.focus = null; h.auto = { x: 49.4 * T, v: 66 }; yield () => !h.auto; h.face = -1; yield .3;
  yield* s.say(h, '반장. 나 떨어진 날, 철길 아래에도 사람 있었어?', 1.5); c.face = 1; yield .7; yield* s.say(c, '우리가 널 들고 올라올 때 밑에서 배 한 척이 지나갔다. 등 하나 켜고.', 1.8); yield* s.say(h, '그 시간에 아직 배가 다녔어?', 1.2); yield* s.say(c, '카론은 그 시간에만 다닌다.', 1.5); yield .5; s.env.heard = 1; s.saved = 'store'; h.pose = null;
}
/** 행선지를 아직 적지 않은 빈 지시서가 걸려 있는가 */
const blankSlip = s => s.env.cleared > 3 && !s.env.slip;
function* slip(s) { const h = s.player; h.face = -1; h.pose = ['use', 0]; yield .25; s.photo = { n: 'orderNew', t: 0, pen: 1 }; sfx('ui'); yield 1; yield () => (s.photo.t > 4 || s.skip()); s.photo = null; h.pose = null; yield .2; }
/** 빈 지시서에 직접 행선지를 적는다 */
function* writes(s) {
  const h = s.player, c = chief(s); h.face = -1; h.pose = ['use', 0]; yield .25; s.photo = { n: 'orderNew', t: 0, pen: 0 }; sfx('ui'); yield 1.5; for (let i = 0; i < 4; i++) { sfx('scrape', .35, 2.1 + i * .1); const t0 = s.t, a = s.photo.pen; while (s.photo.pen < a + .25) { s.photo.pen = Math.min(a + .25, a + (s.t - t0) * .62); yield .008; } yield i === 1 ? .34 : .16; }
  yield 1.5; s.photo = null; s.env.slip = 1; s.saved = 'store'; s.prop('orders').n = 'orders2'; h.pose = null; yield .4; if (c) { c.face = -1; yield .3; yield* s.say(c, '하부 수로? …네가 지시서를 직접 쓰는 건 처음이구나.', 1.6); yield* s.say(h, '다녀올게.', .9); }
}
/** 반장과의 대화. 말을 걸 때마다 다음 이야기를 한다 */
const TALKS = {
  before: [[['c', '지시서부터 봐라. 게시판에 붙여 놨다.']]],
  after: [
    [['h', '종점역은 왜 닫았어?'], ['c', '몇 년 전에 사고가 있었다. 대피하던 승객들이 출구 계단 한쪽으로 몰렸지.'], ['c', '많이 못 돌아왔다. 역장도 그날 이후로 본 사람이 없고.']],
    [['c', '…먼저 간 녀석 사물함은 그대로 뒀다.'], ['c', '정리는 네가 하고 싶을 때 해라. 아무도 재촉 안 한다.'], ['h', '알아.']],
    [['c', '그 뱀, 너 떨어지던 밤에는 지팡이에 꽁꽁 묶여 있었지.'], ['h', '그날 일은 아직도 기억이 안 나.'], ['c', '안 나면 어떠냐. 여기서 일한 건 기억하잖아.']],
    [['c', '조심해서 다녀와라. 첫차 전까지다.']]],
  back: [[['c', '뭐 하고 있냐. 승강기 타라. 여긴 내가 보고 있을 테니까.']]],
  home: [[['c', '병원에서 전화 왔다. 자다가 코까지 곤단다.'], ['h', '…자기 박자로?'], ['c', '뭔 소리냐. 시끄러워서 옆 병실에서 항의가 들어온다더라.']], [['c', '그 다리로 내일 출근하겠다는 걸 말려 놨다.'], ['h', '사흘 누워 있으면 오래 버틴 거야.'], ['c', '그러게 말이다. 너도 좀 자라.']]],
  dawn: [
    [['c', '상가에서 신고가 들어왔다. 약국 셔터에 화살이 박혀서 올라가질 않는단다.'], ['h', '…내가 뺄게.'], ['c', '그걸 왜 네가 빼.'], ['h', '나 때문에 박힌 거야.']],
    [['c', '공연장 무대에 까마귀 한 마리가 아침부터 앉아 있단다. 쫓아도 안 간다더라.'], ['h', '그냥 두라고 해.'], ['c', '…그래. 그렇게 전하마.']]],
};
TALKS.grain = [
  [['c', '재배단지 정비반에서 전화가 왔다. 셋 다 무사히 올라왔단다.'], ['h', '…응.'], ['c', '고맙다는 말은 직접 하겠다더라. 언제 한번 들르라고.']],
  [['c', '그 정비반에서 작업복을 한 벌 더 달라더라. 씨앗을 싸는 데 썼다나.'], ['h', '보내 줘.'], ['c', '벌써 보냈다. 제일 큰 걸로.']]];
TALKS.boat = [
  [['c', '찾았냐. 배에서 본 사람.'], ['h', '우리가 떠난 뒤에 누가 내려왔었대. 날 찾으려고.'], ['c', '…우리 말고?'], ['h', '응. 폐화물 부두에서 내렸대.']],
  [['c', '어젯밤에도 등 하나가 지나가더라.'], ['h', '벌써 다시 켰네.'], ['c', '그 시간에 건너야 하는 사람은 늘 있으니까.']]];
TALKS.dock = [
  [['c', '폐화물 부두 불이 꺼졌더라. 하룻밤도 꺼진 적이 없는 데였는데.'], ['h', '교대했어.'], ['c', '…누구랑?'], ['h', '오래 못 잔 사람이랑.']],
  [['c', '그래서, 널 찾는다던 자들은.'], ['h', '정비선을 타고 위로 갔대.'], ['c', '위 어디까지.'], ['h', '아직 몰라. 거기서부턴 본 눈이 없어.']]];
const PAL = [[['m', '그 녀석 사물함, 한 달째 그대로지.'], ['h', '응.'], ['m', '나도 못 열겠더라. 너 떨어지던 밤에도 제일 먼저 뛰어간 녀석인데.'], ['m', '…됐다. 일이나 하자.']], [['m', '이 작업대 반은 네 자리다. 좀 치워라.'], ['h', '네가 어질러 놓은 거잖아.'], ['m', '증거 있냐?']], [['m', '지시서 왔더라. 게시판 봐 봐.']]];
function* lines(s, list, who) { for (const [w, line] of list) yield* s.say(w === 'h' ? s.player : who, line, 1.5); }
function* talk(s) {
  const h = s.player, c = chief(s), k = s.env.cleared > 5 ? 'dock' : s.env.cleared > 4 ? 'boat' : s.env.cleared > 3 ? 'grain' : s.env.cleared > 2 ? 'dawn' : s.env.cleared > 1 ? 'home' : s.env.cleared ? 'back' : s.flags.read || s.env.run ? 'after' : 'before', list = TALKS[k], n = s.flags['t_' + k] || 0; h.face = Math.sign(c.x - h.cx) || 1; c.face = -h.face; c.pose('idle');
  yield* lines(s, list[Math.min(n, list.length - 1)], c); s.flags['t_' + k] = n + 1; if (k === 'before') { c.face = -1; c.pose('point', 0); yield .15; c.pose('point', 1); yield 1; c.pose('idle'); }
}
function* chat(s) { const h = s.player, m = pal(s), n = s.flags.t_pal || 0; h.face = Math.sign(m.x - h.cx) || 1; m.face = -h.face; yield* lines(s, PAL[Math.min(n, PAL.length - 1)], m); s.flags.t_pal = n + 1; }
/** 죽은 동료의 사물함. 병원에 다녀오기 전에는 손이 가지 않는다 */
function* locker(s) {
  const h = s.player, c = chief(s); h.face = Math.sign(24 * T - h.cx) || 1; h.pose = ['use', 0]; yield .3; s.photo = { n: s.env.unplug ? 'charger0' : 'charger1', t: 0 }; sfx('ui'); yield .8;
  if (s.env.unplug) { yield 1.4; s.photo = null; h.pose = null; return; } if (s.env.cleared < 2) { yield* s.say(h, '충전기가 아직 꽂혀 있다.', 1.2); s.photo = null; h.pose = null; yield .3; yield* s.say(h, s.env.cleared ? '…병원부터 갔다 와서.' : '…다음에.', .9); return; }
  yield* s.say(null, '“야, 내 사물함에 충전기 꽂아 둔 거 좀 빼 줘.”', 1.8); yield .9; s.photo.n = 'charger0'; sfx('clink'); yield 1.6; s.photo = null; h.pose = null; s.env.unplug = 1; s.saved = 'store'; s.prop('lockers').n = 'lockers0'; yield .5; yield* s.say(h, '뺐다.', 1.4); yield .5; s.focus = c; yield .9; yield* s.say(c, '…들어가자. 오늘은 내가 불 끄마.', 1.6); s.focus = null;
}
/** 모루: 주워 온 부품으로 공구와 작업복을 고치고, 12신에게서 얻은 강화를 케우스에 더한다. 처음 쓸 때는 반장이 한마디 한다 */
function* smith(s) {
  const h = s.player, c = chief(s), e = s.env; h.face = Math.sign(ANVIL * T - h.cx) || 1; h.pose = ['use', 0]; sfx('tap'); yield .3; const gift = fresh(e).length > 0; if (!owned(e).length && !gift) { if (!s.flags.bare) { s.flags.bare = 1; yield* s.say(h, '공구도 작업복도 손볼 데가 많다. 쓸 만한 부품만 있으면 고칠 텐데.', 1.6); } }
  else if (!e.forged) {
    e.forged = 1; s.saved = 'store'; if (e.cleared === 1 && !e.run) { yield* s.say(h, '이것만 조이고 바로 갈게.', 1.1); s.focus = c; yield .6; yield* s.say(c, '그래, 서둘러라.', 1); }
    else { s.focus = c; yield .5; c.face = 1; yield* s.say(c, '또 뜯냐. 새로 타 온 지 얼마나 됐다고.', 1.5); s.focus = null; yield .5; yield* s.say(h, '손에 맞게 고쳐 쓰는 게 편해.', 1.2); }
    s.focus = null; yield .3;
  }
  h.pose = null; s.ask = { forge: 1, page: gift ? 1 : 0 };
}
function* ride(s, to) {
  const h = s.player, l = s.prop('lift'), m = pal(s); if (to === 'start2' && m) { s.fadeTo = 1; yield .5; m.gone = true; h.place(99.6 * T, 0); h.place((LIFT - 3.4) * T, F * T); h.duo = 'carry'; h.face = 1; s.snap(); yield .2; s.fadeTo = 0; yield .4; }
  h.auto = { x: (LIFT + 2.4) * T, v: h.duo ? 60 : 80 }; yield () => !h.auto; l.n = 'lift1'; sfx('doors'); l.glow = [39, 60, 70, '#a8842e', .9]; yield .8; if (m && !m.gone) { m.v = 60; yield m.walk((LIFT + 3.4) * T, 60); } h.auto = null; s.fadeTo = 1; sfx('lift'); yield .8; s.leave(to); yield 9;
}
function board(s) {
  const e = s.env, sel = (label, room) => [label, () => s.run(ride(s, room))]; if (!s.flags.read && !e.run && !e.cleared) { sfx('deny'); s.mutter('지시서부터 확인하자. 게시판에 붙어 있을 거다.'); return; }
  const n = e.cleared || 0; if (n === 4 && !e.run && !e.slip) { sfx('deny'); s.mutter('행선지부터 적자. 게시판에 빈 지시서가 있다.'); return; }
  const go = [e.run && ['하던 곳부터', 'resume'], n > 4 && [n > 5 ? '폐화물 부두로 다시 가기' : '카론이 알려 준 폐화물 부두로', 'start6'], n > 3 && [n > 4 ? '하부 수로로 다시 가기' : '철길 아래, 하부 수로로', 'start5'], n > 2 && [n > 3 ? '지하 재배단지로 다시 가기' : '약국 셔터의 화살을 뽑으러', 'start4'], n > 1 && [n > 2 ? '야외공연장으로 다시 가기' : '동료가 있는 응급실로', 'start3'], n && [n > 1 ? '중앙재생병원으로 다시 가기' : '중앙재생병원으로', 'start2'], [n ? '종점역으로 다시 내려가기' : '종점역으로 처음부터', 'lift']].filter(Boolean);
  if (e.run || n) s.ask = { title: '점검 승강기', items: go.map(q => sel(...q)) }; else s.run(ride(s, 'lift'));
}
export default {
  ...room, id: 'lobby', props: props(), lamps: lights, rings: [[100, 6]], foes: [['d', 86, F]],
  hints: [
    { x: 12, y: 9.4, label: '좌우로 움직인다', kb: '{left1} {right1}', pad: '스틱', touch: '왼쪽 화면', use: 'move' }, { x: 85.6, y: 9.6, label: '케우스를 휘두른다. 세 번까지 이어진다', kb: '{attack}', pad: 'X', touch: '공격' }, { x: 91.6, y: 8, label: '점프한다. 공중에서 한 번 더 뛸 수 있다', kb: '{jump1}', pad: 'A', touch: '점프' },
    { x: 88.7, y: 9.6, label: '허수아비에게 케우스를 건다', kb: '{hook}', pad: 'RB', touch: '케우스', when: s => !(s.used.zip && s.used.weld) },
    { x: 98.6, y: 8.6, label: '고리에 케우스를 건다. 한 번 더 누르면 놓고 날아간다', kb: '{hook}', pad: 'RB', touch: '케우스' }, { x: 105.4, y: 9, label: '돌진한다. 그동안은 맞지 않는다', kb: '{dash1}', pad: 'B', touch: '돌진' }],
  uses: [
    { x: 2.6, y: F, r: 1.4, label: '밖으로 나간다', act: s => { s.ask = { title: '대기실 문', items: [['타이틀로 나가기', () => s.leave('title')]] }; } },
    { x: 17.7, y: F, r: 1.5, label: '오락기를 켠다', act: s => { s.player.face = 1; sfx('servo'); s.ask = { arcade: 1 }; } },
    { x: 24.2, y: F, r: 1.6, label: '먼저 간 동료의 사물함을 연다', act: s => s.run(locker(s)) }, { x: 40.4, y: F, r: 2.2, label: '작업 지시서를 본다', when: s => !blankSlip(s), act: s => s.run(s.env.slip ? slip(s) : read(s)) }, { x: 40.4, y: F, r: 2.2, label: '빈 지시서에 행선지를 적는다', when: blankSlip, act: s => s.run(writes(s)) }, { x: 44.6, y: F, r: 1.5, label: '반장에게 말을 건다', act: s => s.run(talk(s)) },
    { x: 52.2, y: F, r: 1.5, label: '사진을 본다', act: s => s.run((function* () { const h = s.player; h.pose = ['idle', 0]; s.photo = { n: 'photoBig', t: 0 }; sfx('ui'); yield 1; yield () => s.photo.t > 4.5 || s.skip(); s.photo = null; h.pose = null; if (!s.flags.pic) { s.flags.pic = 1; yield* s.say(h, '셋이 찍은 건 이것뿐이다. 찍어 준 사람은 빠졌지만.', 1.6); } })()) },
    { x: 57.4, y: F, r: 1.5, label: '동료에게 말을 건다', when: s => pal(s) && !s.env.cleared && !s.flags.wait, act: s => s.run(chat(s)) },
    { x: 9.6, y: F, r: 2.6, label: '동료의 숨을 확인한다', when: s => pal(s) && s.env.cleared === 1, act: s => s.run((function* () { const h = s.player; h.face = Math.sign(9 * T - h.cx) || -1; h.pose = ['down', 0]; yield 1; yield* s.say(h, '…얕아. 빨리 가야겠다.', 1.3); h.pose = null; })()) },
    { x: ANVIL, y: F, r: 1.4, label: '모루에서 장비를 고친다', when: s => !fresh(s.env).length, act: s => s.run(smith(s)) }, { x: ANVIL, y: F, r: 1.4, label: '모루에서 케우스에 강화를 더한다', when: s => fresh(s.env).length > 0, act: s => s.run(smith(s)) },
    { x: 65.6, y: F, r: 1.4, label: '지팡이를 살펴본다', act: s => s.run((function* () { const h = s.player; h.pose = ['use', 0]; yield .3; yield* s.say(h, '나와 같이 떨어진 헤르메스의 지팡이. 뱀이 감겨 있던 자국만 남았다.', 1.4); yield* s.say(h, '케우스는 돌아갈 생각이 없는 모양이고.', 1.2); h.pose = null; })()) },
    { x: STOVE, y: F, r: 1.5, label: '불을 쬔다', act: s => s.run((function* () { const h = s.player; h.face = Math.sign(STOVE * T - h.cx) || 1; h.pose = ['use', 0]; for (let i = 0; i < 12; i++) { s.fx.ember(STOVE * T + (Math.random() - .5) * 16, 15 * T); yield .1; } yield* s.say(h, '불 앞에 서면 마음이 놓인다. 여기서 눈을 뜬 날부터 그랬다.', 1.6); h.pose = null; })()) },
    { x: LIFT + 2.4, y: F, r: 2.2, label: '승강기를 탄다', act: board }],
  setup(s) { const c = s.addActor('chief', 44.6, F, { face: -1 }), e = s.env; c.sipT = 4; if (e.cleared) s.prop('orders').n = e.slip ? 'orders2' : e.cleared > 3 ? 'orders3' : 'orders1'; if (e.unplug) s.prop('lockers').n = 'lockers0'; const sick = e.cleared === 1 && !e.run; if (!e.run && !e.cleared) s.addActor('pal', 57.4, F, { face: 1 }); else if (sick) s.addActor('pal', 9.4, F - 1.18, { face: -1, fixed: true }).pose('lie', -1, 1.1);
    if (!s.flags.first && (e.run || e.cleared)) { s.player.place((sick ? 12.2 : LIFT - 3) * T, F * T); s.player.face = -1; } },
  *enter(s) {
    const h = s.player, c = chief(s); s.fadeTo = 0; if (s.flags.first) {
      s.env.seen = 1; s.saved = 'store'; h.place(4 * T, F * T); h.face = 1; s.snap(); s.title = { t: 0, zone: '야간 전기반', name: '대기실' }; h.auto = { x: 11 * T, v: 74 }; yield () => !h.auto; yield 1.4; s.focus = { x: 42 * T, foot: F * T }; yield 1.3; yield* s.say(c, '왔냐. 관제실에서 지시서 하나 내려왔다. 읽어 봐라.', 1.6); c.pose('point', 0); yield .15; c.pose('point', 1); yield .9; c.pose('idle'); s.focus = null; yield .6;
    } else { s.title = { t: 0, zone: '야간 전기반', name: '대기실' }; yield .2; if (s.env.cleared === 1 && !s.env.run && !s.env.call) yield* carried(s); if (s.env.cleared === 4 && !s.env.run && !s.env.heard) yield* asks(s); }
  },
  mark: s => { const e = s.env; if (fresh(e).length) return [ANVIL, 11.4]; if (e.cleared === 4 && !e.run) return e.slip ? [LIFT + 2.4, 9.6] : [40.4, 9]; if (e.cleared) return e.cleared < 2 || e.cleared < 6 && e.unplug ? [LIFT + 2.4, 9.6] : e.unplug ? null : [24.2, 11.2]; return s.flags.read || e.run ? [LIFT + 2.4, 9.6] : [40.4, 9]; },
  tick(s, dt) {
    const c = chief(s), h = s.player, m = pal(s), gift = fresh(s.env)[0]; if (gift && !s.cutscene && !s.flags.told && Math.abs(h.cx - ANVIL * T) < 64) { s.flags.told = 1; s.mutter(BOONS[gift].tell); }
    if (s.flags.wait && m && m.x < 90 * T && Math.abs(m.x - s.cam.x - 214) > 260) { m.x = (LIFT - 1.6) * T; m.to = null; m.y = F * T; m.face = -1; }              // 화면 밖으로 나가면 승강기 앞에 먼저 가 있다
    if (!s.cutscene && c && c.to === null) { if (Math.abs(h.cx - c.x) < 90) c.face = Math.sign(h.cx - c.x) || 1; if ((c.sipT -= dt) < 0) { if (c.anim === 'idle') { c.pose('sip', 0); c.sipT = .16; } else if (c.anim === 'sip' && !c.frame) { c.pose('sip', 1); sfx('sip'); c.sipT = 1.1; } else { c.pose('idle'); c.sipT = 5 + Math.random() * 6; } } }
    const g = s.prop('arcade'); if (g) { g.n = s.env.open ? 'arcadeOn' + Math.floor(s.t * 7) % 2 : 'arcade' + Math.floor(s.t * 4) % 4; g.glow[3] = s.env.open ? '#c8541e' : '#4a62c8'; }
    const f = s.prop('stove'); if (f?.glow) f.glow[4] = .8 + Math.sin(s.t * 9) * .08 + Math.sin(s.t * 23) * .06; if (Math.random() < dt * 2) s.fx.ember(STOVE * T, 15.4 * T);
    s.tr = (s.tr ?? 6) - dt; if (s.tr < -3.4) s.tr = 14 + Math.random() * 14; else if (s.tr < 0 && !s.trs) { s.trs = 1; if (Math.abs(h.cx - 12 * T) < 260) { sfx('pass'); s.shake(.6); } } else if (s.tr > 0) s.trs = 0;
  },
  over(ctx, s) {                                                   // 지시서에 한 획씩 적혀 간다
    const q = s.photo; if (!q?.pen) return; const [w, h] = propSize('orderNew').map(v => v * U), [pw, ph] = propSize('orderPen').map(v => v * U), x = Math.round((view.w - w) / 2) + 60, y = Math.round((view.h - h) / 2 - 20) + 80; ctx.save(); ctx.beginPath(); ctx.rect(x, y, pw * q.pen, ph); ctx.clip(); drawProp(ctx, 'orderPen', x, y); ctx.restore();
  },
  top(ctx, cam, s) {                                               // 더하지 않은 강화가 있으면 그 그림을, 찍을 수 있는 부품이 있으면 그 수를 모루 위에 띄운다
    if (s.cutscene) return; const x = ANVIL * T - cam.x, y = 13.1 * T - cam.y + Math.sin(s.t * 3) * 1.5, gift = fresh(s.env)[0]; if (gift) { ctx.globalCompositeOperation = 'lighter'; glow(ctx, x, y, 22, '#ffb84a', .5 + Math.sin(s.t * 4) * .15); ctx.globalCompositeOperation = 'source-over'; drawProp(ctx, 'bo_' + gift, x - 6.7, y - 6.7); return; } if (!ready(s.env)) return; drawProp(ctx, 'nut', x - 11, y - 5); text(ctx, spare(s.env), x + 2, y - 5.4, { font: 'Galmuri11B', color: '#ffe19a' });
  },
  under(ctx, cam, s) {                                             // 창 너머로 가끔 열차가 지나간다
    if (!(s.tr < 0)) return; const x = WIN.x * T - cam.x, y = WIN.y * T - cam.y; ctx.save(); ctx.beginPath(); ctx.rect(x, y, WIN.w * T, WIN.h * T); ctx.clip(); for (let i = 0; i < 3; i++) drawProp(ctx, 'run' + i % 2, x - 384 * (i + 1) + -s.tr * 640, y - 12); ctx.restore();
  },
};
