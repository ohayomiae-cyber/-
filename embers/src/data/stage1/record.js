// 방재실에 남은 사고 당일의 감시 기록. 야누스는 살리려고 문을 열었지만 사람들은 한쪽 계단으로만 몰려 떨어졌고, 그날 이후로 다시는 열지 않는다
import { TILE as T } from '../../game/tuning.js';
import { sfx } from '../../core/audio.js';
import { text, textWidth } from '../../core/assets.js';
import gates, { GATES, LS, slam, lift } from './gates.js';

const F = 17, LEVER = 21.8, N = 24, RED = '#a8321f', GREEN = '#1f7a52';
const doors = (s, on) => { s.gate = on ? 'open' : 'shut'; for (const d of ['dl', 'dr']) s.prop(d).n = on ? 'exitOpen' : 'exit0'; for (const g of s.props) if (g.gate) g.n = on ? 'turn1' : 'turn0'; if (on) { lift(s); sfx('doors'); } else slam(s, 'L', 'R'); };
const tune = (s, t) => { s.noise = 1; sfx('static'); s.hush = t; };

/** 계단 위에서 밀려난 사람이 아래로 구르며 뒤따르던 사람들을 차례로 쓰러뜨린다 */
function drop(s, a, i) { a.to = null; a.hold = false; a.fixed = true; a.roll = { vx: -96 - i % 4 * 16, vy: -96 - i % 3 * 34, t: i % 4 * .06 }; a.pose('fall' + a.kind, 0); }
function roll(s, dt) {
  for (const a of s.riders) {
    const r = a.roll; if (!r) continue; r.t += dt; r.vy += 640 * dt; a.x += r.vx * dt; a.y += r.vy * dt; const y = s.map.floor(a.x, a.y - 40);
    if (a.y >= y) { a.y = y; r.vy = -Math.abs(r.vy) * .34; if (a.x > 49.4 * T) r.vx = Math.max(-190, r.vx - 16); else r.vx *= .72; if (r.vy < -34 && s.t - (s.bump || 0) > .07) { s.bump = s.t; sfx('thump'); s.shake(2.5); } else if (r.vy > -34) r.vy = 0; }
    const w = Math.abs(r.vx); r.k = (r.k || 0) + w * dt / 13; a.pose('fall' + a.kind, w < 22 ? 2 + (a.steps | 0) % 2 : Math.floor(r.k) % 8);
  }
}

function* play(s) {
  s.player.hide = true; s.bars = 0; s.focus = { x: 30 * T, foot: F * T }; s.snap(); s.fade = s.fadeTo = 0; s.slate = 1; tune(s, .4); yield 3;
  const j = s.master = s.addActor('janus', 25, F, { face: 1, eye: 0 }), q = s.riders = []; for (let i = 0; i < N; i++) { const r = i % 2, a = s.addActor('soul', 13 + i * 7.3 % 33, F, { kind: i % 5, face: r ? 1 : -1, walkAnim: 'walk' + i % 5, anim: 'stand' + i % 5, steps: i * 3, front: i % 3 === 0 }); q.push(a); a.walk((r ? 47 : 13) * T, 26 + i % 4 * 4); }
  s.slate = 0; tune(s, .3); yield 2.4;                                                                                               // 막차가 끊길 무렵의 평범한 밤
  sfx('alarm'); s.alarm = 1; for (const a of q) a.to = null; doors(s, false); s.cast = { s: '비상 대피 경보', t: 0 }; yield 1.3; sfx('alarm'); sfx('crowd'); for (const [i, a] of q.entries()) a.walk((i % 2 ? 48.3 - i * .3 : 11.9 + i * .3) * T, 130 + i * 2);
  s.focus = { x: 42 * T, foot: F * T }; yield 1.8; s.cast = null; yield* s.say(q[1], '문이 닫혔어요! 못 나가요!', .9); s.focus = { x: 25 * T, foot: F * T }; yield .7;
  yield* s.say(j, '제가 열겠습니다! 물러서세요!', .8); yield j.walk((LEVER + 1.7) * T, 88); j.pose('lever', 0); yield .4; j.pose('lever', 1); yield .07; j.pose('lever', 2); s.prop('lever').n = 'lever1'; sfx('lever'); s.shake(3); s.focus = { x: 30 * T, foot: F * T }; yield .2; doors(s, true); yield 1.1;
  j.face = 1; j.pose('call', -1, 3); yield* s.say(j, '양쪽 다 열렸습니다! 나가세요!', 1);
  sfx('crowd'); for (const [i, a] of q.entries()) if (i % 2) a.walk((57.2 - i * .34) * T, 118 + i * 2); yield .5; s.focus = { x: 16 * T, foot: F * T }; yield .6; yield* s.say(q[0], '다들 저쪽으로 가요! 따라가요!', .8);
  for (const [i, a] of q.entries()) if (!(i % 2)) a.walk((57.2 - i * .34) * T, 158 + i * 3); sfx('crowd'); j.pose('idle'); j.walk(11 * T, 104); yield .9;                              // 왼쪽 문은 열려 있는데 아무도 쓰지 않는다
  s.split = LS; s.push = 1; yield () => j.to === null; j.face = 1; j.pose('call', -1, 3); yield* s.say(j, '이쪽도 열렸습니다! 이쪽으로 오세요!', 1.3); sfx('crowd'); yield () => q.every(a => a.to === null); s.shake(3); yield* s.say(q[19], '밀지 마세요! 위에서 넘어져요!', 1); s.shake(4); sfx('crowd');
  s.talk = { who: j, s: '한쪽으로 몰리면 안 됩니다! 멈추세요!', t: 0, end: 1.1 }; q[0].hold = false; q[0].pose('fall0', 0); q[0].shove = 1; yield .75;                                // 맨 위의 사람이 중심을 잃는다
  sfx('gasp'); for (const [i, a] of q.entries()) { drop(s, a, i); yield i < 4 ? .15 : .05; }
  s.shake(8); sfx('heavy'); sfx('lamp'); s.lost = .001; s.alarm = 0; s.push = 0; s.talk = null; j.pose('idle'); yield 3.6;                                                    // 오른쪽 화면이 꺼지고, 소리도 끊긴다. 왼쪽에는 텅 빈 계단과 야누스만 남는다
  for (const a of q) a.gone = true; s.light('r', 0); s.dark = 1; s.focus = { x: 22 * T, foot: F * T }; s.cx = 8 * T; s.split = null; s.lost = 0; yield .8; yield j.walk((LEVER + 1.7) * T, 46); yield .5; j.face = -1; j.pose('lever', 2); yield .9; for (const k of [1, 2]) { j.pose('kneel', k); yield .2; } yield .9;
  yield* s.say(j, '…내가 열었어.', 1.4); yield* s.say(j, '문만 안 열었으면, 아무도 안 다쳤을 텐데.', 1.9); j.pose('kneel', 1); yield .25; j.pose('lever', 2); yield .9;
  j.pose('lever', 1); yield .07; j.pose('lever', 0); s.prop('lever').n = 'lever0'; sfx('lever'); yield .3; doors(s, false); yield 2.4;                      // 말없이 닫힌 문 앞에 남는다
  tune(s, 9); yield .8; s.fadeTo = 1; yield .5; s.exit ??= { ...s.keep, room: 'stairs', flags: { ...s.flags, tape: 1 } }; yield 9;
}

const O = { font: 'Galmuri11B', color: '#b8f5d4', outline: '#04100b' };
/** 화면 위에 붙는 설명표. x: 화면 도트, 가운데 */
function tag(ctx, str, x, y, bg, a = 0, b = 1e4) { const w = textWidth(str, 'Galmuri11B') + 14; if (x < a - 10 || x > b + 10) return; x = Math.round(Math.max(a + 10, Math.min(b - 10 - w, x - w / 2))); ctx.fillStyle = '#04070c'; ctx.fillRect(x - 1, y - 1, w + 2, 21); ctx.fillStyle = bg; ctx.fillRect(x, y, w, 19); text(ctx, str, x + 7, y + 2, { font: 'Galmuri11B', color: '#f4fff8', outline: '' }); }

export default {
  id: 'record', calm: true, theme: 'hall', floor: F, rows: gates.rows, ramps: gates.ramps, start: [30, F], band: 99, next: 'stairs', nextFlags: { tape: 1 }, shutters: GATES,
  signs: gates.signs, props: [['exit0', 11.2, F, { id: 'dl' }], ['exit0', 45.6, F, { id: 'dr' }], ['office1', 26, F], ['lever0', LEVER - .8, 15.4, { id: 'lever' }], ['turn1', 15.6, F, { gate: -1 }], ['turn1', 41.6, F, { gate: 1, flip: true }]],
  lamps: [[8, 3, 1], [20, 3, 1], [38, 3, 1], [52, 3, 1, 'r'], [70.4, 3, 1, 'r']],
  setup(s) { for (const d of ['dl', 'dr']) s.prop(d).n = 'exitOpen'; }, enter: play,
  tick(s, dt) { if (s.hush > 0 && (s.hush -= dt) <= 0) s.noise = 0; if (s.lost) s.lost += dt; if (s.push) for (const [i, a] of s.riders.entries()) { if (a.to === null && !a.roll && !a.shove) { a.hold = true; a.steps += dt * (5 + i % 3); } else if (a.shove && !a.roll) a.frame = Math.floor(s.t * 7) % 2; } if (s.riders) roll(s, dt); },
  /** 감시 화면: 초록 물, 주사선, 잡음, 시각, 그리고 무슨 일이 벌어지는지 알려 주는 표 */
  over(ctx, s, W, H) {
    const M = W >> 1; if (s.dark) { const x = Math.round((47.5 * T - s.cam.x) * 1.5); for (let i = 0; i < 6; i++) { ctx.globalAlpha = .2; ctx.fillStyle = '#020405'; ctx.fillRect(x + i * 16, 0, W, H); } ctx.globalAlpha = 1; }
    if (s.slate) { ctx.fillStyle = '#04080a'; ctx.fillRect(0, 0, W, H); } if (s.lost) { ctx.fillStyle = '#020405'; ctx.fillRect(M + 3, 0, M, H); }
    ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = s.alarm && Math.floor(s.t * 2.6) % 2 ? '#c8a48c' : '#8fc8a8'; ctx.fillRect(0, 0, W, H); ctx.globalCompositeOperation = 'source-over'; ctx.fillStyle = 'rgba(2,8,6,.26)'; for (let y = 0; y < H; y += 3) ctx.fillRect(0, y, W, 1);
    const b = Math.round(s.t * 70 % (H + 60)) - 60; ctx.fillStyle = 'rgba(160,240,200,.05)'; ctx.fillRect(0, b, W, 60); const n = s.noise ? 260 : 18; for (let i = 0; i < n; i++) { ctx.fillStyle = i % 3 ? 'rgba(190,240,214,.5)' : 'rgba(2,8,6,.7)'; ctx.fillRect(Math.random() * W | 0, Math.random() * H | 0, s.noise ? 6 + Math.random() * 60 | 0 : 3, 1); }
    ctx.fillStyle = '#04070c'; for (const [x, y, w, h] of [[0, 0, W, 8], [0, H - 8, W, 8], [0, 0, 8, H], [W - 8, 0, 8, H]]) ctx.fillRect(x, y, w, h); const o = O, t = 10 + s.t; text(ctx, `23:${52 + Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`, W - 20, H - 25, { ...o, align: 'right' }); if (Math.floor(s.t * 2) % 2) { ctx.fillStyle = '#e2472b'; ctx.fillRect(20, H - 21, 8, 8); } text(ctx, '기록 재생', 34, H - 25, o); text(ctx, '몇 년 전, 사고가 난 밤 / 중앙 개찰구', 20, 9, o);
    if (s.slate) { const y = (H >> 1) - 26; text(ctx, '방재실 감시 기록', M, y, { ...o, align: 'center' }); text(ctx, '몇 년 전, 사고가 난 밤의 중앙 개찰구', M, y + 26, { font: 'Galmuri11', color: '#e4e7df', align: 'center' }); return; }
    const y = v => Math.round((v * T - s.cam.y) * 1.5), j = s.master; if (j && !j.gone) { const [x, a, c] = s.screenX(j.x); tag(ctx, '역장 야누스', x, y(F) + 8, '#2b5f78', a, c); }
    if (s.split) {                                                    // 두 계단을 나란히. 둘 다 열려 있다
      const n = s.lost ? Math.max(0, 1 - s.lost * 1.6) : 0; if (n > 0) for (let i = 0; i < 90; i++) { ctx.fillStyle = i % 3 ? 'rgba(190,240,214,.5)' : 'rgba(2,8,6,.7)'; ctx.fillRect(M + 3 + Math.random() * M | 0, Math.random() * H | 0, 6 + Math.random() * 70 * n | 0, 1); }
      tag(ctx, '왼쪽 출구 열림', M >> 1, 38, GREEN); if (!s.lost) tag(ctx, '오른쪽 출구 열림', M + (M >> 1), 38, GREEN);
    } else if (s.gate) for (const [x, l] of [[10.5, '왼쪽 출구'], [49.5, '오른쪽 출구']]) { const [X] = s.screenX(x * T); tag(ctx, `${l} ${s.gate === 'open' ? '열림' : '닫힘'}`, X, y(8.2), s.gate === 'open' ? GREEN : RED, -200, W + 200); }
  },
};
