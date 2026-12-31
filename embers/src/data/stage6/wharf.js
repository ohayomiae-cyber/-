// ① 선착장. 카론이 알려 준 왼쪽 물길의 끝에 점검정을 댄다. 불은 다 켜져 있는데 사람 소리가 나지 않는다
import { F, NIGHT, Plan, T, aside, beam, clamp, crane, cranes, ease, gateposts, mast, quay, steps } from './common.js';
import { ambience, sfx } from '../../core/audio.js';

const W = 138, H6 = 22, WL = 18, FY = F * T, LAND = 14, DOCKED = LAND * T - 2 - 178 / 1.5 / 2, GAP = [58, 66], HOOKS = [[62, 9.4]];          // LAND: 부두가 시작되는 칸, DOCKED: 점검정이 닿는 자리
const p = quay(quay(new Plan(W, H6), LAND, GAP[0] - 1), GAP[1] + 1, W - 1);
p.box(41, F - 3, 47, F - 1, 'C').box(48, F - 6, 54, F - 1, 'C').box(78, F - 4, 82, F - 4, '=').box(89, F - 4, 93, F - 4, '=').box(103, F - 3, 109, F - 1, 'C').box(110, F - 6, 116, F - 1, 'C').box(119, F - 9, 125, F - 7, 'C').box(119, F - 6, 120, F - 6, '=');

function* arrive(s) {
  const h = s.player, A = s.decks[0], f = s.focus = { x: A.x + 60, foot: FY }; h.place(A.x + 11, A.top(A.x)); h.deck = A; h.face = 1; h.pose = ['use', 1]; s.snap(); s.fade = 1; ambience(NIGHT.amb); A.pull = 1; A.go(DOCKED, 36); s.fadeTo = 0; yield .9; s.title = { t: 0, zone: '제6스테이지', name: '감기지 않는 눈' }; sfx('sonar', .4);
  yield () => A.x > DOCKED - 26; s.lever = 0; sfx('latch'); h.pose = ['use', 0]; const x0 = f.x, t0 = s.t; while (s.t - t0 < 1.7) { f.x = x0 + (LAND * T + 96 - x0) * ease(clamp((s.t - t0) / 1.7)); yield .008; } yield () => A.x > DOCKED - 1.6; A.slam(A.x1, .7); sfx('bump', .8); s.shake(2); s.water.splash(A.x1 + 2, .4); h.pose = null; yield .8;
  h.auto = { x: LAND * T - 22, v: 84 }; yield () => !h.auto; yield* s.say(h, '…불이 다 켜져 있네.', 1.2); h.auto = { x: LAND * T + 30, v: 92 }; yield () => !h.auto; yield .4; yield* s.say(h, '그자들도 여기서 내렸겠지. 내가 살았느냐고 묻고 다닌 자들.', 1.8); s.flags.ashore = 1; s.focus = null; s.saved = true;
}
export const wharf = {
  id: 'wharf', ...NIGHT, floor: F, rows: p.rows, start: [LAND + 2, F], air: { sx: 60 }, parts: [['lock', 122.4, F - 9]],
  water: { y: WL, lamps: [[17.4, '#9fc4d0'], [57, '#9fc4d0'], [68, '#9fc4d0']] }, boats: [['tug', DOCKED / T]], hues: [[41, 48, 'g'], [48, 55, 'r'], [103, 110, 'b'], [110, 117, 'o'], [119, 126, 'g']],
  props: [['yBollard', 14.6, F], ['ySignA', 17, F], mast(22, F), ['yDrums0', 26.4, F], ['yStack2', 34, F, { far: true }], ['ySacks1', 37.6, F], mast(55.4, F), ['yBollard', 56.4, F], ['yBollard', 67.2, F], ...cranes(HOOKS, T), mast(71, F), ['yHeap0', 82.4, F, { far: true }], ['yStack0', 73.4, F, { far: true }], ['yDrums1', 95.6, F], mast(99, F), ['yHeap1', 120, F, { far: true }], ['ySacks0', 127.6, F], mast(129.6, F), ['yCable', 60, 8.2, { hide: true }]],
  cps: [[69.4, F], [100.4, F]], shutters: [['L', 74, F - 7, F - 1, true], ['R', 97, F - 7, F - 1, true]],
  arenas: [{ x0: 75, x1: 96, floor: F, L: 'L', R: 'R', waves: [[['j', 80, F, 1], ['j', 92, F, -1]], [['j', 78, F, 1], ['j', 91, F - 4, -1], ['j', 94, F, -1]]] }],
  foes: [['j', 33, F, -1], ['j', 51.4, F - 6, -1], ['j', 113.6, F - 6, -1], ['j', 123, F, -1], ['j', 130, F, -1]],
  setup(s) { const A = s.decks[0]; A.gear = [['qPost', 46], ['qPost', -52]]; s.lever = s.flags.ashore ? 0 : 1; if (!s.flags.ashore) { A.x = A.home = DOCKED - 100; s.player.place(A.x + 11, A.top(A.x)); } A.go(DOCKED, 60); for (const [x, y] of HOOKS) crane(s, T, x, y); },
  *enter(s) { if (s.flags.ashore) { s.fadeTo = 0; yield .2; return; } yield* arrive(s); },
  tick(s, dt) {
    steps(s, dt); const h = s.player, A = s.decks[0], x = h.cx / T; if (!s.flags.ashore && Math.random() < dt * 16) s.water.foam(A.x0 - 2, 2); if (!s.flags.ashore && s.lever && s.t - (s.put || 0) > .3) { s.put = s.t; sfx('motor', .16); } if (s.cutscene || h.dead) return;
    if (!s.foes.some(f => f.id === 'f0') && x < 48) s.once('first6', () => s.mutter('말을 걸 틈도 없이 갈고리부터 날아오네.', 2)); if (x > W - 2.4) s.leave('track');
  },
  under(ctx, cam, s) { gateposts(ctx, cam, s); ctx.globalCompositeOperation = 'lighter'; for (const x of [22, 55.4, 71, 99, 129.6]) beam(ctx, cam, x * T + 22, FY - 138, 138); ctx.globalCompositeOperation = 'source-over'; },
};
