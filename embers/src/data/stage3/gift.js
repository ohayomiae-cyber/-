// 아폴론을 쓰러뜨린 뒤, 케우스가 스스로 내려가 활에서 풀린 현 한 가닥을 물어 삼킨다. 달아오른 턱이 나무 마루까지 녹여 붙인다(태양 용접). 쓸 수 있는 것은 3스테이지를 마친 다음부터다
import { F, T } from './common.js';
import { CORD, drawCord, shine } from '../../game/thread.js';
import { SUN, puddle } from '../../game/weld.js';
import { glow } from '../../core/assets.js';
import { sfx } from '../../core/audio.js';

const FY = F * T, CHAR = ['#2a1a1c', '#4a2e2a', '#6e4634'], clamp = v => Math.max(0, Math.min(1, v)), ease = k => k * k * (3 - 2 * k);
/** 케우스의 머리: 손에서 발 앞의 바닥까지 내려간다. 눌어붙은 자리(mx)가 생기면 손이 움직여도 거기 붙어 있다 */
function jaw(s) { const g = s.gift, q = s.player.hand(), k = ease(g.reach), x = g.mx ?? q.x + g.d * 20; return { x: q.x + (x - q.x) * k, y: q.y + (FY - 5 - q.y) * k }; }
export function* gift(s, to) {
  const h = s.player, w = s.bow; s.focus = { get x() { return (h.cx + w.x) / 2; }, foot: FY }; h.auto = { x: to, v: 62 }; yield () => !h.auto; yield .3; sfx('clink', .5); yield .25; const g = s.gift = { x: w.x, d: Math.sign(w.x - h.cx) || h.face, reach: 0, come: 0, swim: 0, lit: 0, melt: 0, tug: 0, off: 0 }; let was = s.t; const go = (k, dur) => { g[k] = clamp(g[k] + (s.t - was) / dur); was = s.t; };
  h.face = g.d; h.pose = ['throw', 0]; sfx('snake', .6); while (g.reach < 1) { go('reach', .8); yield .008; } sfx('clink', .6); yield .4;                    // 돌아서 가려는데, 시키지도 않은 케우스가 내려간다
  was = s.t; sfx('slack', .6, 1.3); while (g.come < 1) { go('come', 1); yield .008; } sfx('bite', .8); sfx('clink'); { const q = jaw(s); s.fx.sparks(q.x, q.y, CORD[3], 10, 110); } yield .55;                    // 현의 끝을 문다
  was = s.t; sfx('wind'); while (g.swim < 1) { go('swim', 1.3); g.lit = g.swim; const q = jaw(s); if (Math.random() < .22) s.fx.sparks(q.x, q.y, CORD[3], 1, 70); yield .008; }                    // 남은 길이를 다 삼킨다
  const spit = (n, v) => { const q = jaw(s); s.fx.sparks(q.x, FY - 3, CORD[4], n, v); }; g.mx = jaw(s).x; sfx('weld'); sfx('pluck', .9, 1.5); spit(26, 200); s.shake(2); was = s.t; while (g.melt < 1) { go('melt', .7); if (Math.random() < .2) spit(1, 80); yield .008; } yield .5;                    // 턱이 닿은 나무 마루가 녹아 눌어붙는다
  for (let i = 0; i < 2; i++) { h.pose = ['throw', 1]; g.tug = 1; sfx('clink', .8, .8 + i * .1); s.shake(.8); yield .3; h.pose = ['throw', 0]; g.tug = 0; yield .42; }                    // 당겨도 떨어지지 않는다
  h.pose = ['throw', 1]; g.tug = 1; yield .22; g.tug = 0; g.off = 1; g.end = s.t; sfx('snap', .8); spit(16, 170); s.shake(2.4); was = s.t; while (g.reach > 0) { g.reach = clamp(g.reach - (s.t - was) / .22); was = s.t; yield .008; } h.pose = null; yield 1;
  yield* s.say(h, '…나무에도 붙네. 쇠가 아닌데.', 1.9); yield .3; was = s.t; while (g.lit > 0) { g.lit = clamp(g.lit - (s.t - was) / 1.8); was = s.t; yield .008; } yield .2; yield* s.say(h, '뜨거워. 식을 때까지는 못 쓰겠다.', 1.8);                    // 삼킨 빛이 가라앉는다
  g.done = 1; s.title = { t: 0, zone: '아폴론의 금빛 현', name: '태양 용접' }; sfx('harp', .6); yield 2.9; s.say2('쇠붙이가 없는 적도 몸을 조금 녹여 붙인다', 3.4); yield 3.6; s.say2('대기실의 특수 모루에서 케우스에 더하면 4스테이지부터 쓸 수 있습니다', 4);
}
export function drawGift(ctx, cam, s) {
  const g = s.gift; if (!g) return; const h = s.player, q = h.hand(), j = jaw(s), c = h.snake;
  if (g.melt) { const a = g.off ? s.t - g.end : 0, x = g.mx - cam.x, y = FY - cam.y; puddle(ctx, x, y, 'lump', !g.off || a < .5 ? SUN[0] : a < 1.6 ? SUN[1] : a < 3.2 ? SUN[2] : CHAR, g.melt, g.d); shine(ctx, () => glow(ctx, x, y - 4, 34, '#ffb84a', g.off ? Math.max(0, .8 - a * .25) : g.melt)); } if (g.done) return;
  if (g.swim < 1) { const e = s.bow.x + (j.x + g.d * 6 - s.bow.x) * g.come, a = g.x + (e - g.x) * g.swim, n = 40, k = Math.max(g.come < 1 ? .35 : .6, g.lit); drawCord(ctx, cam, Array.from({ length: n + 1 }, (_, i) => { const u = i / n; return [a + (e - a) * u, FY - 1.4 - Math.abs(Math.sin(u * 11 + s.t * (g.come < 1 || g.swim ? 9 : 0))) * 2.6 * Math.sin(u * Math.PI) - (g.come === 1 ? u ** 8 * 4 : 0)]; }), k); if (g.come < 1) shine(ctx, () => glow(ctx, e - cam.x, FY - 3 - cam.y, 16, '#ffd66b', .8)); }
  if (g.reach > 0) { c.gold = g.lit; c.body(ctx, cam, q, j, t => g.tug ? Math.sin(s.t * 70) * Math.sin(t * Math.PI) * 1.2 : Math.sin(t * Math.PI) * -9 * g.d + Math.sin(t * 9 - s.t * 7) * 1.6 * t, 1); if (g.lit) shine(ctx, () => { for (let i = 0; i < 6; i++) { const u = i / 5; if (u > 1 - g.lit * 1.1 || g.lit === 1) glow(ctx, q.x + (j.x - q.x) * u - cam.x, q.y + (j.y - q.y) * u - cam.y, 16, '#e0a040', .55 * g.lit); } }); }
  if (g.lit) shine(ctx, () => { glow(ctx, q.x - cam.x, q.y - cam.y, 40, '#d9992b', g.lit * .55); glow(ctx, q.x - cam.x, q.y - cam.y, 12, '#fffbe0', g.lit * .8); });
}
