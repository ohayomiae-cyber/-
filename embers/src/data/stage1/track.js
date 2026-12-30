// ③ 전원이 내려간 선로: 접근등이 붉어지면 막차가 지나간다. 대피소에 들어가거나 위쪽 통로로 피한다
import { TILE as T } from '../../game/tuning.js';
import { Plan } from '../plan.js';
import { sfx } from '../../core/audio.js';

const W = 152, H = 21, F = 17, NICHE = [21, 35, 50, 79, 94, 108], PORTAL = [9, 60, 71, 117];
const p = new Plan(W, H).box(0, 0, W - 1, 2, '#').box(0, F, W - 1, H - 1, '#').box(0, 3, 0, F - 1, '#').box(1, 3, 5, F - 1, 'v').box(61, 3, 70, F - 1, 'v').box(118, 3, W - 1, F - 1, 'v')
  .box(82, 13, 84, 13, '=').box(86, 10, 104, 10, '=').box(122, F, 134, 18, 'v').box(122, 19, 134, 19, '^');

/** 첫 막차: 대피소로 몸을 숨기고 지나가는 창문을 본다 */
function* first(s) {
  const h = s.player, tr = s.trains[0]; h.vx = 0; s.flags.seenTrain = 1; tr.lamp(s, 1); sfx('rail'); s.shake(1.4); yield .7; h.face = 1; yield* s.say(h, '…전원은 내려가 있는데.', 1); sfx('horn'); s.focus = { x: 25 * T, foot: F * T };
  h.auto = { x: 21 * T, v: 162 }; yield () => !h.auto; h.face = 1; tr.st = 'pass'; tr.x = tr.x1; tr.hit = true; tr.ride = 0; tr.slow = .9; sfx('pass'); tr.rider = () => ['mate', 'look', 0]; let near = false;
  yield () => { const X = tr.x + 226, d = X - h.cx; tr.slow = d < 260 && d > -70 ? .16 : .9; if (!near && d < 60) { near = true; sfx('wrong'); } return tr.st === 'wait'; };          // 동료가 선 창문이 앞을 지날 때만 느려진다
  tr.rider = null; tr.slow = 1; tr.t = 0; yield .5; yield* s.say(h, '방금, 창문에….', 1.1); s.focus = null; s.flags.train1 = 1; s.radio(['r', '방금 뭐 지나갔냐? 여기 바닥이 다 울렸어.', 1.7], ['h', '막차. 사람들이 타고 있어.', 1.4], ['r', '…얼른 열고 와.', 1.6]);
}
export default {
  id: 'track', parts: [['bolt', 103.6, 10]], theme: 'tunnel', floor: F, rows: p.rows, start: [3, F], band: 99, rail: [[6, 121], [135, W]], niches: NICHE,
  signs: [['plateTrk', 1.1, 8.6], ['linemap', 61.6, 8.6]],
  props: [...NICHE.map(x => ['niche', x - 2.37, F]), ...[14.5, 43, 74, 101].map(x => ['sig0', x, F, { sig: 1 }]), ['bench', 65.4, F], ['lost1', 119, F]],
  lamps: [[3, 3, 1], [16, 3, .5], [29, 3, 0], [42, 3, 1], [54, 3, .4], [65, 3, 1], [82, 3, .5], [95, 3, 1], [110, 3, .4], [120, 3, 1], [139, 3, 1], [147, 3, 1]],
  trains: [{ x0: 9, x1: 60, dir: -1 }, { x0: 71, x1: 117, dir: 1 }],
  squads: [{ x0: 72, x1: 116, row: F, home: 101, dir: -1 }, { x0: 136, x1: 149, row: F, home: 143, delay: 1 }],
  foes: [['g', 36, F, -1], ['z', 55, F, -1], ['g', 88, F, -1], ['z', 100, 10, -1]], rings: [[125, 7], [131, 7]], cps: [[5, F], [67.6, F], [118.8, F]],
  hints: [{ x: 121, y: 10, label: '고리에 케우스를 건다. 한 번 더 누르면 놓고 날아간다', kb: '{hook}', pad: 'RB', touch: '케우스', far: 2.2, use: 'hook' }],
  uses: [{ x: 65.8, y: F, r: 1.8, label: '노선도를 본다', act: s => s.run((function* () { const h = s.player; h.face = -1; yield* s.say(h, '종점역. 선로가 여기서 끝난다.', 1.2); yield* s.say(h, '그럼 저 열차는 어디로 가고, 어디서 돌아오는 거지.', 1.5); })()) }],
  *enter(s) { s.fadeTo = 0; },
  tick(s) {
    const h = s.player, a = s.trains[0], b = s.trains[1]; if (!s.flags.train1) a.t = Math.min(a.t, 0); if (s.cutscene) return; if (!s.flags.train1 && h.cx > 13 * T && h.ground) return s.run(first(s));
    if (b.st === 'pass' && !b.seen) { b.seen = 1; b.n = (b.n || 0) + 1; if (b.n === 2) s.once('same', () => s.mutter('같은 열차다. 창가에 선 사람들까지 똑같아.', 2.4)); } if (b.st === 'wait') b.seen = 0; if (s.shots.some(q => q.t > .1)) s.once('flare', () => s.mutter('저 불씨, 케우스로 쳐서 돌려보낼 수 있겠는데.', 2.4)); if (h.cx > 150.6 * T) s.leave('depot');
  },
  under(ctx, cam) {                                                // 터널 입구: 열차는 이 어둠에서 나와 이 어둠으로 들어간다
    for (const q of PORTAL) { const x = q * T - cam.x, y = 9.6 * T - cam.y, h = F * T - cam.y - y; if (x < -80 || x > 700) continue; const f = (c, X, Y, w, H_) => { ctx.fillStyle = c; ctx.fillRect(X, Y, w, H_); };
      f('#04070c', x - 38, y - 16, 76, h + 16); f('#28313b', x - 36, y - 14, 72, 12); f('#414e5a', x - 36, y - 14, 72, 2); for (let i = 0; i < 6; i++) f('#c99e38', x - 34 + i * 12, y - 9, 6, 4); f('#1b2329', x - 36, y - 2, 6, h + 2); f('#1b2329', x + 30, y - 2, 6, h + 2); f('#414e5a', x - 36, y - 2, 1, h + 2); f('#414e5a', x + 30, y - 2, 1, h + 2); f('#05090c', x - 30, y - 2, 60, h + 2); }
  },
};
