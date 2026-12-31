// 데메테르의 권능 〈가을걷이〉. 두 손을 바닥에 박으면 방 가득 밀이 허리 높이까지 자라고, 천장의 온실 뼈대가 흔들리며 내려앉는다.
// 그 위를 볏짚으로 꼰 거대한 낫이 끝에서 끝까지 세 번 훑는다: ① 발목 높이(뛰어넘는다) ② 머리 위(바닥에 붙어 있는다) ③ 바닥부터 머리 위까지(온실 뼈대에 매달린다)
import { DEMETER as D, TILE as T } from './tuning.js';
import { Wheat } from './wheat.js';
import { drawChar, drawProp, glow, propSize } from '../core/assets.js';
import { U, view } from '../core/view.js';
import { sfx } from '../core/audio.js';
import { chaff, powder } from './harvest.js';

const abs = Math.abs, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), ease = k => k * k * (3 - 2 * k), R = (a, b) => a + Math.random() * (b - a);
// n: 그림, off: 바닥에서 띄운 높이, box: 닿는 곳 [뒤, 앞, 아래, 위] (가운데와 바닥에서), pre: 볏짚이 낫으로 꼬이는 시간, v: 빠르기, cut: 밀을 벤다, sure: 구르기로도 지나갈 수 없다
const CUTS = [
  { n: 'rpLow', off: 0, box: [[-50, 62, 0, 23]], pre: 1.05, v: 430, cut: 1, dmg: D.mown },
  { n: 'rpHigh', off: 60, box: [[-58, 66, 60, 164]], pre: 1.05, v: 430, dmg: D.mown },
  { n: 'rpFull', off: -2, box: [[-46, -10, 0, 111], [-46, 58, 84, 111]], pre: 1.75, v: 330, cut: 1, sure: 1, dmg: D.reaped },
];
/** 권능이 부른 밀밭. 포기마다 자란 정도(k)와 베인 자리(cut)를 따로 센다 */
class Crop extends Wheat {
  constructor(stage, a, c) { super(stage, [[a.x0 / T, a.x1 / T, a.y / T]]); this.c = c; this.y = a.y; this.to = 0; for (const q of this.list) q.k2 = q.stub = 0; }
  /** 손이 박힌 자리부터 바깥으로 번지며 자란다 */
  grow() { this.to = 1; this.g = 0; for (const q of this.list) q.wait = abs(q.x - this.c) / 520; }
  mow(x0, x1, dir) { let n = 0; for (const q of this.list) if (q.k2 > .05 && q.x > x0 && q.x < x1) { q.k2 = 0; q.wait = 9; q.stub = 1; n++; chaff(this.stage, q.x, this.y - 12, 3, dir, 130); } return n; }
  end() { this.to = 0; for (const q of this.list) q.wait = R(0, .5); }
  update(dt) { super.update(dt); for (const q of this.list) { if (q.wait > 0) { q.wait -= dt; continue; } q.k2 = clamp(q.k2 + (this.to ? dt * 2.6 : -dt * 1.6)); if (q.k2 > .3) q.stub = 0; if (!this.to) q.stub = Math.max(0, q.stub - dt * .8); } }
  get gone() { return !this.to && this.list.every(q => q.k2 <= 0 && q.stub <= 0); }
  draw(ctx, cam, back) {
    ctx.save(); ctx.beginPath(); ctx.rect(0, 0, view.ww + 9, this.y + (back ? 2 : 11) - cam.y); ctx.clip();
    for (const q of this.list) {
      const x = q.x + (back ? 5 : 0), base = this.y + (back ? 2 : 11 + q.half); if (x < cam.x - 34 || x > cam.x + view.ww + 34) continue;
      if (q.k2 > 0) drawChar(ctx, 'wheat', (back ? 'b' : 'f') + (back ? (q.k + 2) % 4 : q.k), clamp(Math.round(q.lean * (back ? .8 : 1)), -3, 3) + 3, x - cam.x, base + 12 + (1 - ease(q.k2)) * 32 - cam.y, 1);
      else if (q.stub > 0) for (let i = 0; i < 4; i++) { const h = (5 + (q.k * 3 + i * 5) % 4) * Math.min(1, q.stub * 2), X = x - 5 + i * 2.7 - cam.x; ctx.fillStyle = '#2a1d18'; ctx.fillRect(X - .7, base - h - .7 - cam.y, 2.1, h + 1); ctx.fillStyle = ['#c0893a', '#a8702c', '#f0c45e', '#8a5a28'][(i + q.k) % 4]; ctx.fillRect(X, base - h - cam.y, .7, h); ctx.fillStyle = '#fff3c4'; ctx.fillRect(X, base - h - cam.y, .7, .7); }          // 베이고 남은 그루터기
    }
    ctx.restore();
  }
}
/** 천장에 매달린 온실 뼈대. 권능이 바닥을 흔들면 당김줄이 풀려 케우스가 닿는 높이까지 내려앉는다 */
export class Ribs {
  k = 0; v = 0; on = false; hot = 0; t = 0; up = 0;
  constructor(stage, xs, top) { this.s = stage; this.top = top; this.hooks = xs.map((x, i) => ({ kind: 'ring', bare: 1, wind: 270, thru: 1, x, y: top, hit: 0, sw: 0, i, on: () => this.on })); this.set(); }
  get y() { return this.top - 4 + 26 * this.k; }                                                            // 뼈대 그림의 윗변
  set() { for (const h of this.hooks) h.y = this.y + 22.3; }
  drop() { if (this.on) return; this.on = true; this.up = 0; this.v = 0; for (const h of this.hooks) h.gone = false; this.s.hooks.push(...this.hooks); sfx('creak', .8, .8); sfx('chain', .7); }
  /** 권능이 끝나면 당김줄이 다시 감겨 올라간다. 매달려 있던 사람은 떨어진다 */
  lift() { if (this.on && !this.up) this.up = .7; }
  update(dt) {
    this.t += dt; if (this.up > 0 && (this.up -= dt) <= 0) { this.on = false; this.hot = 0; const H = this.s.hooks; for (const h of this.hooks) { h.gone = true; const i = H.indexOf(h); if (i >= 0) H.splice(i, 1); } sfx('chain', .7, 1.2); } if (!this.on && this.k > 0) { this.k = Math.max(0, this.k - dt * 2.4); this.set(); } if (this.on && (this.k < 1 || abs(this.v) > .05)) { this.v += 9 * dt; this.k += this.v * dt; if (this.k > 1) { this.k = 1; if (this.v > .8) { sfx('clang', .5, 1.2); this.s.shake(3); for (const h of this.hooks) { this.s.fx.sparks(h.x, this.y + 14, '#ffd98a', 4, 90); h.hit = 1; } } this.v *= -.32; if (abs(this.v) < .3) this.v = 0; } } this.set();
    const held = this.s.player.snake; for (const h of this.hooks) { h.hit = Math.max(0, h.hit - dt * 2); if (held.state === 'hold' && held.target?.ring === h) h.hit = 1; }
  }
  draw(ctx, cam) {
    for (const h of this.hooks) { const x = h.x - cam.x, y = this.y - cam.y; if (x < -50 || x > view.ww + 50) continue; const j = this.hot && this.hot > .3 ? Math.sin(this.t * 46 + h.i * 2) * .5 : 0; for (const d of [-22.3, 21.7]) { ctx.fillStyle = '#0f0b1c'; ctx.fillRect(x + d - .7, this.top - 4 - cam.y, 2.7, y - this.top + 6 + cam.y); ctx.fillStyle = '#2d5a54'; ctx.fillRect(x + d, this.top - 4 - cam.y, 1.4, y - this.top + 6 + cam.y); } drawProp(ctx, 'vtRib', x - 30.3 + j, y); }
    if (!this.on) return; ctx.globalCompositeOperation = 'lighter'; for (const h of this.hooks) glow(ctx, h.x - cam.x, h.y - cam.y, 22 + this.hot * 12, '#e0b040', .3 + h.hit * .4 + this.hot * (.45 + .3 * Math.sin(this.t * 9 + h.i))); ctx.globalCompositeOperation = 'source-over';
  }
}
export class Reaping {
  i = -1; t = 0; part = 'grow'; x = 0; dir = 1; over = false; hit = false; fade = 0; streaks = [];          // part: grow(밀이 자란다) → form(낫이 꼬인다) → run(훑는다) → rest … → end
  /** again: 두 번째부터는 앞의 두 낫이 순서를 바꾸고, 꼬이는 시간도 짧다 */
  constructor(boss, stage, again = false) {
    this.list = again ? [CUTS[1], CUTS[0], CUTS[2]] : CUTS; this.quick = again ? .8 : 1; this.b = boss; this.s = stage; this.a = boss.a; this.crop = stage.wheat = new Crop(stage, boss.a, boss.px); this.crop.grow(); this.ribs = stage.ribs; this.ribs?.drop(); this.first = stage.player.cx < boss.px ? 1 : -1; sfx('rustle'); sfx('straw'); sfx('giant', .5);
  }
  get cut() { return this.list[this.i]; } get pre() { return this.cut.pre * this.quick; }
  go(p) { this.part = p; this.t = 0; }
  /** 도중에 끝낸다(쓰러졌거나 장면이 시작됐다) */
  stop() { if (this.over) return; if (this.part === 'form' || this.part === 'run') this.burst(18); this.over = true; this.crop.end(); this.ribs?.lift(); }
  burst(n = 34) { const c = this.cut, y = this.a.y - c.off; for (let i = 0; i < 5; i++) chaff(this.s, this.x + (i - 2) * 24, y - R(6, propSize(c.n + '0')[1]), n / 5 | 0, this.dir, 170); sfx('straw'); sfx('thud', .8); this.s.shake(5); }
  update(dt) {
    const s = this.s, a = this.a, p = s.player, c = this.cut; this.t += dt; if (this.over) { if (this.crop.gone && s.wheat === this.crop) s.wheat = null; return; }
    if (this.part === 'grow') { s.shake(1.4); if (Math.random() < dt * 40) powder(s, R(a.x0, a.x1), a.y - 20, 1, 6); if (this.t > 1) this.next(); return; }
    if (this.part === 'rest') { if (this.t > .3) this.next(); return; }
    if (this.part === 'form') {
      const k = clamp(this.t / this.pre), e = this.dir > 0 ? a.x0 : a.x1; this.x = e + this.dir * (30 + 26 * ease(clamp(k * 1.6))) - this.dir * 20 * ease(clamp((k - .82) / .16));          // 벽 앞에서 일어섰다가, 떠나기 직전에 뒤로 한 번 당긴다
      for (let i = 0; i < 2; i++) if (Math.random() < dt * 60 * (1 - k * .5)) { const x = this.x + R(-90, 90), y = a.y - R(0, 20), to = a.y - c.off - R(6, propSize(c.n + '0')[1]); s.fx.p.push({ x, y, vx: (this.x - x) * 2.4, vy: (to - y) * 2.4, g: 0, l: .4, c: ['#c0893a', '#f0c45e', '#fff3c4'][i % 3], z: 2 }); }          // 둘레의 짚이 빨려 들어온다
      if (k > .3) this.wind(dt); if (this.ribs) this.ribs.hot = c.sure ? clamp(k * 2) : 0; const n = Math.floor(this.t / .26); if (n !== this.n) { this.n = n; sfx('straw', .5 + k * .4, .7 + k * .3); s.shake(1 + k * 1.5); if (c.sure && this.ribs && n % 2) sfx('chain', .5, 1.2); }
      if (k >= 1) { this.go('run'); this.hit = false; this.v = 0; sfx('scythe', 1, .5); sfx('gust', 1, .8); s.shake(6); s.fx.dust(this.x, a.y); } return;
    }
    if (this.part === 'run') {
      this.v = Math.min(c.v, this.v + c.v * dt * 7); const x0 = this.x; this.x += this.dir * this.v * dt; s.shake(2); this.wind(dt); const tip = this.x + this.dir * 40; if (c.cut) this.crop.mow(Math.min(x0, tip) - 6, Math.max(x0, tip) + 6, this.dir); else this.crop.lay(this.x - 90, this.x + 90, a.y, this.dir, 1); if (Math.random() < dt * 40) chaff(s, this.x - this.dir * 50, a.y - c.off - R(4, 40), 1, -this.dir, 70);
      if (!this.hit && !p.dead) for (const [l, r, lo, hi] of c.box) { const b = { x: this.dir > 0 ? this.x + l : this.x - r, y: a.y - hi, w: r - l, h: hi - lo }; if (s.overlap(b, p) && p.damage(c.dmg, this.dir, s, !!c.sure)) { this.hit = true; break; } }
      if (this.dir > 0 ? this.x > a.x1 - 34 : this.x < a.x0 + 34) { this.burst(); s.fx.dust(this.x, a.y); if (this.ribs) this.ribs.hot = 0; if (this.i === CUTS.length - 1) { this.over = true; this.crop.end(); this.ribs?.lift(); } else { this.go('rest'); this.crop.grow(); } }
    }
  }
  next() { this.i++; this.dir = this.i % 2 ? -this.first : this.first; this.n = -1; this.streaks = []; this.go('form'); }
  /** 낫이 지나갈 높이로 먼저 부는 바람 */
  wind(dt) { const [, , lo, hi] = this.cut.box.reduce((q, b) => [0, 0, Math.min(q[2], b[2]), Math.max(q[3], b[3])], [0, 0, 999, 0]); if (Math.random() < dt * 46) this.streaks.push({ x: this.dir > 0 ? R(this.a.x0, this.a.x1 - 120) : R(this.a.x0 + 120, this.a.x1), y: this.a.y - R(lo + 3, hi - 2), t: 0, l: R(18, 54) }); for (const q of this.streaks) { q.t += dt; q.x += this.dir * 420 * dt; } this.streaks = this.streaks.filter(q => q.t < .42); }
  /** 거신보다 뒤, 배경보다 앞 */
  draw(ctx, cam) {
    if (this.over || !this.cut || this.part === 'rest') return; const c = this.cut, k = clamp(this.t / this.pre), n = c.n + (this.part === 'form' && k < .72 ? 'F' + Math.min(2, Math.floor(k / .24)) : Math.floor(this.s.t * 14) % 4), [w, h] = propSize(n), Y = this.a.y - c.off - cam.y, up = this.part === 'form' ? (1 - ease(clamp(k * 2.2))) * 22 : 0;
    for (const q of this.streaks) { ctx.globalAlpha = .55 * Math.sin(q.t / .42 * Math.PI); ctx.fillStyle = '#fff0c0'; ctx.fillRect(q.x - (this.dir > 0 ? q.l : 0) - cam.x, q.y - cam.y, q.l, .7); } ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'lighter'; glow(ctx, this.x - cam.x, Y - h / 2, 70 + h * .3, '#c8862a', this.part === 'run' ? .6 : k * .5); ctx.globalCompositeOperation = 'source-over'; ctx.save(); ctx.beginPath(); ctx.rect(0, 0, view.ww + 9, this.a.y + 1 - cam.y); ctx.clip(); drawProp(ctx, n, this.x - w / 2 - cam.x, Y - h + up * (c.off ? -1 : 1) + (this.part === 'form' && k > .8 ? Math.sin(this.t * 70) * .7 : 0), this.dir < 0); ctx.restore();
  }
}
/** 권능을 쓰는 동안 거신을 두르는 새끼줄 고리. 무엇이든 튕겨 낸다. t: 두른 뒤 흐른 시간, hit: 막아 낸 뒤 번쩍이는 시간, k: 남은 정도 */
export function drawBraid(ctx, x, y, t, hit, k) {
  const g = clamp(t / .3), a = g * k, h = clamp(hit / .34), r = (60 + (1 - k) * 30 + (1 - g) * 36) * U, cy = y - 36; if (a <= 0) return; ctx.globalCompositeOperation = 'lighter'; glow(ctx, x, cy, 96, '#c8862a', a * (.4 + h * .5)); ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = a; const n = 150, at = (i, d, w, c) => { const q = i / n * 6.283, X = Math.round(Math.cos(q) * d - w / 2), Y = Math.round(Math.sin(q) * d * .92 - w / 2); if (cy * U + Y > y * U) return; ctx.fillStyle = c; ctx.dots(x, cy, X, Y, w, w); };
  for (let i = 0; i < n; i++) at(i, r, 11, '#2a1d18'); for (const s of [0, 1]) for (let i = 0; i < n; i++) { const q = i / n * 6.283 * 14 + t * 3 + s * Math.PI, up = Math.cos(q) > -.2; if (up) at(i, r + Math.sin(q) * 3.4, 5, h > .3 ? '#fff6dc' : s ? '#dfa957' : '#b57e3e'); if (up && Math.cos(q) > .5) at(i, r + Math.sin(q) * 3.4 - 1, 2, h > .1 ? '#fffbe0' : '#f5d28b'); }          // 두 가닥으로 꼰 새끼줄
  for (let i = 0; i < 26; i++) { const q = (i * 5.77 + Math.floor(t * 6) % 2) % n; for (let j = 0; j < 4 + i % 3; j++) at(q - j * .5, r + 6 + j * 2, 2, j < 2 ? '#b57e3e' : '#f5d28b'); } ctx.globalAlpha = 1;
}
