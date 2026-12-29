// ⑤ 무대 뒤. 천장에서 내려온 철봉에 까마귀들이 앉아 있고, 밤 숲을 그린 배경막 앞 나무에 유난히 큰 까마귀 소품이 하나 있다. 소품이 아니다
import { F, H, Plan, T, aside, steps } from './common.js';
import { Lykeios, plume } from '../../game/lykeios.js';
import { cord, drawCord, drawFence } from '../../game/thread.js';
import { drawProp } from '../../core/assets.js';
import { ambience, sfx } from '../../core/audio.js';

const W = 72, C = 44, FY = F * T, ARENA = { x0: 30 * T, x1: 58 * T, y: FY }, PERCH = [C * T, FY - 128 / 1.5], EX = 66, ZONE = '우두머리', NAME = '뤼키오스', CLOUD = [32, 51];
const p = new Plan(W, H).box(0, 0, W - 1, H - 1, '#').box(1, 5, 26, F - 1, ':').box(27, 10, 28, F - 1, ':').box(29, 3, 58, F - 1, ':').box(59, 10, 60, F - 1, ':').box(61, 6, W - 2, F - 1, ':'); for (const x of CLOUD) p.box(x, F - 4, x + 4, F - 4, '=');
const sign = Math.sign, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lamp = (x, row) => ['dkLamp', x, row, { glow: [14.7, 35, 62, '#ffc98a', .6] }], BAR = 7.75, BAR2 = 5.75;
/** 두 막 사이로 난 틈. 싸우는 동안에는 막이 닫히고, 그 앞을 현이 지킨다 */
const CUR = [[ARENA.x0 - 74, 'thCurL', -1], [ARENA.x1 - 6, 'thCurR', 1]];

/** 앉아 있던 까마귀가 (x, y) 쪽으로 날아가 막 뒤로 사라진다 */
function* off(s, c, x, y, wait) { yield wait; const x0 = c.x, y0 = c.y, d = Math.hypot(x - x0, y - y0) / 230; c.busy = 1; c.face = sign(x - x0); sfx('flap', .8); c.pose('fly', -1, 15); let t = 0, was = s.t; while (t < 1) { t = Math.min(1, t + (s.t - was) / d); was = s.t; c.x = x0 + (x - x0) * t; c.y = y0 + (y - y0) * t * t - Math.sin(t * Math.PI) * 14; yield .008; } c.gone = true; }
const scatter = (s, list, go) => { for (const [i, c] of list.entries()) if (!c.busy) { c.busy = 1; aside(s, off(s, c, ...go(c), i * .09)); } };

/** 배경막의 달 앞에 앉은 까마귀가 눈을 뜬다 */
function* meet(s) {
  const h = s.player, k = s.big; h.vx = 0; s.focus = { x: (C - 6.4) * T, foot: FY }; h.auto = { x: (C - 8) * T, v: 80 }; yield () => !h.auto; h.face = 1; yield .7; for (const c of s.flock) if (!c.busy) { c.face = sign(C * T - c.x) || 1; c.pose('look', -1, 1); } yield 1;          // 철봉의 까마귀들이 모두 한곳을 본다
  k.pose('still', 1); s.lit = 1; sfx('lock', .8, .7); yield 1.1; h.pose = ['land', 0]; yield .12; h.pose = null; k.pose('perch', 4); yield .5; k.pose('caw', 0); yield .34; k.pose('caw', 1); sfx('croak'); s.shake(5); plume(s, k.x, k.y - 40, 18, 50); scatter(s, s.flock, c => [c.x < C * T ? ARENA.x0 - 60 : ARENA.x1 + 60, FY - 120]); yield .3; k.pose('caw', 2); s.close = 1; sfx('cloth'); yield .55; sfx('pluck');
  k.pose('spread', 0); yield .09; k.pose('spread', 1); sfx('wings'); yield .09; k.pose('spread', -1, 11); k.anim = 'spread'; s.beat = 1; s.shake(4); plume(s, k.x, k.y - 50, 34, 120); s.title = { t: 0, zone: ZONE, name: NAME }; yield 2.1; begin(s);
}
function begin(s) { const b = s.boss = new Lykeios(ARENA, PERCH); if (s.big) s.big.gone = true; s.big = null; s.lit = s.beat = 0; s.flags.lmet = 1; s.close = 1; s.bounds = [ARENA.x0, ARENA.x1]; b.face = sign(s.player.cx - b.px) || -1; b.set('hover'); b.vy = -90; b.cd = 1.2; s.focus = null; s.saved = true; }

/** 월계관이 부서지고 현이 끊긴다. 제 발로 일어선 까마귀는 자기 날개로 떠난다 */
function* down(s) {
  const h = s.player, b = s.boss; s.msg = s.aside = null; h.vx = 0; s.flags.lover = 1; b.cut = 1; const c = b.at('crown'); b.pose_ = ['hurt', 0]; sfx('snap'); sfx('slack', 1, .8); s.snapped = { x: c[0], y: c[1], t: s.t, top: [b.rail, b.top - 60] }; for (let i = 0; i < 26; i++) s.fx.p.push({ x: c[0] + (Math.random() - .5) * 20, y: c[1] + (Math.random() - .5) * 8, vx: (Math.random() - .5) * 170, vy: -60 - Math.random() * 130, g: 330, l: 1 + Math.random() * .9, c: ['#ffd66b', '#d9992b', '#fffbe0', '#8a5a1c'][i % 4], z: 2 + i % 2, solid: 1 }); plume(s, b.px, b.cy, 50, 110);
  b.px = clamp(b.px, ARENA.x0 + 96, ARENA.x1 - 96); s.focus = { x: b.px, foot: FY }; yield .12; let v = -60, was = s.t; b.pose_ = ['fall', 0]; while (b.fy < FY) { const dt = s.t - was; was = s.t; v += 760 * dt; b.fy = Math.min(FY, b.fy + v * dt); b.pose_ = ['fall', Math.floor(s.t * 12) % 2]; yield .008; } b.fy = FY; b.pose_ = ['down', 0]; sfx('thump'); s.shake(6); for (let i = -4; i <= 4; i++) s.fx.dust(b.px + i * 13, FY); yield .1; b.pose_ = ['down', 1];
  const a = s.addActor('lykeios', b.px / T, F, { fixed: true }); a.face = b.face; a.pose('down', 1); s.boss = null; s.big = a; yield 1.5; if (h.ground && Math.abs(h.cx - a.x) < 74) { h.auto = { x: clamp(a.x - (sign(a.x - h.cx) || 1) * 100, ARENA.x0 + 16, ARENA.x1 - 16), v: 80 }; yield () => !h.auto; } h.face = sign(a.x - h.cx) || 1; for (let i = 0; i < 2; i++) { a.pose('down', 2); yield .5; a.pose('down', 1); yield .6; } a.pose('down', 3); yield 1.3;
  a.pose('down', 4); sfx('flap', .5, .7); yield .8; a.face = sign(h.cx - a.x) || 1; a.pose('calm', 0); a.pose('calm', -1, 4); yield 1.3; h.auto = { x: clamp(a.x - (sign(a.x - h.cx) || 1) * 70, ARENA.x0 + 16, ARENA.x1 - 16), v: 60 }; yield () => !h.auto; h.face = sign(a.x - h.cx) || 1; yield .5; yield* s.say(h, '…너도 줄에 묶여 있었구나.', 1.8); yield .7;
  a.pose('rise', 0); yield .14; a.pose('rise', 1); sfx('wings'); plume(s, a.x, FY - 40, 16, 90, ['#e6e2f2', '#b4aed0', '#322e50']); yield .26; const d = -a.face, x0 = a.x; a.face = d; a.pose('free', -1, 16); s.white = { x: a.x + d * 10, y: FY - 96, t: 0, on: 0 }; let t = 0, q = 0; was = s.t; while (t < 1) { const dt = s.t - was; was = s.t; t = Math.min(1, t + dt / 1.7); a.x = x0 + d * 130 * t; a.y = FY - 20 * Math.min(1, t * 6) - 300 * t * t; if ((q -= dt) < 0) { q = .36; sfx('flap', .9 - t * .6, .7); } yield .008; } a.gone = true; s.big = null;
  yield () => s.white.on; yield .8; s.close = 0; sfx('cloth'); s.bounds = null; s.focus = null; s.saved = true;                    // 흰 깃 하나가 남는다
}
/** 방음문을 열면 추격 내내 들리던 소리가 사라진다 */
function* open(s) {
  const h = s.player, d = s.prop('stage'); h.auto = { x: (EX - 1.4) * T, v: 90 }; yield () => !h.auto; h.face = 1; s.focus = { x: EX * T, foot: FY }; h.pose = ['use', 0]; yield .35; h.pose = ['use', 1]; sfx('heavydoor'); yield .75; ambience('none'); d.n = 'dkStage1'; d.glow = [42, 70, 96, '#f0b468', 1]; h.pose = null; yield 2; h.auto = { x: EX * T, v: 90 }; yield () => !h.auto; yield .25; h.hide = true; s.leave('theater'); yield 9;
}

export const loft = {
  id: 'loft', theme: 'dawn', skin: 'dock', amb: 'dock', floor: F, rows: p.rows, start: [3.6, F], air: { sky: 1, layers: [] }, aura: '#4a3a66', pool: '#7a5a5e', bare: CLOUD.map(x => [x, x + 5, F - 4]),
  props: [['lfDoor2', 1, F], lamp(8.2, 7.7), ['lfWeight', 8.6, F], ['dkCase', 14, F], ['dkRack', 18.6, F], ['lfQuill', 15.4, F + .06, { id: 'quill' }], lamp(21.4, 7.7), ['dkShelf', 61.4, F], ['dkStage0', EX - 64 / 24, F, { id: 'stage' }], lamp(61.2, 8.7), lamp(69, 8.7)],
  signs: [['lfPipe', 11, 5], ['lfPipe1', 30.2, 3], ['lfPipe1', 50.8, 3], ['lfScene', C - 316 / 24, 3], ['lfTree', C - 112 / 24, F - 232 / 24], ['lfCloud0', CLOUD[0] - 8 / 24, 3], ['lfCloud1', CLOUD[1] - 8 / 24, 3]],
  uses: [{ x: EX, y: F, r: 2, h: 8.6, label: '방음문을 연다', act: s => s.run(open(s)) }], mark: s => s.flags.lover ? [EX, 8.4] : null,
  setup(s) {
    const f = s.flags, sit = (x, row, i) => { const c = s.addActor('crow', x, row, { fixed: true }); c.face = -1; c.pose('perch', -1, 1.1); c.t = i * 1.7; return c; }; s.close = 0; s.shutK = 0; s.lit = 0;
    s.watch = f.lmet || f.lover ? [] : [12.4, 14.3, 16.9, 18.2, 21].map((x, i) => sit(x, BAR, i)); s.flock = f.lmet || f.lover ? [] : [31.6, 33.5, 35.8, 52, 54.6, 56.2].map((x, i) => sit(x, BAR2, i));
    if (!f.lmet && !f.lover) { const k = s.big = s.addActor('lykeios', PERCH[0] / T, PERCH[1] / T, { fixed: true }); k.face = -1; k.pose('still', 0); } else if (f.lover) { s.white = { x: C * T, y: FY, t: 9, on: 1 }; s.player.place(56 * T, FY); } else { s.player.place(36 * T, FY); s.close = s.shutK = 1; }
    s.actors.push({ front: true, sheet: '', update() {}, draw: (ctx, cam) => { for (const [x, n, d] of CUR) { drawProp(ctx, n, Math.round((x + d * 30 * (1 - s.shutK)) * 1.5) / 1.5 - cam.x, FY - 270 / 1.5 - cam.y); drawFence(ctx, cam, d < 0 ? ARENA.x0 - 8 : ARENA.x1 + 8, FY - 176, FY, Math.max(0, s.shutK * 1.6 - .6), s.t); } } });
  },
  *enter(s) { s.fadeTo = 0; if (s.flags.lmet && !s.flags.lover) { yield .5; s.title = { t: 0, zone: ZONE, name: NAME }; begin(s); return; } yield .3; },
  tick(s, dt) {
    const h = s.player, x = h.cx / T, f = s.flags, k = s.big, w = s.white; steps(s, dt); s.shutK += clamp(s.close - s.shutK, -dt * 1.6, dt * 3.4); if (s.beat && k) k.frame = 2 + Math.floor(s.t * 11) % 2;
    for (const c of [...s.watch, ...s.flock]) if (!c.busy && !s.cutscene) { const near = Math.abs(h.cx - c.x) < 210, a = near ? 'look' : 'perch', d = sign(h.cx - c.x); if (near && Math.abs(h.cx - c.x) > 12) c.face = d; if (c.anim !== a) c.pose(a, -1, near ? 1.4 : 1.1); }                    // 지나가는 동안 고개가 따라온다
    if (w && !w.on) { w.t += dt; w.y += (22 + 14 * Math.sin(w.t * 2.6) ** 2) * dt; w.x += Math.cos(w.t * 2.6) * 34 * dt; if (w.y >= FY) { w.y = FY; w.on = 1; } }
    if (s.cutscene || h.dead) return; if (x > 13.6 && !f.lmet && !f.lover) s.once('quill', () => s.mutter('까마귀 깃털인데… 팔뚝만 하네.', 2)); if (x > 19.6 && !s.gone) { s.gone = 1; scatter(s, s.watch, () => [27.4 * T, 13 * T]); sfx('caw', .7); } if (!f.lmet && !f.lover && x > 33) s.run(meet(s));
  },
  mid(ctx, cam, s) {
    const k = s.big, q = s.snapped; if (k && !s.flags.lover) drawCord(ctx, cam, cord([k.x, FY - 274], [k.x - 6, k.y - (k.anim === 'spread' ? 92 : 78)], 0, .4, s.t * 5), s.lit ? .5 : 0, .9);                    // 월계관에서 천장까지 현이 이어져 있다
    if (q) { const t = (s.t - q.t) / .7; if (t < 1) { const e = t * t; drawCord(ctx, cam, cord(q.top, [q.x + Math.sin(t * 9) * 26 * (1 - t), q.y + (q.top[1] - q.y) * e], 0, 9 * (1 - t), s.t * 60), .5, 1); } }
    if (s.white) { const w = s.white; drawProp(ctx, 'lfWhite', w.x - 18 - cam.x, w.y - 9.4 - cam.y + (w.on ? .8 : 0)); }
  },
  down,
};
