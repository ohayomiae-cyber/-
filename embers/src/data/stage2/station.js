// ③ 간호사실. 싸움은 없다. 중앙 감시판과 인계 노트, 환자 상태표를 보고 나서야 위층의 목숨이 어디로 가는지 알게 된다
import { F, T, BAND, corridor, mine, show } from './common.js';
import { addHeart, drawEcg, goldTube } from '../../game/hospital.js';
import { propSize } from '../../core/assets.js';
import { U } from '../../core/view.js';
import { sfx } from '../../core/audio.js';

const W = 62, BX = 16.4, p = corridor(W), BEDS = 7;
/** 위층 일곱에서 한 칸씩 빠지고, 지하 1번만 차오른다. 그리고 곧바로 샌다 */
function* pull(s) { sfx('sweep', .4); for (let i = 0; i < BEDS; i++) { s.lv[i]--; s.lv[BEDS]++; sfx('drip', .8, 1 - i * .06); yield .13; } yield .7; while (s.lv[BEDS] > 0) { s.lv[BEDS]--; sfx('drip', .4, .6); yield .2; } yield .5; }
function* watch(s) {
  const h = s.player; h.auto = { x: 20.6 * T, v: 80 }; yield () => !h.auto; h.face = -1; s.lv = [8, 8, 7, 6, 6, 5, 4, 0]; s.photo = { n: 'boardBig', t: 0 }; sfx('ui'); yield 1.3; yield* s.say(h, '환자들 감시판이 여기 다 모이네.', 1.3); yield* pull(s); yield* s.say(h, '방금 위층이 한꺼번에 한 칸씩 떨어졌어.', 1.5);
  yield* pull(s); yield* s.say(h, '그때마다 지하 1번만 차. 차자마자 다 새고.', 1.8); s.flags.pulse = 49; yield* pull(s); yield* s.say(h, '저 침대 하나가 위층 전부를 끌어다 쓰고 있어.', 1.7); yield* s.say(h, '지하에서 가까운 방부터 바닥이 보이네. 그래서 불도 그 순서로 꺼진 거야.', 2.2); s.photo = null; s.flags.board = 1; yield .3;
}
function* note(s) {
  const h = s.player; h.auto = { x: 24.6 * T, v: 80 }; yield () => !h.auto; h.face = 1; h.pose = ['use', 0]; yield .3; yield* show(s, 'docMemo', 9); h.pose = null; yield* s.say(h, '관을 뽑으면 그대로 심장이 멎는다…. 함부로 뽑으면 안 되겠네.', 1.9); yield* s.say(h, '의사까지 자기 목숨을 부어 넣고 있어. …저러다 본인이 먼저 가겠는데.', 2.2);
  yield* show(s, 'docState', 10); yield* s.say(h, '전신 감전에 심장마비, 골절만 서른두 곳….', 1.8); yield* s.say(h, '지하 1번은 살릴 수 있는 몸이 아니야.', 1.7); yield* s.say(h, '위층은 다들 나아 가는 사람들인데, 그 목숨을 여기에 쏟아붓고 있어.', 2.2); s.photo = null; yield .4;
  yield* s.say(h, '위에서 관을 뽑으면 이 사람들 심장이 멎어. 끊으려면 지하 1번 쪽에서 끊어야 해.', 2.3); yield* oxygen(s); s.focus = { x: 50 * T, foot: F * T }; yield .8; s.prop('exit').n = 'swingO1'; sfx('doors'); yield .6; yield* s.say(h, '지하로 가려면 수술 준비실을 지나야 되네.', 1.4); s.focus = null; s.flags.known = 1; s.saved = true;
}
/** 산소 압력계의 바늘이 바닥까지 떨어진다. 지하에서 배관을 고쳐야 하는 까닭 */
function* oxygen(s) {
  const h = s.player; sfx('wrong'); yield .5; h.auto = { x: 26 * T, v: 80 }; yield () => !h.auto; h.face = 1; s.photo = { n: 'oxy0', t: 0 }; sfx('gauge'); yield 1; for (const n of [1, 2, 3]) { s.photo.n = 'oxy' + n; sfx(n === 3 ? 'wrong' : 'steam', .5); yield .5; }
  yield 1; yield* s.say(h, '산소가 바닥이야. 배관이 어디서 끊어진 거야.', 1.7); yield* s.say(h, '1번 쪽 관을 끊고 나면, 위층 사람들은 자기 힘으로 숨을 쉬어야 하는데.', 2.1); yield* s.say(h, '내려가서 산소부터 살려 놓자. 배관 때우는 건 내가 할 수 있는 일이니까.', 2.1); s.photo = null; yield .3;
}
export default {
  id: 'station', theme: 'ward', skin: 'x', amb: 'ward', floor: F, rows: p.rows, band: BAND, aura: '#2a4a48', pool: '#4f7a6a', start: [3.4, F],
  props: [['swing1', .8, F], ['cabinet', 10, F], ['board', BX, 12.8, { id: 'board', glow: [70, 34, 90, '#2f6f5a', .7] }], ['station', 16, F, { glow: [146, 8, 44, '#b98f2e', .8] }], ['oxyP', 26, 12.6, { id: 'oxy', glow: [6.7, 41, 18, '#c4502e', .8] }], ['cork', 28.6, 12.8], ['cabinet', 29, F], ['clockW', 34.4, 11.4], ['hseats', 37, F], ['posterH0', 40, 12.6], ['signOp', 45, 9.9], ['swingO0', 50, F, { id: 'exit' }]],
  lamps: [[6, 8, .6], [14, 8, 1], [27, 8, 1], [40, 8, .6], [52.8, 8, 1]],
  uses: [{ x: 20.6, y: F, r: 2.2, label: '중앙 감시판을 본다', when: s => !s.flags.board, act: s => s.run(watch(s)) }, { x: 25, y: F, r: 1.8, label: '인계 노트를 읽는다', when: s => s.flags.board && !s.flags.known, act: s => s.run(note(s)) }],
  mark: s => s.flags.known ? null : s.flags.board ? [25.4, 10.4] : [20.6, 7.7 + 3],
  setup(s) { mine(s); s.flags.pulse = s.flags.board ? 49 : 50; if (s.flags.known) s.prop('exit').n = 'swingO1'; for (let i = 0; i < 8; i++) addHeart(s, 'bd' + i, { bpm: 54, ph: 0, x: 21 * T, y: 0, vol: .5, mute: i ? 1 : 0 }); },
  *enter(s) { s.fadeTo = 0; const h = s.player; h.auto = { x: 6 * T, v: 90 }; yield () => !h.auto; if (!s.flags.known) yield* s.say(h, '아무도 없네. 화면만 켜져 있어.', 1.4); },
  mid(ctx, cam, s) {                                                // 벽의 작은 화면들과 바닥을 지나는 관
    const b = s.prop('board'), m = s.hearts[1]; for (let i = 0; i < 8; i++) drawEcg(ctx, b.x + (12 + i % 4 * 51) / U - cam.x, b.y + (13 + (i >> 2) * 48) / U - cam.y, 37, 22, m, i === 7 ? '#f0c45e' : '#3fe08a'); for (const y of [4, 8, 12]) goldTube(ctx, cam, [[0, F * T - y], [W * T, F * T - y]], m.ph, 1);
  },
  over(ctx, s, w, h) {                                              // 확대한 감시판의 파형과 눈금
    if (s.photo?.n !== 'boardBig' || s.photo.t < .26) return; const [a, b] = propSize('boardBig').map(v => v * U), X = Math.round((w - a) / 2), Y = Math.round((h - b) / 2) - 20, g = s.pen, m = s.hearts[1];
    for (let i = 0; i < 8; i++) {
      const x = X + 12 + i % 4 * 92, y = Y + 24 + (i >> 2) * 98, own = i === BEDS; drawEcg(g, (x + 8) / U, (y + 28) / U, 72, 26, m, own ? '#f0c45e' : '#3fe08a');
      for (let k = 0; k < 8; k++) { const on = k < s.lv[i]; ctx.fillStyle = on ? own ? '#f9db7e' : s.lv[i] < 4 ? '#e6803f' : s.lv[i] < 6 ? '#e6c559' : '#3fbf8a' : '#14211f'; ctx.fillRect(x + 9 + k * 9, y + 64, 7, 16); if (on) { ctx.fillStyle = own || s.lv[i] < 6 ? '#fff3b8' : '#9ff5c8'; ctx.fillRect(x + 9 + k * 9, y + 64, 7, 2); } }
    }
  },
  tick(s) {
    const h = s.player, x = h.cx / T; if (s.cutscene) return; if (x > 48.4 && !s.flags.known) { h.x -= 2; h.vx = 0; s.once('wait', () => s.mutter('아직 이유를 몰라. 간호사실을 더 살펴보자.', 2.2)); } if (x > 53.4) { s.fadeTo = 1; s.leave('prep'); }
  },
};
