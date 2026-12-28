// 연출에 나오는 인물 (동료 · 승객 · 역장). 스스로 생각하지 않고 대본이 시키는 대로 움직인다.
import { drawChar } from '../core/assets.js';

export class Actor {
  t = 0; alpha = 1; alphaTo = 1; to = null; v = 60; anim = 'idle'; frame = -1; fps = 5; behind = false; walkAnim = 'walk'; stride = 8;
  constructor(stage, sheet, x, y, o = {}) { this.stage = stage; this.sheet = sheet; this.x = x; this.y = y; this.face = 1; Object.assign(this, o); }
  get cx() { return this.x; } get foot() { return this.y; } get top() { return this.y - (this.sheet === 'janus' ? 100 : 60); }
  /** 걸어가기. yield* 로 기다리거나 그냥 불러 두고 다른 일을 할 수 있다 */
  walk(x, v = 78) { this.to = x; this.v = v; this.face = Math.sign(x - this.x) || this.face; return () => this.to === null; }
  pose(anim, frame = -1, fps = 5) { this.anim = anim; this.frame = frame; this.fps = fps; this.at = this.t; }
  update(dt) {
    this.t += dt; this.alpha += Math.sign(this.alphaTo - this.alpha) * Math.min(Math.abs(this.alphaTo - this.alpha), dt * 2.4);
    if (this.to !== null) { const d = this.to - this.x, s = this.v * dt; if (Math.abs(d) <= s) { this.x = this.to; this.to = null; } else this.x += Math.sign(d) * s; if (!this.fixed) this.y = this.stage.map.floor(this.x, this.y - 12); }
  }
  draw(ctx, cam) {
    if (this.alpha <= .02) return; const w = this.to !== null, a = w ? this.walkAnim : this.anim;
    drawChar(ctx, this.sheet, a, w ? this.t * this.v / this.stride : this.frame >= 0 ? this.frame : (this.t * this.fps) % 32 % this.count(a), this.x - cam.x, this.y - cam.y, this.face, { alpha: this.alpha });
  }
  count(a) { return this.stage.frames(this.sheet, a); }
}
