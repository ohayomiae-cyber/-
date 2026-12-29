// 밀밭. 포기마다 눕는 정도(-3..3)를 따로 셈하고, 그 정도에 맞는 그림을 고른다. 바람, 지나가는 사람, 낫질에 따라 눕는다
import { drawChar } from '../core/assets.js';
import { view, U } from '../core/view.js';
import { TILE as T } from './tuning.js';

const abs = Math.abs, sign = Math.sign, GAP = 10, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export class Wheat {
  /** spans: [[x0, x1, 바닥의 행]] (타일) */
  constructor(stage, spans) {
    this.stage = stage; this.spans = spans.map(([a, b, r]) => ({ x0: a * T, x1: b * T, y: r * T })); this.t = 0; this.list = [];
    this.spans.forEach((s, n) => { for (let x = s.x0 + 5, i = 0; x < s.x1; x += GAP, i++) this.list.push({ x: x + (i * 7 % 5 - 2), y: s.y, k: i * 5 % 4, lean: 0, v: 0, to: null, ph: i * .41 + n, half: i % 2 }); });
  }
  /** 이 자리가 들어 있는 밀밭 */
  span(x, y) { return this.spans.find(s => x > s.x0 - 4 && x < s.x1 + 4 && abs(s.y - y) < 12) || null; }
  /** 이번 장면에 x0..x1 의 이삭을 한쪽(d: -1 | 1)으로 눕힌다. k: 세기 */
  lay(x0, x1, y, d, k = 1) { if (x0 > x1) [x0, x1] = [x1, x0]; for (const c of this.list) if (c.x > x0 && c.x < x1 && abs(c.y - y) < 12) c.to = d * 3 * k; }
  /** 지나가는 것이 이삭을 밀어낸다 */
  part(x, y, r, vx) { for (const c of this.list) { const d = c.x - x; if (abs(d) < r && abs(c.y - y) < 14 && c.to === null) c.to = clamp((sign(d) || 1) * 2.4 * (1 - abs(d) / r) + vx * .011, -3, 3); } }
  update(dt) {
    this.t += dt; const s = this.stage, p = s.player, a = s.cam.x - 60, b = s.cam.x + view.ww + 60; if (!p.hide) this.part(p.cx, p.foot, 22, p.vx); if (p.box && p.atk) this.lay(p.box.x, p.box.x + p.box.w, Math.min(p.foot, p.foot), p.face, .8);
    for (const c of this.list) { if (c.x < a || c.x > b) { c.to = null; continue; } const w = Math.sin(this.t * 1.1 - c.x * .021) * .85 + Math.sin(this.t * 2.3 - c.x * .05 + c.ph) * .3, to = c.to ?? w; c.v += ((to - c.lean) * (c.to === null ? 46 : 190) - c.v * (c.to === null ? 7 : 19)) * dt; c.lean = clamp(c.lean + c.v * dt, -3.4, 3.4); c.to = null; }
  }
  draw(ctx, cam, back) { for (const c of this.list) { const x = c.x + (back ? 5 : 0); if (x < cam.x - 34 || x > cam.x + view.ww + 34) continue; drawChar(ctx, 'wheat', (back ? 'b' : 'f') + (back ? (c.k + 2) % 4 : c.k), clamp(Math.round(c.lean * (back ? .8 : 1)), -3, 3) + 3, x - cam.x, c.y - cam.y + (back ? 3 : 18 + c.half * 2) / U, 1); } }
}
