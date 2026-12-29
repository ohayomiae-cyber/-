// 거두기: 데메테르를 쓰러뜨리고 얻는 강화. 케우스가 수확낫처럼 휘어 바깥으로 크게 나갔다가 돌아오면서 흩어진 작은 적을 주인공 앞으로 모은다
// 지상 3연격의 마지막 공격을 누르고 있으면 나간다. 쓸 수 있는 것은 SNAKE.reap 스테이지부터다
import { SNAKE } from './tuning.js';
import { sfx } from '../core/audio.js';

const ease = k => k * k * (3 - 2 * k), clamp = v => Math.max(0, Math.min(1, v));
export const REACH = 118, TIME = .62, TURN = .42;
export function start(p) { p.atk = null; p.box = null; p.snake.release(); p.reap = { t: 0, got: null }; p.vx = 0; sfx('scythe', 1, .8); }
/** 끝까지 나간 머리가 돌아서는 순간 앞에 있던 작은 적이 걸리고, 돌아오는 동안 주인공 앞까지 끌려온다. 무거운 적과 바닥에 붙은 적은 딸려 오지 않는다 */
export function gather(dt, p, stage) {
  const g = p.reap; g.t += dt; const k = g.t / TIME; if (k >= 1) { p.reap = null; p.comboT = .5; p.combo = 'atk1'; return; } if (k < TURN) return;
  if (!g.got) { g.got = []; for (const f of stage.foes) { const d = (f.cx - p.cx) * p.face; if (!f.alive || f.spawning || !f.light || f.welded > 0 || d < -12 || d > REACH + 44 || Math.abs(f.foot - p.foot) > 96) continue; if (f.hurt(SNAKE.reapDamage * stage.might, 0, -40, { stage, from: p.cx }) && f.alive) { f.onHook(stage); f.vx = 0; g.got.push({ f, x: f.cx }); } } g.got.sort((a, b) => (a.x - b.x) * p.face); if (g.got.length) { sfx('clamp', .7); stage.freeze(.05); stage.shake(2.4); } }
  const u = ease(clamp((k - TURN) / .5)); g.got.forEach((q, i) => { const f = q.f; if (!f.alive || f.welded > 0) return; const to = p.cx + p.face * (34 + i * 9); if ((q.x - to) * p.face <= 0) return; stage.map.move(f, q.x + (to - q.x) * u - f.cx, 0); f.vx = 0; if (f.ground && Math.random() < dt * 22) stage.fx.dust(f.cx, f.foot); });
}
/** k: 0 → 1. 머리가 지나는 길: 뒤쪽 위에서 앞으로 크게 돌아 바닥 가까이로, 그리고 발 앞으로 돌아온다 */
export function tipAt(h, k) { const q = h.hand(), out = ease(clamp(k / .42)), home = ease(clamp((k - .42) / .5)), a = (118 - 128 * out) * Math.PI / 180, r = 34 + (REACH - 34) * out; const x = Math.cos(a) * r, y = -Math.sin(a) * r * .72; return { x: q.x + h.face * (x + (26 - x) * home), y: q.y + (y + (20 - y) * home) }; }
export function drawReap(ctx, cam, h, k) { const e = tipAt(h, clamp(k)), q = h.hand(), L = Math.hypot(e.x - q.x, e.y - q.y), out = clamp(k / .42), home = clamp((k - .42) / .5); h.snake.body(ctx, cam, q, e, t => Math.sin(t * Math.PI) * -h.face * Math.min(46, L * .42) * (.35 + .65 * out) * (1 - home * .3), 1); }
