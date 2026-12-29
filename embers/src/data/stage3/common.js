// 3스테이지의 방들이 함께 쓰는 것
import { TILE as T } from '../../game/tuning.js';
import { Plan } from '../plan.js';
import { sfx } from '../../core/audio.js';

export const F = 17, H = 20;
/** 바닥만 있는 길 하나 */
export const road = W => new Plan(W, H).box(0, F, W - 1, H - 1, '#');
/** 본 대본과 나란히 흘러가는 일. s.side 에 넣어 두면 steps() 가 조금씩 진행시킨다 */
export function aside(s, g) { (s.side ??= []).push({ g, wait: 0, until: null }); }
export function steps(s, dt) { if (!s.side?.length) return; for (const c of [...s.side]) { if (c.wait > 0 && (c.wait -= dt) > 0) continue; if (c.until && !c.until()) continue; c.until = null; const r = c.g.next(); if (r.done) s.side.splice(s.side.indexOf(c), 1); else if (typeof r.value === 'number') c.wait = r.value; else c.until = r.value; } }
/** 까마귀가 날아가 (x, y) 에 내려앉는다. y: 발의 높이 */
export function* flyTo(a, x, y, dur = 1.5, lift = 26) {
  const s = a.stage, x0 = a.x, y0 = a.y; a.face = Math.sign(x - x0) || a.face; a.pose('fly', -1, 14); let t = 0, q = 0, was = s.t;
  while (t < 1) { t = Math.min(1, t + (s.t - was) / dur); was = s.t; const e = t * t * (3 - 2 * t); a.x = x0 + (x - x0) * e; a.y = y0 + (y - y0) * e - Math.sin(t * Math.PI) * lift; if ((q -= .01) < 0) { q = .5; sfx('flap', .5); } yield .008; }
  a.pose('land', 0); yield .1; a.pose('land', 1); yield .13; a.pose('perch', 0);
}
/** 활로 나를 겨누고 있는 사람의 발소리 */
export function footfall(s, a, v = .8) { if (a.to === null) return; const n = Math.floor(a.sheet === 'apollo' ? (a.steps + 3) / 10 : a.steps / 4); if (n !== s.fall) { s.fall = n; sfx('step', v); } }
export { T, Plan };
/** 길에 나와 있는 사람들. list: [[시트, 번호, x, 방향]] */
export function folk(s, list) { s.folk = list.map(([sheet, k, x, face]) => { const a = s.addActor(sheet, x, F, { fixed: true, folk: k, walkAnim: 'walk' + k }); a.face = face; a.pose('stand' + k, -1, 3); a.t = x; return a; }); }
/** 머리를 감싸고 웅크린다 / 다시 일어선다. 움찔하는 장면은 actor.js 가 끼워 넣는다 */
export const duck = a => { if (a.low) return; a.low = 1; a.up = 0; a.pose('duck' + a.folk); a.hold = false; };
export const rise = a => { if (!a.low) return; a.low = 0; a.up = .26; };
