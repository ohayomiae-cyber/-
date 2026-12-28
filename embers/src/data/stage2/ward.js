// ② 야간 병동. 열린 병실마다 같은 박자가 울리고, 침대 밑의 금빛 관이 지하 쪽으로 밝아진다
import { F, T, BAND, bay, corridor, mine, patients } from './common.js';
import { goldTube } from '../../game/hospital.js';
import { sfx } from '../../core/audio.js';

const W = 134, ROOMS = [['301', 7, 'p1'], ['302', 18, 'p2'], ['303', 29, 'p3'], ['305', 91, 'p2'], ['306', 102, 'p1']], p = corridor(W), TUBES = ROOMS.map(([, x], i) => { const y = F * T - 4 - (i % 3) * 4; return [[(x + 3.6) * T, F * T - 24], [(x + 3.6) * T, y], [W * T, y]]; });
const off = (s, num) => { const b = s.prop('b' + num); if (b.n === 'bayD' + num) return; b.n = 'bayD' + num; b.glow[4] = 0; sfx('lamp'); const m = s.hearts.find(h => h.id === 'm' + num); m.off = m.mute = 1; s.dim ??= {}; s.dim[num] = 1; };
function* lookBack(s) {                                                // 지나온 병실의 불이 지하와 가까운 방부터 한 칸씩 꺼진다
  const h = s.player; s.flags.looked = 1; h.vx = 0; h.pose = ['idle', 0]; yield .5; sfx('lamp'); yield .6; h.pose = null; h.face = -1; yield .5; let x = 118; s.focus = { get x() { return x * T; }, foot: F * T }; const go = function* (to, v) { while (x > to) { x -= v; yield .016; } };
  yield* go(105, .3); off(s, '306'); s.light('r', 0); yield .9; yield* go(95, .3); off(s, '305'); s.light('q', 0); yield .8; yield* go(33, 1.6); off(s, '303'); s.light('c', 0); yield .7; yield* go(22, .4); off(s, '302'); s.light('b', 0); yield .7; yield* go(11, .4); off(s, '301'); s.light('a', 0); yield 1.1;
  s.focus = null; s.snap(); s.flags.pulse = 50; yield .5; yield* s.say(h, '아래에서 가까운 방부터 꺼진다.', 1.5); yield* s.say(h, '…빌려 간 걸 다 쓰면, 다음 방인 거야.', 1.7);
}
export default {
  id: 'ward', theme: 'ward', skin: 'x', amb: 'ward', floor: F, rows: p.rows, band: BAND, aura: '#2a4a48', pool: '#4f7a6a', start: [3.4, F],
  props: [['posterH1', 3, 12.6], ...ROOMS.flatMap(([n, x]) => bay(n, x)), ['doorW307', 41, F], ['cp', 45, F], ['hseats', 52, F], ['posterH0', 60.4, 12.6], ['vent', 65, 10], ['cabinet', 74, F], ['vent', 79, 10], ['tray', 87, F], ['doorW308', 113, F], ['signOp', 119, 9.9], ['swingO0', 124, F, { id: 'exit' }]].filter(q => q[0] !== 'cp'),
  lamps: [[11, 8, 1, 'a'], [22, 8, 1, 'b'], [33, 8, 1, 'c'], [44, 8, .6], [55, 8, 1], [66, 8, 1], [77, 8, .6], [88, 8, 1], [95, 8, 1, 'q'], [106, 8, 1, 'r'], [116, 8, 1], [127, 8, 1]],
  cps: [[45.4, F]], shutters: [['L', 48, 8, 16, true], ['R', 85, 8, 16, true]], arenas: [{ x0: 49, x1: 85, floor: F, L: 'L', R: 'R', waves: [[['b', 77, F, -1]]] }],
  hints: [{ x: 66, y: 9.6, far: 6, label: '바퀴가 돌아가면 뛰어넘는다', when: s => !!s.arena && !s.flags.crashed && s.foes.some(f => f.st === 'snap' || f.st === 'dash') }],
  setup(s) { s.flags.pulse ||= 54; patients(s, ROOMS); mine(s); s.shutters.L.n = 0; if (s.flags.looked) for (const [n] of ROOMS) off(s, n); },
  *enter(s) { s.fadeTo = 0; const h = s.player; if (s.cp >= 0) { yield .2; return; } h.auto = { x: 6 * T, v: 90 }; yield () => !h.auto; s.flags.pulse = 54; },
  mid(ctx, cam, s) { const m = s.hearts[0]; TUBES.forEach((q, i) => goldTube(ctx, cam, q, m.ph, s.dim?.[ROOMS[i][0]] ? .12 : 1)); },
  tick(s) {
    const h = s.player, x = h.cx / T; if (s.cutscene) return; const f = s.foes[0]; if (f?.st === 'crash') s.flags.crashed = 1;
    if (x > 21) s.once('same', () => s.mutter('방마다 똑같이 뛴다. 그 녀석하고도.', 2.6)); if (x > 37) s.once('down', () => s.mutter('관이 전부 아래로 내려가네.', 2.4));
    if (x > 118.6 && !s.flags.looked && !s.arena) s.run(lookBack(s)); if (x > 127.4) { s.fadeTo = 1; s.prop('exit').n = 'swingO1'; s.leave('prep'); }
  },
};
