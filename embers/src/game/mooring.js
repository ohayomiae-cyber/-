// 홋줄에 묶인 배. 물살에 천천히 밀려 나갔다가, 줄이 다 풀리면 팽팽해지는 소리와 함께 떨다가 기둥 쪽으로 홱 끌려온다. 어느 배가 움직일지 소리와 줄로 먼저 안다
import { drawProp, propSize } from '../core/assets.js';
import { cord, hang, hitch } from './water.js';
import { drip } from './river.js';
import { sfx } from '../core/audio.js';

const abs = Math.abs, R = (a, b) => a + Math.random() * (b - a);
export const TAUT = .85;                                                       // 줄이 팽팽해지고 나서 끌려오기까지
export class Mooring {
  st = 'far'; t = 0; shake = 0;
  /** o: { x, y: 줄이 묶인 자리, dir: 기둥이 배의 왼쪽(-1) / 오른쪽(1), a: 끌려온 자리, b: 밀려 나간 자리, near, far: 머무는 시간, haul, drift: 빠르기, at: 처음 시각, post: 기둥 그림 } */
  constructor(s, deck, o) { Object.assign(this, { s, d: deck, dir: -1, near: 1.5, far: .9, haul: 150, drift: 46, at: 0, post: 'qPost' }, o); this.len = this.gap(this.b) + 3; deck.x = deck.home = this.b; this.t = -this.at; }
  end(x = this.d.x) { return x + this.dir * (this.d.w / 2 - 6); }
  gap(x) { return Math.hypot(this.end(x) - this.x, this.d.top(this.end(x)) - this.y); }
  get heard() { return abs(this.d.x - this.s.player.cx) < 330 && !this.s.cutscene; }
  set(st) { this.st = st; this.t = 0; }
  update(dt) {
    const s = this.s, d = this.d; this.t += dt; this.shake = Math.max(0, this.shake - dt * 1.6);
    if (this.st === 'far') { if (this.t > this.far) { this.set('taut'); this.shake = 1; if (this.heard) sfx('taut', .9); } }
    else if (this.st === 'taut') { this.shake = Math.max(this.shake, .55); if (Math.random() < dt * 26) { const k = Math.random(), e = this.end(); drip(s, this.x + (e - this.x) * k, this.y + (d.top(e) - this.y) * k, 1, 24); } d.heel = this.dir * .05; if (this.t > TAUT) { this.set('haul'); d.pull = 7; d.go(this.a, this.haul); d.heel = 0; if (this.heard) { sfx('creak', .8); sfx('row', .5); } } }
    else if (this.st === 'haul') { if (abs(d.x - this.a) < 2) { this.set('near'); d.slam(d.x + this.dir * d.w / 2, .6); s.water.splash(d.x + this.dir * (d.w / 2 + 3), .5); if (this.heard) { sfx('bump', .8); s.shake(1.5); } } }
    else if (this.st === 'near') { if (this.t > this.near) { this.set('drift'); d.pull = 1.6; d.go(this.b, this.drift); } }
    else if (abs(d.x - this.b) < 2) this.set('far');
  }
  draw(ctx, cam) {
    const e = this.end(), y1 = this.d.top(e) - 2, g = Math.max(8, this.gap(this.d.x)), slack = Math.max(0, this.len - g), sag = Math.min(60, Math.sqrt(.42 * g * slack)), j = this.shake * Math.sin(this.s.t * 70) * 1.8, P = hang([this.x, this.y], [e, y1], sag); P.forEach((q, i) => { q[1] += j * Math.sin(i / (P.length - 1) * Math.PI); });
    if (this.post) { const [w, h] = propSize(this.post), foot = this.foot ?? this.y + 15; drawProp(ctx, this.post, this.x - w / 2 - cam.x, foot - h - cam.y); }
    cord(ctx, cam, P, 5, slack > 14 ? 1 : 0); hitch(ctx, cam, this.x, this.y - 4, 13); hitch(ctx, cam, e, y1 - 3, 8, 0, 2);
  }
}
