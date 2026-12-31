// 3스테이지 중간보스: 까마귀들의 우두머리, 뤼키오스. 머리 위에서 내리꽂힌 부리가 무대 바닥에 박히면 틈이 난다.
// 금빛 월계관에 매인 현이 그를 붙들고 있다. 체력이 반 남으면 주저앉으려는 그를 현이 다시 끌어올린다
import { LYKEIOS as A, TILE as T } from './tuning.js';
import { anchor, drawChar, glow } from '../core/assets.js';
import { cord, drawCord, shine, CORD } from './thread.js';
import { view } from '../core/view.js';
import { sfx } from '../core/audio.js';

const abs = Math.abs, sign = Math.sign, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), ease = k => k * k * (3 - 2 * k), DOWN = ['#15131f', '#262340', '#4a4570', '#d9992b'];
// dive: 내리꽂기, skim: 바닥 훑기, volley: 깃털 뿌리기, flock: 울음으로 떼를 부른다, swoop: 활처럼 휘어 날아 훑는다
const SEQ1 = ['dive', 'volley', 'skim', 'dive', 'flock', 'volley', 'dive', 'skim'], SEQ2 = ['swoop', 'volley', 'dive', 'flock', 'skim', 'dive', 'volley', 'swoop', 'flock', 'dive'];
const AIR = ['hover', 'up', 'dive', 'out', 'warn', 'skim', 'volley', 'arc', 'swoop', 'fall', 'go'];

/** 뿌린 깃. 빗나가면 잠깐 바닥에 꽂혀 있다가 사라진다. 베어 낼 수 있다 */
export class Plume {
  w = 10; h = 10; alive = true; st = 'fly'; t = 0; stT = 0;
  constructor(x, y, dx, dy, speed = 430, wait = 0) { Object.assign(this, { px: x, py: y, dx, dy, speed, wait }); this.sync(); }
  sync() { this.x = this.px - 5; this.y = this.py - 5; } get cx() { return this.px; } get cy() { return this.py; }
  parry(stage) { if (this.st !== 'fly') return false; this.alive = false; plume(stage, this.px, this.py, 5); sfx('clink', .5); return true; }
  update(dt, stage) {
    this.t += dt; this.stT += dt; if (this.wait > 0) { this.wait -= dt; return; } if (this.st === 'stuck') { if (this.stT > 1.1) this.alive = false; return; } const p = stage.player; this.px += this.dx * this.speed * dt; this.py += this.dy * this.speed * dt; this.sync();
    if (!p.dead && stage.overlap({ x: this.px - 4, y: this.py - 4, w: 8, h: 8 }, p) && p.damage(A.plume, sign(this.dx) || 1, stage)) { this.alive = false; plume(stage, this.px, this.py, 6); return; }
    if (stage.map.solidPx(this.px, this.py) || this.t > 3) { this.st = 'stuck'; this.stT = 0; sfx('thunk', .28); stage.fx.sparks(this.px, this.py, CORD[3], 3, 70); }
  }
  draw(ctx, cam) {
    if (this.wait > 0) return; const g = ctx.g, U = ctx.U, al = this.st === 'stuck' ? clamp((1.1 - this.stT) * 3, 0, 1) : 1, L = 19, n = Math.round(L * U), X = (this.px - cam.x) * U, Y = (this.py - cam.y) * U, jig = this.st === 'stuck' && this.stT < .3 ? Math.sin(this.stT * 80) * 3 * (1 - this.stT / .3) : 0; g.globalAlpha = al;
    for (let k = 1; k >= 0; k--) for (let i = 0; i <= n; i++) { const u = i / n, w = Math.round((u < .3 ? 1 + u * 8 : 3.4 - (u - .3) * 2.6) + k), x = Math.round(X - this.dx * i + this.dy * jig * u), y = Math.round(Y - this.dy * i - this.dx * jig * u); g.fillStyle = k ? '#0b0a12' : u < .22 ? '#f9c31e' : u < .34 ? '#fbea74' : u > .8 ? '#aeaad4' : '#322e50'; abs(this.dx) > abs(this.dy) ? g.fillRect(x, y - (w >> 1), 1, w) : g.fillRect(x - (w >> 1), y, w, 1); }
    g.globalAlpha = 1; if (this.st === 'fly') shine(ctx, () => glow(ctx, this.px - cam.x, this.py - cam.y, 14, '#d9992b', .6));
  }
}
/** 울음에 불려 나온 까마귀 한 마리. 정해진 높이로 무대를 가로지른다 */
class Flier {
  w = 26; h = 22; alive = true; t = Math.random();
  constructor(x, foot, dir, v, wait) { Object.assign(this, { px: x, fy: foot, dir, v, wait }); this.sync(); }
  sync() { this.x = this.px - 13; this.y = this.fy - 24; } get cx() { return this.px; } get cy() { return this.fy - 13; }
  parry(stage) { if (this.wait > 0) return false; this.alive = false; plume(stage, this.px, this.cy, 9); sfx('crack', .5); return true; }
  update(dt, stage) { if ((this.wait -= dt) > 0) return; this.t += dt; const p = stage.player; this.px += this.dir * this.v * dt; this.sync(); if (!p.dead && stage.overlap({ x: this.x + 4, y: this.y + 4, w: 18, h: 14 }, p)) p.damage(A.crow, this.dir, stage); if (Math.random() < dt * 5) plume(stage, this.px, this.cy, 1); if (this.dir > 0 ? this.px > this.end : this.px < this.end) this.alive = false; }
  draw(ctx, cam) { if (this.wait > 0) return; const x = this.px - cam.x, y = this.fy + Math.sin(this.t * 9) * 2 - cam.y; drawChar(ctx, 'crow', 'fly', Math.floor(this.t * 15) % 6, x, y, this.dir); shine(ctx, () => glow(ctx, x + this.dir * 14, y - 16, 12, '#f9c31e', .8)); }
}
/** 흩날리는 잔깃 */
export function plume(stage, x, y, n = 10, wide = 14, c = DOWN) { for (let i = 0; i < n; i++) stage.fx.p.push({ x: x + (Math.random() - .5) * wide, y: y + (Math.random() - .5) * wide, vx: (Math.random() - .5) * 90, vy: -50 + Math.random() * 60, g: 40 + Math.random() * 40, l: .7 + Math.random() * 1.1, c: c[Math.random() * c.length | 0], z: 1 + (Math.random() * 3 | 0) }); }

export class Lykeios {
  name = '우두머리, 뤼키오스'; mini = true;
  skin = { key: 'K', cool: ['#3a2c68', '#7a68b8', '#d8d0f6'], hot: ['#8a5a1c', '#e0a030', '#fff0b0'] };
  hp = A.hp; hpLag = A.hp; max = A.hp; phase = 1; alive = true; hot = false; deadT = 0; flash = 0; st = 'sit'; stT = 0; t = 0; face = -1; cd = 1.1; m = 0; hurtSum = 0; bit = 0; vx = 0; vy = 0; hidden = false; left = 0; pose_ = null; shade = null; eyes = []; wind = 0; pull = 0; cut = 0; mad = 0;                    // mad: 이어 맞고 되받아치는 날개
  /** arena: { x0, x1, y }, perch: [x, y] 까마귀가 앉는 나무 */
  constructor(arena, perch) { this.a = arena; this.perch = perch; [this.px, this.fy] = perch; this.rail = this.px; this.top = arena.y - 214; }
  get two() { return this.phase === 2; } get air() { return AIR.includes(this.st); }
  get w() { return this.air ? 58 : 46; } get h() { return this.air ? 44 : 62; } get x() { return this.px - this.w / 2 + this.face * 6; } get y() { return this.fy - this.h; } get cx() { return this.px + this.face * 4; } get cy() { return this.fy - this.h / 2; } get foot() { return this.fy; }
  /** 무대가 거의 다 보이게, 둘 사이에서 가운데 쪽으로 당겨 잡는다 */
  camX(p) { const mid = (this.a.x0 + this.a.x1) / 2; return clamp((p.cx * 2 + mid + (this.hidden ? mid : clamp(this.px, this.a.x0, this.a.x1))) / 4, p.cx - 170, p.cx + 170); }
  set(s) { this.st = s; this.stT = 0; this.did = false; this.box = null; }
  at(k) { const [a, f] = this.pose(), q = anchor('lykeios', a, f, k) || [0, -40]; return [this.px + q[0] * this.face, this.fy + q[1]]; }
  /** 부리 끝에서 발까지의 거리. 부리가 박힌 자리를 붙들고 몸만 움직일 때 쓴다 */
  beak(a, f) { const q = anchor('lykeios', a, f, 'beak') || [28, 4]; return [q[0] * this.face, q[1]]; }
  inside(x, d = 34) { return clamp(x, this.a.x0 + d, this.a.x1 - d); }

  canHook() { return this.alive && this.bit <= 0 && !this.hidden && ['hover', 'stand', 'land', 'stuck', 'caw', 'volley', 'slap', 'daze'].includes(this.st); }
  hookAt() { return { x: this.px + this.face * 8, y: this.cy - 4 }; }
  /** 떠 있을 때 케우스가 물면 바닥으로 끌려 내려온다 */
  onHook(stage) { this.bit = A.bite; if (this.st === 'stuck' || this.st === 'daze') return 'zip'; this.shade = null; this.vx = 0; this.vy = -40; this.set('fall'); sfx('croak', .7, 1.3); plume(stage, this.px, this.cy, 14, 40); return 'zip'; }

  hurt(n, kx, ky, { heavy = false, stage }) {
    if (!this.alive || ['rage', 'sit', 'cut'].includes(this.st)) return ''; const open = this.st === 'stuck' || this.st === 'daze'; if (open) n = Math.round(n * 1.2); this.flash = .08; sfx('hit'); stage.fx.pop(this.px, this.fy - 84, n, open ? '#ffd66b' : heavy ? '#7fe8d6' : '#eafff6'); plume(stage, this.cx, this.cy, heavy ? 7 : 3, 24);
    this.hp = Math.max(0, this.hp - n); if (!this.hp) { this.alive = false; this.shade = null; this.hidden = false; this.set('cut'); stage.freeze(.24); stage.shake(7); stage.shots = []; stage.onBossDown(); return 'hit'; }
    if (this.phase === 1 && this.hp <= this.max / 2) { this.hp = this.max / 2; this.phase = 2; this.rageUp(stage); return 'hit'; }
    if (!open) { this.hurtSum += n; if (this.hurtSum >= A.poise && ['hover', 'stand', 'land'].includes(this.st)) { this.hurtSum = 0; this.spite(stage); } } return 'hit';
  }

  update(dt, stage) {
    const p = stage.player; this.t += dt; this.stT += dt; this.flash = Math.max(0, this.flash - dt); this.bit = Math.max(0, this.bit - dt); this.pull = Math.max(0, this.pull - dt * 1.4); this.hpLag += (this.hp - this.hpLag) * Math.min(1, dt * 3); this.hurtSum = Math.max(0, this.hurtSum - dt * 12); this.rail += (clamp(this.px, this.a.x0 + 20, this.a.x1 - 20) - this.rail) * Math.min(1, dt * 2.4); for (const e of this.eyes) e.t -= dt; this.eyes = this.eyes.filter(e => e.t > 0);
    if (!this.alive) { this.deadT += dt; return; } if (this.st === 'sit' || this.st === 'cut') return; if (this.st === 'rage') { this.rage(dt, stage); return; }
    if (p.dead || stage.cutscene) { if (this.st !== 'hover') { this.hidden = false; this.shade = null; this.set('hover'); this.fy = Math.min(this.fy, this.a.y - A.home); this.px = this.inside(this.px); } this.cd = 1; this.float(dt, this.px, this.a.y - A.home); return; }
    this.think(dt, stage, p);
  }
  float(dt, x, y, k = 3) { const vx = clamp((x - this.px) * k, -190, 190), vy = clamp((y + Math.sin(this.t * 4.6) * 3 - this.fy) * k, -260, 260); this.vx += (vx - this.vx) * Math.min(1, dt * 5); this.vy += (vy - this.vy) * Math.min(1, dt * 7); this.px += this.vx * dt; this.fy += this.vy * dt; if ((this.beatT = (this.beatT || 0) - dt) < 0) { this.beatT = .56; sfx('flap', .55, .7); } }
  /** 날갯짓 한 번이 이어지는 동안 가려는 쪽으로 날아간다. 도착하면 참 */
  fly(dt, x, y, v) { const dx = x - this.px, dy = y - this.fy, d = Math.hypot(dx, dy), s = v * dt; if ((this.beatT = (this.beatT || 0) - dt) < 0) { this.beatT = .3; sfx('flap', .6, .7); } if (d <= s) { this.px = x; this.fy = y; return true; } this.px += dx / d * s; this.fy += dy / d * s; if (abs(dx) > 8) this.face = sign(dx); return false; }

  think(dt, stage, p) {
    const two = this.two, dx = p.cx - this.px, dist = abs(dx), Y = this.a.y; this.box = null;
    switch (this.st) {
      case 'hover': {                                                  // 조금 떨어진 자리에서 눈을 떼지 않는다
        if (dist > 10) this.face = sign(dx); const side = sign(this.px - p.cx) || 1, room = side > 0 ? this.a.x1 - p.cx : p.cx - this.a.x0, x = this.inside(p.cx + (room > 150 ? side : -side) * 118, 50); this.float(dt, x, Y - A.home); this.cd -= dt; if (this.cd <= 0) this.play(stage, p); return;
      }
      case 'up': {                                                     // 천장 위로 사라진다
        this.fy -= (120 + this.stT * 1500) * dt; this.px += this.face * 40 * dt; if (this.fy > Y - 330) return; this.hidden = true; if (this.sweep) { this.route(p, this.sweep, .85); this.sweep = 0; return; } this.shade = { x: p.cx, k: 0, lock: false }; this.set('mark'); return;
      }
      case 'mark': {                                                   // 그림자만 바닥을 따라다닌다. 다 모이면 멈추고, 그 자리로 떨어진다
        const s = this.shade, w = this.quick ? .62 : two ? .8 : 1.02, lock = .3; s.k = clamp(this.stT / w, 0, 1); if (this.stT < w - lock) s.x += clamp((this.inside(p.cx + p.vx * .16, 46) - s.x) * 9 * dt, -330 * dt, 330 * dt); else if (!s.lock) { s.lock = true; sfx('swoop'); sfx('croak', .35, 1.5); } if (this.stT < w) return;
        const d = s.x - p.cx > 6 ? -1 : s.x - p.cx < -6 ? 1 : p.face; this.face = s.x + d * 40 > this.a.x1 - 20 ? -1 : s.x - 40 < this.a.x0 + 20 && d < 0 ? 1 : d; if (this.quick) this.face = -this.turnd || this.face; const b = this.beak('dive', 1); this.goal = [s.x - b[0], Y + 5 - b[1]]; this.from = [this.goal[0] - this.face * 170, this.goal[1] - 300]; [this.px, this.fy] = this.from; this.hidden = false; this.set('dive'); return;
      }
      case 'dive': {
        const k = clamp(this.stT / .3, 0, 1); this.px = this.from[0] + (this.goal[0] - this.from[0]) * k; this.fy = this.from[1] + (this.goal[1] - this.from[1]) * k; const b = this.beak('dive', 1); this.box = { x: this.px + b[0] - 22, y: this.fy + b[1] - 46, w: 44, h: 46 }; if (!this.hit && k > .5 && !p.dead && stage.overlap(this.box, p) && p.damage(A.dive, this.face, stage)) this.hit = true; if (Math.random() < dt * 90) plume(stage, this.px, this.fy - 30, 1); if (k < 1) return;
        this.spot = this.shade.x; this.shade = null; stage.shake(7); sfx('thump'); sfx('thunk'); for (let i = 0; i < 18; i++) stage.fx.p.push({ x: this.spot + (Math.random() - .5) * 16, y: Y - 2, vx: (Math.random() - .5) * 190, vy: -70 - Math.random() * 170, g: 620, l: .5 + Math.random() * .6, c: ['#cf9a62', '#99694a', '#6e4a3a', '#f2cd8c'][i % 4], z: 1 + i % 3 }); stage.fx.dust(this.spot - 14, Y); stage.fx.dust(this.spot + 14, Y); this.set('stuck'); this.hold(0); return;
      }
      case 'stuck': {                                                  // 부리는 그 자리에 박힌 채, 발로 버티고 날갯짓을 해서 뽑는다
        const n = Math.floor(this.stT * 7) % 4, end = this.left > 0 ? .5 : two ? A.stuck * .8 : A.stuck; this.hold(n); if (n === 2 && this.tug !== 1) { this.tug = 1; sfx('flap', .8, .7); stage.fx.dust(this.spot, Y); } else if (n !== 2) this.tug = 0; if (this.stT < end) return;
        sfx('snap', .5, .7); stage.fx.sparks(this.spot, Y - 3, '#cf9a62', 8, 130); this.hurtSum = 0; if (this.left > 0) { this.left--; this.quick = 1; this.turnd = this.face; this.set('up'); return; } this.quick = 0; if (dist < 84 && !two) { this.set('land'); return; } this.set('hop'); this.x0 = this.px; this.x1 = this.inside(this.px - this.face * 64); return;
      }
      case 'hop': { const k = clamp((this.stT - .08) / .34, 0, 1); this.px = this.x0 + (this.x1 - this.x0) * k; this.fy = Y - Math.sin(k * Math.PI) * 22; if (k >= 1) { this.fy = Y; this.set('land'); sfx('land', .6); stage.fx.dust(this.px, Y); } return; }
      case 'land': this.fy = Y; if (this.stT > .24) { this.slaps = 0; this.set('stand'); this.rest = two ? .7 : 1.05; } return;
      case 'stand': {                                                  // 땅에 내려앉아 있는 동안 다가서면 날개로 친다. 두 번 치면 날아오른다
        this.fy = Y; if (dist > 14) this.face = sign(dx); if (dist < 78 && p.foot > Y - 60 && this.stT > .22 && this.slaps < 2) { this.slaps++; this.set('slap'); sfx('hush', .6); return; } if (this.stT > this.rest) { this.set('hover'); this.vy = -120; this.cd = two ? .45 : .8; sfx('wings', .6); } return;
      }
      case 'slap': {
        const t = this.stT; this.fy = Y; if (t < .3 && dist > 14) this.face = sign(dx); if (t > .46 && !this.swung) { this.swung = 1; sfx('swing'); sfx('swoop', .7); stage.shake(2); } if (t > .46 && t < .62) { this.box = { x: this.face > 0 ? this.px + 6 : this.px - 94, y: Y - 58, w: 88, h: 58 }; if (!this.did && stage.overlap(this.box, p) && p.damage(this.mad ? A.spite : A.slap, this.face, stage)) { this.did = true; p.vx = this.face * (this.mad ? 340 : 260); } } if (t > 1.12) { this.swung = this.mad = 0; this.did = false; this.set('stand'); this.rest = .3; } return;
      }
      case 'out': {                                                    // 무대 밖으로 나갔다가, 눈이 빛난 높이로 가로지른다
        if (!this.fly(dt, this.gate, Y - 96, 360 + this.stT * 500)) return; this.hidden = true; this.set('warn'); const e = this.way > 0 ? this.a.x0 + 12 : this.a.x1 - 12; this.eyes.push({ x: e, y: Y - (this.high ? 88 : 40), t: this.wait, n: this.wait, big: 1 }); sfx('croak', .5, 1.2); return;
      }
      case 'warn': { this.px = this.gate; if (Math.random() < dt * 26) stage.fx.p.push({ x: this.way > 0 ? this.a.x0 + 6 : this.a.x1 - 6, y: Y - (this.high ? 60 : 8) - Math.random() * 46, vx: this.way * (120 + Math.random() * 160), vy: 0, g: 20, l: .5, c: DOWN[Math.random() * 4 | 0], z: 2 }); if (this.stT < this.wait) return; this.fy = this.high ? Y - 58 : Y - 3; this.face = this.way; this.hidden = false; this.set('skim'); sfx('sweep', .9, 1.3); return; }
      case 'skim': {
        const v = two ? 520 : 455; this.px += this.way * v * dt; this.box = { x: this.px - 40 + this.way * 8, y: this.fy - 42, w: 80, h: 40 }; if (!this.did && !p.dead && stage.overlap(this.box, p) && p.damage(A.skim, this.way, stage)) this.did = true; if (!this.high && Math.random() < dt * 30) stage.fx.dust(this.px - this.way * 30, Y); if (Math.random() < dt * 30) plume(stage, this.px, this.fy - 24, 1);
        if (this.way > 0 ? this.px < this.a.x1 + 90 : this.px > this.a.x0 - 90) return; if (this.left > 0) { this.left--; this.high = !this.high; this.way *= -1; this.gate = this.px; this.wait = .62; this.hidden = true; this.set('warn'); this.eyes.push({ x: this.way > 0 ? this.a.x0 + 12 : this.a.x1 - 12, y: Y - (this.high ? 88 : 40), t: this.wait, n: this.wait, big: 1 }); sfx('croak', .5, 1.4); return; } this.back(stage); return;
      }
      case 'volley': {
        const t = this.stT, rel = this.again ? .4 : .62; if (t < rel) { if (dist > 10) this.face = sign(dx); this.float(dt, this.inside(p.cx - this.face * 150, 40), Y - 84, 2.4); if (t > rel - .2 && !this.tel) { this.tel = 1; sfx('lock', .6, .8); } return; } this.vy *= .9; this.vx *= .9; if (!this.shot) { this.shot = 1; this.tel = 0; this.spray(stage, p); }
        if (t > rel + (this.left ? .34 : .62)) { this.shot = 0; if (this.left > 0) { this.left--; this.again = 1; this.set('volley'); return; } this.again = 0; if (Math.random() < .5) { this.set('go'); this.goal = [this.inside(this.px), Y]; } else { this.set('hover'); this.cd = two ? .5 : .9; } } return;
      }
      case 'go': if (this.fly(dt, ...this.goal, 210)) { this.set('land'); sfx('land', .6); stage.fx.dust(this.px, Y); } return;
      case 'perch': if (this.fly(dt, ...this.perch, 330)) { this.face = sign(dx) || 1; this.set('caw'); this.n = 0; } return;
      case 'caw': { [this.px, this.fy] = this.perch; if (dist > 10) this.face = sign(dx); const W = this.waves; if (this.stT > .3 && this.n === 0) { this.n = 1; sfx('croak'); stage.shake(3); this.wind = 1; this.call(stage, W); } if (this.stT > this.span) { this.set('hover'); this.vy = -40; this.cd = .5; } return; }
      case 'arc': {                                                    // 지나갈 길이 먼저 금빛으로 그려진다
        if (this.stT < this.wait) return; this.hidden = false; this.face = this.way; this.set('swoop'); sfx('swoop', 1, .7); return;
      }
      case 'swoop': {
        const k = clamp(this.stT / (this.left > 0 ? .86 : .92), 0, 1), [x, y] = this.path(k), ox = this.px, oy = this.fy; this.px = x; this.fy = y; this.tilt = Math.atan2(y - oy, abs(x - ox) + .01); this.box = { x: x - 32 + this.way * 10, y: y - 42, w: 64, h: 40 }; if (!this.did && !p.dead && stage.overlap(this.box, p) && p.damage(A.skim, this.way, stage)) this.did = true; if (Math.random() < dt * 50) plume(stage, this.px, this.fy - 24, 1); if (k < 1) return;
        this.hidden = true; if (this.left > 0) { this.left--; this.route(p, -this.way, .5); return; } this.shade = { x: p.cx, k: 0 }; this.set('mark'); this.quick = 0; return;
      }
      case 'fall': { this.vy += 1100 * dt; this.fy += this.vy * dt; this.px = this.inside(this.px); if (this.fy < Y) return; this.fy = Y; this.vy = 0; stage.shake(4); sfx('thump', .7); stage.fx.dust(this.px - 16, Y); stage.fx.dust(this.px + 16, Y); this.set('daze'); return; }
      case 'daze': this.fy = Y; if (this.stT > A.daze * (two ? .8 : 1)) { this.hurtSum = 0; this.flee(stage); } return;
    }
  }
  /** 박힌 부리를 기준으로 몸을 세운다 */
  hold(n) { const b = this.beak('stuck', n); this.px = this.spot - b[0]; this.fy = this.a.y; }
  /** 땅에 있으면 곧바로 날개로 치고, 떠 있으면 물러나며 깃을 뿌린다 */
  spite(stage) { if (this.fy < this.a.y - 6) { this.left = 0; this.again = 1; this.shot = this.tel = 0; this.vx = sign(this.px - stage.player.cx) * 300; this.vy = -160; this.set('volley'); sfx('wings'); sfx('croak', .6, 1.4); plume(stage, this.px, this.cy, 10, 40); return; } this.fy = this.a.y; this.slaps = 2; this.set('slap'); this.mad = 1; this.stT = .1; sfx('hush', .8); sfx('croak', .5, 1.4); }
  flee(stage) { this.set('hover'); this.vy = -260; this.vx = sign(this.px - stage.player.cx) * 240; this.cd = this.two ? .5 : .8; sfx('wings'); plume(stage, this.px, this.cy, 10, 40); }
  /** 무대 밖에서 돌아온다 */
  back(stage) { this.hidden = false; this.px = clamp(this.px, this.a.x0 - 70, this.a.x1 + 70); this.fy = this.a.y - 120; this.set('hover'); this.vx = -sign(this.px - stage.player.cx) * 120; this.cd = this.two ? .75 : 1.15; }

  play(stage, p) {
    const S = this.two ? SEQ2 : SEQ1, a = S[this.m++ % S.length], c = (this.a.x0 + this.a.x1) / 2; this.quick = this.sweep = 0; this.hit = false; this.left = 0;
    if (a === 'dive') { this.left = this.two ? 1 + (this.m % 3 === 0) : 0; this.set('up'); sfx('wings', .8); }
    else if (a === 'skim') { this.way = p.cx > c ? 1 : -1; this.gate = this.way > 0 ? this.a.x0 - 80 : this.a.x1 + 80; this.high = false; this.wait = this.two ? .7 : .86; this.left = this.two ? 1 : 0; this.set('out'); }
    else if (a === 'volley') { this.left = this.two ? 1 : 0; this.again = this.shot = this.tel = 0; this.set('volley'); sfx('wings', .7); }
    else if (a === 'flock') { this.waves = this.two ? 3 : 2; this.set('perch'); }
    else if (a === 'swoop') { this.left = 1; this.sweep = p.cx > this.px ? 1 : -1; this.face = -this.sweep; this.set('up'); sfx('wings', .8); }
  }
  /** 앞으로 부채처럼 뿌린다 */
  spray(stage, p) { const [x, y] = [this.px + this.face * 34, this.fy - 34], base = Math.atan2(p.cy + 6 - y, p.cx - x), n = this.two ? 6 : 5; sfx('loose', .9, .8); sfx('swing', .8); stage.shake(2); for (let i = 0; i < n; i++) { const a = base + (i - (n - 1) / 2) * (this.two ? .19 : .23) + (this.again ? .1 : 0); stage.shots.push(new Plume(x, y, Math.cos(a), Math.sin(a), this.two ? 470 : 420)); } plume(stage, x, y, 12, 30); }
  /** 휘어 나는 길. way 쪽으로 들어와 주인공이 있던 자리를 스치고 올라간다 */
  route(p, way, wait) { this.way = way; this.wait = wait; this.aim = this.inside(p.cx, 70); this.hidden = true; this.set('arc'); this.shade = null; sfx('pluck', .4, 1.3); const [x, y] = this.path(0); this.px = x; this.fy = y; }
  path(k) { const u = k * 2 - 1; return [this.aim + this.way * u * 300, this.a.y - 2 - 210 * u * u]; }
  /** 울음에 맞춰 떼가 무대를 가로지른다. 눈이 먼저 줄지어 켜진 높이로만 온다. 바닥 줄은 구름 위로, 구름 줄은 바닥으로 피한다 */
  call(stage, n) {
    const Y = this.a.y, gap = this.two ? 1.02 : 1.25, first = this.two ? .72 : .95; let row = stage.player.foot < Y - 40 ? 1 : 0; this.span = .3 + first + n * gap + .3;
    for (let i = 0; i < n; i++) { const dir = (i + this.m) % 2 ? 1 : -1, x = dir > 0 ? this.a.x0 - 30 : this.a.x1 + 30, foot = row ? Y - 74 : Y - 9, wait = first + i * gap; this.eyes.push(...[0, 1, 2].map(j => ({ o: dir * j * 15, x: (dir > 0 ? this.a.x0 + 11 : this.a.x1 - 11) + dir * j * 15, y: foot - 15 - (j % 2) * 9, t: wait, n: Math.min(wait, first) }))); for (let j = 0; j < 4; j++) { const f = new Flier(x, foot - (j % 2) * 11, dir, 330, wait + j * .2); f.end = dir > 0 ? this.a.x1 + 60 : this.a.x0 - 60; stage.shots.push(f); } row = 1 - row; }
  }

  // ── 체력이 반 남았다: 주저앉으려는 그를 현이 다시 끌어올린다 ──
  rageUp(stage) { this.shade = null; this.hidden = false; this.eyes = []; this.left = 0; this.hurtSum = 0; stage.shots = []; this.px = this.inside(this.px, 80); this.vy = 0; this.set('rage'); this.part = 0; stage.freeze(.12); stage.shake(5); sfx('croak', 1, .8); plume(stage, this.px, this.cy, 34, 70); }
  rage(dt, stage) {
    const t = this.stT, Y = this.a.y; if (this.part === 0) { this.vy += 1000 * dt; this.fy = Math.min(Y, this.fy + this.vy * dt); if (this.fy >= Y && t > .3) { this.part = 1; this.stT = 0; sfx('thump', .6); stage.fx.dust(this.px, Y); } return; }
    if (this.part === 1) { if (t > .85) { this.part = 2; this.stT = 0; this.pull = 1; sfx('pluck', 1, .75); sfx('lock', .8, 1.2); stage.shake(4); } return; }                    // 고개를 떨군 채 주저앉아 있는데
    if (this.part === 2) { this.pull = 1; this.fy = Y - ease(clamp(t / .4, 0, 1)) * 40; if (t > .46) { this.part = 3; this.stT = 0; this.hot = true; sfx('croak'); sfx('blaze', .7); stage.shake(8); stage.fx.wave(this.px, this.fy - 40); this.flash = .14; plume(stage, this.px, this.cy, 40, 90); const p = stage.player; if (abs(p.cx - this.px) < 90) p.vx = sign(p.cx - this.px) * 300; } return; }
    this.fy = Y - 40; if (t > 1.05) { this.set('hover'); this.cd = .55; this.m = 0; }
  }

  // ── 그리기 ──
  pose(b) {
    if (this.pose_) return this.pose_; const t = this.stT, s = this.st, fl = (r = 13) => Math.floor(this.t * r) % 8;
    switch (s) {
      case 'sit': return ['still', this.open ? 1 : 0]; case 'cut': return ['hurt', 0]; case 'hover': return ['hover', fl(14.3)]; case 'up': return ['fly', fl(22)]; case 'out': case 'go': case 'perch': return ['fly', fl(20)]; case 'dive': return ['dive', 1 + Math.floor(this.t * 20) % 2]; case 'stuck': return ['stuck', Math.floor(t * 7) % 4]; case 'hop': return ['hop', t < .08 ? 0 : t < .34 ? 1 : 2]; case 'land': return ['land', 1];
      case 'stand': return ['perch', Math.floor(this.t * 5) % 6]; case 'slap': return ['slap', t < .16 ? 0 : t < .46 ? 1 : t < .66 ? 2 : 3]; case 'skim': return ['skim', Math.floor(this.t * 10) % 2]; case 'caw': return ['caw', t < .3 ? 0 : 1 + Math.floor(this.t * 9) % 2];
      case 'volley': { const r = this.again ? .4 : .62; return t < r ? ['volley', t < r * .55 ? 0 : 1] : ['volley', t < r + .16 ? 2 : 3]; } case 'swoop': return (this.tilt || 0) > .75 ? ['dive', 1 + Math.floor(this.t * 20) % 2] : (this.tilt || 0) < -.3 ? ['fly', fl(20)] : ['skim', Math.floor(this.t * 10) % 2]; case 'fall': return ['fall', Math.floor(this.t * 12) % 2]; case 'daze': return ['daze', Math.floor(this.t * 6) % 4];
      case 'rage': return this.part === 0 ? ['fall', 0] : this.part === 1 ? ['daze', Math.floor(this.t * 5) % 4] : this.part === 2 ? ['fall', Math.floor(this.t * 14) % 2] : ['spread', t < .06 ? 1 : 2 + Math.floor(this.t * 12) % 2];
    } return ['hover', 0];
  }
  draw(ctx, cam) {
    const Y = this.a.y; if (this.shade) this.drawShade(ctx, cam); if (this.st === 'arc') this.drawRoute(ctx, cam); for (const e of this.eyes) if (e.t < e.n) this.drawEye(ctx, cam, e); if (this.hidden) return;
    const [a, f] = this.pose(), x = this.px - cam.x, y = this.fy - cam.y; if (!this.cut) { const c = this.at('crown'), k = this.pull > 0 ? 1 : this.hot ? .55 : .1, top = [this.rail, this.top - 60]; drawCord(ctx, cam, cord(top, c, 0, this.pull * 5 + (this.hot ? 1.2 : .5), this.t * (this.pull ? 80 : 7)), k, .95); }
    drawChar(ctx, 'lykeios', a, f, x, y, this.face, { sheet: this.flash > 0 ? '_white' : '' }); if (this.hidden) return;
    shine(ctx, () => { const e = this.at('eye'), c = this.at('crown'); if (this.alive && !['daze', 'fall'].includes(this.st) && !(this.st === 'sit' && !this.open)) glow(ctx, e[0] - cam.x, e[1] - cam.y, this.hot ? 13 : 9, this.hot ? '#ffb040' : '#f9c31e', this.hot ? .5 : .3); if (!this.cut) glow(ctx, c[0] - cam.x, c[1] - 10 - cam.y, 20, '#d9992b', .16 + this.pull * .5); if (this.st === 'volley' && !this.shot) glow(ctx, x - this.face * 24, y - 84, 84, '#d9992b', clamp(this.stT * 1.4, 0, .85)); if (this.st === 'dive' || this.st === 'skim' || this.st === 'swoop') glow(ctx, x - this.face * 16, y - 26, 58, '#d9992b', this.hot ? .55 : .3); if (this.st === 'slap' && this.stT < .46) glow(ctx, x - this.face * 34, y - 78, 52, '#d9992b', this.stT * 1.5); });
  }
  /** 바닥에 드리운 날개 편 그림자. 모일수록 짙고 또렷해진다 */
  drawShade(ctx, cam) {
    const s = this.shade, k = s.k, g = ctx.g, U = ctx.U, X = Math.round((s.x - cam.x) * U), Y = Math.round((this.a.y - cam.y) * U), w = Math.round(74 - 34 * k + (s.lock ? -6 : Math.sin(this.t * 13) * 4)), h = 5; g.fillStyle = '#07060c'; g.globalAlpha = .28 + k * .5;
    for (let j = -h; j <= h; j++) { const q = Math.round(w * Math.sqrt(1 - (j / (h + 1)) ** 2)); g.fillRect(X - q, Y + 3 + j, q * 2, 1); } g.globalAlpha = 1; const lit = s.lock ? CORD[4] : CORD[2], r = w + 7; for (const d of [-1, 1]) { g.fillStyle = '#0b0a12'; g.fillRect(X + d * r - 3, Y - 7, 7, 15); g.fillStyle = lit; for (let i = 0; i < 6; i++) g.fillRect(X + d * (r - i) - (d < 0 ? 0 : 0), Y - 5 + i, 1, 11 - i * 2); }
    if (s.lock) shine(ctx, () => glow(ctx, s.x - cam.x, this.a.y - 4 - cam.y, 44, '#d9992b', .7));
  }
  /** 지나갈 길을 현이 먼저 긋는다. 빛 한 점이 그 위를 달려간다 */
  drawRoute(ctx, cam) {
    const n = 40, k = clamp(this.stT / this.wait, 0, 1), at = u => { const [x, y] = this.path(u); return [x, y - 24]; }, m = Math.max(2, Math.round(n * Math.min(1, k * 2.2))), pts = Array.from({ length: m + 1 }, (_, i) => at(i / n)); drawCord(ctx, cam, pts, k > .72 ? .9 : .4, .55 + k * .45);
    const u = (this.stT * 1.9) % 1; if (u <= m / n) for (let j = 0; j < 7; j++) { const [x, y] = at(Math.max(0, u - j * .012)); ctx.fillStyle = j ? CORD[4] : '#ffffff'; const w = j < 2 ? 5 : j < 5 ? 3 : 2; ctx.dots(x - cam.x, y - cam.y, -(w >> 1), -(w >> 1), w, w); }
  }
  /** 어둠 속에서 켜지는 눈 */
  drawEye(ctx, cam, e) { const x = clamp(e.x - cam.x, 14 + (e.o || 0), view.ww - 14 + (e.o || 0)), y = e.y - cam.y, u = 1 - e.t / e.n, r = e.big ? 2 : 1, o = u < .12 ? 0 : 1; if (!o) return; const w = e.big ? 7 : 4; ctx.fillStyle = '#0b0a12'; ctx.dots(x, y, -w - 2, -r - 2, w * 2 + 4, r * 2 + 5); ctx.fillStyle = '#d9992b'; ctx.dots(x, y, -w, -r, w * 2, r * 2 + 1); ctx.fillStyle = '#ffe08a'; ctx.dots(x, y, -w + 1, -r, w * 2 - 2, r * 2); ctx.fillStyle = '#0b0a12'; ctx.dots(x, y, -1, -r, 2, r * 2 + 1); shine(ctx, () => glow(ctx, x, y, e.big ? 40 : 22, '#f9c31e', .55 + .45 * Math.sin(u * 20) ** 2)); }
}
