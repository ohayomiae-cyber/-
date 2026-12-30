// ③ 선별동. 큰 나무 체 세 장이 황동 축 하나에 매달려 있다. 두 번째 가동 신호가 오면 체 안에 벗어 둔 공구통이 먼저 튀어 오른다
import { F, Plan, T, clamp, ease, steps } from './common.js';
import { HANG, Sifter } from '../../game/sifter.js';
import { drawProp, glow } from '../../core/assets.js';
import { chaff } from '../../game/harvest.js';
import { sfx } from '../../core/audio.js';

const W = 66, H = 19, FY = F * T, ARENA = { x0: 26 * T, x1: 62 * T, y: FY }, C = 44 * T, IX = ARENA.x1 - 54, HX = 36, HOLE = (HX + 2) * T;          // HX: 벨트가 지나는 바닥 뚜껑의 첫 칸
const p = new Plan(W, H).box(0, 0, W - 1, H - 1, '#').box(1, 7, 23, F - 1, ':').box(24, F - 7, 25, F - 1, ':').box(26, 5, 61, F - 1, ':').box(HX, F, HX + 3, F, 'D').box(HX, F + 1, HX + 3, H - 1, '.');
const machine = s => new Sifter(ARENA, C, IX, [ARENA.x0 + 36, ARENA.x0 + 136, IX]);

/** 체 안에 남아 있던 물건들. (x, y): 아랫변의 가운데 */
function load(s) { const y = FY + HANG[2]; s.junk = [{ n: 'sfTools', w: 31, h: 15.3, x: C - 66, y, v: 0, vx: 0 }, { n: 'sfGloves', w: 25, h: 9.3, x: C + 42, y, v: 0, vx: 0 }]; }
function toss(s, dt) { for (const q of s.junk) if (q.air) { q.v += 900 * dt; q.y += q.v * dt; q.x += q.vx * dt; if (q.v > 0 && q.y >= (q.out ? FY : FY + HANG[2])) { q.y = q.out ? FY : FY + HANG[2]; if (q.v > 150) { sfx(q.n === 'sfTools' ? 'clang' : 'cloth', .6); s.fx.dust(q.x, q.y); q.v *= -.34; } else { q.air = 0; q.v = q.vx = 0; } } } }

/** 두 번째 가동 신호. 공구통 → 바닥 → 축 */
function* wake(s) {
  const h = s.player, b = s.mill, [box, gl] = s.junk; h.vx = 0; s.focus = { x: C - 60, foot: FY }; h.auto = { x: C - 168, v: 84 }; yield () => !h.auto; h.face = 1; yield 1.1; yield* s.say(h, '…쓰던 걸 그대로 두고 갔네.', 1.2); yield .5;
  sfx('toll', .8); s.lamp = 1; yield 1.3; sfx('horn', .45); yield .9; Object.assign(box, { air: 1, v: -210, vx: 0 }); b.trays[2].y -= 7; b.jolt = 3; sfx('clang', .8); sfx('sieve', .6); s.shake(1.5); yield .9; h.pose = ['idle', 0]; yield .35;
  Object.assign(box, { air: 1, out: 1, v: -260, vx: -104 }); Object.assign(gl, { air: 1, out: 1, v: -230, vx: 40 }); b.trays.forEach((r, i) => { r.y -= 8 + i * 3; }); b.jolt = 4; sfx('sieve'); s.shake(4); yield .62; sfx('quake'); s.shake(7); for (let x = C - 190; x < C + 200; x += 26) { chaff(s, x, FY - 2, 2, 0, 60); s.fx.dust(x, FY); } h.pose = ['land', 0]; yield .2; h.pose = null;                    // 그다음에는 서 있던 바닥이 흔들린다
  b.st = 'idle'; b.stT = 0; b.cd = 9; s.title = { t: 0, zone: '재배단지 선별동', name: '제1선별기' }; sfx('steam', .7); yield 3.2; begin(s);
}
function begin(s) { const b = s.boss = s.mill; s.shut('L', s.t < 1); s.flags.smet = 1; s.lamp = 1; b.set('idle'); b.cd = 1; s.bounds = [ARENA.x0, ARENA.x1]; s.focus = null; s.saved = true; if (s.t < 1) b.run = 1; }

/** 축이 멎고 체가 차례로 내려앉는다. 구동 벨트가 풀려 바닥 아래의 철길까지 늘어진다 */
function* down(s) {
  const h = s.player, b = s.mill; s.msg = s.aside = null; h.vx = 0; s.flags.sifted = 1; for (const f of s.foes) if (f.alive) { f.hp = 0; f.alive = false; s.fx.shards(f.cx, f.cy, 14, 0); } b.gust = 0; b.wide = b.wideTo = 2; s.focus = { x: C - 30, foot: FY }; sfx('creak'); for (let i = 0; i < 26; i++) b.puff(s, C + (i % 2 ? 1 : -1) * 50, FY - 90 * Math.random(), i % 2 ? 1 : -1); yield .9; b.low = true;
  const y0 = b.trays.map(r => r.y); for (const i of [2, 1, 0]) { const r = b.trays[i], to = [-150, -125, -100][i]; let v = 0, was = s.t; while (r.y < to) { const dt = s.t - was; was = s.t; v += 900 * dt; r.y = Math.min(to, r.y + v * dt); yield .008; } sfx('sieve', .8); s.shake(3); chaff(s, C, FY + r.y, 10, 0, 110); yield .12; }
  s.boss = null; yield .7; sfx('steam', .6); s.lamp = 0; yield .9; const at = s.t; s.focus = { x: HOLE + 40, foot: FY }; sfx('snap'); b.belts = 0; s.belt = { t: s.t, k: 0 }; yield () => s.belt.k > .42; s.gap = 1; sfx('heavydoor', .7); sfx('clang'); s.shake(4); open(s); yield 1.1; sfx('clang', .25); yield .9; sfx('train', .8); s.rail = s.t; yield 1.3; h.face = Math.sign(HOLE - h.cx) || 1; yield .7; s.bounds = null; s.open('L'); s.focus = null; s.saved = true;
}
function open(s) { s.gap = 1; for (let x = HX; x < HX + 4; x++) s.map.set(x, F, '='); }
/** 벨트를 붙잡고 바닥 아래로 내려간다 */
function* ride(s) {
  const h = s.player, x = HOLE; h.auto = { x: x - 42, v: 90 }; yield () => !h.auto; h.face = 1; s.focus = { x: x + 40, foot: FY }; h.pose = ['use', 1]; yield .25; const y0 = h.foot, t0 = s.t; s.hang = { x, y: FY - 96 }; sfx('snake'); h.pose = ['jump', 0]; while (s.t - t0 < .42) { const k = (s.t - t0) / .42; h.x = x - 42 + 42 * k - h.w / 2; h.y = y0 - h.h - 34 * Math.sin(k * 1.9); h.vy = 0; yield .008; }
  sfx('clamp'); h.pose = ['swing', 1]; let v = 30, was = s.t; s.on = 1; s.fadeTo = 0; let y = h.y; while (y < FY + 60) { const dt = s.t - was; was = s.t; v = Math.min(230, v + 260 * dt); y += v * dt; h.x = x - 7 - h.w / 2; h.y = y; h.vy = 0; s.hang.y = y - 22; if (y > FY - 30) s.fadeTo = 1; if (Math.random() < .3) s.fx.sparks(x, s.hang.y, '#ffd9a0', 1, 70); yield .008; } h.hide = true; yield .4; s.leave('train'); yield 9;
}

export const sift = {
  id: 'sift', parts: [['motor', 45, F, { when: s => s.flags.sifted, drop: 150 }]], tune: 'sifter', theme: 'dawn', skin: 'sift', amb: 'mill', floor: F, rows: p.rows, start: [2.6, F], air: { sky: 4, layers: ['mill'], colossus: false }, aura: '#6a4c34', pool: '#a87848',
  props: [['sfBin', 5, F], ['sfBin', 8.4, F, { flip: true }], ['frSack3', 12.2, F], ['sfBin', 17.6, F], ['frSack1', 27.2, F]],
  lamps: [[6, 7.2], [15, 7.2], [21.6, 7.2]], shutters: [['L', 24, F - 7, F - 1, true]], cps: [[21.4, F]],
  foes: [['o', 9, F, -1], ['h', 13, F, -1], ['o', 16, F, -1], ['f', 18.6, F, -1]],
  uses: [{ x: HX + 2, y: F, r: 3.4, h: 9.4, label: '벨트를 타고 내려간다', when: s => s.flags.sifted && s.gap, act: s => s.run(ride(s)) }],
  mark: s => s.flags.sifted && s.gap ? [HX + 2, 7.4] : null,
  setup(s) {
    s.mill = machine(s); s.lamp = 0; load(s); const f = s.flags; if (f.smet || f.sifted) { s.junk.forEach((q, i) => { q.y = FY; q.x += i ? 34 : -100; }); }
    if (f.sifted) { const b = s.mill; b.alive = false; b.st = 'cut'; b.low = true; b.belts = 0; b.wide = b.wideTo = 2; b.trays.forEach((r, i) => { r.y = [-150, -125, -100][i]; }); s.belt = { t: -9, k: 1 }; open(s); s.player.place(32 * T, FY); } else if (f.smet) s.player.place(30.5 * T, FY);
  },
  *enter(s) { s.fadeTo = 0; if (s.flags.smet && !s.flags.sifted) { yield .3; begin(s); return; } yield .2; },
  tick(s, dt) {
    steps(s, dt); const b = s.mill, h = s.player; if (!s.boss) b.tickOver(dt, s); toss(s, dt); if (s.belt) s.belt.k = Math.min(1, (s.t - s.belt.t) / 1.5);
    if (s.cutscene || h.dead) return; if (!s.flags.smet && !s.flags.sifted && h.cx > 28.4 * T) s.run(wake(s)); if (s.gap && h.foot > FY + 6) { h.place(HOLE - 60, FY); }
  },
  under(ctx, cam, s) {
    s.mill.paint(ctx, cam); const x = HX * T - cam.x, y = FY - cam.y;
    if (s.gap) { ctx.fillStyle = '#0a0810'; ctx.fillRect(x, y, 64, 40); const q = s.t - (s.rail ?? -99), lit = q < 5 ? Math.sin(Math.min(1, q / 5) * Math.PI) : .3; ctx.globalCompositeOperation = 'lighter'; glow(ctx, x + 32, y + 40, 60, '#d9992b', lit * (.75 + .25 * Math.sin(s.t * 23))); ctx.globalCompositeOperation = 'source-over'; drawProp(ctx, 'sfHatch1', x, y); } else drawProp(ctx, 'sfHatch0', x, y);
    if (s.belt) hangBelt(ctx, cam, s);
  },
  mid(ctx, cam, s) { for (const q of s.junk) drawProp(ctx, q.n, q.x - q.w / 2 - cam.x, q.y - q.h - cam.y); },
  fore(ctx, cam, s) {
    if (s.lamp) { ctx.globalCompositeOperation = 'lighter'; const k = .5 + .5 * Math.sin(s.t * 7); glow(ctx, C - 48 - cam.x, FY - 182 - cam.y, 34, '#e0463a', .4 + k * .5); glow(ctx, C + 48 - cam.x, FY - 182 - cam.y, 34, '#e0463a', .9 - k * .5); ctx.globalCompositeOperation = 'source-over'; } if (!s.boss) s.mill.draw(ctx, cam);
    if (s.hang) { const h = s.player, a = s.on ? { x: h.cx + 6, y: h.y - 14 } : h.hand(), b = s.hang; h.snake.body(ctx, cam, a, b, t => Math.sin(t * 6.28) * 3, 1); if (s.on) h.snake.body(ctx, cam, { x: b.x - 11, y: b.y + 5 }, { x: b.x + 11, y: b.y }, () => 0, 0); }
  },
  last(ctx, cam, s) { s.mill.front(ctx, cam); },
  down,
};
/** 천장에서 풀려 내려온 벨트. 끝이 바닥 뚜껑을 밀어 열고 아래로 늘어진다 */
function hangBelt(ctx, cam, s) {
  const k = s.belt.k, e = ease(clamp(k / .42)), n = 30, x0 = C - 44, y0 = FY - 196, x1 = HOLE, L = k < .42 ? 60 + e * 130 : 190 + ease((k - .42) / .58) * 90, sway = Math.sin(s.t * 1.6) * 2 + (1 - k) * Math.sin(s.t * 9) * 12;
  for (let i = 0; i * 9.33 < L; i++) { const d = i * 9.33, u = clamp(d / 60), x = x0 + (x1 - x0) * ease(u) * (.3 + .7 * e) + sway * Math.min(1, d / 200), y = y0 + d * (u < 1 ? .55 : 1) - (u < 1 ? 0 : 27); if (y > FY + 60) break; drawProp(ctx, 'sfBelt', x - 8 - cam.x, y - cam.y); }
}
