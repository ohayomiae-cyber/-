// 오프닝: 신들이 남은 도시 → 하늘에서 떨어진 밤 → 돌봐 준 사람들과 지팡이 → 야간 전기반의 동료 → 한 달 전의 장례
import { TILE as T } from '../../game/tuning.js';
import { Plan } from '../plan.js';
import { sfx } from '../../core/audio.js';
import { glow, drawProp } from '../../core/assets.js';
import { view } from '../../core/view.js';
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
    yield* s.say(null, '막차가 떠난 지하철역도 그렇습니다.', 1.6); yield .5; s.pan = 0;
    yield* s.say(null, '그리고 비가 퍼붓던 어느 밤, 하늘에서 사람 하나가 떨어졌습니다.', 1.4); s.star = 0; sfx('sweep'); yield () => s.star >= 1; s.star = null; s.hit = 1; sfx('blaze'); sfx('thump'); s.back.strike(1); s.shake(9);
    const x = s.cam.x + view.ww * .74; for (let i = 0; i < 14; i++) { for (let j = 0; j < 4; j++) s.fx.ember(x + (Math.random() - .5) * 50, F * T - 6 - Math.random() * 20); yield .08; } yield* out(s, 'fell');
  },
  tick(s, dt) { if (s.focus && s.focus.x < 57 * T) s.focus.x += s.pan * dt; if (s.star != null) s.star += dt * (.55 + s.star * .9); if (s.hit > 0) s.hit = Math.max(0, s.hit - dt * .8); },
  /** 불붙은 사람과 금빛 지팡이가 나란히 떨어진다. 지나온 자리에 불티가 줄지어 남는다 */
  under(ctx, cam, s) {
    const y1 = F * T - cam.y, X = k => view.ww * (.24 + .5 * k), Y = k => -30 + (y1 + 16) * k ** 1.3;
    if (s.star != null) for (const [lag, dx, w, cols] of [[.06, 17, 4, GOLD], [0, 0, 8, FIRE]]) for (let i = 56; i >= 0; i--) { const k = s.star - lag - i * .0062; if (k < 0) continue; const z = Math.max(1, Math.round(w * (1 - i / 60))); ctx.fillStyle = cols[Math.min(cols.length - 1, i / 50 * cols.length | 0)]; ctx.fillRect(Math.round(X(k) + dx - z / 2), Math.round(Y(k) - z / 2 + (i % 3 - 1) * (i > 14 ? 1.4 : 0)), z, z); }
    ctx.globalCompositeOperation = 'lighter'; if (s.star > 0) glow(ctx, X(s.star), Y(s.star), 46, '#c8541e', .9); if (s.hit > 0) { glow(ctx, view.ww * .74, y1 - 8, 130, '#ff9a4a', s.hit); glow(ctx, view.ww * .74, y1 - 8, 60, '#ffe19a', s.hit); } ctx.globalCompositeOperation = 'source-over';
  },
};
const FIRE = ['#ffe19a', '#ffa14a', '#f2622a', '#c5341f', '#7c1a1e'], GOLD = ['#fff3b8', '#f7d264', '#dca233', '#a8701f', '#6e4416'];

// ───────── 2. 떨어진 자리 ─────────
const yard = new Plan(56, 21).box(0, F, 55, 20, '#'), PIT = 23, DOOR = 17.2;
export const fell = {
  id: 'fell', theme: 'city', amb: 'rain', floor: F, rows: yard.rows, start: [4, F], ...calm,
  props: [['hut0', 8.6, F, { id: 'hut', glow: [55, 66, 86, '#a8642a', .7] }], ['staffCoil', PIT + 8.1, F + .25, { glow: [22, 40, 58, '#c9942c', .7] }], ['crater', PIT, F + .56, { glow: [84, 20, 70, '#a83a18', .8] }]],
  *enter(s) {
    const h = s.player, x = (PIT + 5.25) * T; h.hide = true; s.focus = { x: x - 1.4 * T, foot: F * T }; s.bars = 1; s.snap(); s.fade = 1; s.fadeTo = 0; yield 2.6;
    const hut = s.prop('hut'), come = to => { const a = s.addActor(to[0], DOOR, F, { alpha: 0, face: 1 }); a.walk(to[1], to[2]); return a; }; hut.n = 'hut1'; sfx('doors'); hut.glow = [96, 76, 104, '#c8843a', .9]; yield .5;
    const m = come(['mate', x - 3, 120]); yield .7; const c = come(['chief', x - 78, 84]); yield .5; const p = come(['pal', x + 88, 112]); yield () => m.to === null; m.face = 1; m.pose('drop', 0); sfx('step'); yield .16; m.pose('care', -1, 1.4); yield* s.say(m, '여기예요! 사람이에요!', 1); yield () => c.to === null;
    yield* s.say(c, '숨은?', .7); yield .6; m.pose('careUp', 1); yield* s.say(m, '쉬어요. …몸이 불덩이예요.', 1.3); m.pose('care', -1, 1.4); yield () => p.to === null; p.face = -1; yield* s.say(p, '하늘에서 떨어졌어요. 제가 봤어요.', 1.3); yield .5;
    yield* s.say(c, '따지는 건 나중에 하고, 안으로 옮기자.', 1.3); m.pose('careUp', 1); yield* s.say(m, '제가 업을게요.', .9); p.face = 1; yield .5; yield* s.say(p, '이건… 지팡이?', 1); yield* s.say(c, '그것도 챙겨라. 이 사람 거겠지.', 1.2); yield* out(s, 'bedside');
  },
  tick(s, dt) {                                                    // 덮은 천의 불티와 몸에서 오르는 김
    const x = (PIT + 5.25) * T; if (Math.random() < dt * 5) s.fx.ember(x + (Math.random() - .3) * 60, F * T - 8); if (Math.random() < dt * 9) s.fx.smoke(x + (Math.random() - .4) * 44, F * T - 34, 1, [['#3f5a5e', '#56757a', '#2f474c'][Math.random() * 3 | 0]]);
  },
  fore(ctx, cam, s) { drawProp(ctx, 'fallen' + (s.t * .8 % 1 > .5 ? 1 : 0), (PIT + 5.25) * T - 42 - cam.x, F * T - 30 - cam.y); },
};

// ───────── 3. 돌봐 준 사람들 ─────────
export const bedside = {
  ...room, id: 'bedside', ...calm, lamps: [], start: [9, F],
  props: home(id => id !== 'orders').filter(p => p[0] !== 'frameS' && p[0] !== 'staffLean').map(p => p[0] === 'sofa' ? ['sofaBed0', p[1], F, { id: 'sofa' }] : p[0] === 'lockers1' ? ['lockers2', p[1], F] : p).concat([['staffLay1', 59.3, 15.4, { id: 'staff', hide: true, glow: [44, 18, 46, '#c9942c', .7] }]]),
  *enter(s) {
    const h = s.player, bed = s.prop('sofa'), cut = function* (f) { s.fadeTo = 1; yield .55; f(); s.snap(); yield .15; s.fadeTo = 0; yield .5; }; h.hide = true; s.focus = { x: 12 * T, foot: F * T }; s.bars = 1; s.snap(); s.fade = 1; s.fadeTo = 0;
    const m = s.addActor('mate', 13.6, F, { face: -1 }), p = s.addActor('pal', 13.8, F, { face: -1, alpha: 0, alphaTo: 0 }), c = s.addActor('chief', 14, F, { face: -1, alpha: 0, alphaTo: 0 }), only = a => { for (const q of [m, p, c]) q.alpha = q.alphaTo = q === a ? 1 : 0; }; m.pose('care', -1, 1.2); yield 1.2;
    yield* s.say(null, '야간 전기반 사람들은 떨어진 사람을 대기실에 눕혔다.', 1.5); yield* cut(() => { only(p); }); yield* s.say(null, '그리고 밤마다 번갈아 곁을 지켰다.', 1.4); yield* cut(() => { only(c); c.pose('sip', 0); }); yield .5; c.pose('sip', 1); sfx('sip'); yield 1; c.pose('idle'); yield .5;
    // 깨어난다
    yield* cut(() => { only(m); m.x = 14.4 * T; m.pose('idle'); bed.n = 'sofa'; h.hide = false; h.place(9.6 * T, F * T); h.face = 1; h.pose = ['sit', 0]; }); yield .6; yield* s.say(m, '깼다. 반장님! 깼어요!', 1); c.x = 24 * T; c.alphaTo = 1; yield c.walk(17.4 * T, 84); yield* s.say(c, '정신이 드냐. 이름은?', 1.1); yield .8;
    yield* s.say(h, '…모르겠어. 아무것도 기억이 안 나.', 1.5); yield* s.say(m, '너, 하늘에서 떨어졌어. 바로 이 앞마당에.', 1.4); yield* s.say(c, '옷은 다 타서 남는 작업복을 입혔다. 좀 커도 참아라.', 1.5); yield .3;
    // 함께 떨어진 지팡이
    const st = s.prop('staff'); yield* cut(() => { only(p); st.hide = false; h.pose = null; h.place(54 * T, F * T); h.face = 1; p.x = 65 * T; p.face = -1; s.focus = { x: 60 * T, foot: F * T }; }); yield* s.say(p, '이거 네 거지? 네 옆에 꽂혀 있었어. 다 같이 매달려 봤는데 안 풀리더라.', 1.9); h.auto = { x: 58.4 * T, v: 58 }; yield () => !h.auto; yield .3; h.pose = ['use', 0]; yield .3; h.pose = ['use', 1]; yield .3;
    s.photo = { n: 'staff0', t: 0 }; sfx('ui'); yield .8; yield* s.say(null, '처음 보는 물건이었다.', 1.4); yield .2; s.photo.n = 'staff1'; sfx('tap'); yield .5; yield* s.say(null, '그런데 손은, 어디를 눌러야 풀리는지 알고 있었다.', 1.8); yield .3;
    s.photo.n = 'staff2'; sfx('lever'); sfx('clink'); s.shake(5); yield .9; s.photo.n = 'staff3'; sfx('snake'); yield .9; s.photo.n = 'staff4'; sfx('snake'); yield .8; s.photo.n = 'staff5'; sfx('dash'); s.shake(3); yield .45; s.photo.n = 'staff6'; sfx('snake'); yield .45; s.photo.n = 'staff7'; sfx('snake'); yield .45; s.photo.n = 'staff8'; sfx('clink'); yield 1.1;
    yield* s.say(null, '헤르메스의 지팡이. 거기 묶여 있던 쇠로 된 뱀, 케우스가 팔에 감겼다.', 2); st.n = 'staffLay0'; st.glow = null; c.x = 47 * T; c.alphaTo = 1; s.photo = null; h.pose = null; yield .5; yield* s.say(h, '…풀렸다. 배운 적도 없는데.', 1.3); c.walk(54.6 * T, 84); yield () => c.to === null; h.face = -1; yield* s.say(c, '손은 안 잊어버렸나 보네.', 1.1);
    yield* s.say(c, '갈 데 없으면 여기 있어라. 야간은 늘 손이 모자라다.', 1.7); yield .4; yield* s.say(null, '이 손은 대장장이 신 헤파이스토스에게서 물려받은 것이라고, 그날부터 그렇게 믿고 있다.', 2.6); s.photo = { n: 'photoBig', t: 0 }; sfx('ui'); yield .8; yield* s.say(null, '그렇게 야간 전기반의 한 사람이 되었다.', 2); yield* out(s, 'crew');
  },
  tick(s, dt) { const b = s.prop('sofa'); if (b && b.n !== 'sofa') b.n = 'sofaBed' + (s.t * .55 % 1 > .5 ? 1 : 0); if (Math.random() < dt * 2) s.fx.ember(70.4 * T, 15.4 * T); },
};

// ───────── 4. 살아 있던 동료 ─────────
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

// ───────── 5. 비우지 못한 사물함 ─────────
export const farewell = {
  ...room, id: 'farewell', ...calm, lamps: [], props: home(s => s !== 'chief'), pool: '#2a3440',
  setup(s) { for (const p of s.props) if (p.glow) p.glow = null; for (const p of s.props) if (p.n === 'pendant' && Math.abs(p.x - 24 * T) < 60) p.glow = [17, 60, 92, '#4a5a66', .8]; },
  *enter(s) {
    const h = s.player; h.place(26.6 * T, F * T); h.face = -1; s.focus = { x: 24 * T, foot: F * T }; s.bars = 1; s.snap(); s.fade = 1; s.fadeTo = 0; yield 1.5;
    yield* s.say(null, '한 달 전, 동료의 장례를 치렀다.', 1.9); yield .5; h.pose = ['use', 0]; yield .9; h.pose = null; yield .7;          // 사물함으로 뻗던 손이 멈춘다
    s.photo = { n: 'charger1', t: 0 }; yield .7; yield* s.say(null, '사물함은 아직 아무도 비우지 못했다. 충전기도 꽂힌 그대로다.', 2.2); s.photo = null; yield .5; h.auto = { x: 33 * T, v: 62 }; yield 1; yield* out(s, 'lobby', { first: 1 });
  },
};
