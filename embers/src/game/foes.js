// 1스테이지의 몹. 새 몹은 Foe 를 상속해 think() 와 draw() 만 채우면 됩니다.
// 몹은 모두 소환진에서 나옵니다. 방에 놓인 몹은 Stage 가 숨겨 두었다가 화면에 들어오면 부르고(summon), 서 있던 것이 깨어날 때는 stir() 가 발밑에 소환진을 띄웁니다.
import { SHADE, GATEMAN, SIGNAL, FLARE, STRAP, SIGN, TILE as T } from './tuning.js';
import { anchor, drawChar, drawFx, drawProp, glow } from '../core/assets.js';
import { U } from '../core/view.js';
import { sfx } from '../core/audio.js';
import { SNAKE } from './tuning.js';

const sign = Math.sign, abs = Math.abs;
export const LAMP = { red: '#ff5a3c', green: '#39f0a0' };

// ───────── 소환진 ─────────
const HUE = { R: '#ff5a3c', G: '#f0b040', V: '#8f7fe0', W: '#38c8b8' }, hueOf = h => HUE[h] || HUE.V;
/** 전투 구간에서 아직 화면 밖에 있는 소환진 쪽을 화면 가장자리에 가리킨다(좁은 화면). d: -1 왼쪽, 1 오른쪽 */
export function drawPoint(ctx, x, y, d, t, hue) {
  const c = hueOf(hue), o = Math.floor(t * 3) % 2 * 2; ctx.globalCompositeOperation = 'lighter'; glow(ctx, x, y, 22, c, .5 + .2 * Math.sin(t * 6)); ctx.globalCompositeOperation = 'source-over';
  for (const [w, q] of [[1, '#120e18'], [0, c]]) { ctx.fillStyle = q; for (let i = -7; i <= 7; i++) { const a = 7 - abs(i); ctx.dots(x, y, d > 0 ? a - 4 + o - w : -a - o - w, i - w, 4 + w * 2, 1 + w * 2); } }
}
/** 소환진과 빛기둥. k 0..1 */
export function drawRune(ctx, cam, x, foot, k, t, hue) {
  if (k <= 0) return; const X = x - cam.x, Y = foot - cam.y, late = k > .93, c = hueOf(hue);
  drawFx(ctx, 'sign' + hue, late ? 7 : k < .16 ? Math.floor(k / .054) : 3 + Math.floor(t * 12) % 4, X, Y);
  if (k > .1) drawFx(ctx, 'beam' + hue, late ? 6 : k < .22 ? Math.floor((k - .1) / .06) : 2 + Math.floor(t * 16) % 4, X, Y + 4 - 56 / U);
  ctx.globalCompositeOperation = 'lighter'; glow(ctx, X, Y - 4, 46, c, .25 + .45 * k); if (late) glow(ctx, X, Y - 30, 60, c, .8); ctx.globalCompositeOperation = 'source-over'; return c;
}
/** 몹이 나오기 전에 뜨는 표시. k 0..1: 도장이 펴지고 → 빛기둥 속에서 발끝부터 모습이 차오르고 → 하얗게 번쩍이며 터진다.
 *  who = [그림, 동작, 장면, 방향], hue: R(개찰원) | V(그림자) | G(악기와 농기구) | W(물가의 것) */
export function drawSign(ctx, cam, x, foot, k, t, who, hue, tall = 74) {
  const c = drawRune(ctx, cam, x, foot, k, t, hue); if (!c) return; const X = x - cam.x, Y = foot - cam.y, [sheet, a, f, face] = who;
  const up = Math.max(0, Math.min(1, (k - .24) / .5)); if (up > 0) {
    const h = Math.round(tall * up * U) / U; ctx.save(); ctx.beginPath(); ctx.rect(X - 60, Y - h, 120, h + 6); ctx.clip(); drawChar(ctx, sheet, a, f, X, Y, face, { sheet: k > .9 ? '_white' : '_sign' }); ctx.restore();
    if (up < 1) { const w = hue === 'V' ? 15 : 21; ctx.fillStyle = hue === 'V' ? '#f0eaff' : '#ffe1b0'; ctx.dots(X, Y - h, 4 - w, 0, w * 2 - 8, 1); ctx.fillStyle = c; ctx.dots(X, Y - h, -w, 1, w * 2, 1); }
  }
}

export class Foe {
  vx = 0; vy = 0; face = -1; t = 0; st = 'idle'; stT = 0; flash = 0; barT = 0; alive = true; spawning = 0; cd = .6; id = ''; rune = 9;          // id: 방 안에서의 이름(잡은 몹을 기억하는 데 쓴다), rune: 발밑의 소환진이 뜬 지 몇 초
  constructor(x, y, cfg) { this.c = cfg; this.w = cfg.w; this.h = cfg.h; this.x = x - cfg.w / 2; this.y = y - cfg.h; this.hp = cfg.hp; this.home = x; }
  get cx() { return this.x + this.w / 2; } get cy() { return this.y + this.h / 2; } get foot() { return this.y + this.h; }
  set(s) { this.st = s; this.stT = 0; }
  /** 아직 불려 나오지 않은 몹 */
  hide() { this.spawning = 1e9; return this; } get due() { return this.spawning > 1e8; }
  /** 배경처럼 서 있거나 매달려 있는가. 깨어날 때 stir() 를 부른다 */
  get asleep() { return false; }
  /** 이미 보이던 것이 몹으로 깨어난다 */
  stir() { this.rune = 0; sfx('arrive'); }
  /** 표시를 먼저 띄우고 SIGN 초 뒤에 나온다. delay: 여럿일 때 차례로 */
  arrive(stage, delay = 0) { this.spawning = SIGN + delay; this.barT = this.flash = 0; if (abs(this.cx - stage.player.cx) < 330 && stage.t - (stage.signT ?? -1) > .1) { stage.signT = stage.t; sfx('arrive'); } return this; }
  appear(stage) { this.set(this.st); this.vy = 0; stage.fx.smoke(this.cx, this.cy, 18, { R: ['#3d0f16', '#7c1a1e', '#c5341f'], G: ['#604c2a', '#a8803c', '#f0c45e'], W: ['#123a40', '#1f7f80', '#7fe8d6'] }[this.hue]); stage.fx.sparks(this.cx, this.cy, { R: '#ff6a44', G: '#f0c45e', W: '#7fe8d6' }[this.hue] || '#a99be0', 12, 170); if (abs(this.cx - stage.player.cx) < 330) sfx('appear'); }
  /** 소환진이 화면 밖으로 벗어나면 다시 보일 때까지 멈춰 있는다 */
  waiting(dt, stage) { if (this.spawning <= 0) return false; if (this.due || !stage.cutscene && !stage.sees(this)) return true; this.spawning -= dt; if (this.spawning <= 0) { this.spawning = 0; this.appear(stage); } return true; }
  drawSign(ctx, cam) { drawSign(ctx, cam, this.cx, this.foot, 1 - this.spawning / SIGN, this.t, this.shape(), this.hue, this.c.tall); }
  // 케우스가 물 수 있는가 / 어디를 무는가 / 걸린 채 당겨졌을 때: 'zip' 이면 주인공이 끌려가 강타한다
  canHook() { return this.alive && !this.spawning; }
  /** 거두기에 딸려 오는 작은 몹인가 */
  get light() { return this.h < 42 || this.w * this.h < 1000; }
  hookAt() { return { x: this.cx, y: this.cy }; }
  onHook() { this.set('stun'); this.vx = 0; return 'zip'; }

  // ── 점용접(weld.js) ──
  seams = null; melts = null; welded = 0; sear = 0; hung = null;          // seams: 금속 장비가 바닥에 붙는 자리(보는 쪽이 +). melts: 금속 장비가 없는 몹의 몸이 녹아 붙는 자리(태양 용접). welded: 남은 시간, sear: 떨어진 뒤 다시 붙일 수 있을 때까지
  get joins() { return this.seams || this.melts || [0]; }
  /** 불꽃이 튀는 자리 */
  get metal() { return { x: this.cx + this.face * this.joins[0], y: this.foot - 3 }; }
  /** 발붙일 데 없이 떠 있는가. 태양 용접이 있어야 붙일 수 있다 */
  get aloft() { return false; }
  /** 스스로 떠 있어서 떨어지지 않는 몹 */
  get floats() { return false; }
  /** 금속 장비를 들고 땅에 있으면 언제나, 태양 용접이 있으면 쇠붙이가 없거나 떠 있어도 */
  weldable(stage) { return this.welded <= 0 && this.sear <= 0 && (stage.sun ? !!(this.seams || this.melts) : !!this.seams && !this.aloft); }
  clock(dt) { this.t += dt; this.flash = Math.max(0, this.flash - dt); this.barT = Math.max(0, this.barT - dt); this.tell = Math.max(0, (this.tell || 0) - dt); this.vx = 0; this.box = null; }
  sink(dt, stage) { if (this.floats) return; this.vy = Math.min(430, this.vy + 920 * dt); const r = stage.map.move(this, 0, this.vy * dt); this.ground = r.down; if (r.down || r.up) this.vy = 0; }
  /** 케우스에 걸려 있는 동안: 하던 일을 멈추고 버둥거린다 */
  strain(dt, stage) { this.clock(dt); this.sink(dt, stage); if (this.weldable(stage) && Math.random() < dt * 26) { const m = this.metal; stage.fx.sparks(m.x, m.y, Math.random() < .5 ? '#ffb84a' : '#fff3b8', 2, 120); } }
  /** 장비를 그 자리에 붙인다 */
  weld(stage) {
    this.welded = SNAKE.weld; this.vx = 0; this.seat = 0; this.quit?.(); this.set('weld'); const m = this.metal; sfx('weld'); sfx('clamp', .6); stage.fx.sparks(m.x, m.y, '#ffb84a', 24, 220); stage.fx.sparks(m.x, m.y, '#fff3b8', 12, 150); stage.fx.spark(m.x, m.y); stage.freeze(.06); stage.shake(3); const k = this.seams ? 'welds' : 'melts'; stage[k] = (stage[k] || 0) + 1;
  }
  /** 붙을 바닥이 없는 낭떠러지 끝이나 벽 속이면 장비가 바닥에 닿을 때까지 물러선다 */
  settleOn(stage) { const m = stage.map, o = this.face * this.joins[0]; for (let i = 0; i < 16; i++) { const x = this.cx + o; if (abs(m.floor(x, this.foot - 6) - this.foot) < 6 && !m.solidPx(x + sign(o) * 3, this.foot - 8)) return; m.move(this, -sign(o) * 2, 0); } }
  /** 붙어 있는 동안 */
  fixed(dt, stage) {
    this.clock(dt); this.stT += dt; this.sink(dt, stage); if (!this.seat && (this.floats || this.ground)) { this.seat = 1; this.landT = this.stT; if (this.landT > .1) { sfx('weld', .7); stage.fx.sparks(this.cx, this.foot - 3, '#ffb84a', 16, 170); } if (!this.floats) this.settleOn(stage); } this.welded -= dt; const m = this.hung ? this.metal : { x: this.cx + this.face * this.joins[Math.random() * this.joins.length | 0], y: this.foot - 3 };
    if (Math.random() < dt * (this.welded < .7 ? 34 : this.stT < 1 ? 14 : 5)) stage.fx.sparks(m.x, m.y, Math.random() < .5 ? '#ffb84a' : '#ff7e36', 2, this.welded < .7 ? 130 : 80);
    if (this.welded <= 0) { this.welded = 0; this.sear = SNAKE.sear; sfx('snap', .7); stage.fx.sparks(m.x, m.y, '#ffb84a', 14, 190); this.loose(stage); }
  }
  /** 용접한 자리가 아직 달아 있는가. 떨어지기 직전에는 다시 달아올라 깜박인다 */
  get hot() { return this.welded < .7 ? Math.floor(this.t * 18) % 2 : this.stT - (this.landT || 0) < 2.6; }
  /** 떨어졌다: 잠깐 휘청거린다 */
  loose() { this.set('stun'); this.stT = .4; }

  update(dt, stage) {
    this.t += dt; this.stT += dt; this.flash = Math.max(0, this.flash - dt); this.barT = Math.max(0, this.barT - dt); this.cd -= dt;
    if (this.waiting(dt, stage)) return;
    this.think(dt, stage, stage.player); this.vy = Math.min(430, this.vy + 920 * dt);
    const a = stage.map.move(this, this.vx * dt, 0), b = stage.map.move(this, 0, this.vy * dt); this.ground = b.down; if (b.down || b.up) this.vy = 0; this.bump = a.left || a.right;
    if (this.y > stage.map.ph + 60) this.alive = false;
  }
  /** 돌려주는 값: 'hit' | 'block'. 약점 배수를 곱해 소수가 되어도 여기서 정수로 맞춘다 */
  hurt(n, kx, ky, { heavy = false, stage, from = 0 }) {
    if (this.blocks(from)) { sfx('deny'); stage.fx.sparks(this.cx + this.face * 16, this.cy - 4, '#ffd9a0', 8); this.vx = kx * .3; this.tell = .7; return 'block'; }
    n = Math.max(1, Math.round(n)); this.hp -= n; this.flash = .09; this.barT = 2.5; stage.fx.pop(this.cx, this.y, n, heavy ? '#7fe8d6' : '#eafff6'); sfx('hit'); if (!(this.welded > 0)) this.onHurt(kx, ky, heavy); if (this.hp <= 0) this.die(stage, sign(kx)); return 'hit';
  }
  blocks() { return false; } onHurt() { }
  /** s 쪽으로 한 걸음 앞이 낭떠러지인가 */
  edge(stage, s, d = 16) { return this.ground && stage.map.floor(this.cx + s * d, this.foot - 4) > this.foot + 20; }
  die(stage, dir) { this.alive = false; stage.kills++; stage.fx.shards(this.cx, this.cy, 22, dir); stage.fx.sparks(this.cx, this.cy, '#7fe8d6', 12, 210); stage.fx.spark(this.cx, this.cy); stage.fx.charge(this.cx, this.cy, this.c.drop); stage.shake(3.5); stage.freeze(.05); sfx('crack'); }
  bar(ctx, cam) { if (this.barT <= 0 || !this.alive) return; const x = this.cx - cam.x, y = this.y - cam.y - 18; ctx.fillStyle = '#04070c'; ctx.dots(x, y, -20, 0, 40, 6); ctx.fillStyle = '#2b1a1c'; ctx.dots(x, y, -19, 1, 38, 4); const w = Math.ceil(38 * Math.max(0, this.hp) / this.c.hp); ctx.fillStyle = '#d9583c'; ctx.dots(x, y, -19, 1, w, 4); ctx.fillStyle = '#ff9d7a'; ctx.dots(x, y, -19, 1, w, 1); }
}

// ───────── 환승객의 그림자 ─────────
/** 셋이 한 줄. 알림음이 울리면 발끝을 돌리고, 한 박자 뒤 같은 방향으로 뛴다. 벽에 스며들어 반대편에서 돌아온다. */
export class Squad {
  st = 'stand'; t = 0;
  constructor(stage, d) {
    this.x0 = d.x0 * T; this.x1 = d.x1 * T; this.y = d.row * T; this.fix = d.dir || 0; this.dir = this.fix || 1; this.t = -(d.delay || 0); this.home = d.home * T; this.n = d.n || 3;
    this.m = Array.from({ length: this.n }, (_, i) => new Shade(this, i, this.home + (i - (this.n - 1) / 2) * 30)); stage.foes.push(...this.m);
  }
  near(p) { return p.cx > this.x0 - 90 && p.cx < this.x1 + 90 && abs(p.foot - this.y) < 150; }
  update(dt, stage) {
    const p = stage.player; this.t += dt;
    if (this.m.some(m => m.alive && m.spawning > 0)) this.t = Math.min(this.t, SHADE.stand - .8);          // 소환진에서 나온 다음에야 알림음이 울린다
    if (this.st === 'stand') { if (this.t > SHADE.stand && this.near(p) && !stage.cutscene && this.m.some(m => m.alive)) { this.st = 'chime'; this.t = 0; this.dir = this.fix || sign(p.cx - this.home) || 1; sfx('chime'); } }
    else if (this.st === 'chime') { if (this.t > SHADE.chime) { this.st = 'run'; this.t = 0; for (const m of this.m) m.go = m.alive && !m.spawning ? 1 : 0; sfx('crowd'); } }
    else if (!this.m.some(m => m.alive && m.go)) { this.st = 'stand'; this.t = 0; }
  }
}
export class Shade extends Foe {
  constructor(squad, i, x) { super(x, squad.y, SHADE); this.q = squad; this.i = i; this.go = 0; this.a = 0; this.face = i % 2 ? 1 : -1; }
  hue = 'V'; shape() { return ['shade', 'stand' + this.i % 3, this.t * 4 + this.i, this.face]; }
  onHook() { this.held = .5; return 'zip'; } get floats() { return true; }
  melts = [0]; ash = ['#1c1a30', '#38345c', '#4a427a']; strain(dt, stage) { super.strain(dt, stage); this.held = .1; } loose() { this.held = .4; }
  weld(stage) { for (let i = 0; i < 12 && abs(stage.map.floor(this.cx, this.foot - 6) - this.foot) > 2; i++) this.x += sign(this.q.home - this.cx) * 2; super.weld(stage); }          // 두 발이 바닥에 녹아 붙는다. 줄의 끝(계단참)에서는 바닥이 있는 쪽으로
  onHurt(kx) { this.held = .16; this.push = kx * .5; }
  die(stage) { this.alive = false; stage.kills++; stage.fx.smoke(this.cx, this.cy, 26); stage.fx.spark(this.cx, this.cy); stage.fx.charge(this.cx, this.cy, this.c.drop); stage.freeze(.04); sfx('crack'); }
  update(dt, stage) {
    this.t += dt; this.flash = Math.max(0, this.flash - dt); this.barT = Math.max(0, this.barT - dt); const q = this.q; if (this.waiting(dt, stage)) { this.a = 1; return; } this.a = Math.min(1, this.a + dt * 2.5);
    if (this.held > 0) { this.held -= dt; this.x += (this.push || 0) * dt; return; } this.push = 0; this.y = q.y - this.h;
    if (q.st === 'chime') { this.face = q.dir; return; } if (!this.go) return;
    this.face = q.dir; this.x += q.dir * SHADE.speed * dt; if (Math.random() < dt * 20) stage.fx.smoke(this.cx - q.dir * 8, this.cy, 1);
    const out = q.dir > 0 ? this.cx > q.x1 : this.cx < q.x0; if (out && this.go === 1) { this.go = 2; this.x = (q.dir > 0 ? q.x0 : q.x1) - this.w / 2; stage.fx.smoke(q.dir > 0 ? q.x1 : q.x0, this.cy, 8); }
    if (this.go === 2 && (this.cx - this.home) * q.dir >= 0) { this.x = this.home - this.w / 2; this.go = 0; return; }
    const p = stage.player; if (stage.overlap({ x: this.x + 1, y: this.y + 6, w: this.w - 2, h: this.h - 6 }, p)) p.damage(this.c.dmg, q.dir, stage);
  }
  draw(ctx, cam) {
    const q = this.q, x = this.cx - cam.x, y = this.foot - cam.y, k = this.i % 3, a = Math.min(this.a, Math.max(.12, Math.min(1, (this.cx - q.x0) / 26, (q.x1 - this.cx) / 26))), run = this.go && !(this.held > 0), ch = q.st === 'chime' && !this.go;
    if (this.welded > 0) return drawChar(ctx, 'shade', 'weld' + k + (this.hot ? 'h' : 'c'), [0, 0, 1, 3, 2, 2, 3, 1][Math.floor(this.t * 7 + this.i * 3) % 8], x, y, this.face, { sheet: this.flash > 0 ? '_white' : '' });
    if (this.flash > 0) return drawChar(ctx, 'shade', 'stand' + k, 0, x, y, this.face, { sheet: '_white' });
    drawChar(ctx, 'shade', (run ? 'run' : 'stand') + k, run ? this.t * 15 + this.i * 3 : this.t * 4 + this.i, x + (ch ? Math.round(Math.sin(this.t * 50)) * .67 : 0), y, this.face, { alpha: a });
    if (ch) { ctx.fillStyle = '#d9ceff'; for (const o of [0, 5, 10]) if (q.t * 14 > o / 5 + 2) ctx.dots(x + q.dir * (12 + o), y, -2, -4, 4, 3); }      // 발끝이 가리키는 쪽
  }
}

// ───────── 개찰원 ─────────
export class Gateman extends Foe {
  constructor(x, y) { super(x, y, GATEMAN); this.set('walk'); this.lost = 0; }
  hue = 'R'; seams = [14]; shape() { return ['gateman', 'guard', 1, this.face]; }
  get lamp() { return this.st === 'wind' || this.st === 'hit' ? 'green' : this.st === 'stuck' || this.st === 'stun' ? '' : 'red'; }
  blocks(from) { return this.lamp === 'red' && this.st !== 'hurt' && sign(from - this.cx) === this.face; }
  onHook(stage) { this.vx = 0; if (!this.blocks(stage.player.cx)) this.set('stun'); return 'zip'; }          // 앞에서 당기면 차단봉에 부딪혀 튕겨 나온다
  onHurt(kx, ky, heavy) { if (this.st === 'wind' || this.st === 'hit') { this.vx = kx * .2; return; } if (this.st === 'stuck') { this.vx = kx * .3; return; } this.set('hurt'); this.vx = kx; this.vy = Math.min(this.vy, ky * .6); }
  think(dt, stage, p) {
    this.tell = Math.max(0, (this.tell || 0) - dt); const c = this.c, dx = p.cx - this.cx, dist = abs(dx), lvl = abs(p.foot - this.foot) < 90;
    if (this.st === 'stun') { this.vx = 0; if (this.stT > .8) this.set('guard'); return; }
    if (this.st === 'hurt') { this.vx *= 1 - 6 * dt; if (this.stT > .28) this.set('guard'); return; }
    if (this.st === 'wind') { this.vx *= 1 - 9 * dt; if (this.stT > c.green) { this.set('hit'); this.vx = this.edge(stage, this.face) ? 0 : this.face * 170; this.done = false; sfx('heavy'); } return; }
    if (this.st === 'hit') {
      this.vx *= 1 - 8 * dt; if (this.edge(stage, this.face)) this.vx = 0;
      if (!this.done && this.stT > .03 && this.stT < .16) { const b = this.box = { x: this.face > 0 ? this.cx - 6 : this.cx - c.near + 6, y: this.foot - 74, w: c.near, h: 74 }; if (stage.overlap(b, p) && p.damage(c.dmg, this.face, stage)) this.done = true; } else this.box = null;
      if (this.stT > .16) { this.set('stuck'); stage.shake(3); sfx('lash'); stage.fx.dust(this.cx + this.face * 58, this.foot); } return;
    }
    if (this.st === 'stuck') { this.vx *= 1 - 8 * dt; if (this.stT > c.stuck) this.set('guard'); return; }
    if (this.st === 'walk') { if (dist < c.sight && lvl && !p.dead) { this.set('guard'); sfx('red'); return; } if (this.bump || this.edge(stage, this.face) || abs(this.cx - this.home) > 40 && sign(this.cx - this.home) === this.face) this.face *= -1; this.vx = this.face * c.walk * .7; return; }
    // 빨간불: 앞을 막고 천천히 다가온다. 등 뒤로 넘어가면 돌아보기까지 틈이 있다
    if (dist > c.sight * 1.6 || p.dead) { this.home = this.cx; this.set('walk'); return; }
    if (sign(dx) !== this.face && dist > 4) { this.lost += dt; this.vx = 0; if (this.lost > c.turn) { this.face = sign(dx); this.lost = 0; } return; } this.lost = 0;
    this.vx = dist > c.near * .7 && lvl && !this.edge(stage, this.face) ? this.face * c.walk : 0;
    if (this.stT > c.red && dist < c.near + 20 && abs(p.foot - this.foot) < 60) { this.set('wind'); sfx('green'); }
  }
  pose() {
    const s = this.st, t = this.stT; if (s === 'weld') return ['weld', [0, 1, 1, 0, 2, 3, 3, 2][Math.floor(t * 6) % 8]]; if (s === 'hurt' || s === 'stun') return ['hurt', 0]; if (s === 'wind') return ['wind', t < .1 ? 0 : t < .36 ? 1 : 2]; if (s === 'hit') return ['swing', t < .05 ? 0 : 1]; if (s === 'stuck') return ['stuck', t < .7 ? 0 : t < .95 ? 1 : 2];
    if (s === 'guard') return abs(this.vx) > 8 ? ['walk', this.t * 5] : ['guard', this.stT < .1 ? 0 : 1 + this.t * 2 % 2]; return ['walk', this.t * 4 % 8];
  }
  draw(ctx, cam) { const [a, f] = this.pose(); drawChar(ctx, 'gateman', a, f, this.cx - cam.x, this.foot - cam.y, this.face, { sheet: this.flash > 0 ? '_white' : '' }); drawLamp(ctx, cam, this, 'gateman', a, f);
    if (this.tell > 0) { const x = this.cx - this.face * 15 - cam.x, y = this.cy - cam.y, k = Math.min(1, this.tell * 3); ctx.globalCompositeOperation = 'lighter'; glow(ctx, x, y, 26, '#2fc9b4', k); ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = k; for (let i = 0; i < 3; i++) { const o = 8 + i * 6 - (this.t * 26) % 6; ctx.fillStyle = i ? '#2fc9b4' : '#d8fff6'; for (let j = -4; j <= 4; j++) ctx.dots(x - this.face * (o + abs(j) * .8), y, -1, j * 2, 3, 2); } ctx.globalAlpha = 1; }          // 막아 낸 순간 비어 있는 등이 번쩍인다
  }
}
export function drawLamp(ctx, cam, f, sheet, a, fr) {
  if (!f.lamp || !f.alive) return; const q = anchor(sheet, a, fr, 'lamp'); if (!q) return; const x = f.cx + q[0] * f.face - cam.x, y = f.foot + q[1] - cam.y, c = LAMP[f.lamp];
  ctx.fillStyle = '#0a0f0e'; ctx.dots(x, y, -4, -4, 8, 8); ctx.fillStyle = c; ctx.dots(x, y, -3, -3, 6, 6); ctx.fillStyle = '#fff'; ctx.dots(x, y, -2, -3, 2, 1); ctx.globalCompositeOperation = 'lighter'; glow(ctx, x, y, f.lamp === 'green' ? 30 : 20, c, .8); ctx.globalCompositeOperation = 'source-over';
}

// ───────── 신호수 ─────────
/** 머리에 붉은 등이 켜지면 손등의 불씨를 던진다. 거리를 두려고 뒤로 물러서고, 붙으면 사슬을 풀어 휘두른다. 날아오는 불씨는 케우스로 되받아칠 수 있다 */
export class Signalman extends Foe {
  constructor(x, y) { super(x, y, SIGNAL); this.set('walk'); this.step = 0; this.hop = 0; this.cd = .7; }
  hue = 'R'; seams = [25]; get metal() { return this.at('lan'); } shape() { return ['signal', 'idle', 0, this.face]; }
  get red() { return this.st === 'wind' || this.st === 'load' || this.st === 'sweep' || this.st === 'throw' && this.stT < .2; }
  onHurt(kx, ky, heavy) { this.set('hurt'); this.vx = kx; this.vy = Math.min(this.vy, ky * .8); this.cd = Math.max(this.cd, .5); }
  at(k) { const [a, f] = this.pose(), q = anchor('signal', a, f, k) || [0, -40]; return { x: this.cx + q[0] * this.face, y: this.foot + q[1] }; }
  think(dt, stage, p) {
    const c = this.c, dx = p.cx - this.cx, dist = abs(dx), dy = p.foot - this.foot, see = dist < c.sight && abs(dy) < 170 && !p.dead && !stage.cutscene, s = this.st; this.hop -= dt; this.box = null; const v0 = this.vx;
    if (s === 'stun') { this.vx = 0; if (this.stT > .8) this.set('guard'); return; }
    if (s === 'hurt') { this.vx *= 1 - 5 * dt; if (this.stT > .34) this.set('guard'); return; }
    if (s === 'back') { if (this.edge(stage, -this.face, 10)) this.vx = 0; if (this.stT > .12 && this.ground || this.stT > .9) { this.vx = 0; this.set('guard'); stage.fx.dust(this.cx, this.foot); } return; }
    if (s === 'wind') { this.vx = 0; if (sign(dx) && this.stT < c.wind * .6) this.face = sign(dx); if (this.stT > c.wind) { this.set('throw'); this.done = false; } return; }
    if (s === 'throw') { this.vx = 0; if (!this.done && this.stT > .05) { this.done = true; const h = this.at('lan'); stage.shots.push(new Flare(stage, this, h.x, h.y, p)); sfx('toss'); } if (this.stT > .32) { this.set('rest'); this.cd = c.cool; } return; }
    if (s === 'load') { this.vx = 0; if (this.stT > c.load) { this.set('sweep'); this.done = false; sfx('lash'); } return; }
    if (s === 'sweep') { if (this.stT < .17) { const b = this.box = { x: this.face > 0 ? this.cx - 4 : this.cx - c.reach + 4, y: this.foot - 62, w: c.reach, h: 58 }; if (!this.done && stage.overlap(b, p) && p.damage(c.dmg, this.face, stage)) this.done = true; } if (this.stT > .3) { this.set('rest'); this.cd = c.cool * .6; } return; }
    if (s === 'rest') { this.vx = 0; if (this.stT > c.rest) this.set('guard'); return; }
    if (s === 'walk') { if (see && dist < c.sight * .92) { this.set('guard'); this.cd = Math.max(this.cd, .45); sfx('red'); return; } if (this.bump || this.edge(stage, this.face) || abs(this.cx - this.home) > 34 && sign(this.cx - this.home) === this.face) this.face *= -1; this.vx = this.face * c.walk * .6; this.stride(dt); return; }
    // 초록등: 거리를 재며 물러서거나 다가온다
    if (!see) { if (dist > c.sight * 1.3 || p.dead) { this.home = this.cx; this.set('walk'); } this.vx = 0; return; } if (dist > 3) this.face = sign(dx);
    const wall = stage.map.hits(this.x - this.face * 26, this.y, this.w, this.h - 8) || this.edge(stage, -this.face, 40);
    if (dist < c.near && abs(dy) < 60) { if (this.hop <= 0 && !wall && this.ground) { this.hop = c.hop; this.set('back'); this.vx = -this.face * 205; this.vy = -175; sfx('jump'); return; } if (this.cd <= 0) { this.set('load'); this.vx = 0; sfx('signal'); return; } }
    else if (this.cd <= 0 && this.ground && stage.map.clear(this.cx, this.foot - 62, p.cx, p.cy)) { this.set('wind'); this.vx = 0; sfx('signal'); return; }
    this.vx = dist > c.far && !this.edge(stage, this.face) ? this.face * c.walk : dist < c.near + 34 && !wall ? -this.face * c.walk : 0; this.stride(dt);
  }
  stride(dt) { this.step += this.vx * this.face * dt / 4.27; }                      // 한 장에 6.4도트: 발이 미끄러지지 않는다
  pose() {
    const s = this.st, t = this.stT; if (s === 'weld') return ['weld', [0, 1, 1, 0, 2, 2][Math.floor(t * 5) % 6]]; if (s === 'hurt' || s === 'stun') return ['hurt', 0]; if (s === 'back') return ['back', t < .06 ? 0 : 1]; if (s === 'wind') return ['wind', t < .14 ? 0 : t < .5 ? 1 : 2]; if (s === 'throw') return ['throw', t < .05 ? 0 : t < .16 ? 1 : 2];
    if (s === 'load') return ['load', t < .14 ? 0 : 1]; if (s === 'sweep') return ['sweep', t < .06 ? 0 : t < .19 ? 1 : 2]; if (s === 'rest') return ['throw', 2]; return abs(this.vx) > 8 ? ['walk', this.step] : ['idle', this.t * 5];
  }
  draw(ctx, cam) {
    const [a, f] = this.pose(); drawChar(ctx, 'signal', a, f, this.cx - cam.x, this.foot - cam.y, this.face, { sheet: this.flash > 0 ? '_white' : '' }); if (this.flash > 0) return;
    const h = this.at('lan'), l = this.at('lamp'), dead = this.st === 'hurt' || this.st === 'stun' || this.st === 'rest', k = this.red ? .7 + Math.sin(this.t * 34) * .3 : .5;
    ctx.globalCompositeOperation = 'lighter'; glow(ctx, h.x - cam.x, h.y - cam.y, this.st === 'wind' ? 34 + Math.round(this.stT * 5) * 4 : 32, '#ff8a3c', this.st === 'rest' ? .35 : .75); if (!dead) glow(ctx, l.x - cam.x, l.y - cam.y, this.red ? 34 : 18, this.red ? LAMP.red : LAMP.green, k); ctx.globalCompositeOperation = 'source-over';
  }
  die(stage, dir) { super.die(stage, dir); stage.fx.burst(this.cx, this.cy - 4); sfx('blaze'); }
}
/** 불씨: 던진 순간의 자리로 날아가 터지고, 바닥에 잠시 불이 남는다 */
export class Flare {
  st = 'fly'; t = 0; alive = true; w = 14; h = 14;
  constructor(stage, who, x, y, p) {
    this.who = who; this.cx = x; this.cy = y; const m = stage.map, a = stage.arena?.d, tx = p.cx + Math.max(-46, Math.min(46, p.vx * .22)); this.tx = a ? Math.max((a.x0 + 1.4) * T, Math.min((a.x1 - .4) * T, tx)) : tx; this.ty = m.floor(this.tx, p.foot - 6); if (this.ty > p.foot + 120) this.ty = p.foot + 120;
    const d = Math.hypot(this.tx - x, this.ty - y); this.T = Math.max(.62, Math.min(1.02, d / 250)); this.vx = (this.tx - x) / this.T; this.vy = (this.ty - 5 - y) / this.T - .5 * FLARE.g * this.T;
  }
  get x() { return this.cx - this.w / 2; } get y() { return this.cy - this.h / 2; }
  /** 케우스에 맞으면 던진 신호수에게 되돌아간다 */
  parry(stage, pl) { if (this.st !== 'fly') return false; this.st = 'back'; this.t = 0; this.dir = pl.face; sfx('parry'); stage.fx.sparks(this.cx, this.cy, '#7fe8d6', 14, 220); stage.fx.spark(this.cx, this.cy); return true; }
  boom(stage, floor) { this.cy = floor ? this.ty - 2 : this.cy; stage.fx.burst(this.cx, this.cy - (floor ? 8 : 0)); stage.shake(2.5); sfx('blaze'); if (floor) { this.st = 'fire'; this.t = 0; } else this.alive = false; }
  update(dt, stage) {
    this.t += dt; const p = stage.player, near = (x, y, w, h) => stage.overlap({ x, y, w, h }, p);
    if (this.st === 'fire') { if (this.t > FLARE.fire) this.alive = false; else if (this.t < FLARE.fire - .3 && near(this.cx - 15, this.cy - 14, 30, 14)) p.damage(this.t < .1 ? FLARE.dmg : FLARE.burn, sign(p.cx - this.cx) || 1, stage); if (Math.random() < dt * 14) stage.fx.ember(this.cx + (Math.random() - .5) * 30, this.cy - 8); return; }
    if (Math.random() < dt * 46) stage.fx.ember(this.cx, this.cy);
    if (this.st === 'back') {
      const f = this.who.alive ? this.who : null, dx = f ? f.cx - this.cx : this.dir, dy = f ? f.cy - 8 - this.cy : 0, d = Math.hypot(dx, dy) || 1; this.cx += dx / d * 430 * dt; this.cy += dy / d * 430 * dt; const b = { x: this.x, y: this.y, w: this.w, h: this.h };
      for (const q of stage.foes) if (q.alive && !q.spawning && stage.overlap(b, q)) { q.hurt(FLARE.back, sign(dx) * 190, -140, { heavy: true, stage, from: q.cx - q.face * 30 }); if (q.alive && q === this.who && !(q.welded > 0)) q.set('stun'); return this.boom(stage, false); }
      if (this.t > 1.2 || stage.map.solidPx(this.cx, this.cy)) this.boom(stage, false); return;
    }
    this.vy += FLARE.g * dt; this.cx += this.vx * dt; this.cy += this.vy * dt;
    if (near(this.x + 2, this.y + 2, this.w - 4, this.h - 4) && p.damage(FLARE.dmg, sign(this.vx) || 1, stage)) return this.boom(stage, false);
    if (this.t >= this.T) return this.boom(stage, abs(stage.map.floor(this.cx, this.ty - 8) - this.ty) < 6); if (stage.map.solidPx(this.cx, this.cy)) this.boom(stage, false);
  }
  draw(ctx, cam) {
    const x = this.cx - cam.x, y = this.cy - cam.y; if (this.st === 'fire') { const l = FLARE.fire - this.t; drawFx(ctx, 'burn', l < .1 ? 7 : l < .24 ? 6 : Math.floor(this.t * 11) % 6, x, y + 1 - 18.5 / U); ctx.globalCompositeOperation = 'lighter'; glow(ctx, x, y - 8, 44, '#ff7e36', Math.min(1, l * 2) * (.62 + Math.sin(this.t * 23) * .1)); ctx.globalCompositeOperation = 'source-over'; return; }
    if (this.st === 'fly') drawFx(ctx, 'mark', Math.min(5, Math.floor(this.t / this.T * 6)), this.tx - cam.x, this.ty - cam.y);
    drawFx(ctx, 'flare', Math.floor(this.t * 18) % 4, x, y); ctx.globalCompositeOperation = 'lighter'; glow(ctx, x, y, 34, this.st === 'back' ? '#5fd8c4' : '#ff8a3c', .85); ctx.globalCompositeOperation = 'source-over';
  }
}

// ───────── 막차 손잡이 ─────────
/** 평범한 손잡이인데 그 아래에만 사람 그림자가 서 있다. 밟으면 바닥을 후려치고, 늘어진 동안 케우스로 뽑을 수 있다. */
export class Strap extends Foe {
  get light() { return false; }
  constructor(x, y, stage) { super(x, y, { ...STRAP, w: 14, h: 40 }); let j = Math.floor(y / T) - 1; while (j > 0 && !stage.map.solid(Math.floor(x / T), j)) j--; this.top = (j + 1) * T; this.floor = y; this.len = 26; this.ax = x; }
  get ring() { return this.top + this.len; }
  hue = 'V'; shape() { return ['shade', 'stand2', this.t * 3, 1]; }
  drawSign(ctx, cam) { drawStrap(ctx, this.ax - cam.x, this.top - cam.y, 26, Math.sin(this.t * 1.4 + this.ax) * 1.5); drawSign(ctx, cam, this.ax, this.floor, 1 - this.spawning / SIGN, this.t, this.shape(), this.hue); }          // 손잡이는 처음부터 매달려 있고, 그 밑의 그림자가 소환진에서 일어선다
  appear(stage) { const y = this.y; this.y = this.floor - this.h; super.appear(stage); this.y = y; }
  canHook() { return this.alive && this.st === 'out'; }
  hookAt() { return { x: this.ax, y: this.ring - 6 }; }
  quick = true;                                                     // 걸자마자 뽑힌다
  onHook(stage) { this.hp = 0; stage.fx.pop(this.ax, this.ring - 20, '뽑았다', '#7fe8d6'); this.die(stage, stage.player.face); return 'back'; }
  blocks() { return false; }
  update(dt, stage) {
    this.t += dt; this.stT += dt; this.flash = Math.max(0, this.flash - dt); this.barT = Math.max(0, this.barT - dt); const p = stage.player, c = this.c, full = this.floor - this.top - 4; if (this.waiting(dt, stage)) return; this.show = Math.max(.4, Math.min(1, 1.9 - abs(p.cx - this.ax) / 74));
    if (this.st === 'idle') { this.len = 26; if (this.demo && !stage.cutscene && abs(p.cx - this.ax) < 118) { this.demo = false; this.set('warn'); sfx('strap'); } else if (!stage.cutscene && !p.dead && abs(p.cx - this.ax) < c.reach && abs(p.foot - this.floor) < 40) { this.set('warn'); sfx('strap'); } }
    else if (this.st === 'warn') { this.len = 26 - Math.min(6, this.stT * 30); if (this.stT > c.warn) { this.set('lash'); this.done = false; } }
    else if (this.st === 'lash') { this.len = 26 + (full - 26) * Math.min(1, this.stT / c.lash); if (!this.done && stage.overlap({ x: this.ax - 13, y: this.top, w: 26, h: this.len }, p) && p.damage(c.dmg, sign(p.cx - this.ax) || 1, stage)) this.done = true; if (this.stT > c.lash) { this.set('out'); stage.shake(3); sfx('lash'); stage.fx.dust(this.ax, this.floor); } }
    else if (this.st === 'out') { this.len = full; if (this.stT > c.out) this.set('in'); }
    else if (this.st === 'in') { this.len = full + (26 - full) * Math.min(1, this.stT / .35); if (this.stT > .35 + c.cool) this.set('idle'); }
    const up = this.st === 'out' || this.st === 'lash'; this.x = this.ax - 7; this.y = up ? this.ring - 36 : -999;          // 늘어졌을 때만 맞는다
  }
  draw(ctx, cam) {
    const x = this.ax - cam.x, y0 = this.top - cam.y, jit = this.st === 'warn' ? Math.round(Math.sin(this.t * 70)) * .67 : 0, sw = this.st === 'idle' ? Math.sin(this.t * 1.4 + this.ax) * 1.5 : 0;
    if (this.show > 0 && (this.st === 'idle' || this.st === 'warn')) { const a = this.show * .75, Y = this.floor - cam.y; ctx.globalAlpha = a; ctx.fillStyle = '#07060d'; ctx.fillRect(x - 13, Y - 1, 26, 3); ctx.fillRect(x - 9, Y + 2, 18, 1); ctx.globalAlpha = 1; drawChar(ctx, 'shade', 'stand2', this.t * 3, x, Y, 1, { alpha: a * (this.st === 'warn' ? 1 : .8) }); }
    drawStrap(ctx, x + jit, y0, this.len, sw, this.st === 'idle' ? 0 : 1, this.flash > 0);
    if (this.st === 'out') { ctx.globalCompositeOperation = 'lighter'; glow(ctx, x, this.ring - 6 - cam.y, 20, '#7fe8d6', .5 + Math.sin(this.t * 12) * .2); ctx.globalCompositeOperation = 'source-over'; }
  }
}
/** 손잡이: 천 끈과 둥근 고리 */
export function drawStrap(ctx, x, y, len, sway = 0, hot = 0, white = false) {
  const c = (n, k) => { ctx.fillStyle = white ? '#fff' : n; ctx.dots(...k); }, n = Math.max(6, Math.round(len * 1.5) - 22), W = sway * 1.5, end = Math.round(W);
  for (let i = 0; i < n; i += 3) { const d = Math.round(W * i / n), h = Math.min(3, n - i); ctx.fillStyle = '#0a1014'; ctx.dots(x, y, d - 4, i, 8, h); c((i / 3) % 7 ? '#cfc7aa' : '#8f876d', [x, y, d - 3, i, 6, h]); c((i / 3) % 7 ? '#a69d80' : '#776f58', [x, y, d + 1, i, 2, h]); }
  const f = hot ? ['#7d2a22', '#c4432f', '#f07850'] : ['#8b8468', '#cfc9ac', '#f1ecd6'], ring = [[7, 6], [4, 12], [2, 16], [1, 18], [1, 18], [0, 20], [0, 20], [0, 20], [0, 20], [0, 20], [0, 20], [0, 20], [1, 18], [1, 18], [2, 16], [4, 12], [7, 6]];          // 줄마다 [왼쪽, 폭]
  ring.forEach(([a, w], j) => { const Y = n + j + 2, X = end - 10; ctx.fillStyle = '#0a1014'; ctx.dots(x, y, X + a - 1, Y, w + 2, 1); if (j === 0 || j === 16) ctx.dots(x, y, X + a, Y + (j ? 1 : -1), w, 1); c(j < 3 ? f[2] : j > 13 ? f[0] : f[1], [x, y, X + a, Y, w, 1]); if (j > 3 && j < 13) { const q = j === 4 || j === 12 ? 4 : 0; ctx.fillStyle = '#0a1014'; ctx.dots(x, y, X + 4 + q / 2, Y, 12 - q, 1); } });
  ctx.fillStyle = '#0a1014'; ctx.dots(x, y, end - 6, n - 1, 12, 5); c('#414e5a', [x, y, end - 5, n, 10, 3]); c('#657682', [x, y, end - 5, n, 10, 1]);
}

// ───────── 연습용 허수아비 ─────────
export class Dummy extends Foe {
  get light() { return false; }
  constructor(x, y) { super(x, y, { w: 22, h: 50, hp: 1e9, drop: 0 }); this.wob = 0; this.face = -1; }
  hurt(n, kx, ky, { heavy = false, stage }) { this.flash = .08; this.wob = 1; this.push = sign(kx); stage.fx.pop(this.cx, this.y, n, heavy ? '#7fe8d6' : '#eafff6'); sfx('hit'); return 'hit'; }
  onHook() { this.wob = 1; return 'zip'; } bar() { }
  seams = [8, -8]; get floats() { return true; } clock(dt) { super.clock(dt); this.wob = Math.max(.3, this.wob - dt * 1.7); }          // 밑판이 철판이라 붙일 수 있다
  update(dt) { this.t += dt; this.wob = Math.max(0, this.wob - dt * 1.7); this.flash = Math.max(0, this.flash - dt); }
  draw(ctx, cam) { const o = Math.round(Math.sin(this.t * 26) * this.wob * 4) * (this.push || 1); drawProp(ctx, 'dummy', this.cx - 20 + o / U - cam.x, this.foot - 66 - cam.y); if (this.flash > 0) { ctx.globalCompositeOperation = 'lighter'; glow(ctx, this.cx - cam.x, this.cy - cam.y, 34, '#ffe9c2', .8); ctx.globalCompositeOperation = 'source-over'; } }
}
export const FOES = { g: Gateman, z: Signalman, s: Strap, d: Dummy };
