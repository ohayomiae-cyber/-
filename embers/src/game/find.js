// 스테이지에 놓인 부품. 밟으면 줍고, 손이 닿지 않으면 케우스로 물어 온다. 한 번 주운 것은 다시 나오지 않는다. 부품 치트로 가진 동안에도 나오지 않고, 끄면 그 자리에 다시 나온다. 방의 parts: [[이름, x, 줄, { when, drop }], …]
import { drawRim, glow } from '../core/assets.js';
import { sfx } from '../core/audio.js';
import { PARTS, has, partsOf } from './gear.js';

/** 받침이 있으면 '을' */
const eul = s => (s.charCodeAt(s.length - 1) - 0xac00) % 28 ? '을' : '를';

export class Find {
  t = 0; vy = 0; got = false; pull = false; seen = 0;
  /** when(stage): 이것이 참일 때부터 보인다. drop: 나타날 때 떨어지는 높이(중간보스가 떨어뜨린 것) */
  constructor(stage, id, x, y, { when = null, drop = 0 } = {}) {
    Object.assign(this, { s: stage, id, x, y, x1: x, y1: y, when, drop }); const q = this; this.fresh = when && !when(stage);          // fresh: 방에 있는 동안 나타난다. 이미 나타난 뒤에 들어왔으면 놓여 있다
    this.hook = { kind: 'part', get x() { return q.x; }, get y() { return q.y - 7; }, on: () => q.on && !q.pull && q.y === q.y1, onHook: () => { q.pull = true; sfx('clamp', .6); return 'back'; } };
  }
  get on() { return !this.got && !has(this.s.env, this.id) && (!this.when || this.when(this.s)); }
  update(dt) {
    if (!this.on) { if (this.pull) { this.pull = false; this.x = this.x1; this.y = this.y1; } return; } this.t += dt; const s = this.s, p = s.player, c = p.snake;
    if (this.fresh) { this.fresh = false; if (this.drop) { this.y -= this.drop; this.vy = -60; } }
    if (this.pull) { this.x = c.tip.x; this.y = c.tip.y + 7; if (c.state !== 'back' || Math.hypot(this.x - p.cx, this.y - p.cy) < 22) this.take(); return; }
    if (this.y < this.y1 || this.vy < 0) { this.vy += 760 * dt; this.y += this.vy * dt; if (this.y >= this.y1) { this.y = this.y1; if (this.vy > 90) { this.vy *= -.38; this.y -= .1; sfx('clink', .7); s.fx.sparks(this.x, this.y - 2, '#ffe19a', 4, 80); } else this.vy = 0; } return; }
    if (!s.cutscene && !p.dead && Math.abs(p.cx - this.x) < 15 && this.y > p.y && this.y < p.foot + 10) this.take();
  }
  take() {
    const s = this.s, e = s.env, name = PARTS[this.id][0], no = PARTS[this.id][1], first = !(e.parts ??= []).length; this.got = true; if (!e.parts.includes(this.id)) e.parts.push(this.id); s.hooks = s.hooks.filter(h => h !== this.hook);
    sfx('latch'); sfx('clink', .8); s.fx.sparks(this.x, this.y - 6, '#ffd66b', 14, 150); const all = partsOf(no), n = all.filter(k => e.parts.includes(k)).length; s.say2(`${name}${eul(name)} 주웠다 · 이 스테이지의 부품 ${n} / ${all.length}${first ? '\n대기실의 모루에서 공구와 작업복을 고칠 수 있습니다.' : ''}`, first ? 6 : 3); s.saved = true;
  }
  draw(ctx, cam) {
    if (!this.on) return; const x = this.x - cam.x, y = this.y - cam.y; ctx.globalCompositeOperation = 'lighter'; glow(ctx, x, y - 6, 34, '#ffb648', .84 + Math.sin(this.t * 3) * .16); ctx.globalCompositeOperation = 'source-over';           // 빛은 부품 뒤에 깔아 색이 바래지 않는다
    drawRim(ctx, 'pt_' + this.id, x - 6.7, y - 13, Math.sin(this.t * 5) > .4 ? '#fffdf0' : '#ffe27a');
    const k = (this.t * .6 + this.x * .013) % 1; if (k < .16) { const r = k < .05 || k > .11 ? 1 : 2; ctx.fillStyle = '#fffbe0'; ctx.dots(x + 4, y - 11, -r, 0, r * 2 + 1, 1); ctx.dots(x + 4, y - 11, 0, -r, 1, r * 2 + 1); }          // 이따금 반짝인다
  }
  /** 부품 위에서 까딱이는 화살표. 앞을 가리는 소품이나 적보다 위에 그린다 */
  drawTip(ctx, cam) {
    if (!this.on || this.pull || this.y !== this.y1) return; const x = this.x - cam.x, y = this.y - 21 - cam.y, b = Math.round(Math.sin(this.t * 4) * 2);
    for (const [c, r, d] of [['#04070c', 7, 0], ['#ffe27a', 5, 1], ['#fffdf0', 2, 1]]) { ctx.fillStyle = c; for (let i = 0; i <= r; i++) ctx.dots(x, y, i - r, b + d + i - 6, (r - i) * 2 + 1, 1); }
  }
}
