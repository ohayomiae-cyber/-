// ④ 옛 중앙 개찰구와 마지막 역장, 야누스. 계단 꼭대기에서 오른쪽 출구 계단을 내려와 들어간다
import { TILE as T } from '../../game/tuning.js';
import { Plan } from '../plan.js';
import { Janus } from '../../game/janus.js';
import { sfx } from '../../core/audio.js';
import { tap } from './platform.js';

const W = 74, H = 21, F = 17, TOP = 10, LEVER = 21.8, ARENA = { x0: 11 * T, x1: 49 * T, y: F * T };
const p = new Plan(W, H).box(0, 0, W - 1, 2, '#').box(0, F, W - 1, H - 1, '#').box(0, TOP, 0, F - 1, '#').box(59, TOP, W - 1, F - 1, '#').box(60, 3, W - 1, TOP - 1, 'h');
/** 두 출구를 막는 방화 셔터. 감시 기록에도 같은 자리에 나온다 */
export const GATES = [['L', 10, 3, F - 1, true], ['R', 49, 3, F - 1, true]];
export const LS = [8, 52].map(x => x * T);
export const slam = (s, ...ids) => { for (const k of ids) s.shut(k); sfx('heavy'); s.shake(4); }, lift = s => { for (const k of ['L', 'R']) s.open(k); };
const stairY = (s, a) => { a.y = s.map.floor(a.x, TOP * T - 4); };

/** 한 칸 오를 때마다 반대편 계단에서 같은 동료가 한 칸씩 내려온다 */
function* climb(s, n) { for (let i = 0; i < n; i++) { const u = s.up, d = s.down2; for (const a of [u, d]) { a.fixed = false; a.hold = true; a.stride = 2.4; if (!i) a.steps = 0; } u.walk(u.x - 9.6, 44); d.walk(d.x - 9.6, 44); sfx('step'); yield .24; yield .34; } }
function* trap(s) {                                                 // 들어서자마자 등 뒤의 셔터가 내려온다
  const h = s.player; h.vx = 0; s.flags.scene = 1; s.focus = { x: 45 * T, foot: F * T }; slam(s, 'R'); yield .35; h.face = 1; yield .75; yield* s.say(h, '닫혔어…?', .7);
  h.face = -1; s.focus = s.up; const w = s.up.walk(9.2 * T, 128); yield w; slam(s, 'L'); yield .6;
  s.down2 = s.addActor('mate', 57.4, F, { face: -1 }); stairY(s, s.down2); s.split = LS; yield .6; yield* climb(s, 6); yield .5; s.split = null; s.focus = null; yield .2; yield* s.say(h, '올라가도 다시 여기로 내려오네. 저래서 매일 밤 집에 못 간 거야.', 1.7);
  s.flags.climb = 1; s.mutter('문부터 열어 줘야겠어. …비상 개방 레버. 저거다.', 3.4);
}
function* pulled(s) {
  const h = s.player; s.msg = s.aside = null; h.vx = 0; s.flags.lever1 = 1; s.prop('lever').n = 'lever1'; sfx('lever'); s.shake(4); s.fx.sparks(LEVER * T, 14 * T, '#ffd9a0', 12); yield .3; lift(s); yield .3;
  s.split = LS; s.up.to = s.down2.to = null; yield 1.7; s.split = null; yield .6;                                                       // 셔터가 오르고, 두 동료의 발이 동시에 멈춘다
  s.focus = { x: 30 * T, foot: F * T }; yield .6; sfx('chair'); yield 1.4; const o = s.prop('office'); o.n = 'office1'; o.glow = [60, 46, 70, '#8a6a2c', .9]; sfx('lamp'); yield .8;
  const j = s.addActor('janus', 33.7, F, { alpha: 0, face: 1, eye: 0 }); yield .6; yield j.walk(37 * T, 46); s.focus = { x: 32 * T, foot: F * T }; yield 1;                     // 기록에서 본 그 역장. 뒤쪽 얼굴이 먼저 눈을 뜬다
  h.face = 1; sfx('wrong'); for (let k = 0; k <= 1.001; k += .1) { j.eye = k; yield .07; } yield .5; yield* s.say(j, '저 사람 또 왔군.', 1.4); yield* s.say(j, '오늘은 계단까지 갔네.', 1.6);
  yield* s.say(h, '당신이 그 역장이지. 문 그대로 열어 둬. 집에 보내야 할 사람이야.', 1.7); yield* s.say(j, '문은 한 번 열어 봤네. 전부 한쪽으로 몰려서, 계단에서 떨어졌지.', 2); yield* s.say(j, '그래서 닫아 둔 걸세. 아무도 안 나가면, 아무도 안 다치네.', 1.9);
  yield* s.say(h, '벌써 다 죽은 사람들이야. 당신이 못 가게 붙잡고 있는 거라고.', 1.8); yield* s.say(j, '밤마다 세고 있네. 한 명도 빠지지 않게. …오늘부터는, 자네까지.', 1.9);
  for (const a of [s.up, s.down2]) a.alphaTo = 0; yield .3; s.prop('lever').n = 'lever0'; sfx('lever'); yield .25; slam(s, 'L', 'R'); s.title = { t: 0, zone: '마지막 역장', name: '야누스', up: 15 }; yield 1.9; j.gone = true; begin(s, 37);
}
function begin(s, x) { s.flags.met = 1; s.bounds = [ARENA.x0, ARENA.x1]; s.boss = new Janus(x * T, ARENA); s.prop('office').n = 'office1'; s.gateLamp(0, 0); s.saved = true; }

function* down(s) {                                               // 레버를 붙들고 승객을 센다. 처음으로 숫자가 맞지 않는다
  const h = s.player, b = s.boss; yield 1.1; const j = s.addActor('janus', b.cx / T, F, { face: b.face, eye: 1 }); s.boss = null; s.openDoors(false); s.gateLamp(0, 0); j.pose('hurt', -1, 3); s.focus = j; yield 1.1; h.auto = { x: 30 * T, v: 120 }; j.pose('idle');
  yield j.walk((LEVER + 1.7) * T, 58); yield () => !h.auto; h.face = -1; j.face = -1; j.pose('count', 0); s.focus = { x: 26 * T, foot: F * T }; sfx('lever'); yield .3; yield* s.say(j, '안 될 말일세. 세어야 하네. 한 명이라도 빠지면….', 1.2); let n = 1; const q = [];
  for (let i = 0; i < 6; i++) { const a = s.addActor('soul', 44, F, { alpha: 0, front: true, walkAnim: 'walk' + i % 5, anim: 'stand' + i % 5 }); a.walk(12 * T, 78); q.push(a); yield .62; }
  for (const a of q) { yield () => a.x < j.x + 6; s.fx.pop(j.x - 18, j.y - 104, n++, '#f2cf6e'); sfx('tick'); j.pose('count', 1); yield .12; j.pose('count', 2); }
  yield 1; s.fx.pop(j.x - 18, j.y - 104, n - 1 + '…?', '#ff8a6a'); sfx('wrong'); yield .5; yield* s.say(j, '…한 명이 모자라네.', 1.3); for (const a of q) a.alphaTo = 0; j.pose('look', 0); yield .6;                 // 레버는 쥔 채 뒤 얼굴로 돌아본다
  const lv = s.prop('lever'); lv.glow = [18, 14, 54, '#e8a040', .9]; const m = s.addActor('mate', 16.4, F, { alpha: 0, face: 1 }); s.finalT = 0; s.focus = { x: 20 * T, foot: F * T }; yield .9; m.pose('point', 0); yield .15; m.pose('point', 1); yield 1.1;                    // 줄에서 빠져나온 동료가 말없이 레버를 가리킨다
  s.flags.final = 1; s.cutscene = false; s.focus = null; s.bounds = [ARENA.x0, ARENA.x1]; h.pose = null; yield () => s.flags.pulled; lv.glow = null; m.pose('look', 0); s.cutscene = true; h.vx = 0; s.msg = null;
  s.prop('lever').n = 'lever1'; sfx('lever'); s.shake(6); s.freeze(.12); s.fx.sparks(LEVER * T, 14 * T, '#7fe8d6', 26, 240); j.pose('kneel', 0); yield .09; j.pose('kneel', 1); yield .22; j.pose('kneel', 2); yield .3; s.focus = { x: 27 * T, foot: F * T }; sfx('doors'); lift(s); s.openDoors(true); s.gateLamp(-1, 1); for (const q of s.props) if (q.gate) q.n = 'turn1'; yield 1.1;
  m.alphaTo = 0; yield* s.say(j, '열지 말게…! 또 한쪽으로 몰리네!', 1.3); yield* leave(s); s.focus = { x: 27 * T, foot: F * T }; yield .5; yield* s.say(j, '…나눠서, 가는군.', 1.5); for (let k = 1; k >= 0; k -= .1) { j.eye = k; yield .09; } yield* s.say(j, '조심히들, 들어가십시오.', 1.7);
  j.alphaTo = 0; s.fx.tickets(j.x, j.y - 40, 40); s.fx.smoke(j.x, j.y - 30, 30, ['#1f1b38', '#4a4478', '#cfc9ac']); yield 1.4; for (const a of s.actors) a.gone = true; yield* ending(s);
}
/** 이번에는 양쪽으로 나뉘어 나간다. 반대편에서 아무도 내려오지 않는다 */
function* leave(s) {
  for (let i = 0; i < 12; i++) { const r = i % 2, a = s.addActor('soul', r ? 42 : 20, F, { alpha: 0, walkAnim: 'walk' + i % 5, anim: 'stand' + i % 5, front: i % 3 === 0, steps: i * 3 }); a.walk((r ? 61 : 1.4) * T, 74); a.soul = 1; if (i === 8) s.split = LS; yield .4; }
  yield () => { for (const a of s.actors) if (a.soul && a.to === null) a.alphaTo = 0; return s.actors.every(a => !a.soul || a.to === null); }; yield .5; s.split = null;
}
function* ending(s) {
  const h = s.player; h.auto = { x: 30 * T, v: 80 }; yield () => !h.auto; h.face = -1; const m = s.addActor('mate', 13, F, { alpha: 0 }); yield m.walk(28.4 * T, 74); yield* tap(s, m, '난 먼저 들어간다.'); h.face = 1; for (let i = 0; i < 6; i++) { m.pose('bye', i ? 1 + i % 2 : 0); yield i ? .17 : .1; } m.pose('idle'); yield .2; s.focus = { get x() { return m.x; }, foot: F * T }; yield m.walk(61 * T, 80); m.alphaTo = 0; yield .8;
  s.focus = h; h.face = -1; yield .9; s.focus = { x: 9 * T, foot: F * T }; yield 2.6; s.focus = h; yield .8; yield* s.say(h, '문 다 열렸어. 들려?', 1.2); sfx('call'); yield 1.5; sfx('call'); yield 1.9; yield* s.say(h, '…대답 좀 해.', 1.2); h.face = 1; s.flags.clear = 1; s.bounds = null; s.saved = true;
  s.wire = [['h', '대합실로 돌아가자. 왔던 길로 가는 게 제일 빨라.', 2.4]];
}
export default {
  id: 'gates', tune: 'janus', theme: 'hall', floor: F, rows: p.rows, start: [71.6, TOP], band: 99, shutters: GATES,
  ramps: [{ x0: T, y0: TOP * T, x1: 11 * T, y1: F * T }, { x0: 49 * T, y0: F * T, x1: 59 * T, y1: TOP * T }],
  signs: [['relief', 27.6, 3.4], ['clock', 39.5, 3], ['exitL', 12.4, 3], ['exitR', 44.2, 3], ['plateGate', 61.4, 3]],
  props: [['exit0', 11.2, F, { id: 'dl' }], ['exit0', 45.6, F, { id: 'dr' }], ['office0', 26, F, { id: 'office' }], ['lever0', LEVER - .8, 15.4, { id: 'lever' }], ['turn0', 15.6, F, { gate: -1 }], ['turn0', 41.6, F, { gate: 1, flip: true }], ['flowers', 62.6, TOP], ['lost1', 69, TOP]],
  lamps: [[8, 3, .6], [20, 3, 1], [38, 3, 1], [52, 3, 1], [70.4, 3, .6]],
  hints: [{ x: LEVER, y: 9.4, label: '', kb: '{hook}', pad: 'RB', touch: '케우스', far: 9, when: s => s.flags.final && !s.flags.pulled && s.finalT > 6 }],
  uses: [{ x: LEVER, y: F, r: 1.7, label: '비상 개방 레버를 당긴다', when: s => s.flags.climb && !s.flags.lever1, act: s => s.run(pulled(s)) }],
  setup(s) {
    s.setDoors(s.prop('dl'), s.prop('dr')); s.hooks.push({ kind: 'lever', x: LEVER * T, y: 13.4 * T, on: () => (s.flags.final && !s.flags.pulled) || (s.flags.climb && !s.flags.lever1), onHook: () => { if (s.flags.final) s.flags.pulled = 1; else s.run(pulled(s)); } });
    if (s.flags.clear) { s.player.place(30 * T, F * T); s.player.face = 1; s.prop('lever').n = 'lever1'; s.prop('office').n = 'office1'; s.openDoors(true); for (const q of s.props) if (q.gate) q.n = 'turn1'; return; }
    if (s.flags.met) { for (const k of ['final', 'pulled']) delete s.flags[k]; s.player.place(16 * T, F * T); s.player.face = 1; for (const k of ['L', 'R']) s.shut(k, true); } else { for (const k of ['scene', 'climb', 'lever1']) delete s.flags[k]; s.player.face = -1; s.up = s.addActor('mate', 50, F, { face: -1 }); stairY(s, s.up); s.up.walk(24 * T, 88); }
  },
  *enter(s) {
    s.fadeTo = 0; if (s.flags.clear) return; if (s.flags.met) { yield .6; s.title = { t: 0, zone: '마지막 역장', name: '야누스', up: 15 }; begin(s, 37); return; }
    const h = s.player; h.auto = { x: 65 * T, v: 96 }; yield () => !h.auto; yield .3; yield* s.say(h, '영상에 나온 그 계단이다. 이 아래가 중앙 개찰구야.', 1.6); yield* s.say(h, '도착했어. 레버 당길 테니까 표시반 좀 봐 줘.', 1.4); yield .3;
    sfx('call'); yield 1.5; sfx('call'); yield 1.7; yield* s.say(h, '…야?', 1); sfx('call'); yield 1.8;                    // 대답 없이 호출음만 울린다
  },
  mark: s => s.flags.clear ? [71.4, 5.4] : null,
  tick(s, dt) {
    if (s.flags.clear) { if (s.cutscene) return; const h = s.player; if (h.cx < 11 * T) { h.x = 11 * T - h.w / 2; h.vx = 0; s.once('left', () => s.mutter('나가는 건 데리고 나서다. 대합실은 반대쪽이야.')); } if (h.cx > 72.4 * T && h.foot < (TOP + 1) * T) s.leave('stairsBack'); return; }
    if (s.flags.final && !s.flags.pulled && !s.cutscene) { s.finalT += dt; const g = s.prop('lever').glow; if (g) g[4] = .7 + Math.sin(s.t * 5) * .3; }
    if (s.flags.scene && s.flags.climb && !s.flags.lever1 && !s.cutscene) { s.ct = (s.ct || 0) + dt; if (s.ct > .62) { s.ct = 0; for (const a of [s.up, s.down2]) { a.walk(a.x - 9.6, 44); if (a === s.up && a.x < 2 * T) a.x = 9.4 * T; if (a === s.down2 && a.x < 51.4 * T) a.x = 58.4 * T; stairY(s, a); } } }       // 끝나지 않는 계단
    if (!s.cutscene && !s.flags.scene && !s.flags.met && s.player.cx < 46.6 * T) s.run(trap(s));
  },
  under(ctx, cam) { for (let i = 0; i < 6; i++) { ctx.globalAlpha = .85 - i * .15; ctx.fillStyle = '#04070c'; ctx.fillRect(W * T - (i + 1) * 12 - cam.x, 3 * T - cam.y, 12, 7 * T); } ctx.globalAlpha = 1; },
  down,
};
