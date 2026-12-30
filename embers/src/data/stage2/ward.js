// ② 야간 병동. 방마다 차트와 관을 살펴 무슨 일이 일어나는지 알아본다. 침대 밑의 금빛 관은 지하 쪽으로 밝아진다
import { F, T, BAND, bay, corridor, mine, patients, show } from './common.js';
import { goldTube } from '../../game/hospital.js';
import { sfx } from '../../core/audio.js';

const W = 134, ROOMS = [['301', 7, 'p1'], ['302', 18, 'p2'], ['303', 29, 'p3'], ['305', 91, 'p2'], ['306', 102, 'p1']], p = corridor(W), TUBES = ROOMS.map(([, x], i) => { const y = F * T - 4 - (i % 3) * 4; return [[(x + 3.6) * T, F * T - 24], [(x + 3.6) * T, y], [W * T, y]]; });
const off = (s, num) => { const b = s.prop('b' + num); if (b.n === 'bayD' + num) return; b.n = 'bayD' + num; b.glow[4] = 0; sfx('lamp'); const m = s.hearts.find(h => h.id === 'm' + num); m.off = m.mute = 1; s.dim ??= {}; s.dim[num] = 1; };
function* lookBack(s) {                                                // 지나온 병실의 불이 지하와 가까운 방부터 한 칸씩 꺼진다
  const h = s.player; s.flags.looked = 1; h.vx = 0; h.pose = ['idle', 0]; yield .5; sfx('lamp'); yield .6; h.pose = null; h.face = -1; yield .5; let x = 118; s.focus = { get x() { return x * T; }, foot: F * T }; const go = function* (to, v) { while (x > to) { x -= v; yield .016; } };
  yield* go(105, .3); off(s, '306'); s.light('r', 0); yield .9; yield* go(95, .3); off(s, '305'); s.light('q', 0); yield .8; yield* go(33, 1.6); off(s, '303'); s.light('c', 0); yield .7; yield* go(22, .4); off(s, '302'); s.light('b', 0); yield .7; yield* go(11, .4); off(s, '301'); s.light('a', 0); yield 1.1;
  s.focus = null; s.snap(); s.flags.pulse = 50; yield .5; yield* s.say(h, '지하에서 가까운 방부터 꺼지네.', 1.5); yield* s.say(h, '왜 저 순서지. …간호사실에 가면 기록이 있겠지.', 1.8);
}
const SEEN = ['c301', 'c302', 'c303'], seen = f => SEEN.filter(k => f[k]).length, FOOT = x => x + 1.3;
/** 병실 차트 한 장 */
const chart = (num, x, lines) => function* (s) { const h = s.player; h.auto = { x: (FOOT(x) - .7) * T, v: 80 }; yield () => !h.auto; h.face = 1; h.pose = ['use', 0]; yield .25; yield* show(s, 'chart' + num, 6); h.pose = null; for (const [t, k] of lines) yield* s.say(h, t, k); s.photo = null; s.flags['c' + num] = 1; yield* sum(s); };
/** 303호의 관을 당겨 본다. 당기는 동안 이 사람의 맥박이 떨어지고, 놓으면 돌아온다 */
function* tug(s) {
  const h = s.player, x = 29 + 2.2, m = s.hearts.find(q => q.id === 'm303'); h.auto = { x: x * T, v: 80 }; yield () => !h.auto; h.face = 1; s.focus = { x: (x + 1) * T, foot: F * T }; h.pose = ['down', 0]; yield .7; yield* s.say(h, '이거 하나만 뽑아 보면 알겠지.', 1.2); h.pose = ['down', 1]; sfx('squeak', .7); s.weak = '303'; m.bpm = m.base = 24; m.pitch = .8; yield 2.8; sfx('wrong', .6); yield .8;
  h.pose = ['down', 0]; s.weak = null; m.bpm = 54; m.base = 54; m.pitch = 1; sfx('gasp', .5); yield 1.2; yield* s.say(h, '안 돼. 뽑으면 이 사람 심장이 그대로 멎어.', 1.8); h.pose = null; s.focus = null; yield* s.say(h, '이 관이 숨을 붙잡아 주면서, 동시에 조금씩 빼 가고 있어. 전부 아래쪽으로.', 2.2); s.flags.c303 = 1; yield* sum(s);
}
function* sum(s) { if (seen(s.flags) < 3) return; yield .4; yield* s.say(s.player, '살려 놓고 도로 빼 간다고? …어디다 쓰는 거지.', 1.8); s.saved = true; }
export default {
  id: 'ward', parts: [['caster', 92, F]], theme: 'ward', skin: 'x', amb: 'ward', floor: F, rows: p.rows, band: BAND, aura: '#2a4a48', pool: '#4f7a6a', start: [3.4, F],
  props: [['swingE1', .8, F], ...ROOMS.flatMap(([n, x]) => bay(n, x)), ['clip', FOOT(7) + .2, 15.1], ['clip', FOOT(18) + .2, 15.1], ['doorW307', 41, F], ['cp', 45, F], ['hseats', 52, F], ['posterH0', 60.4, 12.6], ['vent', 65, 10], ['cabinet', 74, F], ['vent', 79, 10], ['tray', 87, F], ['doorW308', 113, F], ['signNurse', 118.6, 9.9], ['swingN0', 124, F, { id: 'exit' }]].filter(q => q[0] !== 'cp'),
  lamps: [[11, 8, 1, 'a'], [22, 8, 1, 'b'], [33, 8, 1, 'c'], [44, 8, .6], [55, 8, 1], [66, 8, 1], [77, 8, .6], [88, 8, 1], [95, 8, 1, 'q'], [106, 8, 1, 'r'], [116, 8, 1], [127, 8, 1]],
  cps: [[45.4, F]], shutters: [['L', 48, 8, 16, true], ['R', 85, 8, 16, true]], arenas: [{ x0: 49, x1: 85, floor: F, L: 'L', R: 'R', waves: [[['b', 77, F, -1]]] }],
  uses: [{ x: FOOT(7), y: F, r: 1.8, label: '301호 차트를 본다', when: s => !s.flags.c301, act: s => s.run(chart('301', 7, [['심장이 한 번 멎었다가, 관을 잇고 바로 돌아왔네.', 1.6], ['그 녀석도 똑같았어.', 1.3]])(s)) }, { x: FOOT(18), y: F, r: 1.8, label: '302호 차트를 본다', when: s => !s.flags.c302, act: s => s.run(chart('302', 18, [['여기도 심장이 멎었다가 돌아왔어. 맥박은 또 54.', 1.7]])(s)) }, { x: 29 + 2.2, y: F, r: 1.8, label: '303호의 금빛 관을 살펴본다', when: s => !s.flags.c303, act: s => s.run(tug(s)) }],
  mark: s => s.player.cx > 47 * T ? null : !s.flags.c301 ? [FOOT(7), 11.6] : !s.flags.c302 ? [FOOT(18), 11.6] : !s.flags.c303 ? [31.2, 11.6] : null,
  hints: [{ x: 66, y: 9.6, far: 6, label: '바퀴가 돌아가면 뛰어넘는다', when: s => !!s.arena && !s.flags.crashed && s.foes.some(f => f.st === 'snap' || f.st === 'dash') }],
  setup(s) { s.flags.pulse ||= 54; if (s.cp >= 0) for (const k of SEEN) s.flags[k] = 1; patients(s, ROOMS); mine(s); s.shutters.L.n = 0; if (s.flags.looked) for (const [n] of ROOMS) off(s, n); },
  *enter(s) { s.fadeTo = 0; const h = s.player; if (s.cp >= 0 || s.again) { yield .2; return; } h.auto = { x: 6 * T, v: 90 }; yield () => !h.auto; s.flags.pulse = 54; },
  mid(ctx, cam, s) { const m = s.hearts[0]; TUBES.forEach((q, i) => goldTube(ctx, cam, q, m.ph, s.dim?.[ROOMS[i][0]] || s.weak === ROOMS[i][0] ? .12 : 1)); },
  tick(s) {
    const h = s.player, x = h.cx / T; if (s.cutscene) return; const f = s.foes[0]; if (f?.st === 'crash') s.flags.crashed = 1;
    if (x > 5) s.once('same', () => s.mutter('여기도 같은 박자야. 방마다 다 똑같아.', 2.6)); if (x > 38 && seen(s.flags) < 3) { h.x -= 2; h.vx = 0; if (!s.aside) s.mutter('무슨 일인지도 모르고 갈 순 없어. 병실부터 더 살펴보자.', 2.4); }
    if (x > 118.6 && !s.flags.looked && !s.arena) s.run(lookBack(s)); if (x > 127.4) { s.fadeTo = 1; s.prop('exit').n = 'swingN1'; s.leave('station'); }
  },
};

// ⑧ 다시 병동. 승강기에서 내리면 방마다 불이 돌아와 있고, 심전도 소리가 조금씩 어긋난다. 왼쪽 문이 응급실이다
const B = 56, EL = 44, BACK = [['301', 9, 'p1', { bpm: 72, pitch: 1.06 }], ['302', 20, 'p2', { bpm: 61, pitch: .9 }], ['303', 31, 'p3', { bpm: 84, pitch: 1.14 }]], q = corridor(B);
export const wardBack = {
  id: 'wardBack', theme: 'ward', skin: 'x', amb: 'ward', floor: F, rows: q.rows, band: BAND, aura: '#2a4a48', pool: '#4f7a6a', start: [EL + 2.7, F],
  props: [['swingE1', .8, F, { id: 'exit' }], ...BACK.flatMap(([n, x]) => bay(n, x)), ['elevU1', EL, F, { id: 'elev', glow: [44, 50, 70, '#a8842e', .8] }], ['hseats', 50.4, F]],
  lamps: [[4, 8, 1], [13, 8, 1], [24, 8, 1], [35, 8, 1], [EL + 2.7, 8, 1]],
  setup(s) { s.noPulse = 1; s.player.face = -1; patients(s, BACK.map(([n, x, w, o]) => [n, x, w, { ...o, base: o.bpm, vary: 6, ph: Math.random(), vol: .55, gold: 0 }])); },
  *enter(s) { s.fadeTo = 0; sfx('green'); yield .6; },
  tick(s) { if (!s.cutscene && s.player.cx < 5.2 * T) { s.fadeTo = 1; s.leave('erBack'); } },
};
