import { PLAYER as P, SNAKE, ATTACKS, TILE, LOW } from './tuning.js';
import { input } from '../core/input.js';
import { anchor, drawChar, frames } from '../core/assets.js';
import { U } from '../core/view.js';
import { sfx } from '../core/audio.js';
import { Snake } from './snake.js';
import { gather, start as reap } from './gather.js';

const LIFT = [-90, -45], RISE = TILE / 2;                  // RISE: 계단 한 칸의 높이와 깊이
const toward = (v, to, d) => v < to ? Math.min(to, v + d) : Math.max(to, v - d);

/** 배 위의 자리. 배가 움직이면 함께 움직인다 */
class Berth { constructor(deck, o) { this.deck = deck; this.o = o; } get x() { return this.deck.x + this.o; } get y() { return this.deck.top(this.x); } }

export class Player {
  w = P.w; h = P.h; vx = 0; vy = 0; face = 1; max = P.hp; hp = P.hp; hpLag = P.hp;
  ground = false; wall = 0; airJumps = P.airJumps; dashes = 1; dead = false;
  coyote = 0; wallT = 0; wallSide = 0; buffer = 0; lock = 0; inv = 0; blink = 0; hurtT = 0; dashT = 0; dashCd = 0; dashDir = 1; drop = 0; land = 0; brake = 0; flip = 0; run = 0; still = 0; deadT = 0; riseT = 0;
  atk = null; reap = null; atkBuf = 0; comboT = 0; combo = 'atk1'; ghosts = []; t = 0; anim = ['idle', 0]; safe = null;
  snake = new Snake(this);
  duo = null;                       // 'aid' 다친 동료를 부축하는 중, 'carry' 업고 가는 중. 두 사람을 한 장으로 그린다
  climb = null;                      // 업고 계단을 오르는 중 { x, y, dir, k, v }. startClimb 을 부른다
  auto = null; pose = null;          // 연출용: 걸어갈 곳 {x, v}, 고정할 자세 [동작, 프레임]

  constructor(x, y) { this.place(x, y); }
  place(x, y) { this.x = x - this.w / 2; this.y = y - this.h; this.vx = this.vy = 0; this.safe = { x, y }; this.snake.state = 'idle'; this.snake.link = null; this.onRamp = false; this.climb = null; }
  get cx() { return this.x + this.w / 2; }
  get foot() { return this.y + this.h; }
  owe = 0;                           // 철판이 막아 준 뒤 남은 한 자리 아래의 피해. 다음에 맞을 때 셈한다
  airHits = 0; lifts = 0;            // 떠 있는 동안 휘두른 횟수, 맞혀서 떠오른 횟수
  refresh() { this.airHits = this.lifts = 0; this.airJumps = P.airJumps; this.dashes = 1; }

  update(dt, stage) {
    this.t += dt; const map = stage.map, ch = this.snake;
    for (const k of ['coyote', 'wallT', 'buffer', 'lock', 'inv', 'blink', 'hurtT', 'dashCd', 'drop', 'land', 'brake', 'flip', 'atkBuf', 'comboT', 'riseT']) this[k] = Math.max(0, this[k] - dt);
    this.hpLag = toward(this.hpLag, this.hp, dt * 40); if (this.riseT > 0 && this.anim[0] === 'down' && !this.hide && Math.random() < dt * 34) stage.fx.ember(this.cx + (Math.random() - .5) * 26, this.foot - Math.random() * 44);                    // 다시 일어나는 동안 불티가 떠오른다
    if (this.dead) { this.deadT += dt; this.vx = toward(this.vx, 0, 500 * dt); this.vy += P.gravity * dt; const r = map.move(this, this.vx * dt, this.vy * dt); if (r.down) { this.vy = 0; if (!this.ground) { this.ground = true; this.fellT = this.deadT; sfx('thump', .7); stage.fx.dust(this.cx, this.foot); } } ch.update(dt, stage); this.finish(dt); return; }

    if (this.climb) { this.stepUp(dt, !this.climb.tread || !stage.cutscene && Math.sign(input.x) === this.climb.dir); return; }

    const ctl = this.hurtT <= 0 && !stage.cutscene, push = ctl && stage.pace, mx = push ? this.duo ? input.x : Math.max(0, input.x) : ctl ? input.x : this.autoMove(); this.pushing = !this.duo && (!!push || !!this.auto?.push);
    this.mx = mx; if (push) this.buffer = this.atkBuf = 0; else if (ctl) {
      if (input.pressed.jump) this.buffer = P.buffer;
      if (input.pressed.attack) this.atkBuf = .22;
      if ((input.pressed.up || input.pressed.down) && Math.abs(input.dir.y) >= Math.abs(input.dir.x) * .8) ch.seal(stage);
      if (input.pressed.hook) this.hook(stage);
      if (input.pressed.dash) this.dash(mx, stage);
    }
    ch.update(dt, stage); ch.tether(stage);

    if (ch.state === 'zip') this.zip(dt, stage);
    else if (this.dashT > 0) {
      this.dashT -= dt; this.vx = this.dashDir * P.dashSpeed * (.72 + .56 * Math.max(0, this.dashT) / P.dashTime); this.vy = 0;       // 박찰 때 가장 빠르고 끝으로 갈수록 느려진다. 나아가는 거리는 dashSpeed × dashTime 그대로
      if (this.dashT <= 0) { this.vx = this.dashDir * P.run * 1.1; this.brake = P.dashBrake; this.run = 0; if (this.ground && mx !== this.dashDir) stage.fx.dust(this.cx + this.dashDir * 12, this.foot); }
    } else this.walk(dt, mx, stage);

    // 이동과 충돌
    const fall = this.vy, r1 = map.move(this, this.vx * dt, 0), r2 = map.move(this, 0, this.vy * dt, { drop: this.drop > 0 || ch.state === 'zip' });
    if (r1.left || r1.right) { if (ch.state === 'hold') this.vx *= -.35; else this.vx = 0; }
    const was = this.ground; this.ground = r2.down;
    if (r2.down) { if (!was && fall > 160 && !r2.ramp) { this.land = fall > 330 ? .16 : .09; stage.fx.dust(this.cx, this.foot); sfx('land'); } this.vy = 0; this.coyote = P.coyote; if (ch.state !== 'zip') this.refresh(); }
    if (r2.up && this.vy < 0) this.vy = 0;
    if (ch.state === 'hold') { ch.constrain(dt, stage); this.reel(dt); } else this.touch = 0;

    // 벽 감지
    this.wall = 0;
    if (!this.ground && ch.state !== 'hold') for (const s of [-1, 1]) if (map.hits(this.x + s, this.y + 8, this.w, this.h - 22)) { this.wallT = P.wallCoyote; this.wallSide = s; if (mx === s && this.vy > 0 && this.dashT <= 0) this.wall = s; }

    this.attack(dt, stage);
    this.hazards(stage);
    // 돌아올 안전한 자리
    const dk = this.deck; if (this.ground && !stage.cutscene && (dk ? this.x > dk.x0 + 8 && this.x + this.w < dk.x1 - 8 : !r2.oneway && map.solidPx(this.x - 6, this.foot + 2) && map.solidPx(this.x + this.w + 6, this.foot + 2))) { this.still += dt; if (this.still > .08) this.safe = dk ? new Berth(dk, this.cx - dk.x) : { x: this.cx, y: this.foot }; } else this.still = 0;
    this.finish(dt);
  }

  /**
   * 계단 오르기(그림은 tools/art/poses.py 의 CLIMB, CLIMB8). 한 칸이 여섯 장이고, 그림은 디딘 칸에 붙여 놓고(ox, oy) 몸의 자리만 고르게 나아간다
   * (x, y) = 첫 디딤판의 앞 모서리와 바닥의 높이, dir = 오르는 쪽, v = 1초에 넘기는 장면 수, rise = 한 칸의 높이, tread = 칸 수. 칸 수를 주면 그쪽을 누르고 있는 동안만 오르고, 놓으면 딛던 칸을 마저 딛고 선다
   */
  startClimb(x, y, dir, v, rise = RISE, tread = 0) { this.climb = { x: x - dir * RISE, y, dir, v, rise, tread, k: -3, vol: 1, end: x + dir * tread * RISE }; this.face = dir; this.vx = this.vy = 0; this.auto = null; this.stepUp(0); }
  stepUp(dt, go = true) {
    const c = this.climb, was = Math.floor(c.k / 6); if (go || c.k !== was * 6) c.k += dt * c.v; let n = Math.floor(c.k / 6); if (!go && n !== was) c.k = n * 6; if (n !== was && dt && c.vol > .08) { sfx('step', c.vol); if (this.hide) c.vol *= .62; }          // 보이지 않게 된 다음에는 발소리만 멀어진다
    const up = c.k / 6, last = c.tread - 1, f = Math.floor(c.k) - n * 6; c.ox = c.x + c.dir * n * RISE; c.oy = c.y - n * c.rise; this.x = c.x + c.dir * (up * RISE + 6) - this.w / 2; this.y = c.y - Math.max(0, up) * c.rise - this.h; this.anim = [this.duo + 'Up', (f + (n & 1 ? 6 : 0) + 12) % 12];
    if (last > 0 && n >= last - 4) this.anim[0] += 'B';                                          // 난간이 끝나 가면 손을 놓는다
    if (last > 0 && n === last - 1 && f) this.anim = [this.duo + 'Top', f - 1];                    // 마지막 디딤판은 층계참과 높이가 같다
    if (last > 0 && n >= last) { this.y = c.y - c.tread * c.rise - this.h; c.ox = this.cx; c.oy = this.foot; if (!go || c.run === undefined) c.run = 4; else c.run += dt * 60 / 8.5; if (go) this.x += c.dir * dt * (60 - c.v / 6 * RISE), c.x += c.dir * dt * (60 - c.v / 6 * RISE); c.ox = this.cx; this.anim = go ? [this.duo + 'Walk', Math.floor(c.run) % 8] : [this.duo, Math.floor(this.t * 5) % 6]; if (c.dir * (this.cx - c.end) > 2) { this.climb = null; this.vx = go ? c.dir * 60 : 0; this.run = c.run; this.ground = true; } }
  }

  autoMove() { const a = this.auto; if (!a) return 0; const d = a.x - this.cx; a.n = Math.abs(this.cx - a.px) < .01 ? (a.n || 0) + 1 : 0; a.px = this.cx; if (Math.abs(d) < 3 || a.n > 120) { // 무언가에 막혀 1초를 서 있으면 연출이 멈추지 않게 그만 걷는다
      this.auto = null; return 0; } return Math.sign(d); }

  walk(dt, mx, stage) {
    const ch = this.snake, swing = ch.state === 'hold';
    // 점프
    if (this.buffer > 0) {
      if (swing) { this.buffer = 0; this.letGo(true); }
      else if (input.held.down && this.ground && stage.onPlatform(this)) { this.buffer = 0; this.drop = .16; this.ground = false; this.coyote = 0; this.vy = 40; }
      else if (this.coyote > 0) { this.jump(-P.jump); sfx('jump'); stage.fx.dust(this.cx, this.foot); }
      else if (this.wallT > 0) { this.jump(-P.wallJumpY); this.vx = -this.wallSide * P.wallJumpX; this.face = -this.wallSide; this.lock = P.wallLock; this.wallT = 0; sfx('jump'); stage.fx.sparks(this.cx + this.wallSide * 5, this.foot - 6, '#cfdcd8', 4); }
      else if (this.airJumps > 0) { this.airJumps--; this.jump(-P.doubleJump); this.flip = .3; sfx('jump2'); stage.fx.ring(this.cx, this.foot); }
    }
    // 가속
    const slow = (this.atk || this.reap) && this.ground, max = ch.state === 'brace' ? 0 : slow ? 26 : this.auto ? this.auto.v : stage.pace || P.run;
    if (slow && !stage.map.footing(this.cx + this.face * 9, this.foot) && !stage.onPlatform(this)) this.vx = 0;      // 베면서 낭떠러지로 밀려나지 않게
    if (swing && !this.ground) {
      this.vx += mx * SNAKE.swingAccel * dt * (this.cy > ch.tip.y ? 1 : .2);
    } else if (this.lock <= 0) {
      const a = this.ground ? (mx && !slow ? P.accel : P.decel * (slow ? .32 : 1)) : (mx ? P.airAccel : P.airDecel);
      if (mx && Math.abs(this.vx) > max && Math.sign(this.vx) === mx && !this.ground) this.vx = toward(this.vx, mx * max, 130 * dt);     // 사슬로 얻은 속도는 천천히 줄어든다
      else this.vx = toward(this.vx, mx * max, a * dt);
    }
    if (mx && !this.atk && !this.reap && !swing && ch.state !== 'brace') this.face = mx;
    // 중력
    let g = P.gravity; if (this.vy > 0) g *= P.fallMul; else if (!input.held.jump && this.cut) g *= P.cutMul; else if (Math.abs(this.vy) < 45 && !swing) g *= .62;
    if (this.atk && !this.ground && this.vy > 0 && this.airHits < 2) g *= .55;      // 첫 공중 베기만 살짝 천천히 떨어진다
    this.vy = Math.min(swing ? 900 : P.maxFall, this.vy + g * dt);
    if (this.wall && this.vy > P.wallSlide) { this.vy = P.wallSlide; if (Math.random() < dt * 24) stage.fx.puff(this.cx + this.wall * 6, this.foot - 4); }
  }
  get cy() { return this.y + this.h / 2; }
  jump(v) { this.brake = 0; this.vy = v; this.cut = true; this.buffer = this.coyote = 0; this.ground = false; this.land = 0; if (this.atk && !this.atk.air) this.atk = null; }

  /** 케우스 버튼 하나로: 빈손이면 던지고, 매달려 있으면 놓고(겨눈 쪽에 다른 고리나 적이 있으면 그리로 갈아탄다), 적을 물고 있으면 끌려가 들이받는다. 점용접은 버튼 없이 위나 아래(snake.seal) */
  hook(stage) {
    const c = this.snake; if (c.state === 'zip' || c.mute > 0) return; if (c.state === 'hold') { const t = c.find(stage, c.target?.ring); this.letGo(false); if (t?.foe || t?.thing) c.fire(stage, t); return; } if (c.state === 'grip') return c.yank(stage); if (c.state === 'brace') return c.release();
    if (c.state === 'fly' && c.target) { if (c.target.foe) c.next = 'zip'; return; } if (this.dashT > 0) this.dashT = 0; c.fire(stage);
  }
  /** 매달린 채 발이 땅에 닿으면 줄을 감아 다시 띄운다. 아래를 누르고 있으면 내려선다 */
  reel(dt) { const c = this.snake; if (!this.ground) { this.touch = 0; return; } if (input.y <= 0 && c.tip.y < this.y) { c.len = Math.max(SNAKE.minLen, c.len - SNAKE.windUp * dt); return; } if ((this.touch = (this.touch || 0) + dt) > .16) this.letGo(false); }

  letGo(jumped) {
    if (this.snake.state === 'hold') { this.vx *= SNAKE.releaseMul; if (this.vy < 0) this.vy *= SNAKE.releaseMul; this.cut = false; if (jumped) { this.vy -= SNAKE.jumpOff; this.flip = .3; sfx('jump2'); } this.refresh(); }
    this.snake.release();
  }

  dash(mx, stage) {
    const ch = this.snake;
    if (ch.state === 'hold') {          // 매달린 상태의 돌진 = 진자 가속
      if (ch.boosted) return; ch.boosted = true; const dx = this.cx - ch.tip.x, dy = this.cy - ch.tip.y, d = Math.hypot(dx, dy) || 1, s = mx || this.face; let tx = dy / d, ty = -dx / d; if (tx * s < 0) { tx = -tx; ty = -ty; }
      this.vx += tx * SNAKE.boost; this.vy += ty * SNAKE.boost; this.inv = Math.max(this.inv, .15); this.ghostT = .2; sfx('dash'); stage.fx.sparks(this.cx, this.cy, '#7fe8d6', 8); return;
    }
    if (this.dashCd > 0 || this.dashes <= 0 || ch.state === 'zip') return;
    if (!this.ground) this.dashes--; this.dashDir = this.face = mx || this.face; this.dashT = P.dashTime; this.dashCd = P.dashCool; this.inv = Math.max(this.inv, P.dashInv); this.atk = null; this.ghostT = P.dashTime + .05; this.lock = 0; this.gt = 0; sfx('dash'); stage.fx.dust(this.cx, this.foot);
  }

  zip(dt, stage) {                      // 적에게 끌려가 강타
    const ch = this.snake, f = ch.target?.foe; if (!f || !f.alive || f.hidden || ch.t > .7) { ch.release(); return; }
    ch.tip = { x: f.cx, y: f.cy }; const dx = f.cx - this.cx, dy = f.cy - this.cy, d = Math.hypot(dx, dy) || 1; this.face = Math.sign(dx) || this.face; this.ghostT = .05; this.inv = Math.max(this.inv, .12);
    if (d < 34) { ch.release(); const ok = f.hurt(stage.might(SNAKE.zipDamage), this.face * 210, -130, { heavy: true, stage, from: this.cx }) === 'hit'; stage.fx.spark(f.cx, f.cy); if (ok) { stage.freeze(.09); stage.shake(5); sfx('heavy'); } this.vx = -this.face * 70; this.vy = -250; this.cut = false; this.flip = .3; this.refresh(); this.inv = .35; return; }
    this.vx = dx / d * SNAKE.zipSpeed; this.vy = dy / d * SNAKE.zipSpeed;
    if (stage.map.hits(this.x + Math.sign(this.vx) * 2, this.y, this.w, this.h) && Math.abs(dx) > 36) { this.vx = 0; this.vy = -160; ch.release(); }
  }

  attack(dt, stage) {
    if (this.reap) { if (this.dashT > 0 || this.hurtT > 0 || !this.ground || stage.cutscene) this.reap = null; else { this.atkBuf = 0; gather(dt, this, stage); return; } }
    if (this.atkBuf > 0 && !this.dead && this.dashT <= 0 && this.snake.state !== 'zip' && this.hurtT <= 0) {
      const a = this.atk; if (this.snake.state === 'grip' || this.snake.state === 'brace') this.snake.release(); if (!a || a.f > a.d.hit + (a.air ? 1 : 0)) {          // 공중 베기는 끝까지 휘둘러야 다음으로 이어진다
        const name = this.ground ? (this.comboT > 0 && this.combo !== 'air' ? this.combo : 'atk1') : 'air', d = ATTACKS[name];
        if (input.aimMode === 'mouse' && input.held.attack) this.face = Math.sign(input.aim.x / U + stage.cam.x - this.cx) || this.face; else if (input.x && this.snake.state !== 'hold') this.face = input.x;
        this.atk = { name, d, f: 0, t: 0, hit: new Set(), air: !this.ground, live: false }; this.atkBuf = 0;
      }
    }
    const a = this.atk; if (!a) return; if (a.air && this.ground) { this.atk = null; return; }
    a.t += dt * stage.gear.pace;
    while (a.t >= a.d.t[a.f]) { a.t -= a.d.t[a.f]; a.f++; if (a.f === a.d.hit) { a.live = true; if (this.ground) this.vx = this.face * a.d.lunge; else { this.airHits++; if (this.vy > 0 && this.airHits === 1) this.vy *= .5; } stage.fx.slash(a.d.fx, this); sfx(a.d.heavy ? 'heavy' : 'slash'); this.combo = a.d.next; this.comboT = .5; } if (a.f === a.d.hit + 1 && a.name === 'atk3' && stage.reaps && this.ground && input.held.attack) { reap(this); return; } if (a.f >= a.d.t.length) { this.atk = null; return; } }
    if (a.live && a.f <= a.d.hit + 1) {
      const [bx, by, w0, bh] = a.d.box, bw = w0 + (w0 + bx) * (stage.gear.reach - 1), box = { x: this.face > 0 ? this.cx + bx : this.cx - bx - bw, y: this.foot + by, w: bw, h: bh }; this.box = box;
      const r = stage.strike(box, a, this); if (r) {
        const air = !this.ground && this.snake.state !== 'hold', lift = air && r === 'hit' ? LIFT[this.lifts] : 0;      // 맞히면 떠오르는 것은 한 번 뛸 때 두 번까지. 막히면 떠오르지 않는다
        if (lift) { this.lifts++; this.vy = Math.min(this.vy, lift); } stage.freeze(air && !lift ? .02 : a.d.stop); stage.shake(a.d.shake); if (r === 'block' && this.ground) this.vx = -this.face * 150;
      }
    } else this.box = null;
  }

  hazards(stage) {
    const W = stage.water; if (W && !this.ground && this.vy > 0 && this.foot > W.at(this.cx) + 26 && this.cx > W.x0 && this.cx < W.x1) { W.splash(this.cx, 1.1); this.damage(10, 0, stage, true); const q = this.safe.deck?.hide ? stage.shore(this.cx) : this.safe; stage.warp(q.x, q.y); return; }                    // 물에 빠졌다
    if (this.foot > stage.map.ph + 40 || stage.touchSpike(this)) { this.damage(10, 0, stage, true); stage.warp(this.safe.x, this.safe.y); }                    // 떨어져서 쓰러져도 마지막으로 딛고 있던 자리에서 무릎을 꿇는다
  }
  damage(n, dir, stage, force = false) {
    if (this.dead || (!force && this.inv > 0) || stage.cutscene || stage.env.cheats?.god) return false;
    const g = stage.gear, m = Math.max(1, Math.round(n * stage.level.hurt)) * g.guard * (this.hp <= this.max * LOW ? g.low : 1) + this.owe; n = Math.max(1, Math.floor(m + 1e-6)); this.owe = Math.max(0, m - n); this.hp = Math.max(0, this.hp - n); this.inv = this.blink = P.hurtInv + g.calm; this.hurtT = .24; this.atk = null; this.dashT = 0; this.snake.release(); this.vx = dir * 170; this.vy = -170; this.cut = false; this.ground = false;
    sfx('hurt'); stage.freeze(.08); stage.shake(5); stage.flashHurt(); stage.fx.pop(this.cx, this.y - 4, n, '#ff8fb0');
    if (!this.hp) { this.dead = true; this.deadT = 0; stage.onDeath(); } return true;
  }

  finish(dt) {
    // 잔상
    this.ghostT = Math.max(0, (this.ghostT || 0) - dt); this.gt = (this.gt || 0) + dt;
    if ((this.ghostT > 0 || this.dashT > 0) && this.gt > .042) { this.gt = 0; this.ghosts.push({ x: this.cx, y: this.foot, a: this.anim, f: this.face, l: .22 }); }
    this.ghosts = this.ghosts.filter(g => (g.l -= dt) > 0);
    this.anim = this.pickAnim(dt);
  }
  pickAnim(dt) {
    const c = this.snake; if (this.dead) return this.ground ? ['down', this.deadT - this.fellT > .16 ? 1 : 0] : ['hurt', 0];                    // 뒤로 날아갔다가 무릎을 꿇고, 손으로 바닥을 짚는다
    if (this.pose) return this.pose; if (this.duo) { const go = Math.abs(this.vx) > 6; if (go) this.run += dt * Math.abs(this.vx) / 8.5; return go ? [this.duo + 'Walk', Math.floor(this.run) % 8] : [this.duo, Math.floor(this.t * 5) % frames('duo', this.duo)]; }
    if (this.riseT > 0 && this.ground && Math.abs(this.vx) < 24 && !this.atk && this.hurtT <= 0 && c.state === 'idle') return ['down', this.riseT > .34 ? 1 : 0]; this.riseT = 0;                    // 다시 일어난다. 움직이면 바로 끝난다
    if (this.hurtT > 0) return ['hurt', 0]; if (this.reap) return ['atk3', this.reap.t < .4 ? 3 : 4]; if (this.atk) return [this.atk.name, this.atk.f];
    if (c.state === 'zip') return ['zip', Math.floor(this.t * 12) % 2]; if (this.dashT > 0) return ['dash', this.dashT > P.dashTime - .035 ? 0 : 1 + Math.floor(this.dashT * 20) % 2]; if (c.state === 'fly' && this.ground) return ['throw', 0]; if (c.state === 'grip' && this.ground && Math.abs(this.vx) < 24) { this.face = Math.sign(c.tip.x - this.cx) || this.face; return ['throw', 0]; }
    if (c.state === 'brace' && this.ground) { this.face = Math.sign(c.tip.x - this.cx) || this.face; return ['pull', 1]; }
    if (c.state === 'hold' && !this.ground) { const d = this.vx * this.face; return ['swing', d > 90 ? 2 : d < -90 ? 0 : 1]; }
    if (this.wall) return ['wall', 0]; if (!this.ground) { if (this.flip > 0) return ['flip', 0]; return this.vy < -70 ? ['jump', 0] : this.vy < 60 ? ['jump', 1] : ['fall', Math.floor(this.t * 9) % 2]; }
    if (this.brake > 0 && !this.pushing && this.mx !== this.dashDir && this.face === this.dashDir) return ['dash', this.brake > P.dashBrake * .5 ? 3 : 4];           // 달리지 않으면 앞발로 버티며 멈춰 선다
    if (this.pushing) { if (Math.abs(this.vx) < 6) return ['lean', 0]; this.run += dt * Math.abs(this.vx) / 8.5; return ['push', Math.floor(this.run) % 8]; }          // 침대를 민다
    if (Math.abs(this.vx) > 24 && (Math.abs(this.vx) < 100 && this.auto)) { this.run += dt * Math.abs(this.vx) / 8.5; return ['walk', Math.floor(this.run) % 8]; }
    if (Math.abs(this.vx) > 24) { this.run += dt * (4 + Math.abs(this.vx) / P.run * 10); return ['run', Math.floor(this.run) % 8]; }
    if (this.land > 0) return ['land', this.land > .06 ? 0 : 1]; return ['idle', Math.floor(this.t * 7) % 6];
  }
  point(k) { const p = !this.duo && anchor('hero', this.anim[0], this.anim[1], k) || [8, -36]; return { x: this.cx + p[0] * this.face, y: this.foot + p[1] }; }
  hand() { return this.point('near'); }

  draw(ctx, cam) {
    for (const g of this.ghosts) drawChar(ctx, 'hero', g.a[0], g.a[1], g.x - cam.x, g.y - cam.y, g.f, { sheet: '_ghost', alpha: g.l * 2.2 });
    if (this.blink > .2 && !this.dead && this.hurtT <= 0 && this.dashT <= 0 && this.snake.state === 'idle' && Math.floor(this.t * 22) % 2) return;            // 맞은 뒤의 무적만 깜빡인다. 들이받거나 피할 때는 계속 보인다
    const turn = this.anim[0] === 'flip' ? Math.floor((1 - this.flip / .3) * 4) % 4 : 0;
    drawChar(ctx, /^(aid|carry|lift)/.test(this.anim[0]) ? 'duo' : 'hero', this.anim[0], this.anim[1], (this.climb ? this.climb.ox : this.cx) - cam.x, (this.climb ? this.climb.oy : this.foot) - cam.y, this.face, { turn, sheet: this.hurtT > .17 && !this.duo ? '_white' : '' });
  }
}
