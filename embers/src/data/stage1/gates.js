// ④ 옛 중앙 개찰구와 마지막 역장, 야누스
import { TILE as T } from '../../game/tuning.js';
import { Plan } from '../plan.js';
import { Janus } from '../../game/janus.js';
import { sfx } from '../../core/audio.js';
import { tap } from './platform.js';

const W = 60, H = 21, F = 17, TOP = 10, LEVER = 21.8, ARENA = { x0: 11 * T, x1: 49 * T, y: F * T };
const p = new Plan(W, H).box(0, 0, W - 1, 2, '#').box(0, F, W - 1, H - 1, '#').box(0, TOP, 0, F - 1, '#').box(59, TOP, 59, F - 1, '#');
const LS = [8, 52].map(x => x * T), stairY = (s, a) => { a.y = s.map.floor(a.x, TOP * T - 4); };

/** 한 칸 오를 때마다 반대편 계단에서 같은 동료가 한 칸씩 내려온다 */
function* climb(s, n) { for (let i = 0; i < n; i++) { const u = s.up, d = s.down2; for (const a of [u, d]) { a.fixed = false; a.hold = true; a.stride = 2.4; if (!i) a.steps = 0; } u.walk(u.x + 9.6, 44); d.walk(d.x + 9.6, 44); sfx('step'); yield .24; yield .34; } }
function* stairs(s) {
  const h = s.player; h.vx = 0; s.flags.scene = 1; s.focus = { x: 46 * T, foot: F * T }; yield 1; s.up.walk(50.1 * T, 72); yield () => s.up.to === null; yield .3;
  s.down2 = s.addActor('mate', 3.6, F, { face: 1 }); stairY(s, s.down2); s.split = LS; yield .6; yield* climb(s, 6); yield .5; s.split = null; s.focus = null; s.flags.climb = 1; s.mutter('저 계단은 끝나지 않는다. …비상 개방 레버. 저걸 당기면.', 3.4);
}
function* pulled(s) {
  const h = s.player; s.msg = null; h.vx = 0; s.flags.lever1 = 1; s.prop('lever').n = 'lever1'; sfx('lever'); s.shake(4); s.fx.sparks(LEVER * T, 14 * T, '#ffd9a0', 12); yield .5;
  s.split = LS; s.up.to = s.down2.to = null; yield 1.5; s.split = null; yield .7;                                                       // 두 동료의 발이 동시에 멈춘다
  s.focus = { x: 30 * T, foot: F * T }; yield .6; sfx('chair'); yield 1.4; const o = s.prop('office'); o.n = 'office1'; o.glow = [60, 46, 70, '#8a6a2c', .9]; sfx('lamp'); yield .8;
  const j = s.addActor('janus', 33.7, F, { alpha: 0, face: 1, eye: 0 }); yield .6; yield j.walk(37 * T, 46); s.focus = { x: 32 * T, foot: F * T }; yield 1;                     // 옆모습만 보이는 평범한 중년 역장
  h.face = 1; sfx('wrong'); for (let k = 0; k <= 1.001; k += .1) { j.eye = k; yield .07; } yield .5; yield* s.say(j, '저 사람 또 왔군.', 1.4); yield* s.say(j, '오늘은 계단까지 갔네.', 1.6); yield* s.say(h, '문 열어. 집에 보내야 할 사람이야.', 1.3); yield* s.say(j, '열었지. 그날도.', 1.4); yield* s.say(j, '전부 한쪽 계단으로 몰렸다. 나는 세는 것밖에 못 했고.', 1.8); yield* s.say(j, '아무도 내리지 않으면, 아무도 다치지 않아.', 1.9);
  for (const a of [s.up, s.down2]) a.alphaTo = 0; yield .5; s.prop('lever').n = 'lever0'; sfx('lever'); s.title = { t: 0, zone: '마지막 역장', name: '야누스' }; s.shake(3); yield 1.9; j.gone = true; begin(s, 37);
}
function begin(s, x) { s.flags.met = 1; s.bounds = [ARENA.x0, ARENA.x1]; s.boss = new Janus(x * T, ARENA); s.prop('office').n = 'office1'; s.gateLamp(0, 0); s.saved = true; }

function* down(s) {                                               // 레버를 붙들고 승객을 센다. 처음으로 숫자가 맞지 않는다
  const h = s.player, b = s.boss; yield 1.1; const j = s.addActor('janus', b.cx / T, F, { face: b.face, eye: 1 }); s.boss = null; s.openDoors(false); s.gateLamp(0, 0); j.pose('hurt', -1, 3); s.focus = j; yield 1.1; h.auto = { x: 30 * T, v: 120 }; j.pose('idle');
  yield j.walk((LEVER + 1.7) * T, 58); yield () => !h.auto; h.face = -1; j.face = -1; j.pose('count', 0); s.focus = { x: 26 * T, foot: F * T }; sfx('lever'); yield .6; let n = 41;
  for (let i = 0; i < 7; i++) { const a = s.addActor('soul', 44, F, { alpha: 0, front: true, walkAnim: 'walk' + i % 5, anim: 'stand' + i % 5 }); a.walk(12 * T, 78); a.soul = 1; yield .62; }
  for (let i = 0; i < 7; i++) { const a = s.actors.filter(a => a.soul)[i]; yield () => a.x < j.x + 6; if (i < 6) { s.fx.pop(j.x - 18, j.y - 104, n++, '#f2cf6e'); sfx('tick'); j.pose('count', 1); yield .12; j.pose('count', 2); } }
  yield .4; s.fx.pop(j.x - 18, j.y - 104, n - 1, '#f2cf6e'); sfx('tick'); yield .8; s.fx.pop(j.x - 18, j.y - 104, n - 1 + '…?', '#ff8a6a'); sfx('wrong'); yield .7; for (const a of s.actors) if (a.soul) a.alphaTo = 0; j.pose('look', 0); yield .8;                 // 레버는 쥔 채 뒤 얼굴로 돌아본다
  const lv = s.prop('lever'); lv.glow = [18, 14, 54, '#e8a040', .9]; const m = s.addActor('mate', 16.4, F, { alpha: 0, face: 1 }); s.finalT = 0; s.focus = { x: 20 * T, foot: F * T }; yield .9; m.pose('point', 0); yield .15; m.pose('point', 1); yield 1.1;                    // 말없이 레버를 가리킨다
  s.flags.final = 1; s.cutscene = false; s.focus = null; s.bounds = [ARENA.x0, ARENA.x1]; h.pose = null; yield () => s.flags.pulled; lv.glow = null; m.pose('look', 0); s.cutscene = true; h.vx = 0; s.msg = null;
  s.prop('lever').n = 'lever1'; sfx('lever'); s.shake(6); s.freeze(.12); s.fx.sparks(LEVER * T, 14 * T, '#7fe8d6', 26, 240); j.pose('kneel', 0); yield .09; j.pose('kneel', 1); yield .22; j.pose('kneel', 2); yield .3; s.focus = { x: 30 * T, foot: F * T }; sfx('doors'); s.openDoors(true); s.gateLamp(-1, 1); for (const q of s.props) if (q.gate) q.n = 'turn1'; yield 1.1;
  for (let k = 1; k >= 0; k -= .1) { j.eye = k; yield .09; } yield .5; j.alphaTo = 0; s.fx.tickets(j.x, j.y - 40, 40); s.fx.smoke(j.x, j.y - 30, 30, ['#1f1b38', '#4a4478', '#cfc9ac']); yield 1.4; for (const a of s.actors) a.gone = true; yield* ending(s);
}
function* ending(s) {
  const h = s.player; h.auto = { x: 30 * T, v: 80 }; yield () => !h.auto; h.face = 1; for (let i = 0; i < 12; i++) { const r = i % 2, a = s.addActor('soul', r ? 34 : 26, F, { alpha: 0, walkAnim: 'walk' + i % 5, anim: 'stand' + i % 5, front: i % 3 === 0, steps: i * 3 }); a.walk((r ? 58.6 : 1.4) * T, 70); a.soul = 1; yield .4; }
  s.split = LS; yield 3.6; s.split = null; yield () => { for (const a of s.actors) if (a.soul && a.to === null) a.alphaTo = 0; return s.actors.every(a => !a.soul || a.to === null); }; yield .6;             // 이번에는 반대편에서 아무도 내려오지 않는다
  const m = s.addActor('mate', 13, F, { alpha: 0 }); h.face = 1; yield m.walk(28.4 * T, 74); yield* tap(s, m, '난 먼저 들어간다.'); for (let i = 0; i < 6; i++) { m.pose('bye', i ? 1 + i % 2 : 0); yield i ? .17 : .1; } m.pose('idle'); yield .2; s.focus = { get x() { return m.x; }, foot: F * T }; yield m.walk(58.6 * T, 80); m.alphaTo = 0; yield .8;
  s.focus = h; h.face = -1; yield 1.6; s.focus = { x: 9 * T, foot: F * T }; yield 3.4; s.focus = h; yield 2; s.fadeTo = 1; yield .7; s.leave('platform', { after: 1 }); yield 9;
}
export default {
  id: 'gates', theme: 'hall', floor: F, rows: p.rows, start: [14, F], band: 99,
  ramps: [{ x0: T, y0: TOP * T, x1: 11 * T, y1: F * T }, { x0: 49 * T, y0: F * T, x1: 59 * T, y1: TOP * T }],
  signs: [['relief', 27.6, 3.4], ['clock', 39.5, 3], ['exitL', 12.4, 3], ['exitR', 44.2, 3]],
  props: [['exit0', 11.2, F, { id: 'dl' }], ['exit0', 45.6, F, { id: 'dr' }], ['office0', 26, F, { id: 'office' }], ['lever0', LEVER - .8, 15.4, { id: 'lever' }], ['turn0', 15.6, F, { gate: -1 }], ['turn0', 41.6, F, { gate: 1, flip: true }]],
  lamps: [[8, 3, .6], [20, 3, 1], [38, 3, 1], [52, 3, 1]],
  hints: [{ x: LEVER, y: 9.4, label: '', kb: '우클릭 / V', pad: 'RB', touch: '쇠뱀', far: 9, when: s => s.flags.final && !s.flags.pulled && s.finalT > 6 }],
  uses: [{ x: LEVER, y: F, r: 1.7, label: '비상 개방 레버를 당깁니다', when: s => s.flags.climb && !s.flags.lever1, act: s => s.run(pulled(s)) }],
  setup(s) {
    s.setDoors(s.prop('dl'), s.prop('dr')); s.hooks.push({ kind: 'lever', x: LEVER * T, y: 13.4 * T, on: () => (s.flags.final && !s.flags.pulled) || (s.flags.climb && !s.flags.lever1), onHook: () => { if (s.flags.final) s.flags.pulled = 1; else s.run(pulled(s)); } });
    if (s.flags.met) for (const k of ['final', 'pulled']) delete s.flags[k]; else { for (const k of ['scene', 'climb', 'lever1']) delete s.flags[k]; s.up = s.addActor('mate', 45, F, { face: 1 }); }
  },
  *enter(s) { s.fadeTo = 0; if (s.flags.met) { yield .6; s.title = { t: 0, zone: '마지막 역장', name: '야누스' }; begin(s, 37); } },
  tick(s, dt) {
    if (s.flags.final && !s.flags.pulled && !s.cutscene) { s.finalT += dt; const g = s.prop('lever').glow; if (g) g[4] = .7 + Math.sin(s.t * 5) * .3; }
    if (s.flags.scene && s.flags.climb && !s.flags.lever1 && !s.cutscene) { s.ct = (s.ct || 0) + dt; if (s.ct > .62) { s.ct = 0; for (const a of [s.up, s.down2]) { a.walk(a.x + 9.6, 44); if (a === s.up && a.x > 58 * T) a.x = 50 * T; if (a === s.down2 && a.x > 10.4 * T) a.x = 1.6 * T; stairY(s, a); } } }       // 끝나지 않는 계단
    if (!s.cutscene && !s.flags.scene && !s.flags.met && s.player.cx > 18.5 * T) s.run(stairs(s)); if (!s.bounds && !s.cutscene && !s.flags.met) { const h = s.player; if (h.x < 11.4 * T) h.x = 11.4 * T; if (h.x > 48 * T) h.x = 48 * T; }
  },
  down,
};
