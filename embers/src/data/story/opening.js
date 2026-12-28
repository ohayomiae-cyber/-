// 오프닝: 신들이 남은 도시 → 야간 정비반의 동료 → 장례 뒤의 사물함 → 선로에서 주운 지팡이
import { TILE as T } from '../../game/tuning.js';
import { Plan } from '../plan.js';
import { sfx } from '../../core/audio.js';
import { tap } from '../stage1/platform.js';
import { room, props as home, lights } from './lobby.js';

const F = 17, calm = { calm: true, next: 'lobby', nextFlags: { first: 1 } };
const go = (s, r, flags) => { s.env.seen = 1; s.saved = 'store'; s.leave(r, flags); };
function* out(s, r, flags) { s.fadeTo = 1; yield .8; go(s, r, flags); yield 9; }

// ───────── 1. 비 오는 도시 ─────────
const street = new Plan(76, 21).box(0, 18, 75, 20, '#').box(46, 17, 75, 20, '#');
export const opening = {
  id: 'opening', theme: 'city', amb: 'rain', floor: F, rows: street.rows, start: [4, 18], ...calm,
  props: [['aircon', 27, 18], ['entrance', 52, 17]],
  *enter(s) {
    s.player.hide = true; s.bars = 1; s.focus = { x: 14 * T, foot: F * T }; s.pan = 15; s.snap(); s.fade = 1; s.fadeTo = 0; yield 1.8;
    yield* s.say(null, '올림포스의 신들은 사라지지 않았습니다.', 1.8); yield .3; s.back.strike(1); yield .5;
    yield* s.say(null, '사람들 틈에 섞여 이 도시에 남았고, 오래 머문 만큼 타락했습니다.', 2); yield .4;
    s.pan = 90; yield () => s.focus.x > 50 * T; s.pan = 8; yield .3;
    yield* s.say(null, '타락한 신이 머무는 곳에서는, 끝났어야 할 일이 끝나지 않습니다.', 2); yield .2; sfx('train');
    yield* s.say(null, '막차가 떠난 지하철역도 그렇습니다.', 1.6); yield* out(s, 'crew');
  },
  tick(s, dt) { if (s.focus && s.focus.x < 57 * T) s.focus.x += s.pan * dt; },
};

// ───────── 2. 살아 있던 동료 ─────────
const plat = new Plan(52, 21).box(0, 0, 51, 4, '#').box(0, 5, 51, F - 1, ':').box(0, F, 51, 20, '#').box(0, 5, 0, F - 1, '#').box(51, 5, 51, F - 1, '#');
export const crew = {
  id: 'crew', theme: 'platform', floor: F, rows: plat.rows, start: [25, F], band: 12, tact: [[4, 48]], ...calm,
  signs: [['plate4', 16, 5], ['poster1', 9, 8.4], ['clock', 33.6, 5], ['poster2', 40, 8.4]],
  props: [['pillar', 12, F], ['pillar', 37, F], ['bench', 18, F], ['term0', 26.1, 14.7, { id: 'box' }]],
  lamps: [[8, 5, 1], [17, 5, 1], [26.4, 5, .3, 'bad'], [35, 5, 1], [44, 5, 1]],
  *enter(s) {
    const h = s.player; h.face = 1; h.pose = ['use', 1]; s.focus = { x: 26 * T, foot: F * T }; s.bars = 1; s.snap(); s.fade = 1; s.fadeTo = 0; yield 1.2;
    yield* s.say(null, '막차가 끊기면, 야간 전기반의 일이 시작된다.', 1.6); sfx('spark'); s.fx.sparks(26.8 * T, 13.8 * T, '#ffd9a0', 8, 90); yield .5; h.pose = ['use', 0]; yield .2; h.pose = ['use', 1];
    const m = s.addActor('mate', 13, F, { alpha: 0, face: 1 }); sfx('step'); yield m.walk(22 * T, 74); yield .2; m.pose('look'); yield .7; m.pose('idle'); yield* s.say(m, '거기 또 깜빡이냐? 이번 달만 세 번째다.', 1.3);
    sfx('lever'); s.prop('box').n = 'term1'; s.light('bad', 1); sfx('lamp'); s.fx.sparks(26.8 * T, 13.8 * T, '#7fe8d6', 12, 120); yield .5; h.pose = null; yield .3; h.face = -1; yield .3; yield* s.say(h, '네가 고친 자리니까 그렇지.', 1.2); yield* s.say(m, '말이나 못하면.', .9);
    yield m.walk(23.4 * T, 60); yield* tap(s, m, '아직도 야간이냐? 난 먼저 들어간다.'); const w = m.walk(46 * T, 86); yield .5; h.face = 1; h.pose = ['wave', 0]; yield .14; h.pose = ['wave', 1]; yield 1.3; h.pose = ['wave', 0]; yield .14; h.pose = null;
    yield* s.say(null, '일이 끝나면 늘 이렇게, 어깨를 치며 건네던 인사였다.', 1.6); yield () => m.x > 40 * T; m.alphaTo = 0; yield .5; for (const l of [...s.lights].reverse()) { l.on = 0; sfx('tick'); yield .42; }
    yield .5; yield* s.say(null, '그 인사를 다시 듣게 될 줄은 몰랐다.', 1.8); yield* out(s, 'farewell');
  },
};

// ───────── 3. 비우지 못한 사물함 ─────────
export const farewell = {
  ...room, id: 'farewell', ...calm, lamps: [], props: home(s => s !== 'chief'), pool: '#2a3440',
  setup(s) { for (const p of s.props) if (p.glow) p.glow = null; for (const p of s.props) if (p.n === 'pendant' && Math.abs(p.x - 24 * T) < 60) p.glow = [17, 60, 92, '#4a5a66', .8]; },
  *enter(s) {
    const h = s.player; h.place(26.6 * T, F * T); h.face = -1; s.focus = { x: 24 * T, foot: F * T }; s.bars = 1; s.snap(); s.fade = 1; s.fadeTo = 0; yield 1.5;
    yield* s.say(null, '얼마 뒤, 동료의 장례를 치렀다.', 1.9); yield .5; h.pose = ['use', 0]; yield .9; h.pose = null; yield .7;          // 사물함으로 뻗던 손이 멈춘다
    s.photo = { n: 'charger1', t: 0 }; yield .7; yield* s.say(null, '사물함은 아직 아무도 비우지 못했다. 충전기도 꽂힌 그대로다.', 2.2); s.photo = null; yield .5; h.auto = { x: 33 * T, v: 62 }; yield 1; yield* out(s, 'serpent');
  },
};

// ───────── 4. 선로 위의 지팡이 ─────────
const line = new Plan(64, 21).box(0, 0, 63, 2, '#').box(0, F, 63, 20, '#').box(0, 3, 0, F - 1, '#');
export const serpent = {
  id: 'serpent', theme: 'tunnel', floor: F, rows: line.rows, rail: [[0, 64]], start: [12, F], band: 99, ...calm,
  signs: [], props: [['sig0', 20, F, {}], ['staffLean', 39.4, F, { id: 'staff', glow: [20, 40, 74, '#c9942c', .9] }], ['niche', 30, F]],
  lamps: [[16, 3, 1], [30, 3, .5], [46, 3, 0]],
  *enter(s) {
    const h = s.player; h.face = 1; s.focus = h; s.bars = 1; s.snap(); s.fade = 1; s.fadeTo = 0; h.auto = { x: 35 * T, v: 64 }; yield 1;
    yield* s.say(null, '그 무렵, 혼자 선로에 내려간 밤이 있었다.', 1.6); yield () => !h.auto; sfx('wrong'); yield .5; s.focus = { x: 38 * T, foot: F * T }; yield .8; yield* s.say(h, '…전원은 내려가 있는데.', 1.2); h.auto = { x: 38.2 * T, v: 56 }; yield () => !h.auto; yield .3; h.pose = ['use', 0]; yield .3; h.pose = ['use', 1]; yield .3;
    s.photo = { n: 'staff0', t: 0 }; sfx('ui'); yield .8; yield* s.say(null, '처음 보는 물건이었다.', 1.4); yield .2; s.photo.n = 'staff1'; sfx('tap'); yield .5; yield* s.say(null, '그런데 손은, 어디를 눌러야 풀리는지 알고 있었다.', 1.8); yield .3;
    s.photo.n = 'staff2'; sfx('lever'); sfx('clink'); s.shake(5); yield .9; s.photo.n = 'staff3'; sfx('snake'); yield .9; s.photo.n = 'staff4'; sfx('snake'); yield .8; s.photo.n = 'staff5'; sfx('dash'); s.shake(3); yield .45; s.photo.n = 'staff6'; sfx('snake'); yield .45; s.photo.n = 'staff7'; sfx('snake'); yield .45; s.photo.n = 'staff8'; sfx('clink'); yield 1.1;
    yield* s.say(null, '헤르메스의 지팡이. 그 안에 묶여 있던 쇠로 된 뱀, 케우스가 팔에 감겼다.', 2); s.photo = null; s.prop('staff').glow = null; h.pose = null; yield .5; yield* s.say(h, '…풀렸다. 배운 적도 없는데.', 1.3); yield .3;
    yield* s.say(null, '이 손은 대장장이 신 헤파이스토스에게서 물려받은 것이라고, 그날부터 그렇게 믿고 있다.', 2.6); yield* out(s, 'lobby', { first: 1 });
  },
};
