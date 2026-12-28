// 전원이 내려간 선로를 달리는 막차. 접근등이 붉어지고 선로가 울린 뒤 지나간다. 벽의 대피소에 들어가 있으면 스치지 않는다.
import { TRAIN as C, TILE as T } from './tuning.js';
import { drawChar, drawProp, glow } from '../core/assets.js';
import { view } from '../core/view.js';
import { sfx } from '../core/audio.js';

const abs = Math.abs, HEAD = 106, CAR = 384, H = 104;
export class Train {
  st = 'wait'; t = 0; x = 0; hit = false; rider = null; slow = 1; ride = 0;
  /** d: { x0, x1, dir: 1 | -1, every } 타일. 앞머리(x)가 dir 쪽으로 달린다 */
  constructor(stage, d) { this.x0 = d.x0 * T; this.x1 = d.x1 * T; this.dir = d.dir || 1; this.every = d.every || C.every; this.y = stage.def.floor * T; this.len = HEAD + CAR * (d.cars || 2); this.t = this.every - 1.2; }
  inside(p) { return p.cx > this.x0 - 30 && p.cx < this.x1 + 30; }
  warn(stage) { this.st = 'warn'; this.t = 0; this.hit = false; sfx('rail'); this.lamp(stage, 1); }
  lamp(stage, on) { for (const p of stage.props) if (p.sig && p.x > this.x0 - 60 && p.x < this.x1 + 60) p.n = on ? 'sig1' : 'sig0'; }
  safe(stage, p) { return p.ground && (stage.def.niches || []).some(n => abs(p.cx - n * T) < C.niche); }
  /** 앞머리에서 꼬리까지의 자리 */
  get box() { return { x: this.dir > 0 ? this.x - this.len : this.x, y: this.y - H + 8, w: this.len, h: H - 8 }; }
  update(dt, stage) {
    const p = stage.player; this.t += dt;
    if (this.st === 'wait') { if (!this.inside(p) || stage.cutscene || p.dead) this.t = Math.min(this.t, this.every - 1.2); else if (this.t > this.every) this.warn(stage); return; }
    if (this.st === 'warn') { stage.shake(.3 + this.t * .7); if (Math.random() < dt * 40) stage.fx.sparks(this.x0 + Math.random() * (this.x1 - this.x0), this.y - 1, '#ffd9a0', 1, 60); if (this.t > C.warn) { this.st = 'pass'; this.x = this.dir > 0 ? this.x0 : this.x1; sfx('horn'); sfx('pass'); } return; }
    this.x += this.dir * C.speed * this.slow * dt; this.ride += C.speed * this.slow * dt; stage.shake(2.4 * this.slow); const b = this.box, over = f => f.x < b.x + b.w && f.x + f.w > b.x && f.y + f.h > b.y && f.y < b.y + b.h && f.x + f.w > this.x0 && f.x < this.x1;
    if (Math.random() < dt * 60) { const e = this.dir > 0 ? Math.min(this.x, this.x1) : Math.max(this.x, this.x0); if (e > this.x0 && e < this.x1) stage.fx.sparks(e - this.dir * 30, this.y - 2, '#ffd9a0', 2, 170); }
    for (const e of [this.x0, this.x1]) if (b.x < e && b.x + b.w > e && Math.random() < dt * 50) stage.fx.smoke(e, this.y - 14 - Math.random() * 80, 2);
    if (!this.hit && !stage.cutscene && over(p) && !this.safe(stage, p) && p.damage(C.dmg, this.dir, stage)) { this.hit = true; p.vy = -230; }
    if (!stage.cutscene) for (const f of stage.foes) if (f.alive && !f.spawning && f.h > 30 && !f.railed && over(f)) { f.railed = true; f.hp > C.foe || f.q ? f.q ? f.die(stage) : f.hurt(C.foe, this.dir * 220, -160, { heavy: true, stage, from: f.cx - f.face * 30 }) : f.die(stage, this.dir); }
    if (this.dir > 0 ? b.x > this.x1 : b.x + b.w < this.x0) { this.st = 'wait'; this.t = 0; this.lamp(stage, 0); for (const f of stage.foes) f.railed = false; }
  }
  /** 주인공보다 앞에 그린다: 대피소에 선 주인공을 열차가 가리고 지나간다 */
  draw(ctx, cam) {
    if (this.st === 'wait') return; const y = this.y - H - cam.y + 1, f = this.dir < 0;
    if (this.st === 'pass') {
      ctx.save(); ctx.beginPath(); ctx.rect(this.x0 - cam.x, 0, this.x1 - this.x0, 9999); ctx.clip(); const put = (n, off, w) => { const x = this.dir > 0 ? this.x - off - w : this.x + off; if (x < cam.x + view.ww && x + w > cam.x) drawProp(ctx, n, x - cam.x, y, f); };
      for (let i = 0, o = HEAD - 6; o < this.len - 10; i++, o += CAR) put('run' + i % 2, o, CAR); put(f ? 'runHeadL' : 'runHead', -13, 120);
      if (this.rider) { const X = (this.dir > 0 ? this.x - HEAD - 120 : this.x + HEAD + 120) - cam.x; ctx.save(); ctx.beginPath(); ctx.rect(X - 16, y + 15, 32, 77); ctx.clip(); ctx.fillStyle = '#e0b557'; ctx.fillRect(X - 16, y + 15, 32, 77); ctx.fillStyle = '#ffe9a8'; ctx.fillRect(X - 16, y + 15, 32, 50); drawChar(ctx, ...this.rider(this), X, y + 92, -this.dir); ctx.restore(); }
      ctx.globalCompositeOperation = 'lighter'; const hx = this.x + this.dir * 8 - cam.x; glow(ctx, hx, y + 74, 70, '#e8c070', .9); glow(ctx, hx + this.dir * 60, y + 78, 110, '#7a6030', .8); ctx.globalCompositeOperation = 'source-over'; ctx.restore();
    } else { const e = (this.dir > 0 ? this.x0 : this.x1) - cam.x, k = this.t / C.warn; ctx.globalCompositeOperation = 'lighter'; glow(ctx, e + this.dir * 20, y + 74, 40 + Math.round(k * 5) * 20, '#e8c070', k * .8); ctx.globalCompositeOperation = 'source-over'; }
  }
}
