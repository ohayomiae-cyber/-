// ③ 수술 준비동. 천장 봉합기와 수액걸이가 나온다. 봉합기가 달려오던 침대를 붙잡으면 그 위를 밟고 올라간다
import { F, T, BAND, corridor, mine } from './common.js';
import { STITCH } from '../../game/tuning.js';
import { sfx } from '../../core/audio.js';

const W = 158, STEPS = [[89, F - 3], [89, F - 6]], p = corridor(W).box(104, 8, 111, F - 1, '#').box(88, 2, 118, 7, ':').box(93, 8, 118, 8, '#').box(112, 8, 116, 8, ':');          // 위층 통로와 그리로 오르내리는 구멍 둘
/** 정비 사다리가 내려온다 */
const ladder = (s, now) => { s.flags.ladder = 1; STEPS.forEach(([x, y], i) => { s.prop('step' + i).hide = false; for (let k = 0; k < 3; k++) s.map.set(x + k, y, '='); }); if (!now) { sfx('shutter'); s.shake(2); s.mutter('정비 사다리다. 위로 넘어가자.', 2.4); } };
export default {
  id: 'prep', theme: 'ward', skin: 'x', amb: 'ward', floor: F, rows: p.rows, band: BAND, aura: '#2a4a48', pool: '#4f7a6a', start: [4, F],
  props: [['posterH0', 8, 12.6], ['scrub', 12, F], ['tray', 20, F], ['cabinet', 29, F], ['curtain0', 33.6, F - .4], ['vent', 45, 10], ['cabinet', 51, F], ['curtain1', 55, F - .4], ['tray', 62, F], ['scrub', 71, F], ['vent', 77, 10], ['swingO0', 97.6, F], ['oplamp', 98.2, 10, { glow: [39, 12, 50, '#c4432f', .8] }],
    ['step', 89, F - 3 + .8, { id: 'step0', hide: true }], ['step', 89, F - 6 + .8, { id: 'step1', hide: true }], ['vent', 97, 5], ['crates', 104, 8], ['vent', 110, 5], ['cabinet', 118.6, F], ['curtain0', 124, F - .4], ['tray', 136, F], ['signPlant', 146, 9.9], ['elev0', 150, F, { id: 'elev' }]],
  lamps: [[9, 8, 1], [16, 8, .6], [31, 8, 1], [46, 8, 1], [59, 8, 1], [73, 8, 1], [95.8, 9, .6], [101, 2, 1], [114, 2, 1], [122, 8, 1], [141, 8, 1], [153, 8, 1]],
  cps: [[6.4, F], [69, F], [98, 8]], foes: [['c', 24, F], ['c', 85, F], ['b', 98, F, -1], ['c', 131, F]],
  shutters: [['L', 40, 8, 16, true], ['R', 66, 8, 16, true], ['M', 119, 8, 16, true], ['N', 145, 8, 16, true]],
  arenas: [{ x0: 41, x1: 66, floor: F, L: 'L', R: 'R', waves: [[['b', 56, F, -1], ['i', 62, F, -1]]] }, { x0: 119, x1: 145, floor: F, L: 'M', R: 'N', waves: [[['b', 141, F, -1], ['i', 137, F, -1]], [['b', 122, F, 1], ['b', 142, F, -1], ['i', 131, F, -1]]] }],
  hints: [{ x: 53, y: 9.4, far: 9, label: '팽팽해진 관을 케우스로 끊는다', kb: '우클릭 / V', pad: 'RB', touch: '케우스', when: s => !s.flags.cutTube && s.hooks.some(h => h.kind === 'tube' && h.on()) }],
  uses: [{ x: 152.7, y: F, r: 2, label: '환자용 승강기를 탄다', when: s => !s.arena, act: s => s.run((function* () { const h = s.player; h.auto = { x: 152.7 * T, v: 80 }; yield () => !h.auto; s.prop('elev').n = 'elev1'; sfx('doors'); yield .7; s.fadeTo = 1; sfx('lift'); yield .8; s.leave('plant'); yield 9; })()) }],
  setup(s) { mine(s); const big = s.foes.filter(f => f.kind === 'c')[1]; big.dock = 86 * T; big.c = { ...STITCH, rail: 36, sight: 190 }; s.big = [big, s.foes.find(f => f.kind === 'b')]; s.big[1].zone = [75 * T, 103.6 * T]; if (s.flags.ladder) ladder(s, true); if (s.cp >= 1) s.foes = s.foes.filter(f => f.cx > 70 * T); if (s.cp >= 2) s.foes = s.foes.filter(f => f.cx > 112 * T); },
  *enter(s) { s.fadeTo = 0; if (s.cp >= 0) { yield .2; return; } const h = s.player; h.auto = { x: 5.4 * T, v: 90 }; yield () => !h.auto; },
  mid(ctx, cam, s) {                                                // 구멍에서 내려온 사다리. 발판 둘이 여기에 걸려 있다
    if (!s.flags.ladder) return; const x = 89 * T - cam.x, y = 2 * T - cam.y, h = 13.4 * T * 1.5; for (const [c, i, w] of [['#0c1016', 0, 4], ['#7f8b94', 1, 2]]) { ctx.fillStyle = c; for (const k of [14, 54]) ctx.dots(x, y, k + i, 0, w, h - i); for (let k = 12; k < h - 6; k += 12) ctx.dots(x, y, 18, k + i, 36, w === 4 ? 3 : 1); }
  },
  mark: s => s.arena ? null : s.player.cx > 72 * T && s.player.cx < 104 * T && s.player.foot > 9 * T && (s.flags.ladder || s.big?.[0].st === 'hold') ? [90.4, 8] : null,
  tick(s) {
    if (s.cutscene) return; const h = s.player, x = h.cx / T; if (x > 18.6 && x < 30) s.once('sees', () => s.mutter('수술등이… 따라온다.', 2)); if (x > 90 && x < 103 && h.foot > 15 * T) s.once('locked', () => s.mutter('수술실은 잠겼어. 위로 넘어가야겠다.', 2.4));
    const [c, b] = s.big; if (c.alive && b.alive && c.st !== 'hold') {                                   // 천장 팔이 겨누기 시작하면 침대도 바퀴를 돌린다. 제때 옆으로 빠지면 둘이 부딪친다
      if (Math.abs(h.cx - c.X) < c.c.sight) b.cd = Math.max(b.cd, .3); if (c.st === 'aim' && c.stT < .06 && (b.st === 'roll' || b.st === 'rest')) b.wake();
    }
    if (!s.flags.ladder && s.cp < 2 && s.big.every(f => !f.alive)) ladder(s); const k = s.hooks.find(q => q.kind === 'tube'); if (k) this.hints[0].x = k.x / T;
  },
};
