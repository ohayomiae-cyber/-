// 야간 정비반 대기실: 걸어 다니는 로비. 지시서를 읽고 승강기를 타면 스테이지가 시작된다
import { TILE as T } from '../../game/tuning.js';
import { Plan } from '../plan.js';
import { sfx } from '../../core/audio.js';
import { glow, drawProp, propSize } from '../../core/assets.js';

const W = 116, H = 21, F = 17, CEIL = 7, YARD = 80, WIN = { x: 5, y: 9, w: 14, h: 4 }, LIFT = 108;
const p = new Plan(W, H).box(0, 0, W - 1, H - 1, '#').box(1, CEIL + 1, YARD, F - 1, 'p').box(YARD + 1, 3, W - 2, F - 1, 'v')
  .box(1, 14, YARD, 14, 'q').box(1, 15, YARD, 16, 'Q').box(WIN.x, WIN.y, WIN.x + WIN.w - 1, WIN.y + WIN.h - 1, '.')
  .box(90, 15, 92, 16, '#').box(93, 13, 95, 13, '=').box(98, F, 103, 18, 'v');                                          // 상자 턱과 발판, 얕은 정비용 구덩이
const LAMP = [17, 40, 74, '#a8641e', .95];
/** keep(id): 그 사물을 둘 것인가 */
export const props = (keep = () => true) => [
  ['door0', 1.4, F], ['winframe', WIN.x - .25, WIN.y + WIN.h + .5], ['sofa', 6.6, F], ['lockers1', 20.4, F, { id: 'lockers' }], ['calendar', 28.7, 12.4], ['coats', 31, 12.6], ['bench', 31.4, F], ['orders0', 37.4, 13.6, { id: 'orders' }], ['frameS', 51.4, 12.2], ['desk', 46.6, F],
  ['workbench', 55.4, F, { glow: [122, 40, 40, '#a8842e', .8] }], ['staffLean', 65.2, F], ['stove', 69, 17, { id: 'stove', glow: [23, 124, 88, '#c8541e', 1] }], ['shelf', 73.4, F],
  ...[10, 24, 35, 49, 62].map(x => ['pendant', x, 10.5, { glow: LAMP }]), ['pipes', 78.4, 5], ['pipes', 88.4, 5], ['pipes', 98.4, 5], ['lift0', LIFT, F, { id: 'lift' }], ['callbox', LIFT - 1.7, 14.4],
].filter(([, , , o]) => keep(o?.id));
export const lights = [[86, 3, 1], [97, 3, 1], [111, 3, 1]];
export const room = { theme: 'lobby', amb: 'room', calm: true, floor: F, rows: p.rows, start: [10, F], band: 99, aura: '#5a3a1c', pool: '#7a5a34' };

const chief = s => s.actors.find(a => a.sheet === 'chief');
function* read(s) {
  const h = s.player, c = chief(s); h.face = -1; h.pose = ['use', 0]; yield .25; s.photo = { n: 'orderBig', t: 0 }; sfx('ui'); yield 1; yield () => (s.photo.t > 5 || s.skip()); s.photo = null; h.pose = null; yield .2; if (s.flags.read) return; s.flags.read = 1; h.face = 1;
  yield* s.say(h, '종점역? 거긴 닫힌 역이잖아.', 1.2); if (!c) return; c.face = -1; yield* s.say(c, '그러니까 이상하지. 사람도 전기도 없는 역에서 문이 열렸다고 나온다.', 1.8); yield* s.say(c, '그것도 매일 밤, 막차가 끊긴 뒤에.', 1.5); yield* s.say(h, '…내려가 볼게.', .9); yield* s.say(c, '승강기는 저 끝이다. 첫차 전까지는 올라와라.', 1.5);
}
/** 반장과의 대화. 말을 걸 때마다 다음 이야기를 한다 */
const TALKS = {
  before: [[['c', '지시서부터 봐라. 게시판에 붙여 놨다.']]],
  after: [
    [['h', '종점역은 왜 닫았어?'], ['c', '몇 년 전에 사고가 있었다. 대피하던 승객들이 출구 계단 한쪽으로 몰렸지.'], ['c', '많이 못 돌아왔다. 역장도 그날 이후로 본 사람이 없고.']],
    [['c', '…그 녀석 사물함은 그대로 뒀다.'], ['c', '정리는 네가 하고 싶을 때 해라. 아무도 재촉 안 한다.'], ['h', '알아.']],
    [['c', '팔에 그건 또 뭐냐. 뱀이냐?'], ['h', '케우스. 선로에서 주웠어. 손에 익어서.'], ['c', '이름도 있냐. 별걸 다 주워 온다. 물리지나 마라.']],
    [['c', '조심해서 다녀와라. 첫차 전까지다.']]],
  back: [[['c', '올라왔냐. 관제실에서 연락 왔다. 종점역 문 열림 표시, 꺼졌단다.'], ['h', '…다들 들어갔어.'], ['c', '누가?'], ['h', '승객들.']], [['c', '들어가서 좀 자라. 얼굴이 안 보여도 피곤해 보인다.']]],
  call: [[['c', '여긴 내가 보고 있을 테니 가 봐라. 중앙재생병원, 승강기 타면 금방이다.']]],
  home: [[['c', '병원에서 전화 왔다. 자다가 코까지 곤단다.'], ['h', '…자기 박자로?'], ['c', '뭔 소리냐. 시끄러워서 옆 병실에서 항의가 들어온다더라.']], [['c', '이번엔 충전기 안 뽑는다. 퇴원하면 바로 쓰게 꽂아 둬야지.']]],
};
function* talk(s) {
  const h = s.player, c = chief(s), k = s.env.cleared > 1 ? 'home' : s.env.call ? 'call' : s.env.cleared ? 'back' : s.flags.read || s.env.run ? 'after' : 'before', list = TALKS[k], n = s.flags['t_' + k] || 0; h.face = Math.sign(c.x - h.cx) || 1; c.face = -h.face; c.pose('idle');
  for (const [w, line] of list[Math.min(n, list.length - 1)]) yield* s.say(w === 'c' ? c : h, line, 1.5); s.flags['t_' + k] = n + 1; if (k === 'before') { c.face = -1; c.pose('point', 0); yield .15; c.pose('point', 1); yield 1; c.pose('idle'); }
}
/** 동료의 사물함. 다녀오기 전에는 손이 가지 않는다 */
function* locker(s) {
  const h = s.player, c = chief(s); h.face = Math.sign(24 * T - h.cx) || 1; h.pose = ['use', 0]; yield .3; s.photo = { n: s.env.unplug ? 'charger0' : 'charger1', t: 0 }; sfx('ui'); yield .8;
  if (s.env.unplug) { yield 1.4; s.photo = null; h.pose = null; return; } if (!s.env.cleared) { yield* s.say(h, '충전기가 아직 꽂혀 있다.', 1.2); s.photo = null; h.pose = null; yield .3; yield* s.say(h, '…다음에.', .9); return; }
  yield* s.say(null, '“야, 내 사물함에 충전기 꽂아 둔 거 좀 빼 줘.”', 1.8); yield .9; s.photo.n = 'charger0'; sfx('clink'); yield 1.6; s.photo = null; h.pose = null; s.env.unplug = 1; s.saved = 'store'; s.prop('lockers').n = 'lockers0'; yield .5; yield* s.say(h, '뺐다.', 1.4); yield .5; s.focus = c; yield .9; yield* s.say(c, '…들어가자. 오늘은 내가 불 끄마.', 1.6); s.focus = null; yield .3; yield* phone(s);
}
/** 병원에서 걸려 온 전화. 장례까지 치른 동료가 종점역 출구 계단 위에서 발견되었다 */
function* phone(s) {
  const h = s.player, c = chief(s); s.focus = c; for (let i = 0; i < 2; i++) { sfx('phone'); yield 1.35; } c.face = 1; c.pose('phone', 0); sfx('pick'); yield .6; yield* s.say(c, '예, 전기반입니다.', 1.1); yield 1; yield* s.say(c, '…종점역 출구 계단에요? 예. 우리 반 작업복 맞습니다.', 1.6); yield 1.2; c.pose('idle'); sfx('pick'); yield .9; c.face = Math.sign(h.cx - c.x) || 1;
  yield* s.say(c, '그 녀석이다. 계단 위에 쓰러져 있단다.', 1.5); yield .4; yield* s.say(c, '…숨을 쉰다는데.', 1.8); s.focus = h; h.face = Math.sign(c.x - h.cx) || 1; yield .9; yield* s.say(h, '장례까지 치렀잖아.', 1.5); s.focus = c; yield* s.say(c, '나도 안다. 관도 내가 들었어. 그러니까 가서 네 눈으로 봐라.', 1.8); yield* s.say(c, '당장 숨이 넘어갈 것 같단다. 제일 가까운 데가 중앙재생병원이다.', 1.8); s.env.call = 1; s.saved = 'store'; s.focus = null; yield .3;
}
function* ride(s, to) { const h = s.player, l = s.prop('lift'); h.auto = { x: (LIFT + 2.4) * T, v: 80 }; yield () => !h.auto; l.n = 'lift1'; sfx('doors'); l.glow = [39, 60, 70, '#a8842e', .9]; yield .8; h.auto = null; s.fadeTo = 1; sfx('lift'); yield .8; s.leave(to); yield 9; }
function board(s) {
  const e = s.env, sel = (label, room) => [label, () => s.run(ride(s, room))]; if (!s.flags.read && !e.run && !e.cleared) { sfx('deny'); s.mutter('지시서부터 확인하자. 게시판에 붙어 있을 거다.'); return; }
  if (e.cleared && e.unplug && !e.call) { s.run(phone(s)); return; }
  if (e.run || e.cleared) s.ask = { title: '점검 승강기', items: [...(e.run ? [sel('하던 곳부터', 'resume')] : []), ...(e.call ? [sel('중앙재생병원으로', 'start2')] : []), sel(e.cleared ? '종점역으로 다시 내려가기' : '종점역으로 처음부터', 'lift')] }; else s.run(ride(s, 'lift'));
}
export default {
  ...room, id: 'lobby', props: props(), lamps: lights, rings: [[100, 6]], foes: [['d', 86, F]],
  hints: [
    { x: 12, y: 9.4, label: '좌우로 움직인다', kb: 'A D', pad: '스틱', touch: '왼쪽 화면', use: 'move' }, { x: 85.6, y: 9.6, label: '케우스를 휘두른다. 세 번까지 이어진다', kb: '좌클릭 / X', pad: 'X', touch: '공격' }, { x: 91.6, y: 8, label: '점프한다. 공중에서 한 번 더 뛸 수 있다', kb: 'Space', pad: 'A', touch: '점프' },
    { x: 98.6, y: 8.6, label: '고리에 케우스를 건다. 놓으면 날아간다', kb: '우클릭 / V', pad: 'RB', touch: '케우스' }, { x: 105.4, y: 9, label: '돌진한다. 그동안은 맞지 않는다', kb: 'Shift', pad: 'B', touch: '돌진' }],
  uses: [
    { x: 2.6, y: F, r: 1.4, label: '밖으로 나간다', act: s => { s.ask = { title: '대기실 문', items: [['타이틀로 나가기', () => s.leave('title')]] }; } },
    { x: 24.2, y: F, r: 1.6, label: '동료의 사물함을 연다', act: s => s.run(locker(s)) }, { x: 40.4, y: F, r: 2.2, label: '작업 지시서를 본다', act: s => s.run(read(s)) }, { x: 44.6, y: F, r: 1.5, label: '반장에게 말을 건다', act: s => s.run(talk(s)) },
    { x: 52.2, y: F, r: 1.5, label: '사진을 본다', act: s => s.run((function* () { const h = s.player; h.pose = ['idle', 0]; s.photo = { n: 'photoBig', t: 0 }; sfx('ui'); yield 1; yield () => s.photo.t > 4.5 || s.skip(); s.photo = null; h.pose = null; if (!s.flags.pic) { s.flags.pic = 1; yield* s.say(h, '셋이 찍은 건 이것뿐이다.', 1.3); } })()) },
    { x: 66, y: F, r: 1.6, label: '지팡이를 살펴본다', act: s => s.run((function* () { const h = s.player; h.pose = ['use', 0]; yield .3; yield* s.say(h, '헤르메스의 지팡이. 뱀이 감겨 있던 자국만 남았다.', 1.4); yield* s.say(h, '케우스는 돌아갈 생각이 없는 모양이고.', 1.2); h.pose = null; })()) },
    { x: 70.4, y: F, r: 1.5, label: '불을 쬔다', act: s => s.run((function* () { const h = s.player; h.face = Math.sign(70.4 * T - h.cx) || 1; h.pose = ['use', 0]; for (let i = 0; i < 12; i++) { s.fx.ember(70.4 * T + (Math.random() - .5) * 16, 15 * T); yield .1; } yield* s.say(h, '불 앞에 서면 마음이 놓인다. 예전부터 그랬다.', 1.6); h.pose = null; })()) },
    { x: LIFT + 2.4, y: F, r: 2.2, label: '승강기를 탄다', act: board }],
  setup(s) { const c = s.addActor('chief', 44.6, F, { face: -1 }), e = s.env; c.sipT = 4; if (e.cleared) s.prop('orders').n = 'orders1'; if (e.unplug) s.prop('lockers').n = 'lockers0'; if (!s.flags.first && (e.run || e.cleared)) { s.player.place((e.cleared && e.unplug && !e.call ? 58 : LIFT - 3) * T, F * T); s.player.face = -1; } },
  *enter(s) {
    const h = s.player, c = chief(s); s.fadeTo = 0; if (s.flags.first) {
      s.env.seen = 1; s.saved = 'store'; h.place(4 * T, F * T); h.face = 1; s.snap(); s.title = { t: 0, zone: '야간 전기반', name: '대기실' }; h.auto = { x: 11 * T, v: 74 }; yield () => !h.auto; yield 1.4; s.focus = { x: 42 * T, foot: F * T }; yield 1.3; yield* s.say(c, '왔냐. 관제실에서 지시서 하나 내려왔다. 읽어 봐라.', 1.6); c.pose('point', 0); yield .15; c.pose('point', 1); yield .9; c.pose('idle'); s.focus = null; yield .6;
    } else { s.title = { t: 0, zone: '야간 전기반', name: '대기실' }; yield .2; if (s.env.cleared && s.env.unplug && !s.env.call) { s.player.auto = { x: 50 * T, v: 88 }; yield () => !s.player.auto; yield .5; yield* phone(s); } }
  },
  mark: s => { const e = s.env; if (e.cleared) return !e.unplug ? [24.2, 11.2] : e.call && e.cleared < 2 ? [LIFT + 2.4, 9.6] : null; return s.flags.read || e.run ? [LIFT + 2.4, 9.6] : [40.4, 9]; },
  tick(s, dt) {
    const c = chief(s), h = s.player; if (!s.cutscene && c) { if (Math.abs(h.cx - c.x) < 90) c.face = Math.sign(h.cx - c.x) || 1; if ((c.sipT -= dt) < 0) { if (c.anim === 'idle') { c.pose('sip', 0); c.sipT = .16; } else if (c.anim === 'sip' && !c.frame) { c.pose('sip', 1); sfx('sip'); c.sipT = 1.1; } else { c.pose('idle'); c.sipT = 5 + Math.random() * 6; } } }
    const f = s.prop('stove'); if (f?.glow) f.glow[4] = .8 + Math.sin(s.t * 9) * .08 + Math.sin(s.t * 23) * .06; if (Math.random() < dt * 2) s.fx.ember(70.4 * T, 15.4 * T);
    s.tr = (s.tr ?? 6) - dt; if (s.tr < -3.4) s.tr = 14 + Math.random() * 14; else if (s.tr < 0 && !s.trs) { s.trs = 1; if (Math.abs(h.cx - 12 * T) < 260) { sfx('pass'); s.shake(.6); } } else if (s.tr > 0) s.trs = 0;
  },
  under(ctx, cam, s) {                                             // 창 너머로 가끔 열차가 지나간다
    if (!(s.tr < 0)) return; const x = WIN.x * T - cam.x, y = WIN.y * T - cam.y; ctx.save(); ctx.beginPath(); ctx.rect(x, y, WIN.w * T, WIN.h * T); ctx.clip(); for (let i = 0; i < 3; i++) drawProp(ctx, 'run' + i % 2, x - 384 * (i + 1) + -s.tr * 640, y - 12); ctx.restore();
  },
};
