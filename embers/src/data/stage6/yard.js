// ⑤ 폐화물 부두의 끝. 일지를 쓴 야경꾼이 등을 보인 채 서 있다. 보스 〈백안의 야경꾼, 아르고스〉
// 아래 선로, 가운데 작업 발판(분기기 레버), 오른쪽 위 정비 발판으로 이루어진 싸움터. 화차를 피하던 선로를 2페이즈에는 돌려세운다.
import { F, NIGHT, T, clamp, ease, gateposts, lamp, mast, put, road, steps } from './common.js';
import { Argus, YARD } from '../../game/argus.js';
import { Points } from '../../game/points.js';
import { atlas, glow, img } from '../../core/assets.js';
import { U } from '../../core/view.js';
import { ambience, sfx } from '../../core/audio.js';

const W = 54, FY = F * T, X0 = 22 * T, A = { x0: X0, x1: X0 + 464, y: FY }, BANK = 20, COACH = [X0 + 30, X0 + 232], DK = [30, 37, F - 4], HI = F - 6;          // BANK: 뒤편 둑의 높이, COACH: 둑 위에 세워 둔 객차의 왼쪽 끝, DK: 가운데 발판의 칸, HI: 정비 발판의 줄
const p = road(W); p.box(DK[0], DK[2], DK[1], DK[2], '=').box(45, HI, W - 1, HI, '=');
const WINS = COACH.flatMap(x => [0, 1, 2, 3].map(i => [x + (51 + i * 66) / U, FY - BANK - (124 - 42) / U]));
/** 화면에서 보는 자리를 부드럽게 옮긴다 */
function* pan(s, f, x, dur, foot = f.foot) { const a = f.x, b = f.foot, t0 = s.t; while (s.t - t0 < dur) { const k = ease((s.t - t0) / dur); f.x = a + (x - a) * k; f.foot = b + (foot - b) * k; yield .008; } }

/** 등을 돌린 채 등판의 눈으로 알아본다 */
function* meet(s) {
  const h = s.player, b = s.argus; h.vx = 0; const f = s.focus = { x: h.cx, foot: FY }; h.auto = { x: X0 + 14, v: 84 }; yield* pan(s, f, X0 + 96, 1.5); yield () => !h.auto; h.face = 1; yield .5; for (let i = 0; i < 12; i++) { b.back = i / 11; if (i === 2) sfx('peep'); yield .03; } yield .7;
  yield* s.say(b, '등 뒤로 오는 사람은 오랜만이군.', 1.4); yield* s.say(h, '야간 근무 일지 읽었어. 날 붙잡으면 교대를 보내 준다고 했다며.', 1.9); yield .4; b.act = ['turn', 0]; yield .12; b.face = -1; b.act = ['turn', 1]; sfx('cloth', .5); yield .12; b.back = 0; b.act = null; yield .8;
  yield* s.say(b, '지팡이와 함께 떨어진 남자.', 1.3); yield* s.say(b, '……찾았다.', 1.2); yield* s.say(h, '그 말을 믿어? 약속한 게 누군데.', 1.4); yield* s.say(b, '이름은 안 적었다. 이 부두의 밤은 전부 내 차례였다.', 1.8); yield* s.say(b, '교대를 보내 주겠다고 한 건, 그자들이 처음이다.', 1.8); yield* s.say(h, '…그자들, 어디로 갔어?', 1.1); yield* s.say(b, '그건 붙잡힌 다음에 그자들한테 물어라.', 1.5); yield .3; yield* s.say(b, '너를 넘기면, 나는 눈을 감을 수 있다.', 1.8); yield .3; yield* scatter(s, f);
}
/** 외투 안쪽의 눈이 한 줄씩 떨어져 나가 신호등과 화차의 창문에 붙는다 */
function* scatter(s, f) {
  const h = s.player, b = s.argus; s.aside2 = 1; b.act = ['grab', 0]; sfx('cloth'); yield .3; b.act = ['grab', 1]; yield .25; b.act = ['flap', 0]; yield .3; b.act = ['flap', 1]; sfx('swing', .8, .6); ambience('none'); s.shake(2); const go = (q, z) => { b.toss(b.px + b.face * 14, b.fy - 30 - Math.random() * 44, q.x, q.y, z, () => { q.e.want = .5; sfx('peep', .6); }); }; yield* pan(s, f, X0 + 110, .2); aside3(s, f);
  yield .1; b.act = ['flap', 2]; for (const [i, q] of b.win.entries()) { if (i === 4) { b.act = ['flap', 1]; sfx('swing', .6, .7); } if (i === 5) b.act = ['flap', 2]; go(q, .34); yield .09; } yield .12; b.act = ['flap', 1]; sfx('swing', .6, .7); for (const q of b.sig) { go(q, .36); yield .1; } b.act = ['flap', 2]; yield .7; b.act = ['idle', 0];
  yield .5; s.title = { t: 0, zone: '백안의 야경꾼', name: '아르고스' }; for (const q of [...b.sig, ...b.win]) { q.e.want = 1; q.e.hold = true; } sfx('gaze'); s.shake(3); h.pose = ['lean', 0]; yield 1.6; h.pose = null; b.shut(); sfx('peep', .5); yield 1; begin(s);
}
function aside3(s, f) { (s.side ??= []).push({ g: pan(s, f, X0 + 206, 1.2), wait: 0, until: null }); }
function begin(s) { const b = s.boss = s.argus; b.act = null; b.back = 0; b.set('idle'); b.cd = 1.1; b.shut(); s.flags.amet = 1; s.focus = null; s.bounds = [A.x0, A.x1]; s.shut('L'); s.saved = true; ambience('yard'); }

/** 절반: 정비 발판으로 뛰어올라 외투를 펼친다. 안쪽의 눈이 한꺼번에 떠지고 양끝의 신호가 켜진다 */
function* shift(s) {
  const h = s.player, b = s.argus, x0 = b.px, y0 = b.fy, x1 = A.x0 + YARD.PERCH, y1 = FY - YARD.HIGH[2]; s.msg = s.aside = null; h.vx = 0; const f = s.focus = { x: clamp((h.cx + b.px) / 2, X0 + 190, X0 + 280), foot: FY }; b.act = ['hurt', 0]; yield .3; b.act = ['hurt', 1]; yield .5; b.face = Math.sign(x1 - x0) || 1; b.act = ['leap', 0]; sfx('cloth'); yield .22; b.act = ['leap', 1]; sfx('swoop');
  let t0 = s.t; while (s.t - t0 < .62) { const k = (s.t - t0) / .62; b.act = ['leap', k < .72 ? 1 : 3]; b.px = x0 + (x1 - x0) * k; b.fy = y0 + (y1 - y0) * k - 4 * 60 * k * (1 - k); f.x += (X0 + 262 - f.x) * .02; f.foot += (FY - 50 - f.foot) * .02; yield .008; } b.home(); b.face = 1; b.act = ['leap', 0]; sfx('thud'); s.shake(3); s.fx.dust(b.px - 10, b.fy); s.fx.dust(b.px + 10, b.fy); yield .22; b.act = ['turn', 0]; yield .1; b.face = -1; b.act = ['turn', 1]; yield* pan(s, f, X0 + 262, .5, FY - 50); h.face = 1;
  b.act = ['grab', 0]; ambience('none'); yield .5; b.act = ['grab', 1]; sfx('creak', .6); yield .5; b.look = 2; b.phase = 2; b.act = ['open', 0]; sfx('cloth'); yield .3; b.act = ['open', 1]; sfx('swoop'); yield .14; b.act = ['open', 2]; sfx('giant'); s.shake(6); s.glare = 1; b.coat.want = 1; b.coat.at = [h.cx, h.cy]; yield .5; for (const q of b.win) { q.e.want = .6; sfx('peep', .35); yield .05; } yield .2;
  for (const q of b.sig) { q.e.want = 1; q.e.hold = true; } sfx('signal'); sfx('gaze'); s.shake(4); b.coat.hold = true; for (let i = 0; i < 9; i++) { b.act = ['open', 2 + i % 2]; yield .12; } b.act = ['call', 0]; b.coat.hold = false; b.coat.want = 0; b.shut(); sfx('tick'); yield .3; b.coat.want = .3; b.act = null; b.set('idle'); b.cd = .7; b.m = 0; s.focus = null; ambience('yard');
}
/** 발판에서 떨어진다. 몸의 눈이 하나씩 감긴다 */
function* down(s) {
  const h = s.player, b = s.argus, x0 = b.px, y0 = b.fy, x1 = A.x0 + YARD.FALL; s.msg = s.aside = null; h.vx = 0; s.flags.awon = 1; b.look = 2; const f = s.focus = { x: clamp((b.px + h.cx) / 2, X0 + 180, X0 + 284), foot: FY - (y0 < FY - 4 ? 50 : 0) }; b.coat.want = .3; if (y0 < FY - 4) { b.face = -1; b.act = ['hurt', 0]; yield .5; b.act = ['hurt', 1]; yield .5; b.act = ['drop', 0]; sfx('cloth'); let t0 = s.t; while (s.t - t0 < .55) { const k = (s.t - t0) / .55; b.px = x0 + (x1 - x0) * k; b.fy = y0 + (FY - y0) * k * k - 4 * 16 * k * (1 - k); f.foot = FY - 50 * (1 - k); yield .008; } b.px = x1; b.fy = FY; b.act = ['drop', 1]; sfx('thud'); sfx('thump'); s.shake(6); for (let i = -3; i < 4; i++) s.fx.dust(x1 + i * 11, FY); yield .2; }
  for (let i = 0; i < 6; i++) { b.act = ['down', i % 4]; yield .28; } b.coat.want = 0; b.shut(); sfx('hush', .6); ambience('quay'); yield 1.2; s.saved = true; s.fadeTo = 1; yield .7; yield* farewell(s);
}
/** 교대가 온 적 없던 야경꾼이 처음으로 눈을 감는다 */
function* farewell(s) {
  const h = s.player, b = s.argus; s.boss = null; s.bounds = null; s.shots = []; b.cars = []; b.calls = []; b.alive = true; b.look = 2; b.phase = 2; b.hidden = false; b.px = X0 + 268; b.fy = FY; b.face = -1; b.act = ['sit', 0]; b.coat.want = b.coat.open = 0; b.shut(); s.calmed = 1; h.pose = null; h.place(X0 + 150, FY); h.face = 1; const f = s.focus = { x: X0 + 214, foot: FY }; s.snap(); b.sig[1].e.want = .34; b.sig[1].e.open = .34; s.fadeTo = 0; yield 1.4; h.auto = { x: X0 + 206, v: 60 }; yield () => !h.auto; h.face = 1; yield .8;
  yield* s.say(b, '…눈이 감긴다.', 1.5); yield* s.say(h, '얼마나 안 잔 거야?', 1.2); yield* s.say(b, '교대가 온 적이 없다.', 1.6); yield .4; yield* s.say(h, '날 붙잡았으면, 정말 왔을까?', 1.4); yield .5; yield* s.say(b, '……안 왔겠지. 그래도 기다릴 게 그것뿐이었다.', 2); yield .4; yield* s.say(h, '그자들, 어디로 갔어?', 1.1); yield* s.say(b, '정비선을 타고 위로 갔다. 그 뒤는 내 눈이 닿지 않는 곳이다.', 2); { const x = f.x; yield* pan(s, f, X0 + 330, 1.1, FY - 34); yield .9; yield* pan(s, f, x, 1, FY); }
  yield .3; yield* s.say(h, '이제 내가 볼게. 좀 자.', 1.5); yield .7; s.ember = 1; sfx('hush', .4); yield .5; yield* s.say(b, '……그럼, 교대다.', 1.8); b.act = ['sleep', 0]; yield .8; b.shut(); sfx('hush', .5); yield 1.6; s.ember = 0; h.face = 1; h.pose = null; yield* pan(s, f, X0 + 300, 1.6, FY - 34); yield 1.4; s.fadeTo = 1; yield 1.6; s.done = true; yield 1e9;
}

export const yard = {
  id: 'yard', tune: 'argus', ...NIGHT, floor: F, rows: p.rows, start: [2.4, F], air: { sx: 420, dx: 640, rain: .8 }, tracks: [[0, W, F]], bare: [[DK[0], DK[1] + 1, DK[2]]],
  props: [mast(7, F), ['yStack0', 1, F, { far: true }], ['yDrums1', 12.6, F, { far: true }], ['ySacks0', 16, F], ...COACH.map(x => ['yCoach', x / T, F - BANK / T, { far: true }]), mast(21.4, F), mast(43.4, F), lamp(48, F - 12), ['yCrane', 51, F - 9, { far: true }]],
  cps: [[9.6, F]], shutters: [['L', 21, F - 7, F - 1, true]],
  uses: [{ x: (X0 + YARD.LEVER) / T, y: F - 4, r: 1.7, h: 5, label: '선로 전환 레버를 당긴다', when: s => s.argus.live === 1, act: s => s.argus.pull(s) }],
  setup(s) {
    const f = s.flags; if (f.awon) f.amet = 1; s.pts = new Points(s, X0 + YARD.FORK, FY, X0 + YARD.HIGH[0], FY - YARD.HIGH[2], 0); s.pts.flat = true; const b = s.argus = new Argus(A, WINS, s.pts); b.stage = s; b.px = X0 + 114; b.face = 1; b.act = ['guard', 0]; if (f.amet) { b.px = X0 + 300; b.face = -1; b.act = null; s.player.place(X0 + 60, FY); }
    s.hooks.push({ kind: 'lever', x: X0 + YARD.LEVER, y: FY - 64 - 26, on: () => s.boss === b && b.live === 1, onHook: () => { b.pull(s); } });
  },
  *enter(s) { if (s.flags.awon) { s.fade = 1; yield* farewell(s); return; } s.fadeTo = 0; if (s.flags.amet) { s.focus = { x: X0 + 232, foot: FY }; s.snap(); yield .5; begin(s); return; } yield .2; },
  tick(s, dt) {
    steps(s, dt); const b = s.argus, h = s.player; if (s.boss !== b) { b.t += dt; b.pts.update(dt); b.sight(dt, h, s); b.coat.open = b.coat.want ? b.coat.open : b.coat.open * (1 - Math.min(1, dt * 8)); } if (!s.flags.amet && !s.cutscene && !h.dead && h.cx > X0 - 54) s.run(meet(s));
    const k = s.talk, on = k?.who === b && k.t < k.end; if (s.boss !== b && b.act) { const [a] = b.act; if (a === 'guard') b.act = ['guard', Math.floor(b.t * 3) % 6]; if (a === 'sit' || a === 'say') b.act = [on ? 'say' : 'sit', Math.floor(b.t * (on ? 6 : 2)) % 3]; if (a === 'sleep') b.act = ['sleep', Math.floor(b.t * 1.2) % 2]; if (a === 'talk' && !on) b.act = null; } else if (s.boss !== b && on) b.act = ['talk', 0]; if (b.act?.[0] === 'talk') b.act = ['talk', Math.floor(b.t * 6) % 4];
    s.glare = Math.max(0, (s.glare || 0) - dt * .8); s.warm = (s.warm || 0) + ((s.ember ? 1 : 0) - (s.warm || 0)) * Math.min(1, dt * 1.6); s.back.dim = clamp((b.big && !s.calmed ? .3 : 0) + b.dim * .4);
  },
  under(ctx, cam, s) {
    gateposts(ctx, cam, s); bank(ctx, cam); const b = s.argus; s.pts.drawBack(ctx, cam); upper(ctx, cam); ctx.globalCompositeOperation = 'lighter'; ctx.globalCompositeOperation = 'source-over'; b.drawBack(ctx, cam);
  },
  mid(ctx, cam, s) { s.pts.draw(ctx, cam); },
  /** 가운데 작업 발판. 화차보다 앞에, 주인공보다 뒤에 그린다(보스가 부른다) */
  front(ctx, cam, s) {
    const g = ctx.g, D = T * U, y = Math.round((DK[2] * T - s.argus.buck - cam.y) * U), b = s.argus, q = v => Math.round((v - cam.x) * U), by = Math.round((FY - cam.y) * U); for (const x of [DK[0] * T + 5, (DK[1] + 1) * T - 5]) { const X = q(x); g.fillStyle = '#070a12'; g.fillRect(X - 5, y + 18, 10, by - y - 18); g.fillStyle = '#242e3c'; g.fillRect(X - 4, y + 18, 8, by - y - 18); g.fillStyle = '#45546a'; g.fillRect(X - 4, y + 18, 2, by - y - 18); g.fillStyle = '#070a12'; g.fillRect(X - 8, by - 6, 16, 6); g.fillStyle = '#45546a'; g.fillRect(X - 7, by - 5, 14, 1); }
    for (let x = DK[0]; x <= DK[1]; x++) { const i = atlas.tiles['yg' + (x === DK[0] ? 'L' : x === DK[1] ? 'R' : 'M')]; g.drawImage(img.tiles, i % 8 * D, (i >> 3) * D, D, D, q(x * T), y, D, D); }
    const up = s.pts.to === 1, live = b.live === 1, n = Math.round(b.lever * 2), ax = b.lx + 34; put(ctx, cam, 'yLever' + n, b.lx - 19 + (b.jam > .2 ? Math.floor(b.t * 50) % 2 : 0), DK[2] * T + 1 - b.buck); if (!live || Math.floor(b.t * 8) % 2) put(ctx, cam, 'yArrow' + (up || live ? 1 : 0), ax - 13, DK[2] * T + 1 - b.buck); const lx = q(b.lx + 14), ly = y - 14; g.fillStyle = '#070a12'; g.fillRect(lx, ly, 7, 14); g.fillStyle = live ? '#ffb84a' : up ? '#7fe8d6' : '#a5302a'; g.fillRect(lx + 1, ly + 1, 5, 5);
  },
  fore(ctx, cam, s) { if (s.boss !== s.argus) s.argus.draw(ctx, cam); },
  last(ctx, cam, s) { ctx.globalCompositeOperation = 'lighter'; s.argus.eyes(ctx, cam); if (s.warm > .02) { const h = s.player; glow(ctx, h.cx + h.face * 6 - cam.x, h.foot - 26 - cam.y, 46, '#ffd27a', s.warm * .75); } ctx.globalCompositeOperation = 'source-over'; if (s.glare > 0) { const g = ctx.g; g.globalAlpha = s.glare * .35; g.fillStyle = '#d8f2ee'; g.fillRect(0, 0, 4000, 4000); g.globalAlpha = 1; } },
  shift, down,
};
/** 뒤편의 둑과 그 위의 선로. 세워 둔 객차가 올라 있다 */
function bank(ctx, cam) {
  const g = ctx.g, x0 = Math.round((X0 - 40 - cam.x) * U), x1 = Math.round((A.x1 + 60 - cam.x) * U), y = Math.round((FY - BANK - cam.y) * U), b = Math.round((FY - cam.y) * U); g.fillStyle = '#05080f'; g.fillRect(x0, y - 1, x1 - x0, b - y + 1); g.fillStyle = '#161e2b'; g.fillRect(x0, y + 2, x1 - x0, b - y - 2); g.fillStyle = '#2b3748'; g.fillRect(x0, y, x1 - x0, 2); g.fillStyle = '#10161f'; for (let x = x0; x < x1; x += 62) g.fillRect(x, y + 3, 2, b - y - 3); g.fillStyle = '#1e2836'; for (let x = x0 + 10; x < x1; x += 62) for (const [a, c, w] of [[4, 9, 18], [26, 17, 12], [12, 23, 8]]) g.fillRect(x + a, y + c, w, 1); g.fillStyle = '#0b1019'; g.fillRect(x0, b - 5, x1 - x0, 5);
}
/** 정비 발판의 기둥과 그 위의 정비선 */
function upper(ctx, cam) {
  const g = ctx.g, y = Math.round((HI * T - cam.y) * U), b = Math.round((FY - cam.y) * U), x0 = Math.round((45 * T - cam.x) * U), x1 = Math.round((W * T - cam.x) * U); for (const x of [45.7, 49.6, 53.4]) { const X = Math.round((x * T - cam.x) * U); g.fillStyle = '#070a12'; g.fillRect(X - 6, y + 14, 12, b - y - 14); g.fillStyle = '#1b2330'; g.fillRect(X - 5, y + 14, 10, b - y - 14); g.fillStyle = '#323e50'; g.fillRect(X - 5, y + 14, 2, b - y - 14); for (let j = y + 30; j < b; j += 40) { g.fillStyle = '#070a12'; g.fillRect(X - 7, j, 14, 4); g.fillStyle = '#323e50'; g.fillRect(X - 6, j + 1, 12, 2); } }
  for (let x = x0; x < x1; x += 12) { g.fillStyle = '#0a0a12'; g.fillRect(x, y - 3, 8, 4); g.fillStyle = '#5e3228'; g.fillRect(x + 1, y - 2, 6, 3); } g.fillStyle = '#0a0a12'; g.fillRect(x0, y - 7, x1 - x0, 5); g.fillStyle = '#74829a'; g.fillRect(x0, y - 6, x1 - x0, 3); g.fillStyle = '#dbe2dd'; g.fillRect(x0, y - 6, x1 - x0, 1);
}
