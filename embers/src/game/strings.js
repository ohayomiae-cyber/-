// 3스테이지의 몹: 전령 까마귀 · 심벌즈 악사 · 현악 인형
import { CROW, CYMBAL, PUPPET, SIGN, TILE as T } from './tuning.js';
import { Foe, FOES } from './foes.js';
import { anchor, drawChar, glow } from '../core/assets.js';
import { cord, crosses, drawCord, drawPlan, lay, peg, shine, CORD } from './thread.js';
import { roof } from './weld.js';
import { sfx } from '../core/audio.js';

const sign = Math.sign, abs = Math.abs, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), heard = (stage, x, d = 320) => abs(x - stage.player.cx) < d, GILT = ['#4a2c22', '#a16833', '#eabc58'];

class Retinue extends Foe {
  hue = 'G';
  tick(dt) { this.t += dt; this.stT += dt; this.flash = Math.max(0, this.flash - dt); this.barT = Math.max(0, this.barT - dt); this.cd -= dt; this.pull = Math.max(0, (this.pull || 0) - dt); }
  die(stage, dir) { this.alive = false; this.box = null; stage.kills++; stage.fx.shards(this.cx, this.cy, 14, dir); stage.fx.sparks(this.cx, this.cy, CORD[3], 18, 210); stage.fx.smoke(this.cx, this.cy, 12, GILT); stage.fx.charge(this.cx, this.cy, this.c.drop); stage.shake(3.5); stage.freeze(.05); sfx('crack'); }
}

// ───────── 전령 까마귀 ─────────
/** 높은 곳에서 날개를 펼친 다음 비스듬히 내리꽂힌다. 피하면 반대편 낮은 난간에 내려앉아 숨을 고른다.
 *  앉을 자리는 방의 perches: [[x, 행, 낮은 자리인가]]. 활이 자기를 겨누지 않아도 화살이 올 쪽을 먼저 돌아본다(stage.eyes) */
export class Crow extends Retinue {
  constructor(x, y) { super(x, y, CROW); this.set('perch'); this.cd = 1.1; this.fy = y; this.fx0 = x; }
  shape() { return ['crow', 'perch', 0, this.face]; }
  set(s) { super.set(s === 'guard' ? 'perch' : s); }
  /** 전투 구간에서 나올 때: 앉을 데가 없으면 그 자리에 떠 있는다 */
  arrive(stage, delay) { super.arrive(stage, delay); const y = stage.map.floor(this.cx, this.foot - 2); if (y - this.foot > 6 && !(stage.def.perches || []).some(([x, r]) => abs(x * T - this.cx) < 10 && abs(r * T - this.foot) < 6)) { this.goal = [this.cx, this.foot]; this.set('hover'); } return this; }
  canHook(stage) { return super.canHook() && (this.st !== 'dive' && this.st !== 'skim' || !!stage?.sun); }          // 태양 용접을 쓸 수 있으면 내리꽂히는 것도 물 수 있다
  // 발목의 금속 고리를 붙인다. 앉아 있을 때는 앉은 자리에, 떠 있을 때는 금빛 실로 머리 위에
  seams = [.7]; get floats() { return true; }
  get aloft() { return ['hover', 'fly', 'dive', 'skim', 'stun', 'fall'].includes(this.st) || this.st === 'spread' && this.air; }
  get metal() { const [a, f] = this.pose(), q = anchor('crow', a, f, 'ank'); return { x: this.cx + q[0] * this.face, y: this.foot + q[1] }; }
  strain(dt, stage) { this.flap = this.aloft; super.strain(dt, stage); this.pull = .1; }
  weld(stage) {
    const up = this.aloft, m = this.metal; super.weld(stage); this.v = this.box = null; this.vx = this.vy = 0; if (!up) return;
    this.set('hang'); const y = Math.min(m.y - 6, stage.map.floor(m.x, m.y) - 46), r = roof(stage, m.x, m.y); this.hung = { x: m.x, y: Math.max(y, r.top + 14), from: [this.cx, this.foot], t: 0, ...r }; sfx('pluck', .8); stage.fx.sparks(m.x, r.roof ? r.top : m.y - 60, CORD[3], 16, 180);
  }
  fixed(dt, stage) {
    super.fixed(dt, stage); const h = this.hung; if (!h) return; h.t += dt; const k = Math.min(1, h.t / .1), b = Math.exp(-h.t * 1.7), x = h.x + Math.sin(h.t * 6.4) * 9 * b * k, y = h.y + 36.4 + Math.cos(h.t * 13) * 5 * Math.exp(-h.t * 3.4); this.put(h.from[0] + (x - h.from[0]) * k, h.from[1] + (y - h.from[1]) * k);
  }
  loose(stage) { this.cd = this.c.cool; if (!this.hung) return this.leave(stage, stage.player); this.hung = null; this.vx = this.vy = 0; this.set('fall'); }
  onHook() { this.set('stun'); return 'zip'; }
  onHurt(kx, ky) { if (this.st === 'tired' || this.st === 'land') { this.vx = kx * .25; return; } this.set('fall'); this.vx = kx * .7; this.vy = Math.min(-60, ky); }
  put(x, foot) { this.x = x - this.w / 2; this.y = foot - this.h; }
  /** 앉을 자리 고르기. low: 낮은 난간 */
  spots(stage, low) { return (stage.def.perches || []).filter(q => !!q[2] === low).map(([x, r]) => [x * T, r * T]).filter(([x, y]) => (!stage.arena || x > stage.arena.d.x0 * T && x < (stage.arena.d.x1 + 1) * T) && !stage.foes.some(f => f !== this && f instanceof Crow && f.alive && f.goal && abs(f.goal[0] - x) < 14 && abs(f.goal[1] - y) < 14)); }
  update(dt, stage) {
    this.tick(dt); if (this.waiting(dt, stage)) return; const p = stage.player, c = this.c, s = this.st, dx = p.cx - this.cx, see = abs(dx) < c.sight && abs(p.cy - this.cy) < 210 && !p.dead && !stage.cutscene; this.box = null;
    if (s === 'perch' || s === 'hover') {
      this.air = s === 'hover'; if (s === 'hover') { this.put(this.cx + clamp(this.goal[0] - this.cx, -60 * dt, 60 * dt), this.foot + Math.sin(this.t * 5) * 9 * dt); } if (see) this.face = sign(dx) || this.face; if (see && this.cd <= 0) { this.set('spread'); if (heard(stage, this.cx)) sfx('caw'); stage.fx.sparks(this.cx, this.cy - 6, CORD[3], 8, 110); } return;
    }
    if (s === 'spread') { if (this.stT < c.warn * .6) this.face = sign(dx) || this.face; if (this.stT > c.warn) this.plunge(stage, p); return; }
    if (s === 'dive') {
      const d = c.dive * dt, nx = this.cx + this.v[0] * d, ny = this.foot + this.v[1] * d; this.left -= d; if (stage.map.solidPx(nx + sign(this.v[0]) * 10, ny - 8)) { this.goal = [this.cx, stage.map.floor(this.cx, this.foot - 12)]; this.skim(stage); return; } this.put(nx, ny); if (Math.random() < dt * 40) stage.fx.p.push({ x: this.cx, y: this.cy, vx: 0, vy: 12, g: 60, l: .4, c: Math.random() < .4 ? CORD[3] : '#352f50', z: 2 });
      const b = this.box = { x: this.cx - 13, y: this.foot - 26, w: 26, h: 20 }; if (!this.did && stage.overlap(b, p) && p.damage(c.dmg, this.dir, stage)) this.did = true; if (this.left <= 0) { this.goal = null; this.skim(stage); } return;
    }
    if (s === 'skim') { const k = clamp(this.stT / this.dur, 0, 1), [a, b] = [this.from, this.goal], e = 1 - (1 - k) ** 2; this.put(a[0] + (b[0] - a[0]) * e, a[1] + (b[1] - a[1]) * e - Math.sin(k * Math.PI) * 10); if (k >= 1) { this.set('land'); if (heard(stage, this.cx)) sfx('flap'); } return; }
    if (s === 'land') { this.settle(dt, stage); if (this.stT > .16) this.set('tired'); return; }
    if (s === 'tired') { this.settle(dt, stage); if (this.stT > c.tired) this.leave(stage, p); return; }
    if (s === 'stun') { if (this.stT > .9) this.set('fall'); return; }
    if (s === 'fall') { this.vy += 900 * dt; this.settle(dt, stage, true); return; }
    if (s === 'fly') { const [gx, gy] = this.goal, ax = gx - this.cx, ay = gy - this.foot, d = Math.hypot(ax, ay), v = c.fly * dt; this.face = abs(ax) > 6 ? sign(ax) : this.face; if (d <= v) { this.put(gx, gy); this.set(this.air ? 'hover' : 'perch'); this.cd = c.cool * (.7 + Math.random() * .6); } else this.put(this.cx + ax / d * v, this.foot + ay / d * v); if ((this.fl = (this.fl || 0) - dt) < 0) { this.fl = .42; if (heard(stage, this.cx, 220)) sfx('flap', .6); } }
  }
  /** 땅이나 난간에 붙어 있는다. 난간 위라면 그 자리에 그대로 */
  settle(dt, stage, fall = false) { this.vx *= 1 - 7 * dt; if (!fall && this.goal && abs(this.foot - this.goal[1]) < 2 && abs(this.vx) < 20) return; if (!fall) this.vy = Math.min(400, this.vy + 900 * dt); const r = stage.map.move(this, this.vx * dt, this.vy * dt); if (r.down) { this.vy = 0; if (fall) { this.goal = null; this.set('tired'); this.stT = this.c.tired * .35; } } if (this.y > stage.map.ph) this.alive = false; }
  plunge(stage, p) {
    const foot = Math.min(stage.map.floor(p.cx, p.cy) - 4, p.foot + 8), dir = sign(p.cx - this.cx) || this.face, tx = p.cx + dir * 16, dx = tx - this.cx, dy = Math.max(12, foot - this.foot), l = Math.hypot(dx, dy) || 1; this.v = [dx / l, dy / l]; this.left = l; this.dir = this.face = dir; this.did = false; this.set('dive'); if (heard(stage, this.cx)) sfx('swoop');
  }
  skim(stage) {
    const d = this.dir, low = this.goal ? [] : this.spots(stage, true).filter(([x, y]) => (x - this.cx) * d > 14 && (x - this.cx) * d < 190 && abs(y - this.foot) < 90).sort((a, b) => (a[0] - b[0]) * d); if (!this.goal) { if (low[0]) this.goal = low[0]; else { const h = stage.map.ray(this.cx, this.foot - 12, d, 0, 74), x = this.cx + d * Math.max(0, Math.min(60, (h?.d ?? 74) - 14)); this.goal = [x, stage.map.floor(x, this.foot - 14)]; } }
    this.from = [this.cx, this.foot]; this.dur = clamp(Math.hypot(this.goal[0] - this.cx, this.goal[1] - this.foot) / 260, .14, .5); this.vy = this.vx = 0; this.set('skim');
  }
  leave(stage, p) {
    const S = this.spots(stage, false).filter(([x, y]) => abs(x - p.cx) < 300 && y < p.foot - 50).sort((a, b) => abs(abs(a[0] - p.cx) - 120) - abs(abs(b[0] - p.cx) - 120)); this.air = !S.length;
    if (S.length) this.goal = S[Math.random() < .7 ? 0 : S.length - 1]; else { const s = sign(this.cx - p.cx) || 1, a = stage.arena?.d, B = stage.bounds || [0, stage.map.pw], x = clamp(p.cx + s * 104, (a ? a.x0 * T : B[0]) + 2 * T, (a ? a.x1 * T : B[1]) - 2 * T), up = stage.map.ray(x, p.foot - 40, 0, -1, 90); this.goal = [x, p.foot - 40 - (up ? up.d - 34 : 74)]; } this.set('fly'); if (heard(stage, this.cx)) sfx('flap');
  }
  pose(stage) {
    const s = this.st, t = this.stT; if (s === 'hang') return ['hang', [0, 1, 2, 1, 0, 3][Math.floor(t * 10) % 6]]; if (s === 'weld') return ['weld', Math.floor(t * 12) % 6]; if (this.pull > 0 && this.flap) return ['fly', Math.floor(this.t * 20) % 6]; if (s === 'spread') return ['spread', t < .1 ? 0 : t < .2 ? 1 : 1 + Math.floor(this.t * 10) % 2]; if (s === 'dive') return ['dive', Math.floor(this.t * 14) % 2]; if (s === 'skim' || s === 'fly' || s === 'hover') return ['fly', Math.floor(this.t * 13) % 6]; if (s === 'land') return ['land', t < .08 ? 0 : 1]; if (s === 'tired') return ['tired', Math.floor(this.t * 5) % 2]; if (s === 'stun' || s === 'fall') return ['hurt', 0];
    const e = stage?.eyes; if (e && e.until > stage.t) return [(e.x - this.cx) * this.face >= 0 ? 'look' : 'back', Math.floor(this.t * 3) % 2]; return ['perch', this.t % 5 < 3.6 ? this.t % 1.6 < .8 ? 0 : 1 : 3];
  }
  draw(ctx, cam, stage) {
    const [a, f] = this.pose(stage), x = this.cx - cam.x, y = this.foot - cam.y; if (this.st === 'spread') shine(ctx, () => glow(ctx, x, y - 16, 60, '#d9992b', .35 + Math.min(1, this.stT / this.c.warn) * .5)); drawChar(ctx, 'crow', a, f, x, y, this.face, { sheet: this.flash > 0 ? '_white' : '' }); if (this.st === 'dive') shine(ctx, () => glow(ctx, x, y - 14, 30, '#d9992b', .5));
  }
}

// ───────── 심벌즈 악사 ─────────
/** 심벌즈 두 장으로 정면을 가린 채 다가온다. 가까워지면 팔을 크게 벌려 앞을 내려친다. 두 장이 맞물려 있는 동안에는 돌아서지 못하므로 등이 빈다 */
export class Cymbalist extends Retinue {
  lost = 0; step = 0; seams = [27];
  get metal() { if (this.st === 'weld') return super.metal; const [a, f] = this.pose(), q = anchor('cymbal', a, f, 'hit'); return { x: this.cx + q[0] * this.face, y: this.foot + q[1] + 14 }; }
  constructor(x, y) { super(x, y, CYMBAL); this.set('guard'); }
  shape() { return ['cymbal', 'guard', 0, this.face]; }
  /** 아직 깨어나지 않은 동상 */
  sleep() { this.set('off'); return this; } get asleep() { return this.st === 'off'; }
  wake(stage) { if (this.st !== 'off') return; this.set('wake'); this.stir(); this.lost = 0; sfx('wind'); stage.fx.sparks(this.cx, this.foot - 66, CORD[3], 12, 120); }
  canHook() { return super.canHook() && this.st !== 'off'; }
  get guarded() { return this.st === 'guard' || this.st === 'lock' || this.st === 'weld'; }
  blocks(from) { return this.st === 'off' || (this.guarded || this.st === 'wake') && sign(from - this.cx) === this.face; }
  hurt(n, kx, ky, o) { if (this.st === 'off') return ''; if ((this.st === 'lock' || this.st === 'weld') && !this.blocks(o.from)) n = Math.round(n * 1.35); return super.hurt(n, kx, ky, o); }
  onHook(stage) { this.vx = 0; if (!this.blocks(stage.player.cx)) this.set('stun'); return 'zip'; }          // 앞에서 당기면 심벌즈에 부딪혀 튕겨 나온다
  onHurt(kx) { if (this.st === 'lock' || this.st === 'wind' || this.st === 'clash') { this.vx = kx * .16; return; } this.set('hurt'); this.vx = kx * .6; }
  think(dt, stage, p) {
    this.tell = Math.max(0, (this.tell || 0) - dt); const c = this.c, s = this.st, dx = p.cx - this.cx, dist = abs(dx), lvl = abs(p.foot - this.foot) < 100; this.box = null;
    if (s === 'off') { this.vx = 0; return; }
    if (s === 'wake') { this.vx = 0; if (this.stT > SIGN) { this.set('guard'); this.face = sign(dx) || this.face; } return; }
    if (s === 'hurt') { this.vx *= 1 - 7 * dt; if (this.stT > .26) this.set('guard'); return; }
    if (s === 'stun') { this.vx = 0; if (this.stT > .85) this.set('guard'); return; }
    if (s === 'wind') { this.vx *= 1 - 9 * dt; if (this.stT > c.wind) { this.set('clash'); this.did = false; this.vx = this.edge(stage, this.face) ? 0 : this.face * 150; sfx('cymbals'); this.ring = 0; } return; }
    if (s === 'clash') {
      this.vx *= 1 - 9 * dt; if (this.edge(stage, this.face)) this.vx = 0; const b = this.box = { x: this.face > 0 ? this.cx - 4 : this.cx - c.near + 4, y: this.foot - 70, w: c.near, h: 70 }; if (!this.did && this.stT < .12 && stage.overlap(b, p) && p.damage(c.dmg, this.face, stage)) this.did = true;
      if (this.stT > .13) { this.set('lock'); stage.shake(4); stage.fx.sparks(this.cx + this.face * 26, this.foot - 34, '#ffe6a0', 16, 210); } return;
    }
    if (s === 'lock') { this.vx *= 1 - 8 * dt; this.ring += dt; if (this.stT > c.lock) { this.set('guard'); this.cd = c.cool; } return; }
    // 앞을 가리고 다가온다. 등 뒤로 넘어가면 돌아보기까지 틈이 있다
    if (dist > c.sight || p.dead || stage.cutscene) { this.vx = 0; return; } if (sign(dx) !== this.face && dist > 4) { this.lost += dt; this.vx = 0; if (this.lost > c.turn) { this.face = sign(dx); this.lost = 0; } return; } this.lost = 0;
    this.vx = dist > c.near * .62 && !this.edge(stage, this.face) ? this.face * c.walk : 0; this.step += abs(this.vx) * dt / 5.4; if (dist < c.near - 6 && lvl && this.cd <= 0 && this.stT > .3) { this.set('wind'); sfx('hush'); }
  }
  pose() {
    const s = this.st, t = this.stT; if (s === 'off') return ['off', 0]; if (s === 'weld') return ['weld', [0, 1, 1, 0, 2, 2][Math.floor(t * 5) % 6]]; if (s === 'wake') return ['wake', t < .3 ? 0 : 1]; if (s === 'hurt' || s === 'stun') return ['hurt', 0]; if (s === 'wind') return ['wind', t < .1 ? 0 : t < .24 ? 1 : 1 + Math.floor(this.t * 24) % 2]; if (s === 'clash') return ['clash', 0]; if (s === 'lock') return ['lock', t < .5 ? Math.floor(this.t * 30) % 2 * 2 : Math.floor(this.t * 5) % 3]; return abs(this.vx) > 6 ? ['walk', Math.floor(this.step) % 8] : ['guard', Math.floor(this.t * 2.4) % 2];
  }
  draw(ctx, cam) {
    const [a, f] = this.pose(), x = this.cx - cam.x, y = this.foot - cam.y; drawChar(ctx, 'cymbal', a, f, x, y, this.face, { sheet: this.flash > 0 ? '_white' : '' }); const q = anchor('cymbal', a, f, 'hit');
    if (this.st === 'wind') shine(ctx, () => { glow(ctx, x, y - 52, 60, '#d9992b', Math.min(1, this.stT / this.c.wind) * .7); });
    if (this.st === 'lock' && this.ring < .42) { const k = this.ring / .42, r = 12 + k * 66; ctx.globalAlpha = 1 - k; for (let i = 0, n = Math.round(r * 4); i < n; i++) { const o = i / n * 6.283; ctx.fillStyle = i % 9 ? CORD[3] : CORD[4]; ctx.dots(x + this.face * 27 + Math.cos(o) * r * .45, y - 32 + Math.sin(o) * r, 0, 0, k < .5 ? 2 : 1, 2); } ctx.globalAlpha = 1; }          // 맞부딪친 소리가 퍼져 나간다
    if (this.tell > 0 && q) shine(ctx, () => glow(ctx, x + q[0] * this.face, y + q[1], 40, '#ffe6a0', Math.min(1, this.tell * 2)));
  }
  bar(ctx, cam) { if (this.st !== 'off') { const y = this.y; this.y -= 8; super.bar(ctx, cam); this.y = y; } }
}

// ───────── 현악 인형 ─────────
/** 천장에서 내려온 현에 매달려 있다. 맞은편 벽에 현 하나를 걸고, 어디에 걸렸는지 보여 준 다음 손가락을 튕긴다. 튕기는 순간에만 벤다.
 *  현은 인형의 손(머리 높이)에서 맞은편 벽의 낮은 곳으로 내려가므로, 뛰어넘거나 인형 쪽으로 파고들면 된다 */
export class Puppet extends Retinue {
  constructor(x, y) { super(x, y, PUPPET); this.set('idle'); this.fy = y; this.cd = .9; this.line = null; this.n = 0; }
  shape() { return ['puppet', 'idle', 0, this.face]; }
  set(s) { super.set(s === 'guard' ? 'idle' : s); }
  sleep() { this.set('limp'); return this; } get asleep() { return this.st === 'limp'; }
  wake() { if (this.st === 'limp') { this.set('wake'); this.stir(); sfx('rattle'); } }
  canHook() { return super.canHook() && this.st !== 'limp'; }
  onHook() { this.drop(); this.set('stun'); return 'zip'; }
  seams = [30]; get floats() { return true; } get metal() { const [x, y] = this.at('tipN'); return this.st === 'weld' ? super.metal : { x, y }; } quit() { this.drop(); this.line = null; }          // 손끝에 감긴 쇠줄
  hurt(n, kx, ky, o) { return this.st === 'limp' ? '' : super.hurt(n, kx, ky, o); }
  onHurt(kx) { this.drop(); this.set('hurt'); this.push = kx * .45; }
  /** 걸어 둔 현이 풀려 떨어진다 */
  drop() { if (this.line) this.line.off = 0; }
  at(k) { const [a, f] = this.pose(), q = anchor('puppet', a, f, k) || [0, -50]; return [this.cx + q[0] * this.face, this.foot + q[1]]; }
  /** 현을 걸 자리. 보통은 맞은편 벽의 낮은 곳, 주인공이 다른 높이에 있으면 그를 지나는 쪽으로 */
  hang(stage, p) {
    const a = [this.cx + this.face * 16, this.foot - 51], m = stage.map, off = p.foot < this.foot - 36 || p.foot > this.foot + 40; if (off) { const dx = p.cx - a[0], dy = p.foot - 18 - a[1], l = Math.hypot(dx, dy) || 1, h = m.ray(a[0], a[1], dx / l, dy / l, this.c.reach); if (h) return [h.x, h.y]; }
    const w = m.ray(a[0], this.foot - 12, this.face, 0, this.c.reach), h = this.n++ % 3 === 1 ? 32 : 9; if (w) return [w.x, this.foot - h]; const x = a[0] + this.face * this.c.reach * .6; return [x, m.floor(x, this.foot - 14)];
  }
  update(dt, stage) {
    this.tick(dt); if (this.waiting(dt, stage)) return; const p = stage.player, c = this.c, s = this.st, dx = p.cx - this.cx, dist = abs(dx), L = this.line; if (L?.off >= 0 && (L.off += dt) > .4) this.line = null;
    let v = 0; if (s === 'limp') return; if (s === 'wake') { if (this.stT > 1.15) { this.set('idle'); this.cd = .35; } return; }
    if (s === 'stun') { if (this.stT > .8) this.set('idle'); return; } if (s === 'hurt') { this.push *= 1 - 7 * dt; stage.map.move(this, this.push * dt, 0); if (this.stT > .34) { this.set('idle'); this.cd = Math.max(this.cd, .55); } return; }
    if (s === 'idle') {
      const see = dist < c.sight && abs(p.foot - this.foot) < 150 && !p.dead && !stage.cutscene; if (see) this.face = sign(dx) || this.face; if (see) v = dist < 84 ? -this.face * 40 : dist > 210 ? this.face * 34 : 0; if (v) stage.map.move(this, v * dt, 0);
      if (see && this.cd <= 0) { this.set('cast'); this.end = this.hang(stage, p); if (heard(stage, this.cx)) sfx('toss', .6); } return;
    }
    if (s === 'cast') { const k = clamp((this.stT - .16) / (c.cast - .16), 0, 1); if (k > 0 && !(L && L.off === undefined)) this.line = { b: this.end, k: 0 }; if (this.line && this.line.off === undefined) this.line.k = k; if (k >= 1) { this.set('hold'); sfx('clink', .6); stage.fx.sparks(this.end[0], this.end[1], CORD[3], 6, 90); } return; }
    if (s === 'hold') { if (this.stT > c.hold) { this.set('flick'); this.did = false; sfx('pluck'); } return; }
    if (s === 'flick') { const a = this.at('tipN'); if (L && !this.did && this.stT < c.snap && crosses(a, L.b, p, 1) && p.damage(c.dmg, sign(p.cx - this.cx) || 1, stage)) this.did = true; if (this.stT > .34) { this.drop(); this.set('idle'); this.cd = c.rest; } }
  }
  pose() { const s = this.st, t = this.stT; if (s === 'weld') return ['weld', [0, 1, 1, 0, 2, 2][Math.floor(t * 5) % 6]]; if (s === 'limp') return ['limp', Math.floor(this.t * 1.2) % 2]; if (s === 'wake') return ['wake', t < .35 ? 0 : t < .7 ? 1 : 2]; if (s === 'hurt' || s === 'stun') return ['hurt', 0]; if (s === 'cast') return ['cast', t < .16 ? 0 : 1]; if (s === 'hold') return ['hold', Math.floor(this.t * 5) % 2]; if (s === 'flick') return ['flick', t < .16 ? 0 : 1]; return ['idle', Math.floor(this.t * 5) % 6]; }
  die(stage, dir) { super.die(stage, dir); this.line = null; sfx('snap'); for (let i = 0; i < 16; i++) stage.fx.p.push({ x: this.cx + (Math.random() - .5) * 24, y: this.foot - 70 - Math.random() * 60, vx: (Math.random() - .5) * 20, vy: 10, g: 120, l: .5 + Math.random() * .7, c: CORD[2 + i % 3], z: 1 }); }
  draw(ctx, cam) {
    const [a, f] = this.pose(), x = this.cx - cam.x, y = this.foot - cam.y, L = this.line, dim = this.st === 'limp'; for (const k of ['handN', 'handF', 'head', 'kneeN', 'kneeF']) { const q = this.at(k), top = [this.cx + (q[0] - this.cx) * .45, Math.min(q[1] - 60, cam.y - 6)]; drawCord(ctx, cam, cord(top, q, 0, this.st === 'hurt' ? 3 : 0, this.t * 40), 0, dim ? .35 : .6); }          // 위로 이어진 현
    drawChar(ctx, 'puppet', a, f, x, y, this.face, { sheet: this.flash > 0 ? '_white' : '' }); if (this.st === 'weld' && !(this.flash > 0)) { const m = this.metal; for (const [k, o] of [['tipF', 3], ['tipN', -2]]) drawCord(ctx, cam, cord(this.at(k), [m.x + o * this.face, this.foot - 1], 0, .8, this.t * 50), .6); } if (!L || this.flash > 0) return; const h = this.at('tipN'), low = Math.max(this.foot, L.b[1]) - 1;
    if (L.off >= 0) { const k = L.off / .4; drawCord(ctx, cam, lay(cord([h[0], h[1] + k * 50], [L.b[0], L.b[1] + k * 40], 30 + k * 40), low), 0, 1 - k); return; }
    if (this.st === 'cast') { const e = [h[0] + (L.b[0] - h[0]) * L.k, h[1] + (L.b[1] - h[1]) * L.k]; drawCord(ctx, cam, cord(h, e, 10 * L.k, 2, this.t * 30), .4); shine(ctx, () => glow(ctx, e[0] - cam.x, e[1] - cam.y, 18, '#ffd66b', .9)); return; }
    peg(ctx, cam, L.b, this.st === 'flick' ? 1 : .6); if (this.st === 'hold') { const k = clamp(this.stT / this.c.hold, 0, 1), d = Math.hypot(L.b[0] - h[0], L.b[1] - h[1]); drawPlan(ctx, cam, h, L.b, k, this.t); drawCord(ctx, cam, lay(cord(h, L.b, Math.min(34, d * .16) * (1 - k * .25) + Math.sin(this.t * 3) * 2), low), .2); return; }
    if (this.st === 'flick') { const k = Math.exp(-this.stT * 9); drawCord(ctx, cam, cord(h, L.b, 0, 5 * k, this.t * 160), this.stT < this.c.snap ? 1 : .4); if (this.stT < .16) shine(ctx, () => { for (let i = 0; i < 6; i++) glow(ctx, h[0] + (L.b[0] - h[0]) * i / 5 - cam.x, h[1] + (L.b[1] - h[1]) * i / 5 - cam.y, 26, '#ffd66b', 1 - this.stT / .16); }); }
  }
}
Object.assign(FOES, { w: Crow, y: Cymbalist, p: Puppet });
