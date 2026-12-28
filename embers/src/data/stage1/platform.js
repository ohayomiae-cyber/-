// ① 폐쇄 승강장: 계단을 올라가면 출발했던 승강장으로 돌아온다
import { TILE as T } from '../../game/tuning.js';
import { Plan } from '../plan.js';
import { sfx } from '../../core/audio.js';

const W = 62, H = 21, F = 17, TOP = 10, SAME = '아직도 야간이냐? 난 먼저 들어간다.';
const p = new Plan(W, H).box(0, 0, W - 1, 4, '#').box(0, 5, 13, F - 1, ':').box(44, 5, W - 1, F - 1, ':').box(0, F, W - 1, H - 1, '#').box(0, TOP, 1, F - 1, '#').box(60, TOP, W - 1, F - 1, '#');

/** 동료가 다가와 어깨를 툭 치고 늘 하던 말을 한다 */
export function* tap(s, m, line) { m.front = true; m.pose('tap', 0); yield .13; m.pose('tap', 1); sfx('tap'); yield .1; m.pose('tap', 2); yield .1; m.pose('tap', 1); sfx('tap'); yield .55; m.pose('tap', 0); yield .12; m.pose('idle'); yield* s.say(m, line); yield .15; }

function* intro(s) {
  const h = s.player; h.hide = true; s.fade = 1; yield .5; s.orders = { t: 0, lines: ['작업 지시 / 야간 전기반', '폐쇄 승강장의 문 열림 표시가 관제실에 계속 들어옴.', '현장 확인 바람.'] };
  yield 4.6; s.orders = null; h.place(17.3 * T, 9 * T); h.ground = false; h.hide = false; h.face = 1; s.snap(); s.fade = 1; s.fadeTo = 0; sfx('shutter'); yield () => h.ground; yield .7;
  h.auto = { x: 22 * T, v: 74 }; yield () => !h.auto; yield .3; sfx('doors'); yield .5;
  const m = s.addActor('mate', 26.9, F, { alpha: 0, face: -1, id: 'mate' }); yield .7;                              // 열차에서 내리는 동료
  const w = m.walk(25.4 * T, 50); yield .2; h.pose = ['wave', 0]; yield .14; h.pose = ['wave', 1]; yield w; yield .5;  // 늘 하던 대로 손을 들어 인사하다, 뒤늦게 손이 멈춘다
  h.pose = ['wave', 0]; yield .5; h.pose = null; yield .2; yield m.walk(23.6 * T, 54); yield* tap(s, m, SAME);
  s.focus = m; yield m.walk(60.5 * T, 122); m.alphaTo = 0; yield .5; s.focus = null; yield 1.1;
  m.x = 1.4 * T; m.y = TOP * T; m.face = 1; m.alphaTo = 1; sfx('step'); yield .3; h.face = -1; const b = m.walk(20.4 * T, 122); yield .5; s.focus = { x: 16 * T, foot: F * T }; yield b;      // 반대편에서 다시 나타난다
  yield* tap(s, m, SAME); s.focus = null; m.walk(60.5 * T, 100); m.v = 100; h.face = 1; s.flags.intro = 1; s.flags.loop = 0; yield .5; yield* s.say(h, '…장례까지 치렀는데.', 1.6); yield .3; s.mutter('저 계단으로 갔다. 따라가 보자.', 3);
}
function* around(s, right) {                                        // 같은 승강장으로 돌아온다
  const h = s.player; s.fadeTo = 1; yield .5; s.flags.loop = (s.flags.loop || 0) + 1; for (const a of s.actors) a.gone = true; h.place((right ? 1.4 : 60.6) * T, TOP * T); h.face = right ? 1 : -1; s.snap(); sfx('train'); yield .25; s.fadeTo = 0;
  const m = s.addActor('mate', 9, F, { id: 'mate' }); m.y = s.map.floor(m.x, TOP * T); m.walk(60.5 * T, 104); if (s.flags.loop === 1) s.mutter('…같은 승강장이잖아.'); else if (s.flags.loop === 2) s.mutter('또 돌아왔다. 번호판 밑에… 뭐가 붙어 있는데.', 3);
}
function* read(s) { const h = s.player; h.pose = ['use', 0]; yield .3; s.photo = { n: 'sticker', t: 0 }; sfx('ui'); yield .5; yield* s.say(null, '내가 붙인 점검 스티커다. 여기는 이미 다녀간 곳이다.', 2.2); s.photo = null; s.flags.sticker = 1; sfx('clink'); h.pose = null; yield .2; yield* s.say(h, '승객용 계단으로는 못 나간다. 직원용 점검문으로 가자.', 1.7); }
function* open(s) { const h = s.player, d = s.prop('door'); h.auto = { x: 47.6 * T, v: 70 }; yield () => !h.auto; h.pose = ['use', 0]; yield .25; h.pose = ['use', 1]; sfx('lever'); yield .3; d.n = 'door1'; sfx('doors'); s.fx.sparks(47.6 * T, 15 * T, '#7fe8d6', 8); yield .7; s.leave('passage'); }
/** 마지막 장면: 빈 승강장의 정상 안내방송 */
function* after(s) { s.player.hide = true; s.prop('train').hide = true; for (const l of s.lights) l.on = 0; s.focus = { x: 31 * T, foot: F * T }; s.snap(); s.fade = 1; s.fadeTo = 0; yield 1.2; for (const l of [...s.lights].sort((a, b) => a.x - b.x)) { l.on = 1; sfx('lamp'); yield .32; } yield 1; sfx('bell'); yield 1.9; yield* s.announce('금일 열차 운행이 종료되었습니다.', 4.6); s.done = true; yield 99; }

export default {
  id: 'platform', theme: 'platform', floor: F, rows: p.rows, start: [22, F], band: 12, tact: [[14, 44]],
  ramps: [{ x0: 2 * T, y0: TOP * T, x1: 12 * T, y1: F * T }, { x0: 50 * T, y0: F * T, x1: 60 * T, y1: TOP * T }],
  signs: [['trainLit', 19, 11.25, { id: 'train', far: true, glow: [126, 52, 90, '#8a6a2c', .9] }], ['hatch', 16, 4.8], ['plate4', 41.4, 5], ['exitR', 53, 5], ['plateOut', 5, 5], ['poster1', 47, 7.2], ['poster0', 9.4, 11.6]],
  props: [['pillar', 14, F], ['pillar', 32, F], ['pillar', 43.4, F], ['bench', 36, F], ['door0', 46.4, F, { id: 'door' }], ['ministick', 43.95, 13.2, { id: 'stick', hide: true }]],
  lamps: [[8, 5, .5], [24, 5, 0], [38, 5, .6], [49.6, 5, 1]],
  hints: [{ x: 25, y: 9, label: '좌우로 움직입니다', kb: 'A D', pad: '스틱', touch: '왼쪽 화면', use: 'move' }, { x: 36.4, y: 9, label: '점프합니다. 공중에서 한 번 더 뛸 수 있습니다', kb: 'Space', pad: 'A', touch: '점프', use: 'jump' }, { x: 47, y: 7.4, label: '돌진합니다', kb: 'Shift', pad: 'B', touch: '돌진', use: 'dash' }],
  uses: [{ x: 44.4, y: F, r: 1.5, label: '번호판 아래를 살펴봅니다', when: s => s.flags.loop >= 2 && !s.flags.sticker, act: s => s.run(read(s)) }, { x: 47.6, y: F, r: 1.5, label: '점검문을 엽니다', when: s => s.flags.sticker, act: s => s.run(open(s)) }, { x: 47.6, y: F, r: 1.2, label: '직원용 점검문입니다', when: s => !s.flags.sticker, act: s => { sfx('deny'); s.say2('잠겨 있습니다'); } }],
  *enter(s) { if (s.flags.after) return yield* after(s); if (!s.flags.intro) return yield* intro(s); s.fadeTo = 0; },
  tick(s) { const h = s.player; s.prop('stick').hide = !(s.flags.loop >= 2); if (s.cutscene) return; if (h.cx > 60.9 * T && h.foot < 12 * T) s.run(around(s, true)); else if (h.cx < 1.1 * T && h.foot < 12 * T) s.run(around(s, false)); if (s.flags.loop >= 2 && !s.flags.sticker && Math.random() < .02) s.fx.sparks(44.3 * T, 12.8 * T, '#efe9cf', 1, 30); for (const a of s.actors) if (a.to === null && a.x > 59 * T) a.alphaTo = 0; },
  under(ctx, cam) { for (const [x, d] of [[0, 1], [W * T, -1]]) for (let i = 0; i < 6; i++) { ctx.globalAlpha = .92 - i * .15; ctx.fillStyle = '#04070c'; ctx.fillRect(x + d * (i + (d < 0 ? 1 : 0)) * 12 - cam.x, 5 * T - cam.y, 12, 5 * T); } ctx.globalAlpha = 1; },
};
