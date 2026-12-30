// ① 폐쇄 승강장: 동료와 점검을 시작한 곳. 동료를 대합실에 앉히고 다시 내려오면, 계단을 올라가도 같은 승강장으로 돌아온다
import { TILE as T } from '../../game/tuning.js';
import { Plan } from '../plan.js';
import { sfx } from '../../core/audio.js';

const W = 62, H = 21, F = 17, TOP = 10, FOOT = 12.5, SAME = '아직도 야간이냐? 난 먼저 들어간다.';
const p = new Plan(W, H).box(0, 0, W - 1, 4, '#').box(0, 5, 13, F - 1, ':').box(44, 5, W - 1, F - 1, ':').box(0, F, W - 1, H - 1, '#').box(0, TOP, 1, F - 1, '#').box(60, TOP, W - 1, F - 1, '#');

/** 죽은 동료가 다가와 어깨를 툭 치고 늘 하던 말을 한다 */
export function* tap(s, m, line) { m.front = true; m.pose('tap', 0); yield .13; m.pose('tap', 1); sfx('tap'); yield .1; m.pose('tap', 2); yield .1; m.pose('tap', 1); sfx('tap'); yield .55; m.pose('tap', 0); yield .12; m.pose('idle'); yield* s.say(m, line); yield .15; }

const pal = s => s.actors.find(a => a.sheet === 'pal'), beside = s => ({ get cx() { return s.player.cx + s.player.face * 14; }, get foot() { return s.player.foot; }, get top() { return s.player.foot - 62; } });
/** 같은 근무조의 정비 동료와 승강장을 점검하러 내려온다 */
function* arrive(s) {
  const h = s.player; h.hide = true; s.fade = 1; yield .5; s.orders = { t: 0, lines: ['작업 지시 / 야간 전기반', '폐쇄 승강장의 문 열림 표시가 관제실에 계속 들어옴.', '2인 1조로 현장 확인 바람.'] };
  yield 4.8; s.orders = null; const m = s.addActor('pal', 24.6, F, { face: -1 }); h.place(17.3 * T, 9 * T); h.ground = false; h.hide = false; h.face = 1; s.snap(); s.fade = 1; s.fadeTo = 0; sfx('shutter'); yield () => h.ground; yield .5; yield* s.say(m, '너 그러다 무릎 나간다.', 1.1);
  h.auto = { x: 21.6 * T, v: 74 }; yield () => !h.auto; yield* s.say(h, '문 열림 표시, 이 승강장 맞지?', 1.1); m.face = 1; m.pose('look', 0); yield .8; m.face = -1; m.pose('idle'); yield* s.say(m, '맞아. 4번. …근데 문 달린 열차가 없잖아.', 1.4);
  m.face = 1; m.pose('point', 0); yield .13; m.pose('point', 1); yield* s.say(m, '난 저 계단 위 셔터부터 볼게. 넌 단자함 좀 봐 줘.', 1.5); m.pose('idle'); m.walk(57.6 * T, 74); s.flags.intro = 1; s.flags.loop = 0; yield .4;
}
/** 단자함에 점검 스티커를 붙이는 사이, 계단 위의 셔터가 떨어진다 */
function* check(s) {
  const h = s.player, m = pal(s), x0 = 49.6 * T; h.auto = { x: 42.6 * T, v: 80 }; yield () => !h.auto; h.face = 1; h.pose = ['use', 0]; yield .3; sfx('clink'); yield* s.say(h, '여긴 이상 없고.', .9); s.photo = { n: 'sticker', t: 0 }; sfx('ui'); yield .4; yield* s.say(null, '번호판 밑에 점검 스티커를 붙인다.', 1.5); s.photo = null; s.flags.stuck = 1; sfx('tap'); h.pose = null; yield .3;
  m.x = 57.8 * T; m.to = null; m.y = s.map.floor(m.x, TOP * T); m.face = 1; m.pose('up', 0); s.focus = { x: 55 * T, foot: 12 * T }; h.face = 1; yield 1; yield* s.say(m, '야, 이거 누가 건드렸—', .25); for (const l of s.lights) l.on = 0; sfx('wrong'); yield .3;
  s.shut('out'); yield .16; sfx('heavy'); s.shake(8); s.fx.dust(59.6 * T, TOP * T); m.pose('slip', 0); m.face = 1; for (let i = 0; i < 12; i++) { m.x -= 1.3; m.y = s.map.floor(m.x, m.y - 14); if (i === 5) m.pose('slip', 1); yield .02; }           // 물러서다 발을 헛디딘다
  m.pose('roll', -1, 15); m.face = -1; sfx('tumble'); s.focus = m; const mk = s.addProp('maskFloor', 55, TOP + 3, { id: 'mask' }); let t = 0; while (m.x > x0) { m.x -= 1.9; m.y = s.map.floor(m.x, m.y - 14); t += .016; mk.x = m.x - 26 - t * 22; mk.y = Math.min(F * T - 11, s.map.floor(Math.max(mk.x, 1), m.y - 30) - 11 - Math.abs(Math.sin(t * 9)) * 16); if (Math.random() < .12) { s.shake(2); s.fx.dust(m.x, m.y); } yield .014; }
  m.y = F * T; m.x = x0; m.face = -1; m.pose('floor', -1, 2); s.shake(5); sfx('land'); sfx('clink'); s.fx.dust(m.x, m.y); for (let i = 0; i < 10; i++) { mk.x -= 1.6 - i * .12; mk.y = F * T - 11 - Math.abs(Math.sin(i * .5)) * 5; yield .025; } mk.y = F * T - 11.3; sfx('clink', .5); s.light('', .6); yield .9;
  s.focus = { x: 48 * T, foot: F * T }; h.auto = { x: 45.4 * T, v: 162 }; yield () => !h.auto; h.face = 1; yield* s.say(m, '아으…. 다리. 다리가 이상해.', 1.3); h.pose = ['down', 0]; yield* s.say(h, '움직이지 마.', .9); yield .7; yield* s.say(m, '전원도 없는 역에서 셔터가 왜 혼자 떨어져….', 1.5);
  h.pose = null; yield* s.say(h, '일단 올라가자. 반대편 계단이면 대합실이야. 걸을 수 있겠어?', 1.6); yield* s.say(m, '한쪽은 멀쩡해. 어깨 좀 빌려줘.', 1.3); s.fadeTo = 1; yield .45; m.gone = true; s.props.splice(s.props.indexOf(mk), 1); h.place(47.4 * T, F * T); help(s); s.focus = null; s.snap(); yield .5; s.fadeTo = 0; s.saved = true;
  const who = beside(s); s.wire = [[who, '계단이 이렇게 길었나….', 1.4], ['h', '말하지 말고 걸어.', 1.2], [who, '내 용접면은?', 1.2], ['h', '챙겼어. 좀 찌그러졌어.', 1.4], [who, '…반장이 또 한 소리 하겠네.', 1.6]];
}
function help(s) { s.flags.hurt = 1; s.player.duo = 'aid'; s.player.face = -1; s.pace = 60; }
/** 대합실에서 다시 내려온 승강장. 내려왔던 셔터가 없고, 불 켜진 열차가 서 있다. 그 안에서 죽은 동료가 내린다 */
function* meet(s) {
  const h = s.player; h.face = 1; s.fadeTo = 0; sfx('train'); h.auto = { x: 13.4 * T, v: 96 }; yield () => !h.auto; yield .5; s.focus = { x: 26 * T, foot: F * T }; yield 1; yield* s.say(h, '…아까는 열차가 없었는데.', 1.3); s.focus = { x: 56 * T, foot: 13 * T }; yield 1.3; yield* s.say(h, '셔터도 없어졌어.', 1.2); s.focus = null; h.auto = { x: 22 * T, v: 74 }; yield () => !h.auto; yield .3; sfx('doors'); yield .5;
  const m = s.addActor('mate', 26.9, F, { alpha: 0, face: -1, id: 'mate' }); yield .7;                              // 열차에서 내리는 죽은 동료
  const w = m.walk(25.4 * T, 50); yield .2; h.pose = ['wave', 0]; yield .14; h.pose = ['wave', 1]; yield w; yield .5;  // 늘 하던 대로 손을 들어 인사하다, 뒤늦게 손이 멈춘다
  h.pose = ['wave', 0]; yield .5; h.pose = null; yield .2; yield m.walk(23.6 * T, 54); yield* tap(s, m, SAME);
  s.focus = m; yield m.walk(60.5 * T, 122); m.alphaTo = 0; yield .5; s.focus = null; yield 1.1;
  m.x = 1.4 * T; m.y = TOP * T; m.face = 1; m.alphaTo = 1; sfx('step'); yield .3; h.face = -1; const b = m.walk(20.4 * T, 122); yield .5; s.focus = { x: 16 * T, foot: F * T }; yield b;      // 반대편에서 다시 나타난다
  yield* tap(s, m, SAME); s.focus = null; m.walk(60.5 * T, 100); m.v = 100; h.face = 1; s.flags.mate = 1; s.flags.loop = 0; yield .5; yield* s.say(h, '…한 달 전에 장례까지 치렀는데.', 1.6); yield .3;
  s.radio(['r', '방금 누구랑 얘기했어?', 1.2], ['h', '지난달에 장례 치른 그 녀석. 여기 있어.', 1.6], ['r', '…야, 나 무서운 얘기 싫어하는 거 알잖아.', 1.6], ['h', '저 계단으로 갔어. 따라가 볼게.', 2]);
}
function* around(s, right) {                                        // 같은 승강장으로 돌아온다
  const h = s.player; s.fadeTo = 1; yield .5; s.flags.loop = (s.flags.loop || 0) + 1; for (const a of s.actors) a.gone = true; h.place((right ? 1.4 : 60.6) * T, TOP * T); h.face = right ? 1 : -1; s.snap(); sfx('train'); yield .25; s.fadeTo = 0;
  const m = s.addActor('mate', 9, F, { id: 'mate' }); m.y = s.map.floor(m.x, TOP * T); m.walk(60.5 * T, 104); if (s.flags.loop === 1) s.mutter('…같은 승강장이잖아.'); else if (s.flags.loop === 2) s.mutter('또 돌아왔다. 번호판 밑에… 아까 붙인 스티커가 그대로네.', 3);
}
function* read(s) { const h = s.player; h.pose = ['use', 0]; yield .3; s.photo = { n: 'sticker', t: 0 }; sfx('ui'); yield .5; yield* s.say(null, '내가 붙인 점검 스티커다. 여기는 이미 다녀간 곳이다.', 2.2); s.photo = null; s.flags.sticker = 1; sfx('clink'); h.pose = null; yield .2; yield* s.say(h, '승객용 계단으로는 못 나간다. 직원용 점검문으로 가자.', 1.7); }
function* open(s) { const h = s.player, d = s.prop('door'); h.auto = { x: 47.6 * T, v: 70 }; yield () => !h.auto; h.pose = ['use', 0]; yield .25; h.pose = ['use', 1]; sfx('lever'); yield .3; d.n = 'door1'; sfx('doors'); s.fx.sparks(47.6 * T, 15 * T, '#7fe8d6', 8); yield .7; s.leave('passage'); }
export default {
  id: 'platform', theme: 'platform', floor: F, rows: p.rows, start: [22, F], band: 12, tact: [[14, 44]],
  ramps: [{ x0: 2 * T, y0: TOP * T, x1: FOOT * T, y1: F * T }, { x0: (W - FOOT) * T, y0: F * T, x1: 60 * T, y1: TOP * T }],                          // 스물한 칸. 한 칸은 가로 12, 높이 8도트다
  signs: [['trainLit', 19, 11.25, { id: 'train', far: true, glow: [126, 52, 90, '#8a6a2c', .9] }], ['hatch', 16, 4.8], ['plate4', 41.4, 5], ['exitR', 53, 5], ['plateOut', 5, 5], ['poster1', 47, 7.2], ['poster0', 9.4, 8.4]],
  shutters: [['out', 60, 5, 9, true]],
  props: [['term0', 41.9, 14.7], ['pillar', 14, F], ['pillar', 32, F], ['pillar', 43.4, F], ['bench', 34.6, F], ['door0', 46.4, F, { id: 'door' }], ['ministick', 43.95, 13.2, { id: 'stick', hide: true }]],
  lamps: [[8, 5, .5], [24, 5, 0], [38, 5, .6], [49.6, 5, 1]],
  hints: [{ x: 25, y: 9, label: '좌우로 움직인다', kb: '{left1} {right1}', pad: '스틱', touch: '왼쪽 화면', use: 'move' }, { x: 36.4, y: 9, label: '점프한다. 공중에서 한 번 더 뛸 수 있다', kb: '{jump1}', pad: 'A', touch: '점프', use: 'jump' }, { x: 47, y: 7.4, label: '돌진한다', kb: '{dash1}', pad: 'B', touch: '돌진', use: 'dash' }],
  uses: [{ x: 42.7, y: F, r: 1.6, label: '단자함을 점검한다', when: s => s.flags.intro && !s.flags.hurt && pal(s)?.to === null, act: s => s.run(check(s)) }, { x: 44.4, y: F, r: 1.5, label: '번호판 아래를 살펴본다', when: s => s.flags.loop >= 1 && !s.flags.sticker, act: s => s.run(read(s)) }, { x: 47.6, y: F, r: 1.5, label: '점검문을 연다', when: s => s.flags.sticker, act: s => s.run(open(s)) }, { x: 47.6, y: F, r: 1.2, label: '직원용 점검문을 연다', when: s => s.flags.mate && !s.flags.sticker, act: s => { sfx('deny'); s.say2('잠겨 있습니다'); } }],
  mark: s => { const f = s.flags; return !f.hurt ? pal(s)?.to === null ? [42.7, 11.6] : null : !f.hall ? [2.4, 4.6] : f.sticker ? [47.6, 11.4] : f.loop > 1 ? [44.4, 11] : null; },
  setup(s) {
    const f = s.flags; if (f.hall) { delete s.shutters.out; s.player.place(1.8 * T, TOP * T); if (f.mate) s.player.place(22 * T, F * T); return; } s.prop('train').hide = true; s.lights.forEach(l => { l.on ||= .5; });
    if (f.hurt) { s.shut('out', true); s.player.place(47.4 * T, F * T); help(s); }
  },
  *enter(s) { const f = s.flags; if (!f.hall) { if (f.hurt) { s.fadeTo = 0; return; } delete f.intro; return yield* arrive(s); } if (!f.mate) return yield* meet(s); s.fadeTo = 0; },
  tick(s) {
    const h = s.player, f = s.flags; s.prop('stick').hide = !f.stuck; if (s.cutscene) return;
    if (!f.hall) { const m = pal(s); if (m && m.to === null) { if (m.anim !== 'up') m.pose('up', 0); } if (!f.hurt && (h.cx < 12.8 * T || h.cx > 49 * T)) { h.x = h.cx < 30 * T ? 12.8 * T - h.w / 2 : 49 * T - h.w / 2; h.vx = 0; s.once('stay', () => s.mutter('점검부터 끝내자. 단자함은 번호판 밑에 있다.')); } if (f.hurt && !h.climb && h.foot > 16 * T && h.cx < FOOT * T + 7) h.startClimb(FOOT * T, F * T, -1, 14.5, 16 / 3, 21); if (f.hurt && h.cx < 1.6 * T && h.foot < 12 * T) { s.fadeTo = 1; s.leave('hall'); } return; }          // 왼쪽을 누르고 있는 동안 한 칸씩 오른다
    if (h.cx > 60.9 * T && h.foot < 12 * T) s.run(around(s, true)); else if (h.cx < 1.1 * T && h.foot < 12 * T) s.run(around(s, false)); if (f.loop >= 1 && !f.sticker && Math.random() < .02) s.fx.sparks(44.3 * T, 12.8 * T, '#efe9cf', 1, 30); for (const a of s.actors) if (a.to === null && a.x > 59 * T) a.alphaTo = 0;
  },
  under(ctx, cam) { for (const [x, d] of [[0, 1], [W * T, -1]]) for (let i = 0; i < 6; i++) { ctx.globalAlpha = .92 - i * .15; ctx.fillStyle = '#04070c'; ctx.fillRect(x + d * (i + (d < 0 ? 1 : 0)) * 12 - cam.x, 5 * T - cam.y, 12, 5 * T); } ctx.globalAlpha = 1; },
};
