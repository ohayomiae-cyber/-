// 아폴론을 쓰러뜨린 뒤, 케우스가 스스로 내려가 활에서 풀린 현 한 가닥을 물어 온다. 이때부터 케우스 끝에서 금빛 실이 뻗는다(태양 용접)
import { F, T } from './common.js';
import { CORD, drawCord, peg, shine } from '../../game/thread.js';
import { glow } from '../../core/assets.js';
import { sfx } from '../../core/audio.js';

const FY = F * T, TOP = 7 * T, clamp = v => Math.max(0, Math.min(1, v)), ease = k => k * k * (3 - 2 * k);
/** 케우스의 머리: 손에서 발 앞의 바닥까지 내려간다 */
function jaw(s) { const h = s.player, q = h.hand(), k = ease(s.gift.reach); return { x: q.x + s.gift.d * 20 * k, y: q.y + (FY - 5 - q.y) * k }; }
export function* gift(s, to) {
  const h = s.player, w = s.bow; s.focus = { get x() { return (h.cx + w.x) / 2; }, foot: FY }; h.auto = { x: to, v: 62 }; yield () => !h.auto; yield .3; sfx('clink', .5); yield .25; const g = s.gift = { x: w.x, d: Math.sign(w.x - h.cx) || h.face, reach: 0, come: 0, swim: 0, lit: 0, up: 0 }; let was = s.t; const go = (k, dur) => { g[k] = clamp(g[k] + (s.t - was) / dur); was = s.t; };
  h.face = g.d; h.pose = ['throw', 0]; sfx('snake', .6); while (g.reach < 1) { go('reach', .8); yield .008; } sfx('clink', .6); yield .4;                    // 돌아서 가려는데, 시키지도 않은 케우스가 내려간다
  was = s.t; sfx('slack', .6, 1.3); while (g.come < 1) { go('come', 1); yield .008; } sfx('bite', .8); sfx('clink'); { const q = jaw(s); s.fx.sparks(q.x, q.y, CORD[3], 10, 110); } yield .55;                    // 현의 끝을 문다
  was = s.t; sfx('wind'); while (g.swim < 1) { go('swim', 1.3); g.lit = g.swim; const q = jaw(s); if (Math.random() < .22) s.fx.sparks(q.x, q.y, CORD[3], 1, 70); yield .008; }                    // 남은 길이를 다 삼킨다
  s.env.sun = 1; s.saved = 'store'; { const q = jaw(s); sfx('weld'); sfx('pluck', .9, 1.5); s.fx.sparks(q.x, q.y, CORD[4], 26, 200); s.shake(2); } yield .6; was = s.t; while (g.reach > 0) { g.reach = clamp(g.reach - (s.t - was) / .3); was = s.t; yield .008; } yield .5;
  was = s.t; sfx('pluck'); while (g.up < 1) { go('up', .16); yield .008; } s.fx.sparks(h.hand().x, TOP, CORD[3], 16, 150); sfx('clamp', .6); yield 1.3;          // 케우스 끝에서 뻗은 실이 닿지도 않은 천장에 붙는다
  was = s.t; while (g.up > 0) { g.up = clamp(g.up - (s.t - was) / .3); was = s.t; yield .008; } g.done = 1; h.pose = null; s.title = { t: 0, zone: '아폴론의 금빛 현', name: '태양 용접' }; sfx('harp', .6); yield 2.9;
  yield* s.say(h, '…닿지 않아도 붙는군.', 1.7); s.say2(`떠 있는 적도 그 자리에 묶는다 (걸고 나서 ${s.keyName({ kb: '↓ + V', pad: '↓ + RB', touch: '↓ + 케우스' })})`, 4.4);
}
export function drawGift(ctx, cam, s) {
  const g = s.gift; if (!g || g.done) return; const h = s.player, q = h.hand(), j = jaw(s), c = h.snake;
  if (g.swim < 1) { const e = s.bow.x + (j.x + g.d * 6 - s.bow.x) * g.come, a = g.x + (e - g.x) * g.swim, n = 40, k = Math.max(g.come < 1 ? .35 : .6, g.lit); drawCord(ctx, cam, Array.from({ length: n + 1 }, (_, i) => { const u = i / n; return [a + (e - a) * u, FY - 1.4 - Math.abs(Math.sin(u * 11 + s.t * (g.come < 1 || g.swim ? 9 : 0))) * 2.6 * Math.sin(u * Math.PI) - (g.come === 1 ? u ** 8 * 4 : 0)]; }), k); if (g.come < 1) shine(ctx, () => glow(ctx, e - cam.x, FY - 3 - cam.y, 16, '#ffd66b', .8)); }
  if (g.reach > 0) { c.gold = g.lit; c.body(ctx, cam, q, j, t => Math.sin(t * Math.PI) * -9 * g.d + Math.sin(t * 9 - s.t * 7) * 1.6 * t, 1); if (g.lit) shine(ctx, () => { for (let i = 0; i < 6; i++) { const u = i / 5; if (u > 1 - g.lit * 1.1 || g.lit === 1) glow(ctx, q.x + (j.x - q.x) * u - cam.x, q.y + (j.y - q.y) * u - cam.y, 16, '#e0a040', .55 * g.lit); } }); }
  if (g.up > 0) { const y = q.y + (TOP - q.y) * g.up; drawCord(ctx, cam, [[q.x, y], [q.x, q.y]], .95); if (g.up === 1) peg(ctx, cam, [q.x, TOP], .8); } if (g.lit) shine(ctx, () => { glow(ctx, q.x - cam.x, q.y - cam.y, 40, '#d9992b', g.lit * .55); glow(ctx, q.x - cam.x, q.y - cam.y, 12, '#fffbe0', g.lit * .8); });
}
