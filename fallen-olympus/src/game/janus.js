// 첫 보스: 마지막 역장, 야누스
import { JANUS as J } from './tuning.js';
import { atlas, drawChar, drawProp, glow } from '../core/assets.js';
import { sfx } from '../core/audio.js';

const sign = Math.sign, abs = Math.abs;
export class Janus {
  name = '마지막 역장, 야누스'; vx = 0; face = 1; t = 0; st = 'idle'; stT = 0; flash = 0; hp = J.hp; hpLag = J.hp; max = J.hp; phase = 1; alive = true; hidden = 0; cd = .8; crowd = null; fists = []; side = 0; ghosts = []; n = 0; doorsOpen = false; doorGlow = [0, 0]; turns = 0;
  /** arena: {x0, x1, y} px */
  constructor(x, arena) { this.w = J.w; this.h = J.h; this.a = arena; this.x = x - J.w / 2; this.mid = (arena.x0 + arena.x1) / 2; }
  get cx() { return this.x + this.w / 2; } get cy() { return this.y + this.h / 2; } get foot() { return this.a.y; } get y() { return this.a.y - this.h; }
  set(s) { this.st = s; this.stT = 0; }
  // 쇠뱀으로 직접 무는 것도 가능하다. 단, 두 얼굴이 모두 보고 있는 동안은 막힌다
  canHook() { return this.alive && !this.hidden && this.st !== 'arms'; }
  hookAt() { return { x: this.cx, y: this.cy - 6 }; }
  onHook() { return 'zip'; }

  hurt(n, kx, ky, { heavy = false, stage, from = 0 }) {
    if (this.hidden || !this.alive) return 'block';
    if (this.st === 'arms') { sfx('deny'); stage.fx.sparks(this.cx + sign(from - this.cx) * 14, this.cy, '#ffd9a0', 8); stage.once('arms', () => stage.say2('두 얼굴이 양쪽을 다 보고 있다. 문으로 쇠뱀을 보낸다')); return 'block'; }
    const back = this.st === 'stuck' && sign(from - this.cx) !== this.face; n = Math.round(n * (this.st === 'daze' ? 1.4 : back ? 1.5 : 1)); this.hit(n, stage, heavy || back); return 'hit';
  }
  hit(n, stage, big) {
    this.hp = Math.max(0, this.hp - n); this.flash = .08; stage.fx.pop(this.cx, this.y - 6, n, big ? '#7fe8d6' : '#eafff6'); sfx('hit');
    if (!this.hp) { this.alive = false; this.crowd = null; this.fists = []; stage.freeze(.28); stage.shake(7); sfx('crack'); stage.onBossDown(); }
  }
  /** 쇠뱀 머리가 반대편 문에서 나와 뻗는 중. 닿으면 true */
  snaked(f, dir, stage) {
    if (!this.alive || this.hidden || abs(f.x - this.cx) > 20) return false; const open = this.st === 'arms'; stage.fx.spark(f.x, f.y); stage.fx.sparks(f.x, f.y, '#7fe8d6', 16); stage.freeze(.1); stage.shake(5);
    if (open) { this.set('daze'); this.face = -dir; this.vx = dir * 40; sfx('wrong'); this.hit(30, stage, true); } else this.hit(12, stage, false); return true;
  }

  update(dt, stage) {
    const p = stage.player; this.t += dt; this.stT += dt; this.flash = Math.max(0, this.flash - dt); this.hpLag += (this.hp - this.hpLag) * Math.min(1, dt * 3); this.doorGlow = this.doorGlow.map(g => Math.max(0, g - dt * 1.6));
    if (!this.alive) return; if (p.dead) { this.vx = 0; if (this.st !== 'arms') this.set('idle'); this.crowd = null; this.fists = []; return; }
    this.think(dt, stage, p); this.x = Math.max(this.a.x0 + 4, Math.min(this.a.x1 - this.w - 4, this.x + this.vx * dt)); this.runCrowd(dt, stage, p); this.runFists(dt, stage, p);
    if (abs(this.vx) > 200 && (this.gt = (this.gt || 0) + dt) > .03) { this.gt = 0; this.ghosts.push({ x: this.cx, a: this.pose(), f: this.face, l: .2 }); } this.ghosts = this.ghosts.filter(g => (g.l -= dt) > 0);
  }
  think(dt, stage, p) {
    const dx = p.cx - this.cx, d = abs(dx), low = this.hp < this.max * (this.phase === 1 ? .75 : .25);
    switch (this.st) {
      case 'idle': {
        this.face = sign(dx) || this.face; this.vx = d > 150 ? this.face * 60 : 0;
        if (this.phase === 1 && this.hp <= this.max * .5) { this.phase = 2; this.set('center'); return; }
        if (this.stT > this.cd) { this.n++; if (this.phase === 2 && this.n % 3 === 1) this.set('center'); else if (this.n % 2 || d > 230) { this.set('ticket'); this.done = false; } else this.wind(low ? 2 : 1); } return;
      }
      case 'ticket':                                                    // 표를 끊으면 그쪽 개찰구에 초록불
        this.vx = 0; if (!this.done && this.stT > .42) { this.done = true; this.side = Math.random() < .5 ? -1 : 1; sfx('punch'); stage.fx.tickets(this.cx + this.face * 30, this.y - 10); stage.gateLamp(this.side, 1); setGreen(); }
        if (this.stT > .85) { this.set('gone'); stage.fx.tickets(this.cx, this.cy, 26); stage.fx.smoke(this.cx, this.cy, 20, ['#1f1b38', '#4a4478', '#cfc9ac']); this.hidden = 1; this.crowdIn = .38; } return;
      case 'gone':
        this.vx = 0; if (this.crowdIn > 0 && (this.crowdIn -= dt) <= 0) { const x = this.side < 0 ? this.a.x0 : this.a.x1; this.crowd = { dir: -this.side, x, n: 5, t: 0 }; sfx('crowd'); stage.shake(2); this.x = x - this.w / 2 + this.side * 160; }
        if (this.crowd) { this.face = -this.side; this.x = this.crowd.x - this.w / 2 + this.side * (5 * 20 + 52); if ((this.cx - (this.side < 0 ? this.a.x0 : this.a.x1)) * -this.side > 14) { this.hidden = 0; this.set('chase'); } } return;
      case 'chase':                                                     // 무리 맨 뒤에 따라온다
        this.vx = this.face * 262; if ((this.cx - p.cx) * this.face > -96 || (this.face > 0 ? this.a.x1 - this.cx : this.cx - this.a.x0) < 60) { this.wind(low ? 2 : 1); } return;
      case 'wind': this.vx *= 1 - 12 * dt; if (this.stT > .46) { this.set('snip'); this.done = false; this.vx = this.face * 440; sfx('heavy'); } return;
      case 'snip': {
        if (this.stT > .12) this.vx *= 1 - 16 * dt; const b = this.box = { x: this.face > 0 ? this.cx : this.cx - 92, y: this.foot - 78, w: 92, h: 70 }; if (this.stT < .16 && !this.done && stage.overlap(b, p) && p.damage(J.dmg, this.face, stage)) this.done = true;
        if (this.stT > .24) { this.box = null; if (--this.combo > 0) { this.face = sign(p.cx - this.cx) || this.face; this.set('wind'); this.stT = .12; } else { this.set('stuck'); sfx('punch'); stage.shake(3); stage.fx.dust(this.cx + this.face * 50, this.foot); } } return;
      }
      case 'stuck': this.vx *= 1 - 12 * dt; if (this.stT > J.stuck) { this.set('idle'); this.cd = low ? .35 : .6; } return;
      case 'center': {                                                  // 두 문 사이로 걸어가 팔을 벌린다
        const m = this.mid - this.cx; this.face = sign(m) || this.face; this.vx = abs(m) > 6 ? this.face * 170 : 0;
        if (!this.vx) { this.set('arms'); this.face = 1; this.k = 0; this.next = 1.1; this.doorsOpen = true; this.doorGlow = [1, 1]; stage.openDoors(true); sfx('seal'); stage.shake(4); stage.once('doors', () => stage.say2('왼쪽 문으로 들어간 것이 오른쪽 문에서 나온다')); } return;
      }
      case 'arms':                                                      // 문 너머로 주먹을 보낸다
        this.vx = 0; this.next -= dt; if (this.pull) { this.pull.t += dt; if (!this.pull.out && this.pull.t > .5) { this.pull.out = true; const s = this.pull.s, x = s < 0 ? this.a.x1 : this.a.x0; this.doorGlow[s < 0 ? 0 : 1] = 1; this.doorGlow[s < 0 ? 1 : 0] = 1; this.fists.push({ x, dir: s, y: this.foot - (this.pull.high ? 66 : 20), t: 0 }); sfx('dash'); } if (this.pull.t > .8) this.pull = null; }
        else if (this.next <= 0) { if (this.k >= (low ? 7 : 5)) { this.set('idle'); this.cd = .2; this.n = 1; return; } this.k++; this.pull = { s: this.k % 2 ? (Math.random() < .5 ? -1 : 1) : -(this.last || 1), high: Math.random() < .32, t: 0 }; this.last = this.pull.s; this.next = low ? .28 : .5; sfx('strap'); } return;
      case 'daze': this.pull = null; this.vx *= 1 - 5 * dt; if (this.stT > J.daze) { this.set('idle'); this.cd = .3; this.n = 1; } return;
    }
    function setGreen() { sfx('green'); }
  }
  wind(n) { this.combo = n; this.set('wind'); this.vx *= .3; sfx('strap'); }
  runCrowd(dt, stage, p) {
    const c = this.crowd; if (!c) return; c.t += dt; c.x += c.dir * 262 * dt; if (Math.random() < dt * 20) sfx('step');
    for (let i = 0; i < c.n; i++) { const x = c.x - c.dir * i * 20; if (x < this.a.x0 - 4 || x > this.a.x1 + 4) continue; if (stage.overlap({ x: x - 7, y: this.foot - 40, w: 14, h: 40 }, p)) p.damage(J.crowd, c.dir, stage); }
    if ((c.dir > 0 ? c.x - c.n * 20 > this.a.x1 : c.x + c.n * 20 < this.a.x0)) { this.crowd = null; stage.gateLamp(0, 0); }
  }
  runFists(dt, stage, p) { for (const f of this.fists) { f.t += dt; f.x += f.dir * 350 * dt; if (!f.done && stage.overlap({ x: f.x - 18, y: f.y - 11, w: 36, h: 22 }, p) && p.damage(J.fist, f.dir, stage)) f.done = true; if (f.x < this.a.x0 || f.x > this.a.x1) { if (f.t > .3) { f.gone = 1; stage.fx.sparks(f.x, f.y, '#5fd8c4', 8); this.doorGlow[f.x < this.mid ? 0 : 1] = .8; } } } this.fists = this.fists.filter(f => !f.gone); }

  pose() {
    const t = this.stT; switch (this.st) {
      case 'ticket': return ['ticket', t < .12 ? 0 : t < .42 ? 1 : t < .6 ? 2 : 3]; case 'wind': return ['wind', t < .1 ? 0 : t < .32 ? 1 : 2]; case 'snip': return ['snip', t < .04 ? 0 : t < .12 ? 1 : t < .2 ? 2 : 3]; case 'stuck': return ['stuck', this.t * 3 % 2]; case 'daze': return ['daze', this.t * 3 % 2];
      case 'arms': if (this.pull) return [this.pull.s * this.face > 0 ? 'punchF' : 'punchB', this.pull.out ? 1 : 0]; return ['arms', t < .12 ? 0 : t < .26 ? 1 : 2 + this.t * 2 % 2];
    } return abs(this.vx) > 10 ? ['walk', this.t * Math.max(6, abs(this.vx) / 15)] : ['idle', this.t * 5];
  }
  draw(ctx, cam) {
    const y = this.foot - cam.y, c = this.crowd; for (const g of this.ghosts) drawChar(ctx, 'janus', g.a[0], g.a[1], g.x - cam.x, y, g.f, { sheet: '_ghost', alpha: g.l * 2 });
    if (!this.hidden) { const [a, f] = this.pose(); drawChar(ctx, 'janus', a, f, this.cx - cam.x, y, this.face, { sheet: this.flash > 0 ? '_white' : '' }); if (this.flash <= 0) drawEyes(ctx, cam, this.cx, this.foot, this.face, a, f, 1); if (this.st === 'daze') for (let i = 0; i < 4; i++) { const q = this.t * 5 + i * 1.57; ctx.fillStyle = i % 2 ? '#e6c559' : '#7fe8d6'; ctx.fillRect(Math.round(this.cx - cam.x + Math.cos(q) * 18), Math.round(this.y - cam.y - 10 + Math.sin(q) * 4), 3, 3); } }
    if (c) for (let i = c.n - 1; i >= 0; i--) { const x = c.x - c.dir * i * 20, al = Math.min(1, Math.max(0, (x - this.a.x0) / 22), Math.max(0, (this.a.x1 - x) / 22)); if (al > .02) drawChar(ctx, 'shade', 'run' + i % 3, c.t * 15 + i * 3, x - cam.x, y, c.dir, { alpha: al }); }
    for (const f of this.fists) { drawProp(ctx, 'fist', f.x - 23 - cam.x, f.y - 13 - cam.y, f.dir < 0); }
    if (this.pull && !this.pull.out) { const s = this.pull.s, x = (s < 0 ? this.a.x1 : this.a.x0) + s * 14, yy = this.foot - (this.pull.high ? 66 : 20); ctx.globalCompositeOperation = 'lighter'; glow(ctx, x - cam.x, yy - cam.y, 26, '#ff5a3c', Math.min(1, this.pull.t * 3)); ctx.globalCompositeOperation = 'source-over'; }       // 나올 자리
  }
}
/** 앞뒤 얼굴의 눈빛 */
export function drawEyes(ctx, cam, x, foot, face, anim, frame, back) {
  const an = atlas.chars.janus.anims[anim], p = an.pts[/^(walk|idle)/.test(anim) ? (frame | 0) % an.n : Math.min(an.n - 1, frame | 0)]; ctx.globalCompositeOperation = 'lighter';
  for (const [k, on] of [['eyeF', 1], ['eyeB', back]]) if (on > 0) { const X = Math.round(x + p[k][0] * face - cam.x), Y = Math.round(foot + p[k][1] - cam.y); glow(ctx, X, Y, 10, '#e6c559', on * .8); ctx.fillStyle = '#fff3b8'; ctx.globalAlpha = on; ctx.fillRect(X - 1, Y, 2, 1); ctx.globalAlpha = 1; } ctx.globalCompositeOperation = 'source-over';
}
