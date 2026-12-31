// ① 아침이 된 같은 상가. 약국 셔터에 꽂힌 첫 화살을 뽑아 주러 왔다. 데메테르 청과의 화물 승강기가 오늘 두 번째로 올라온다
import { F, T, aside, clamp, crew, folk, road, steps, stand } from './common.js';
import { LEFT, firstShaft } from '../stage3/shops.js';
import { Shaft } from '../../game/shaft.js';
import { drawProp, glow } from '../../core/assets.js';
import { U } from '../../core/view.js';
import { ambience, sfx } from '../../core/audio.js';

const W = 80, FY = F * T, HANG = 25.4 * T, HIGH = FY - 58, LEAN = 28.5 * T, LX = 61.6, LMID = LX + 70 / 24, p = road(W).box(29, F - 5, 36, F - 5, '=').box(39, F - 5, 46, F - 5, '='), far = (n, x, o) => [n, x, F, { far: true, ...o }];
const SLAT = { x: 19 * T + 14 / U, y: FY - 98 / U, w: 142 / U, h: 98 / U };
const who = (s, sheet, k) => s.folk.find(a => a.sheet === sheet && a.folk === k), arrow = (x, y, deg, f) => Shaft.at(x, y, deg, f, { bare: true });

/** 케우스가 화살을 물었다. 두 번 당겨서 뽑고, 약국과 꽃집 사이의 벽에 기대 놓는다 */
function* pull(s) {
  const h = s.player, q = s.shaft; s.flags.pulled = 1; h.vx = 0; h.face = Math.sign(HANG - h.cx) || 1; s.focus = { x: (h.cx + HANG) / 2 + 20, foot: FY }; s.tug = { t: 0 };
  for (let i = 0; i < 2; i++) { h.pose = ['throw', 1]; s.tug.k = 1; sfx('clink', .8, .8 + i * .12); sfx('creak', .5); q.stT = 0; s.shake(1); yield .26; h.pose = ['throw', 0]; s.tug.k = 0; yield .36; }
  h.pose = ['throw', 1]; s.tug = null; q.set('stuck'); q.pull(() => { const p = h.hand(); return [p.x, p.y]; }, s, { speed: 520, done: () => { s.held = 1; } }); q.did = true; q.harmless = true; sfx('clang', .8); s.shake(3); s.fx.dust(HANG, HIGH + 20); s.flags.free = 1; yield () => s.held; h.pose = ['throw', 0]; sfx('clink'); yield .7;
  const v = who(s, 'vendor', 1); aside(s, open(s, v)); h.pose = null; h.auto = { x: LEAN - 17, v: 66 }; yield () => !h.auto; h.face = 1; h.pose = ['use', 0]; yield .25; h.pose = ['use', 1]; s.held = 0; s.flags.leant = 1; sfx('knock', .8); yield .6; h.pose = null; yield .5; s.focus = null; yield () => s.flags.swept; yield .5;
  sfx('liftbell'); yield .5; h.face = 1; const l = s.prop('lift'); s.focus = { x: LMID * T - 40, foot: FY }; yield 1.2; l.n = 'frLift1'; l.glow = [70, 60, 74, '#ffd98a', .8]; sfx('doors', .8); yield .5; const c = s.worker; c.alphaTo = 1; yield .35; c.walk((LX - .9) * T, 62); yield () => c.to === null; c.pose('pant0', -1, 3); const m = who(s, 'vendor', 2); m.face = 1; yield .9; s.focus = null; s.flags.bell = 1; s.saved = true;
}
/** 약사가 셔터를 밀어 올리고, 가게 앞을 쓸기 시작한다 */
function* open(s, v) { v.walk(20.2 * T, 62); yield () => v.to === null; v.face = 1; v.pose('raise1', 0); yield .22; v.pose('raise1', 1); sfx('shutter', .7); const t0 = s.t; while (s.roll < 1) { s.roll = clamp((s.t - t0) / 1.1); if (s.roll > .3 && v.frame < 2) v.pose('raise1', 2); if (s.roll > .75 && v.frame < 3) v.pose('raise1', 3); yield .008; } sfx('latch', .6); s.flags.up = 1; yield .5; s.flags.swept = 1; stand1(v); yield .4; v.walk(23.4 * T, 58); yield () => v.to === null; v.face = -1; v.pose('sweep1', -1, 5); }
const stand1 = v => v.pose('stand1', -1, 3);
/** 청과 상인과 승강기로 올라온 작업자 */
function* again(s) {
  const h = s.player, m = who(s, 'vendor', 2), c = s.worker; s.flags.heard = 1; h.vx = 0; h.auto = { x: 54.2 * T, v: 80 }; s.focus = { x: 58 * T, foot: FY }; m.face = 1; yield () => !h.auto; h.face = 1; yield .3; yield* s.say(m, '오늘 건 아까 받았는데?', 1.4); c.face = -1; c.pose('talk0', -1, 7); yield* s.say(c, '차가 또 나갔어요. 우리 애들 아직 선로에 있는데.', 1.8); yield* s.say(c, '밭 주인 데메테르 님은 불러도 안 세워 주시고요.', 1.8); stand(c); yield .3;
  h.auto = { x: 58.4 * T, v: 96 }; yield () => !h.auto; m.face = 1; yield* s.say(h, '몇 번 선로예요?', 1.3); c.face = 1; yield .5; c.face = -1; s.focus = null; s.flags.go = 1; s.saved = true;
}
function* ride(s) {
  const h = s.player, l = s.prop('lift'), c = s.worker; h.auto = { x: LMID * T, v: 96 }; yield () => !h.auto; h.face = 1; s.flags.aboard = 1; s.inside = 1; c.face = 1; s.focus = { x: LMID * T, foot: FY }; yield .5; sfx('heavydoor', .6); yield .4; sfx('lift'); s.down = .001; yield 1.3; l.n = 'frLift0'; l.glow = null; yield .5; s.fadeTo = 1; yield .8; s.leave('field1'); yield 9;
}
export const morning = {
  id: 'morning', theme: 'dawn', skin: 'street', amb: 'dawn', floor: F, rows: p.rows, start: [11, F], air: { sky: 3, layers: ['far', 'mid', 'row'] }, aura: '#6a4a4a', pool: '#a87a5a', bare: [[29, 38, F - 5], [39, 48, F - 5]], next: 'field1',
  props: [...LEFT.map(([n, x, y, o]) => [n, x, y, { ...o, glow: undefined }]), ['planter1', 32, F], ['abFlow', 36.6, F], ['bins', 48, F], far('sFruit', 52), ['stall', 53.4, F], ['boxes0', 58.4, F], far('frLift0', LX, { id: 'lift' }), far('sBarber', 68.4)],
  hints: [{ x: 25.4, y: 9, label: '화살에 케우스를 건다', kb: '{hook}', pad: 'RB', touch: '케우스', far: 2.4, when: s => !s.flags.pulled }],
  uses: [{ x: LMID, y: F, r: 3, h: 8.8, label: '화물 승강기에 올라탄다', when: s => s.flags.go && !s.flags.aboard, act: s => s.run(ride(s)) }],
  setup(s) {
    const f = s.flags; folk(s, [['vendor', 1, 21.6, 1], ['soul', 0, 31.8, -1], ['vendor', 0, 38.4, -1], ['soul', 4, 42.6, 1], ['soul', 1, 45, -1], ['vendor', 2, 56.6, -1], ['soul', 2, 74, -1]]); s.worker = crew(s, 0, LMID, F, -1, { behind: false, alpha: 0, alphaTo: 0 }); s.worker.stride = 6.67; s.roll = f.up ? 1 : 0;
    if (f.pulled && !f.bell) f.bell = f.leant = f.up = f.free = 1; if (f.bell) { s.roll = 1; f.leant = 1; const l = s.prop('lift'); l.n = 'frLift1'; l.glow = [70, 60, 74, '#ffd98a', .8]; s.worker.alpha = s.worker.alphaTo = 1; s.worker.x = (LX - .9) * T; const v = s.folk[0]; v.x = 23.4 * T; v.face = -1; v.pose('sweep1', -1, 5); s.player.place(30 * T, FY); }
    if (!f.free) { s.shaft = firstShaft({ bare: true }); s.shots.push(s.shaft); s.hooks.push({ kind: 'shaft', x: s.shaft.px - s.shaft.dx * 18, y: s.shaft.py - s.shaft.dy * 18, thru: true, on: () => !f.pulled, onHook: st => { st.run(pull(st)); return ''; } }); }
  },
  *enter(s) { const h = s.player; s.flags.intro ??= 1; s.flags.carded = 1; ambience('dawn'); s.fadeTo = 0; if (s.flags.bell) { yield .3; return; } h.face = 1; s.focus = { x: 23 * T, foot: FY }; s.snap(); h.auto = { x: 16.4 * T, v: 74 }; yield () => !h.auto; yield 1.1; s.focus = null; },
  tick(s, dt) {
    const h = s.player; steps(s, dt); for (const a of s.folk) if (a.x > 28 * T && a.to === null && !s.cutscene) { const d = h.cx - a.x; if (Math.abs(d) < 7 * T && Math.abs(d) > 14) a.face = Math.sign(d); }
    if (s.down) s.down += dt * 30; if (!s.cutscene && s.flags.bell && !s.flags.heard && h.cx > 50 * T) s.run(again(s)); if (s.roll > 0 && s.folk[0].anim === 'sweep1' && Math.random() < dt * 5) s.fx.p.push({ x: s.folk[0].x + s.folk[0].face * 18, y: FY - 2, vx: s.folk[0].face * 24, vy: -14, g: 40, l: .5, c: '#cdb9a6', z: 1 });
  },
  mark: s => { const f = s.flags; return !f.pulled ? [25.4, 10.6] : f.go && !f.aboard ? [LMID, 8.4] : f.bell && !f.heard ? [57, 11] : null; },
  under(ctx, cam, s) {                                                  // 셔터: 약국 그림에서 셔터 부분만 떼어 위로 밀어 올린다
    const k = s.roll; if (!k) return; const x = SLAT.x - cam.x, y = SLAT.y - cam.y; ctx.save(); ctx.beginPath(); ctx.rect(x, y, SLAT.w, SLAT.h); ctx.clip(); drawProp(ctx, 'frPharm', x, y); if (k < 1) drawProp(ctx, 'sPharm', 19 * T - cam.x, FY - 160 / U - cam.y - SLAT.h * k); else { ctx.fillStyle = '#3a3f5a'; ctx.fillRect(x, y, SLAT.w, 4); ctx.fillStyle = '#8a8fae'; ctx.fillRect(x, y + 3, SLAT.w, 1); } ctx.restore();
  },
  mid(ctx, cam, s) { if (s.flags.leant) arrow(LEAN + 4, FY - 1, -76, -1).draw(ctx, cam); },
  last(ctx, cam, s) {
    const h = s.player; if (s.held) { const q = h.hand(); arrow(q.x + 15 * h.face, q.y + 8, -26, h.face).draw(ctx, cam); } if (s.tug) { const q = s.shaft; h.snake.body(ctx, cam, h.hand(), { x: q.px - q.dx * 18, y: q.py - q.dy * 18 }, t => s.tug.k ? Math.sin(s.t * 70) * Math.sin(t * Math.PI) * 1.2 : Math.sin(t * Math.PI) * -5, 1); }
    if (s.inside) { const x = LX * T - cam.x, y = FY - cam.y; ctx.save(); ctx.beginPath(); ctx.rect(x + 16 / U, y - 126 / U, 108 / U, 126 / U); ctx.clip(); ctx.globalAlpha = Math.min(1, (s.down || 0) / 26); ctx.fillStyle = '#0c1216'; ctx.fillRect(x, y - 130 / U, 100, 130 / U); ctx.globalAlpha = 1; ctx.restore(); }
  },
  over(g, s, W, H) { g.globalCompositeOperation = 'soft-light'; g.globalAlpha = .5; g.fillStyle = '#ffc48a'; g.fillRect(0, 0, W, H); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; },
};
