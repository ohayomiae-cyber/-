// 추격: 길 건너 옥상을 나란히 달리며 활을 겨누는 아폴론. 배경 층의 좌표를 쓰고, 화살만 이쪽 길로 넘어온다.
import { anchor, drawChar, glow } from '../core/assets.js';
import { U, view } from '../core/view.js';
import { Shaft } from './shaft.js';
import { aimed, sight } from './bow.js';
import { sfx } from '../core/audio.js';

const abs = Math.abs, sign = Math.sign, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), hyp = Math.hypot;
export class Hunter {
  st = 'idle'; stT = 0; t = 0; face = 1; step = 0; cool = 1.6; on = false; side = 90; lift = 0; count = 0; volley = 1; left = 0; wait = 1.02; hold = false; eye = null; gone = false; away = null;           // away: 화면 밖에서 쏠 때 활이 있는 자리 [x, y](화면의 도트), on: 쏘아도 되는가, volley: 한 번에 이어 쏘는 화살, wait: 겨누는 시간, hold: 겨누기만 한다, eye: 주인공 대신 겨눌 자리를 돌려주는 함수
  /** sx: 처음 서 있는 화면 자리(도트), path: 딛고 다니는 배경 층 */
  constructor(stage, sx = 420, path = 'row') { this.stage = stage; this.X = null; this.x0 = sx; this.path = path; this.lane = stage.back.lane(path); stage.back.hunter = this; this.shafts = []; if (stage.again) this.cool = 3.6; }
  /** 화면의 sx 자리에 세운다 */
  place(sx) { this.X = sx - this.lane.x(this.stage.cam); }
  set(s) { this.st = s; this.stT = 0; }
  /** 화면에서의 자리 */
  sx(cam = this.stage.cam) { return this.X + this.lane.x(cam); }
  height(x = this.X) { const f = this.lane.roof, h = f(x); if (h !== null) return h; let l = x, r = x, n = 0; while (f(l) === null && n++ < 60) l -= 4; n = 0; while (f(r) === null && n++ < 60) r += 4; const a = f(l) ?? f(r) ?? 90, c = f(r) ?? a, k = (x - l) / (r - l || 1); return a + (c - a) * k + Math.sin(k * Math.PI) * 16; }
  sy(cam = this.stage.cam) { return this.lane.y(cam) + this.lane.h - this.height() - this.lift; }
  /** 활의 자리(세계 좌표) */
  hand(cam = this.stage.cam) { if (this.away) return [cam.x + this.away[0] / U, cam.y + this.away[1] / U]; const t = (this.st === 'aim' || this.st === 'loose') && this.target, far = t ? Math.min(20, abs(this.gap(cam)) * .6) : 20; return [cam.x + (this.sx(cam) + this.face * far) / U, cam.y + (this.sy(cam) - 58) / U]; }                    // 과녁이 바로 아래 있으면 활도 몸 가까이로 온다
  /** 몸에서 과녁까지(화면의 도트) */
  gap(cam = this.stage.cam) { return (this.target[0] - cam.x) * U - this.sx(cam); }
  /** 겨눈 과녁 쪽을 본다. 화면이 흘러 과녁이 몸을 지나가면 몸도 돌린다 */
  look() { const g = this.gap(); if (abs(g) > (this.fixed ? 3 : 12)) this.face = sign(g); }
  /** 다음 화살까지의 시간. 싸우는 동안에는 느리게 */
  get rest() { const s = this.stage, busy = s.foes.some(f => f.alive && !f.spawning && abs(f.cx - s.player.cx) < 200); return (busy ? 2.9 : 1.55) + Math.random() * .5; }
  /** 화면 밖에서 sx 자리의 지붕으로 뛰어내린다 */
  leap(from, to, high = 170, dur = .62) { this.place(from); const a = this.X; this.place(to); this.jump = { a, b: this.X, high, dur }; this.X = a; this.face = sign(to - from) || 1; this.gone = false; this.set('leap'); }
  update(dt) {
    if (this.X === null) this.place(this.x0); const s = this.stage, p = s.player, sx = this.away ? 100 : this.sx(), px = (p.cx - s.cam.x) * U; this.t += dt; this.stT += dt; if (this.gone) return;
    if (this.st === 'leap') { const j = this.jump, k = Math.min(1, this.stT / j.dur); this.X = j.a + (j.b - j.a) * k; this.lift = j.high * (1 - k * k); if (k >= 1) { this.lift = 0; this.set('land'); sfx('land', .7); } return; }
    if (this.st === 'land') { if (this.stT > .2) this.set('idle'); return; }
    if (this.away && (this.st === 'idle' || this.st === 'run')) { if (this.on && !s.cutscene && !p.dead && (this.cool -= dt) <= 0) { this.left = this.volley; this.draws(1.02); } return; }
    if (this.st === 'idle' || this.st === 'run') {
      const lead = clamp(px + this.side + p.vx * U * .75, 84, view.w - 84), d = this.goal === undefined ? lead - sx : this.goal - this.X, far = abs(d) > (this.st === 'run' ? 10 : 46); if (far) { const v = clamp(abs(d) * 3.4, 90, 420) * sign(d), nx = this.X + v * dt; if (this.path !== 'row' && this.lane.roof(nx) === null) { if (this.st !== 'idle') this.set('idle'); } else { this.X = nx; this.face = sign(v); this.step += abs(v) * dt / 9.4; if (this.st !== 'run') this.set('run'); } } else { if (this.st !== 'idle') this.set('idle'); this.face = sign(px - sx) || 1; }
      if ((this.on || this.hold) && !s.cutscene && !p.dead) { if ((this.cool -= dt) <= 0 && this.lane.roof(this.X) !== null && this.clear(sx) && abs(px - sx) > 50) { this.left = this.volley; this.draws(1.02); } } return;
    }
    if (this.st === 'aim') {
      const c = this.wait, w = this.want(); this.look(); if (!this.fixed) { const k = Math.min(1, dt * 9); this.target[0] += (w[0] - this.target[0]) * k; this.target[1] += (w[1] - this.target[1]) * k; if (this.hold) { this.stT = Math.min(this.stT, c - .32); return; } if (this.stT > c - .3) { this.fixed = true; sfx('lock'); } } if (this.stT > c) this.shoot(); return;
    }
    if (this.st === 'loose' && this.stT > .3 && this.left > 0 && !s.cutscene && !p.dead) { this.draws(.74); return; }
    if (this.st === 'loose' && this.stT > .34) { this.set('idle'); this.cool = this.rest; this.side = this.count % 2 ? -150 : 130; }
  }
  draws(wait) { this.second = this.left < this.volley; this.wait = wait; this.left--; this.set('aim'); this.target = this.want(); this.fixed = false; if (!this.away) this.look(); sfx('bow', .7); this.stage.eyes = { x: this.hand()[0], until: this.stage.t + 1.6 }; }
  /** 겨눌 자리: 떠 있으면 내려설 자리. 이어 쏘는 두 번째 화살은 달려갈 자리를 미리 겨눈다 */
  want() { if (this.eye) return this.eye(); const s = this.stage, p = s.player, f = p.ground ? p.foot : s.map.floor(p.cx + p.vx * .25, p.foot - 4), lead = this.second ? .5 : p.ground ? .1 : .25; return [p.cx + p.vx * lead, f - 24]; }
  clear(sx) { return sx > 60 && sx < view.w - 60; }
  /** o: 화살에 넘길 값. 대본에서 쏠 때는 { goal, harmless } */
  shoot(o = {}) {
    const s = this.stage; if (!this.away) { this.fixed = true; this.look(); } const a = this.hand(), [x, y] = this.target, l = hyp(x - a[0], y - a[1]) || 1; this.set('loose'); this.count++; sfx('loose', .9); const q = new Shaft(a[0], a[1], (x - a[0]) / l, (y - a[1]) / l, { speed: 780, dmg: 12, ...o }); s.shots.push(q); this.shafts.push(q); if (this.shafts.length > 7) { const o = this.shafts.shift(); if (o.stuck && !o.stay) { o.keep = 0; } } return q;
  }
  /** 이름이 L 로 끝나는 그림은 이미 왼쪽을 보고 있다(새벽빛이 늘 같은 쪽에서 비치도록 따로 그렸다). 그릴 때 또 뒤집지 않는다 */
  draw(g, cam) {
    if (this.gone || this.away || this.X === null) return; const x = Math.round(this.sx(cam)), y = Math.round(this.sy(cam)), L = this.face < 0 ? 'L' : ''; let a = 'idle', f = Math.floor(this.t * 3) % 4; if (x < -120 || x > view.w + 120) return;
    if (this.st === 'leap') { a = 'leap'; f = 3; } else if (this.st === 'land') { a = 'leap'; f = this.stT < .1 ? 4 : 5; }
    else if (this.st === 'run') { a = 'run'; f = Math.floor(this.step) % 8; if (this.lane.roof(this.X) === null) { a = 'leap'; f = this.height(this.X + this.face * 5) > this.height() ? 2 : 3; } }                    // 지붕과 지붕 사이는 무릎을 접고 올랐다가 다리를 뻗어 내린다
    else if (this.st === 'aim' || this.st === 'loose') { const [hx, hy] = this.hand(cam), t = this.target, i = aimed(abs(t[0] - hx), t[1] - hy, 9); a = (this.st === 'aim' ? 'draw' : 'loose') + i; const u = this.stT; f = this.st === 'aim' ? u < .08 ? 0 : u < .18 ? 1 : u < .3 ? 2 : u < .44 ? 3 : 4 : u < .06 ? 0 : u < .2 ? 1 : 2; }
    drawChar(g, 'hunter', a + L, f, x, y, 1); const q = this.st === 'aim' ? anchor('hunter', a + L, f, 'tip') : null; if (!q) return;
    const tx = x + q[0] * U, ty = y + q[1] * U, k = clamp(this.stT / (this.wait - .3), 0, 1); g.globalCompositeOperation = 'lighter'; glow(g, tx, ty, this.fixed ? 44 : 14 + k * 22, '#ffd66b', this.fixed ? 1 : .35 + k * .5); g.globalCompositeOperation = 'source-over';
  }
  /** 조준선과 표적. 이쪽 길 위에 그린다(def.fore) */
  drawAim(ctx, cam) { if (this.st === 'aim' && !this.gone && this.X !== null) sight(ctx, cam, this.hand(cam), this.target, clamp(this.stT / (this.wait - .3), 0, 1), this.fixed, this.t); }
}
