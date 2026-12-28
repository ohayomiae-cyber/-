// 방재실에 남은 사고 당일의 감시 카메라 기록: 옛 중앙 개찰구
import { TILE as T } from '../../game/tuning.js';
import { sfx } from '../../core/audio.js';
import { text } from '../../core/assets.js';
import gates from './gates.js';

const F = 17, LEVER = 21.8;
export default {
  id: 'record', calm: true, theme: 'hall', floor: F, rows: gates.rows, ramps: gates.ramps, start: [30, F], band: 99, next: 'stairs', nextFlags: { tape: 1 },
  signs: gates.signs, props: [['exit0', 11.2, F, { id: 'dl' }], ['exit0', 45.6, F, { id: 'dr' }], ['office1', 26, F], ['lever0', LEVER - .8, 15.4, { id: 'lever' }], ['turn0', 15.6, F, { gate: -1 }], ['turn0', 41.6, F, { gate: 1, flip: true }]],
  lamps: [[8, 3, 1], [20, 3, 1], [38, 3, 1], [52, 3, 1, 'r']],
  *enter(s) {
    s.player.hide = true; s.bars = 0; s.focus = { x: 30 * T, foot: F * T }; s.snap(); s.fade = 1; s.fadeTo = 0; s.noise = 1; sfx('static'); const q = [];
    const j = s.addActor('janus', 24.6, F, { face: 1, eye: 0 }); for (let i = 0; i < 16; i++) { const r = i % 2, x = 14 + i * 7.3 % 30; q.push(s.addActor('soul', x, F, { face: r ? 1 : -1, walkAnim: 'walk' + i % 5, anim: 'stand' + i % 5, steps: i * 3, front: i % 3 === 0 })); q[i].walk((r ? 44 : 15) * T, 34 + i % 4 * 5); }
    yield .4; s.noise = 0; yield 2; sfx('alarm'); s.alarm = 1; s.shake(3); for (const a of q) a.to = null; yield 1.1; sfx('alarm'); sfx('crowd');
    for (const [i, a] of q.entries()) a.walk((i % 3 ? 43.4 - i * .55 : 15.6 + i * .5) * T, 120 + i * 3); yield 1.1; yield* s.say(j, '비상문 열겠습니다! 물러서십시오!', .8); yield j.walk((LEVER + 1.6) * T, 120); j.pose('count', 0); yield .3; s.prop('lever').n = 'lever1'; sfx('lever'); s.shake(3); yield .3;
    sfx('doors'); for (const d of ['dl', 'dr']) s.prop(d).n = 'exitOpen'; for (const g of s.props) if (g.gate) g.n = 'turn1'; yield .5; yield* s.say(j, '열렸습니다! 양쪽 다 열렸습니다!', .7); s.focus = { x: 38 * T, foot: F * T };
    for (const [i, a] of q.entries()) a.walk((58.4 - i * .56) * T, 150 + i * 4); sfx('crowd'); yield 1.6; j.pose('idle'); const w = j.walk(44 * T, 150); yield .8; sfx('crowd'); yield* s.say(j, '한쪽으로 몰리면 안 됩니다! 반대쪽으로…!', .8); yield w; yield () => q.every(a => a.to === null); s.shake(7); sfx('crowd'); sfx('heavy'); yield .5;
    s.light('r', 0); s.dark = 1; s.alarm = 0; sfx('lamp'); yield 1.8; j.pose('kneel', 0); yield .1; j.pose('kneel', 1); yield .25; j.pose('kneel', 2); yield 1.5;                  // 소리가 끊긴다
    s.focus = j; yield* s.say(j, '하나… 둘….', 1.1); yield* s.say(j, '…내가, 열었다.', 1.7); s.noise = 1; sfx('static'); yield .9; s.fadeTo = 1; yield .5; s.exit ??= { ...s.keep, room: 'stairs', flags: { ...s.flags, tape: 1 } }; yield 9;
  },
  /** 감시 화면: 초록 물, 주사선, 잡음, 시각 */
  over(ctx, s, W, H) {
    if (s.dark) { const x = Math.round((47.5 * T - s.cam.x) * 1.5); for (let i = 0; i < 6; i++) { ctx.globalAlpha = .2; ctx.fillStyle = '#020405'; ctx.fillRect(x + i * 16, 0, W, H); } ctx.globalAlpha = 1; }
    ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = s.alarm && Math.floor(s.t * 2.6) % 2 ? '#c8a48c' : '#8fc8a8'; ctx.fillRect(0, 0, W, H); ctx.globalCompositeOperation = 'source-over'; ctx.fillStyle = 'rgba(2,8,6,.26)'; for (let y = 0; y < H; y += 3) ctx.fillRect(0, y, W, 1);
    const b = Math.round(s.t * 70 % (H + 60)) - 60; ctx.fillStyle = 'rgba(160,240,200,.05)'; ctx.fillRect(0, b, W, 60); const n = s.noise ? 260 : 18; for (let i = 0; i < n; i++) { ctx.fillStyle = i % 3 ? 'rgba(190,240,214,.5)' : 'rgba(2,8,6,.7)'; ctx.fillRect(Math.random() * W | 0, Math.random() * H | 0, s.noise ? 6 + Math.random() * 60 | 0 : 3, 1); }
    ctx.fillStyle = '#04070c'; for (const [x, y, w, h] of [[0, 0, W, 8], [0, H - 8, W, 8], [0, 0, 8, H], [W - 8, 0, 8, H]]) ctx.fillRect(x, y, w, h); const o = { font: 'Galmuri11B', color: '#b8f5d4', outline: '#04100b' }, t = 10 + s.t; text(ctx, 'CAM 03  중앙 개찰구', 20, 16, o); text(ctx, `23:52:${String(Math.floor(t % 60)).padStart(2, '0')}`, W - 20, H - 34, { ...o, align: 'right' }); if (Math.floor(s.t * 2) % 2) { ctx.fillStyle = '#e2472b'; ctx.fillRect(20, H - 30, 8, 8); } text(ctx, '기록', 34, H - 34, o);
  },
};
