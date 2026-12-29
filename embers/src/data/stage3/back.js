// 돌아가는 길. 공연장을 나서면 해가 떠 있고, 약국 앞에 사람들이 다시 나와 있다. 셔터에는 첫 화살이 그대로 꽂혀 있다
import { F, T, folk, road, steps } from './common.js';
import { LEFT, firstShaft } from './shops.js';
import { drawCord } from '../../game/thread.js';
import { ambience, sfx } from '../../core/audio.js';

const W = 72, FY = F * T, HANG = 25.4 * T, DOOR = 9.2, p = road(W).box(29, F - 5, 36, F - 5, '=').box(39, F - 5, 46, F - 5, '='), far = (n, x, o) => [n, x, F, { far: true, ...o }], sign = Math.sign;
/** 화살에 매달렸던 금빛 실. 깃 아래에 몇 바퀴 사려 있다가 길게 늘어져 있다. 뒤쪽 가닥부터 그린다 */
const coil = (x, w, h, n) => Array.from({ length: n * 14 + 1 }, (_, i) => { const a = i / 14 * 6.283, k = i / (n * 14); return [x + Math.sin(a) * w * (1 - k * .35), FY - 1.5 - (1 + Math.cos(a)) * h * (1 - k * .3)]; });
const THREAD = [Array.from({ length: 40 }, (_, i) => { const k = i / 39; return [HANG - 22 + k * 92, FY - 1.4 - Math.abs(Math.sin(k * 8.2)) * 1.6 * (1 - k * .5)]; }), coil(HANG - 26, 13, 2.6, 2), coil(HANG - 21, 9, 1.7, 2)];

/** 첫 화살 앞에서 잠시 멈췄다가, 병원으로 돌아간다 */
function* home(s) {
  const h = s.player; s.flags.home = 1; h.vx = 0; h.auto = { x: 29 * T, v: 62 }; s.focus = { x: 26.4 * T, foot: FY }; yield () => !h.auto; h.face = -1; for (const a of s.folk) if (a.cx > 20 * T) a.eye = 1; yield 3.2;
  h.auto = { x: DOOR * T, v: 62 }; yield .9; s.focus = { get x() { return Math.max(13 * T, h.cx - 26); }, foot: FY }; yield () => h.cx < (DOOR + 5) * T; s.prop('door').n = 'hDoor1'; sfx('doors'); yield () => !h.auto; yield .45; s.fadeTo = 1; yield 1.1; s.done = true; yield 1e9;
}
export const shopsBack = {
  id: 'shopsBack', theme: 'dawn', skin: 'street', amb: 'dawn', calm: true, floor: F, rows: p.rows, start: [W - 3, F], air: { sky: 3, layers: ['far', 'mid', 'row'] }, aura: '#6a4a4a', pool: '#a87a5a', bare: [[29, 38, F - 5], [39, 48, F - 5]],
  props: [...LEFT.map(([n, x, y, o]) => [n, x, y, { ...o, glow: undefined }]), ['planter1', 32, F], ['abFlow', 36.6, F], ['bins', 48, F], far('sFruit', 52), ['stall', 53.4, F], ['boxes0', 58.4, F], far('sBarber', 61.4), ['rsignB', 66, F, { far: true }]],
  setup(s) { s.player.face = -1; folk(s, [['soul', 3, 13.6, 1], ['vendor', 1, 21.2, 1], ['soul', 0, 31.8, -1], ['vendor', 0, 38.4, -1], ['soul', 4, 42, 1], ['soul', 1, 44.2, -1], ['vendor', 2, 56, -1], ['soul', 2, 63.6, -1]]); s.shots.push(firstShaft({ bare: true })); },
  *enter(s) { ambience('dawn'); s.player.face = -1; s.fadeTo = 0; yield .4; },
  tick(s, dt) { const h = s.player; steps(s, dt); for (const a of s.folk) if (a.eye || a.x > 36 * T) { const d = h.cx - a.x; if (Math.abs(d) < 7 * T && Math.abs(d) > 14) a.face = sign(d); } if (!s.cutscene && !s.flags.home && h.cx < 34 * T) s.run(home(s)); },
  mark: s => s.flags.home ? null : [26, 11.6],
  mid(ctx, cam) { for (const q of THREAD) drawCord(ctx, cam, q, .3, 1); },
  over(g, s, W, H) { g.globalCompositeOperation = 'soft-light'; g.globalAlpha = .5; g.fillStyle = '#ffc48a'; g.fillRect(0, 0, W, H); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; },                    // 아침 햇빛
};
