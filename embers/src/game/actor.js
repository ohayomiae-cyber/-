// 연출에 나오는 인물 (죽은 동료 mate · 다친 동료 pal · 승객 · 야누스). 스스로 생각하지 않고 대본이 시키는 대로 움직인다.
import { drawChar } from '../core/assets.js';

// 그림 한 장에 나아가는 거리(디딘 발이 미끄러지지 않는 값). RUN 보다 빠르면 가볍게 뛴다
const STRIDE = { mate: { walk: 6.67, run: 9.33 }, pal: { walk: 6.67, run: 9.33 }, chief: 6.67, soul: 6.67, vendor: 6.67, apollo: 8 / 3, janus: 8 }, RUN = { mate: 96, pal: 96 };
// 말하는 동안 바꿔 보여 주는 동작: 시트 → { 지금 동작: 말하는 동작 }
const idle = { idle: 'talk' }, TALK = { mate: idle, chief: idle, pal: { ...idle, seat: 'seatTalk', floor: 'floorTalk' } };

export class Actor {
  t = 0; alpha = 1; alphaTo = 1; to = null; v = 60; anim = 'idle'; frame = -1; fps = 5; behind = false; walkAnim = 'walk'; stride = 0; steps = 0; hold = false; ease = 0;       // stride: 0 이면 위의 표, hold: 멈춰도 디딘 자세 그대로, ease: 걷기 앞뒤로 활에서 손을 내리고 올리는 시간(아폴론. 떠날 때 +, 멈출 때 -)
  constructor(stage, sheet, x, y, o = {}) { this.stage = stage; this.sheet = sheet; this.x = x; this.y = y; this.face = 1; Object.assign(this, o); }
  get cx() { return this.x; } get foot() { return this.y; } get top() { return this.y - ({ janus: 100, apollo: { kneel: 88, touch: 88, lift: 88, drop: 88, sit: 72 }[this.anim] || 112, demeter: { kneel: 66, swat: 68 }[this.anim] || 98, crow: 36, lykeios: 84 }[this.sheet] || { floor: 46, seat: 56, radio: 56, lie: 34 }[this.anim] || (/^duck/.test(this.anim) ? 46 : 66)); }
  /** 걸어가기. yield* 로 기다리거나 그냥 불러 두고 다른 일을 할 수 있다 */
  walk(x, v = 78) { this.to = x; this.v = v; this.face = Math.sign(x - this.x) || this.face; if (this.sheet === 'apollo') { this.steps = 3; this.ease = .14; const d = Math.abs(x - this.x); this.stride = d / (10 * Math.max(1, Math.round(d / STRIDE.apollo / 10))); } return () => this.to === null; }
  /** 웅크린 사람: 움찔 무릎이 꺾이고(0) → 머리를 감싼다(1). 가끔 몸을 떤다(1, 2). 일어설 때는 0을 거친다 */
  get cower() { return this.up || this.t < .13 ? 0 : this.t % 1.7 < .6 ? 1 + Math.floor(this.t * 11) % 2 : 1; }
  pose(anim, frame = -1, fps = 5) { this.anim = anim; this.frame = frame; this.fps = fps; this.t = 0; }
  get gait() { return this.walkAnim === 'walk' && this.v >= (RUN[this.sheet] || 1e9) ? 'run' : this.walkAnim; }
  update(dt) {
    this.t += dt; if (this.up && (this.up -= dt) <= 0) { this.up = 0; this.pose('stand' + this.folk, -1, 3); } this.alpha += Math.sign(this.alphaTo - this.alpha) * Math.min(Math.abs(this.alphaTo - this.alpha), dt * 2.4);
    if (this.ease) { const e = Math.max(0, Math.abs(this.ease) - dt); this.ease = Math.sign(this.ease) * e || 0; if (this.to !== null) return; } if (this.to !== null) { const d = this.to - this.x, s = this.v * dt, k = STRIDE[this.sheet]; this.steps += s / (this.stride || k[this.gait] || k); if (Math.abs(d) <= s) { this.x = this.to; this.to = null; if (this.sheet === 'apollo') this.ease = -.14; } else this.x += Math.sign(d) * s; if (!this.fixed) this.y = this.stage.map.floor(this.x, this.y - 12); }
  }
  draw(ctx, cam) {
    if (this.alpha <= .02) return; if (this.ease) { drawChar(ctx, this.sheet, 'ease', Math.abs(this.ease) > .07 === this.ease > 0 ? 0 : 1, this.x - cam.x, this.y - cam.y, this.face, { alpha: this.alpha }); return; } const w = this.to !== null || this.hold, k = this.stage.talk, talk = k?.who === this && k.t < k.end && TALK[this.sheet]?.[this.anim], a = w ? this.gait : talk || this.anim;
    drawChar(ctx, this.sheet, a, w ? this.steps : talk ? k.t * (this.sheet === 'mate' || this.sheet === 'pal' ? 9 : 6) % this.count(a) : this.low || this.up ? this.cower : this.frame >= 0 ? this.frame : this.t * this.fps % this.count(a), this.x - cam.x, this.y - cam.y, this.face, { alpha: this.alpha });
  }
  count(a) { return this.stage.frames(this.sheet, a); }
}
