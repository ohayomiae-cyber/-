// 2스테이지의 몹: 금빛 뱀이 깃든 병원 기구. 무인 이송침대 · 천장 봉합기 · 수액걸이 · 배관뱀
import { GURNEY, STITCH, DRIP, VIPER, SIGN, TILE as T } from './tuning.js';
import { Foe, FOES, drawRune, drawSign } from './foes.js';
import { anchor, drawChar, glow } from '../core/assets.js';
import { bend, drawJoint, goldBody, goldHead, smooth, wriggle, GOLD } from './hospital.js';
import { U } from '../core/view.js';
import { sfx } from '../core/audio.js';

const sign = Math.sign, abs = Math.abs, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), near = (stage, x, d = 300) => abs(x - stage.player.cx) < d;
const shine = (ctx, f) => { ctx.globalCompositeOperation = 'lighter'; f(); ctx.globalCompositeOperation = 'source-over'; };

/** 쓰러진 기구. 수액걸이가 관을 꽂으면 한 번 더 일어난다 */
class Wreck {
  t = 0; life = 0; gone = false; k = 0;
  constructor(foe) { this.x = foe.cx; this.y = foe.foot; this.face = foe.face; this.kind = foe.kind; this.home = foe.home; this.id = foe.id; }
  update(dt, stage) { this.t += dt; const kept = this.fed || stage.foes.some(f => f instanceof Drip && f.alive && f.bags > 0 && abs(f.cx - this.x) < DRIP.seek); this.life = kept ? 0 : this.life + dt; if (this.life > 1.1) { this.gone = true; stage.fx.smoke(this.x, this.y - 10, 14, ['#2a313c', '#6b7785', '#c39446']); } }
  draw(ctx, cam) { drawChar(ctx, 'bed', 'wreck', 0, this.x - cam.x, this.y - cam.y, this.face, { alpha: 1 - this.life / 1.6 }); }
}
export function runWrecks(stage, dt) { for (const w of stage.wrecks) w.update(dt, stage); stage.wrecks = stage.wrecks.filter(w => !w.gone); }

class Instrument extends Foe {
  hue = 'G';
  die(stage, dir) { this.alive = false; this.box = null; stage.kills++; stage.fx.shards(this.cx, this.cy, 18, dir); stage.fx.sparks(this.cx, this.cy, GOLD[3], 16, 210); stage.fx.smoke(this.cx, this.cy, 10, GOLD.slice(1, 4)); stage.fx.charge(this.cx, this.cy, this.c.drop); stage.shake(3.5); stage.freeze(.05); sfx('crack'); }
}

// ───────── 무인 이송침대 ─────────
/** 천천히 굴러다니다가 주인공을 보면 네 바퀴가 한꺼번에 돌아간다. 잠깐 조용하다가 일직선으로 달려온다. 벽에 부딪히면 접혀 있던 하부가 드러난다 */
export class Gurney extends Instrument {
  kind = 'b'; seams = [27, -27]; ph = 0; zone = null;                                  // zone: [왼쪽, 오른쪽] 이 밖으로는 나가지 않는다
  constructor(x, y) { super(x, y, GURNEY); this.set('roll'); }
  edge(stage, s, d) { return this.zone && (s > 0 ? this.cx + d > this.zone[1] : this.cx - d < this.zone[0]) || super.edge(stage, s, d); }
  shape() { return ['bed', 'snap', 2, this.face]; }
  canHook() { return super.canHook() && this.st !== 'held'; }
  hookAt() { return { x: this.cx, y: this.cy - 2 }; }
  onHook() { if (this.st === 'dash') { this.did = false; this.set('rest'); } return 'zip'; }          // 달려오던 것을 걸어 당기면 멈춰 선다
  loose() { this.set('rest'); this.cd = .5; this.did = false; }
  hurt(n, kx, ky, o) {                                                // 바퀴로 서 있는 동안은 쇠틀이 막아 준다
    const stuck = this.welded > 0, open = stuck || this.st === 'open' || this.st === 'crash'; if (!open) { n = Math.max(1, Math.round(n * GURNEY.shell)); o.stage.fx.sparks(this.cx, this.cy, '#c9d2d8', 5); } else if (!stuck) n = Math.round(n * 1.25); const r = super.hurt(n, kx, ky, o); if (!open) sfx('deny'); return r;
  }
  onHurt(kx) { if (this.st === 'roll' || this.st === 'rest') { this.vx = kx * .4; if (this.st === 'roll') this.wake(); } }
  wake() { this.set('snap'); this.vx = 0; this.quiet = 0; }
  caught(st) { this.set('held'); this.vx = this.vy = 0; this.by = st; this.box = null; }
  think(dt, stage, p) {
    const c = this.c, dx = p.cx - this.cx, dist = abs(dx), lvl = abs(p.foot - this.foot) < 76, s = this.st; this.box = null; this.ph += abs(this.vx) * dt / 9;
    if (s === 'held') { this.vx = 0; this.vy = -920 * dt; return; }
    if (s === 'rise') { this.vx = 0; if (this.stT > .8) this.wake(); return; }
    if (s === 'stun') { this.vx *= 1 - 6 * dt; if (this.stT > .7) this.set('rest'); return; }
    if (s === 'crash') { this.vx *= 1 - 7 * dt; if (this.stT > .16) this.set('open'); return; }
    if (s === 'open') { this.vx *= 1 - 7 * dt; if (this.stT > c.open) { this.set('rest'); this.cd = .4; sfx('wheels'); } return; }
    if (s === 'rest') { this.vx *= 1 - 5 * dt; if (this.stT > .8) this.set('roll'); return; }
    if (s === 'snap') {                                                // 바퀴가 돌아가고, 조용해지고, 달린다
      this.vx = 0; const d = sign(dx) || 1; if (this.stT < .12) this.face = d; if (!this.quiet) { this.quiet = 1; if (near(stage, this.cx, 360)) sfx('wheels'); }
      if (this.stT > c.snap) { this.set('dash'); this.run = 0; this.vx = this.face * c.dash; if (near(stage, this.cx, 360)) sfx('bed'); stage.fx.dust(this.cx - this.face * 26, this.foot); } return;
    }
    if (s === 'dash') {
      this.vx = this.face * c.dash; this.run += c.dash * dt; if (Math.random() < dt * 40) stage.fx.sparks(this.cx - this.face * 26, this.foot - 2, '#ffd9a0', 2, 80);
      const b = this.box = { x: this.cx - 29, y: this.foot - 24, w: 58, h: 24 }; if (!this.did && stage.overlap(b, p) && p.damage(c.dmg, this.face, stage)) this.did = true;
      if (this.bump) { this.did = false; this.set('crash'); this.vx = -this.face * 60; stage.shake(6); stage.freeze(.05); sfx('crash'); stage.fx.shards(this.cx + this.face * 30, this.cy, 8, -this.face); stage.fx.sparks(this.cx + this.face * 30, this.cy, '#ffd9a0', 16, 200); return; }
      if (this.run > c.reach || this.edge(stage, this.face, 34)) { this.did = false; this.set('rest'); if (this.edge(stage, this.face, 34)) this.vx = 0; } return;
    }
    if (dist < c.sight && lvl && this.cd <= 0 && !p.dead && !stage.cutscene) { this.wake(); return; }
    if (this.bump || this.edge(stage, this.face, 34) || abs(this.cx - this.home) > 60 && sign(this.cx - this.home) === this.face) this.face *= -1; this.vx = this.face * c.roll;
    if (near(stage, this.cx, 230) && (this.sq = (this.sq || 0) + dt) > .9) { this.sq = 0; sfx('squeak', .5); }
  }
  die(stage, dir) { super.die(stage, dir); this.by?.drop(); stage.wrecks.push(new Wreck({ cx: this.cx, foot: stage.map.floor(this.cx, this.foot - 4), face: this.face, kind: 'b', home: this.home, id: this.id })); }
  pose() { const s = this.st, t = this.stT; if (s === 'weld') return ['weld', Math.floor(t * 11) % 4]; if (s === 'snap') return ['snap', t < .14 ? 0 : t < .3 ? 1 : 2]; if (s === 'dash') return ['dash', Math.floor(this.t * 16) % 3]; if (s === 'crash') return ['crash', t < .08 ? 0 : 1]; if (s === 'open') return ['open', Math.floor(this.t * 6) % 4]; if (s === 'rise') return ['rise', t < .3 ? 0 : t < .55 ? 1 : 2]; if (s === 'held') return ['held', Math.floor(this.t * 5) % 2]; return ['roll', Math.floor(this.ph) % 6]; }
  draw(ctx, cam) {
    const [a, f] = this.pose(), x = this.cx - cam.x, y = this.foot - cam.y; drawChar(ctx, 'bed', a, f, x, y, this.face, { sheet: this.flash > 0 ? '_white' : '' });
    if (this.st === 'snap' && this.stT > .3) shine(ctx, () => glow(ctx, x + this.face * 24, y - 20, 30, '#e0a040', .5 + this.stT * .6)); if (this.st === 'open') shine(ctx, () => glow(ctx, x, y - 14, 44, '#c8903a', .45));
  }
}

// ───────── 천장 봉합기 ─────────
/** 수술등 아래 접힌 두 팔. 바닥에 가느다란 두 그림자가 모인 자리를 양쪽에서 집어 붙든다. 바닥을 집고 있는 동안만 손이 닿는다. 달려오던 이송침대도 붙잡는다 */
export class Stitcher extends Instrument {
  get light() { return false; }
  kind = 'c'; seams = [5, -5]; get floats() { return true; } dock = 0;                                             // dock: 붙잡은 침대를 레일을 따라 옮겨 놓는 자리(없으면 그 자리)
  constructor(x, y) { super(x, y, STITCH); this.set('fold'); this.cd = 1; this.foot0 = y; this.rail = x; this.X = x; }
  shape() { return ['stitch', 'fold', 0, 1]; }
  get low() { return ['clamp', 'grip', 'hurt', 'hold', 'weld'].includes(this.st); }
  canHook() { return super.canHook() && this.low && this.st !== 'hold'; } hookAt() { return { x: this.cx, y: this.foot - 30 }; }
  onHook() { return 'zip'; }
  hurt(n, kx, ky, o) { if (!this.low) return ''; const r = super.hurt(n, 0, 0, o); if (this.alive && this.st !== 'hold' && !(this.welded > 0)) { this.set('hurt'); this.keep = Math.max(this.keep, .25); } return r; }
  quit() { this.holds = 0; } loose() { this.keep = 0; this.set('lift'); sfx('servo'); }
  drop() { if (this.st === 'hold') { this.set('lift'); this.prey = null; this.plate(0); } }
  /** 붙잡은 침대 위를 밟을 수 있게 한다 */
  plate(on) { const s = this.stage, j = Math.round(this.foot0 / T) - 3, i = Math.round(this.X / T) - 2; if (!s) return; for (let k = 0; k < 4; k++) s.map.set(i + k, j, on ? '=' : this.was?.[k] ?? '.'); }
  think(dt, stage, p) {
    const c = this.c, s = this.st, dx = p.cx - this.X; this.stage = stage; this.vy = -920 * dt; this.vx = 0;
    if (s === 'hold') { const b = this.prey, go = this.dock && !this.on ? this.dock - this.X : 0; if (this.stT > .35) this.X += clamp(go, -110 * dt, 110 * dt); b.x += (this.X - b.w / 2 - b.x) * Math.min(1, dt * 14); const y = this.foot0 - c.lift - b.h; b.y += (y - b.y) * Math.min(1, dt * 7); if (!this.on && b.y - y < 3 && abs(go) < .5) { this.on = 1; const j = Math.round(this.foot0 / T) - 3, i = Math.round(this.X / T) - 2; this.was = [0, 1, 2, 3].map(k => stage.map.at(i + k, j)); this.plate(1); stage.flags.caught = 1; } this.place(); if (!this.dock && this.stT > c.hang) { this.drop(); b.by = null; b.set('open'); sfx('servo'); } return; }          // 옮겨 놓을 자리가 없으면 잠시 뒤 놓친다. 떨어진 침대는 하부를 드러낸 채 뒤집혀 있다
    if (s === 'fold') { this.place(); if (this.cd <= 0 && abs(dx) < c.sight && abs(this.foot0 - p.foot) < 130 && !p.dead && !stage.cutscene) { this.set('aim'); this.aimX = this.X; sfx('servo'); } return; }
    if (s === 'aim') {                                                 // 등이 따라오다가 멈추고, 그림자가 모인다
      if (this.stT < c.track) this.aimX = clamp(p.cx + p.vx * .12, this.rail - c.rail, this.rail + c.rail); this.X += clamp(this.aimX - this.X, -c.slide * dt, c.slide * dt); this.place(); if (this.stT > c.aim) { this.set('drop'); sfx('drop'); } return;
    }
    if (s === 'drop') { this.place(); if (this.stT > .13) { this.set('clamp'); this.keep = c.grip; sfx('clamp'); stage.shake(3); stage.fx.dust(this.X - 12, this.foot0); stage.fx.dust(this.X + 12, this.foot0); this.bite(stage, p); } return; }
    if (s === 'clamp' || s === 'grip' || s === 'hurt') {
      this.place(); const b = this.catchBed(stage); if (b) return; if (s === 'clamp' && this.stT < .1) this.bite(stage, p);
      if (this.holds > 0) { this.holds -= dt; p.x = this.X - p.w / 2; p.vx = 0; p.vy = Math.min(p.vy, 0) * 0; p.hurtT = Math.max(p.hurtT, .06); p.inv = Math.max(p.inv, .5); if (this.holds <= 0 || p.dead) { this.holds = 0; p.vy = -150; p.vx = (sign(dx) || 1) * 60; } }
      if (s === 'clamp' && this.stT > .12) this.set('grip'); if (s === 'hurt' && this.stT > .12) this.set('grip'); if ((this.keep -= dt) <= 0) { this.set('lift'); sfx('servo'); } return;
    }
    if (s === 'lift') { this.place(); if (this.stT > .42) { this.set('fold'); this.cd = c.cool; } }
  }
  bite(stage, p) { if (this.did || !stage.overlap({ x: this.X - 15, y: this.foot0 - 40, w: 30, h: 40 }, p)) return; if (p.damage(this.c.dmg, 0, stage)) { this.did = true; this.holds = this.c.hold; p.vy = 0; } }
  /** 집은 자리로 침대가 달려들면 그대로 붙잡아 들어 올린다 */
  catchBed(stage) { const b = stage.foes.find(f => f instanceof Gurney && f.alive && f.st === 'dash' && abs(f.cx - this.X) < 44 && abs(f.foot - this.foot0) < 30); if (!b) return null; this.X = Math.round(this.X / T) * T; this.prey = b; this.on = 0; b.caught(this); this.set('hold'); this.holds = 0; stage.freeze(.1); stage.shake(7); sfx('clamp'); sfx('crash'); stage.fx.sparks(this.X, this.foot0 - 24, '#ffd9a0', 24, 240); return b; }
  place() { this.did = this.st === 'aim' ? false : this.did; const low = this.low; this.w = this.st === 'hold' ? 60 : 44; this.h = this.st === 'hold' ? 30 : low ? 74 : 40; this.x = this.X - this.w / 2; this.y = this.st === 'hold' ? this.foot0 - 80 : low ? this.foot0 - 74 : this.foot0 - 128; }
  die(stage, dir) { super.die(stage, dir); this.plate(0); if (this.prey?.alive) { this.prey.set('stun'); this.prey.by = null; } stage.husks.push({ x: this.X, y: this.foot0 }); }
  arrive(stage, d) { this.stage = stage; this.place(); return super.arrive(stage, d); }
  get cx() { return this.X; }
  bar(ctx, cam) { const y = this.y; if (!this.low) this.y = this.foot0 - 70; super.bar(ctx, cam); this.y = y; }
  drawSign(ctx, cam) { const k = 1 - this.spawning / SIGN; if (k > 0) shine(ctx, () => glow(ctx, this.X - cam.x, this.foot0 - 130 - cam.y, 60, '#e0a040', k * .9)); drawSign(ctx, cam, this.X, this.foot0, k, this.t, this.shape(), this.hue, 152); }
  pose() { const s = this.st, t = this.stT; if (s === 'aim') return ['aim', t < .1 ? 0 : t < .2 ? 1 : 1 + Math.floor(this.t * 9) % 2]; if (s === 'drop') return ['drop', t < .06 ? 0 : 1]; if (s === 'clamp') return ['clamp', t < .05 ? 0 : 1]; if (s === 'grip' || s === 'weld') return ['grip', Math.floor(this.t * 14) % 2]; if (s === 'lift') return ['lift', t < .12 ? 0 : t < .26 ? 1 : 2]; if (s === 'hurt') return ['hurt', 0]; if (s === 'hold') return this.stT < .12 ? ['clamp', 0] : ['hold', Math.floor(this.t * 5) % 2]; return ['fold', Math.floor(this.t * 3) % 3]; }
  draw(ctx, cam) {
    const [a, f] = this.pose(), x = this.X - cam.x, y = this.foot0 - cam.y; if (this.st === 'aim') {                       // 바닥의 두 그림자
      const k = clamp(this.stT / this.c.aim, 0, 1), d = 46 * (1 - k) ** 1.4 + 5; ctx.fillStyle = '#05090c'; ctx.globalAlpha = .35 + k * .5; for (const s of [-1, 1]) { ctx.dots(x + s * d, y, -10, 0, 20, 3); ctx.dots(x + s * d, y, -6, -1, 12, 5); ctx.dots(x + s * (d - 9), y, -5, 0, 10, 2); } ctx.globalAlpha = 1; if (k > .7) { ctx.fillStyle = '#f0c45e'; for (const s of [-1, 1]) ctx.dots(x + s * (d + 4), y, -2, -3, 4, 2); }
    }
    shine(ctx, () => glow(ctx, x, y - 116, 46, '#8a7a4a', .7)); drawChar(ctx, 'stitch', a, f, x, y, 1, { sheet: this.flash > 0 ? '_white' : '' });
  }
}
/** 망가져 늘어진 봉합기. 천장에 남는다 */
export function drawHusks(ctx, cam, stage) { for (const h of stage.husks) drawChar(ctx, 'stitch', 'slack', Math.floor(stage.t * 2) % 2, h.x - cam.x, h.y - cam.y, 1); }

// ───────── 수액걸이 ─────────
/** 쓰러진 기구에 금빛 관을 꽂아 한 번 더 일으킨다. 주머니 수가 남은 횟수. 꽂는 동안 팽팽해진 관을 케우스로 끊을 수 있다 */
export class Drip extends Instrument {
  kind = 'i'; seams = [11, -11]; bags = 3; steps = 0;
  constructor(x, y) { super(x, y, DRIP); this.set('walk'); this.hook = null; }
  shape() { return ['drip', 'idle3', 0, this.face]; }
  onHurt(kx, ky) { if (this.st === 'feed') this.stop(); this.set('hurt'); this.vx = kx * .8; }
  onHook() { if (this.st === 'feed') this.stop(); this.set('stun'); this.vx = 0; return 'zip'; }
  at(k) { const [a, f] = this.pose(), q = anchor('drip', a, f, k) || [12, -36]; return [this.cx + q[0] * this.face, this.foot + q[1]]; }
  quit() { this.stop(); }
  stop() { if (this.goal) this.goal.fed = null; this.goal = null; if (this.hook) { this.stage.hooks = this.stage.hooks.filter(h => h !== this.hook); this.hook = null; } }
  cut(stage) { const g = this.goal, [x, y] = [this.hook.x, this.hook.y]; stage.flags.cutTube = 1; this.stop(); if (g) { g.life = 1; } this.set('stun'); this.vx = -this.face * 50; stage.fx.sparks(x, y, GOLD[3], 26, 220); stage.fx.spark(x, y); stage.freeze(.08); stage.shake(4); sfx('snap'); }
  think(dt, stage, p) {
    this.stage = stage; const c = this.c, s = this.st, dx = p.cx - this.cx, dist = abs(dx), lvl = abs(p.foot - this.foot) < 70, W = stage.wrecks.filter(w => !w.gone && (!w.fed || w.fed === this) && abs(w.x - this.cx) < c.seek).sort((a, b) => abs(a.x - this.cx) - abs(b.x - this.cx))[0]; this.box = null;
    if (s === 'hurt') { this.vx *= 1 - 6 * dt; if (this.stT > .26) this.set('walk'); return; }
    if (s === 'stun') { this.vx *= 1 - 5 * dt; if (this.stT > .95) this.set('walk'); return; }
    if (s === 'feed') {
      this.vx = 0; const g = this.goal; if (!g || g.gone || !this.bags) { this.stop(); this.set('walk'); return; } this.face = sign(g.x - this.cx) || this.face; g.k = clamp(this.stT / c.feed, 0, 1); const [mx, my] = this.at('mouth'), k = clamp(this.stT / .3, 0, 1); this.hook.x = (mx + g.x) / 2; this.hook.y = (my + g.y - 12) / 2; this.taut = k;
      if ((this.gt = (this.gt || 0) - dt) <= 0) { this.gt = .3; if (near(stage, this.cx)) sfx('drip'); } if (Math.random() < dt * 14) stage.fx.sparks(g.x + (Math.random() - .5) * 40, g.y - 12, GOLD[3], 1, 60);
      if (this.stT > c.feed) { this.bags--; g.gone = true; const f = new FOES[g.kind](g.x, g.y, stage); f.id = g.id; stage.slain.delete(g.id); f.face = g.face; f.home = g.home; f.hp = Math.round(f.c.hp * .6); f.set('rise'); f.t = this.t; stage.foes.push(f); stage.arena?.live?.push(f); stage.fx.smoke(g.x, g.y - 14, 12, GOLD.slice(1, 4)); sfx('appear'); this.stop(); this.set('walk'); this.cd = 1.2; } return;
    }
    if (s === 'wind') { this.vx = 0; if (this.stT > c.wind) { this.set('jab'); this.did = false; sfx('lash'); } return; }
    if (s === 'jab') { if (this.stT < .14) { const b = this.box = { x: this.face > 0 ? this.cx : this.cx - c.reach, y: this.foot - 56, w: c.reach, h: 34 }; if (!this.did && stage.overlap(b, p) && p.damage(c.dmg, this.face, stage)) this.did = true; } if (this.stT > .5) { this.set('walk'); this.cd = c.cool; } return; }
    if (p.dead || dist > c.sight * 1.5) { this.vx = 0; this.idle = 1; return; } this.idle = 0;
    if (W && this.bags && !stage.cutscene) {                             // 쓰러진 기구가 있으면 그쪽부터
      const d = W.x - this.cx; this.face = sign(d) || 1; if (abs(d) > c.gap) { this.vx = this.edge(stage, this.face) ? 0 : this.face * c.walk * 1.5; this.steps += dt * 11; return; }
      if (W.t > .5) { this.set('feed'); this.goal = W; W.fed = this; this.vx = 0; this.gt = 0; this.taut = 0; const [mx, my] = this.at('mouth'); this.hook = { kind: 'tube', x: (mx + W.x) / 2, y: (my + W.y) / 2, on: () => this.alive && this.st === 'feed' && this.stT > .25, onHook: st => this.cut(st) }; stage.hooks.push(this.hook); sfx('needle'); sfx('arrive'); return; } this.vx = 0; return;
    }
    if (dist < c.sight && lvl) { this.face = sign(dx) || 1; if (dist < c.reach + 4 && this.cd <= 0) { this.set('wind'); sfx('hiss2'); return; } const v = dist > c.reach - 8 ? c.walk : dist < 26 ? -c.walk * .7 : 0; this.vx = this.edge(stage, sign(v) * this.face) ? 0 : this.face * v; this.steps += dt * abs(v) / 5; } else { this.vx = 0; this.idle = 1; }
  }
  die(stage, dir) { this.stop(); super.die(stage, dir); stage.fx.sparks(this.cx, this.y + 8, GOLD[3], 14, 160); }
  pose() { const s = this.st, n = this.bags, t = this.stT; if (s === 'weld') return ['weld' + n, Math.floor(t * 7) % 4]; if (s === 'hurt' || s === 'stun') return ['hurt' + n, 0]; if (s === 'feed') return ['feed' + n, Math.floor(this.t * 7) % 2]; if (s === 'wind') return ['wind' + n, t < .14 ? 0 : 1]; if (s === 'jab') return ['jab' + n, t < .16 ? 0 : 1]; return abs(this.vx) > 4 ? ['walk' + n, Math.floor(this.steps) % 8] : ['idle' + n, Math.floor(this.t * 4) % 4]; }
  draw(ctx, cam) {
    const [a, f] = this.pose(), x = this.cx - cam.x, y = this.foot - cam.y; if (this.st === 'feed' && this.goal) { const m = this.at('mouth'), g = this.goal, k = this.taut; drawRune(ctx, cam, g.x, g.y, g.k || 0, this.t, 'G'); const w = [g.x, g.y - 12], e = [m[0] + (w[0] - m[0]) * k, m[1] + (w[1] - m[1]) * k]; goldBody(ctx, cam, bend(m, e, (1 - k) * 16 + Math.sin(this.t * 40) * .6), 2); for (let i = 0; i < 3; i++) { const q = (this.t * 1.6 + i / 3) % 1 * k; ctx.fillStyle = GOLD[4]; ctx.dots(m[0] + (w[0] - m[0]) * q - cam.x, m[1] + (w[1] - m[1]) * q - cam.y, -2, -2, 5, 5); } shine(ctx, () => glow(ctx, w[0] - cam.x, w[1] - cam.y, 34, '#e0a040', .4 + g.k * .6)); }
    drawChar(ctx, 'drip', a, f, x, y, this.face, { sheet: this.flash > 0 ? '_white' : '' });
  }
}

// ───────── 배관뱀 ─────────
/** 벽의 배관 속에 산다. 이음새가 차례로 빛나고, 마지막으로 빛난 틈에서 뻗어 문다. 뻗은 머리를 때리면 몸통까지 딸려 나온다. 방의 pipes 에서 가장 가까운 배관을 쓴다 */
export class PipeViper extends Instrument {
  get light() { return false; }
  kind = 'n'; seen = 0;
  constructor(x, y, stage) { super(x, y, VIPER); this.set('wait'); this.cd = .8; let best = 1e9; for (const q of stage.def.pipes || []) for (const j of q.joints) { const d = abs(j[0] * T - x) + abs(j[1] * T - y); if (d < best) { best = d; this.pipe = q; this.nest = [j[0] * T, j[1] * T]; } } this.J = this.pipe.joints.map(([a, b, c, d]) => [a * T, b * T, c, d]); this.i = 0; this.lit = this.J.map(() => 0); this.head = [...this.J[0]]; this.X = x; }
  shape() { return ['viper', 'so', 0, this.face]; }
  get out() { return ['taut', 'pulled', 'lunge', 'weld'].includes(this.st); }
  get floats() { return this.st !== 'weld' || this.fall.y > this.fall.foot - 7; }          // 끌려 나와 떨어지는 동안에는 아직 붙은 것이 아니다
  melts = [6, -18]; get metal() { return this.st === 'weld' ? super.metal : { x: this.head[0], y: this.head[1] }; } ash = ['#5a4526', '#8a6a38', '#b8924a'];                    // 배와 꼬리가 바닥에 녹아 붙고, 목과 꼬리 끝만 요동친다
  weld(stage) { this.pull(stage); this.face = this.fall.dir; this.h = 19; super.weld(stage); }
  sink(dt) { if (this.st === 'pulled' || this.st === 'weld') this.settle(dt); }
  loose() { this.set('pulled'); this.stT = this.c.pulled - .4; }
  /** 끌려 나온 몸이 바닥까지 떨어진다 */
  settle(dt) { const f = this.fall; f.vy += 700 * dt; f.y = Math.min(f.foot - 6, f.y + f.vy * dt); this.head = [f.x, f.y]; this.x = f.x - f.dir * 22 - 26; this.y = f.y - 13; this.w = 52; this.h = this.st === 'weld' ? 19 : 20; }
  canHook() { return this.alive && !this.spawning && this.st !== 'lunge' && this.out; } hookAt() { return { x: this.head[0], y: this.head[1] }; }
  onHook(stage) { this.pull(stage); return 'zip'; }
  hurt(n, kx, ky, o) { if (!this.out || this.st === 'lunge') return ''; const r = super.hurt(n, 0, 0, o); if (this.alive && this.st === 'taut') this.pull(o.stage); return r; }
  /** 몸통까지 끌려 나와 바닥에 늘어진다 */
  pull(stage) { if (this.st === 'pulled') return; this.set('pulled'); const j = this.J[this.i], s = sign(this.head[0] - j[0]) || 1; this.fall = { x: clamp(this.head[0], 24, stage.map.pw - 24), y: this.head[1], vy: -120, dir: s, foot: stage.map.floor(this.head[0], Math.max(this.head[1], 8)) }; sfx('snap'); stage.shake(3); stage.fx.sparks(j[0], j[1], GOLD[3], 18, 200); }
  appear(stage) { super.appear(stage); this.set('wait'); this.cd = .2; }
  /** 배관 속에 살므로 소환진도 이음새에 걸린다 */
  drawSign(ctx, cam) { const on = !this.due; this.J.forEach((j, i) => drawJoint(ctx, cam, j, on ? .3 + .3 * Math.sin(this.t * 14 + i * 1.4) : 0)); drawRune(ctx, cam, this.nest[0], this.nest[1] + 5, 1 - this.spawning / SIGN, this.t, this.hue); }
  think(dt, stage, p) {
    const c = this.c, s = this.st; this.vx = 0; this.vy = -920 * dt; this.lit = this.lit.map(v => Math.max(0, v - dt * 2.6)); this.box = null; const see = this.J.some(j => abs(j[0] - p.cx) < c.sight && abs(j[1] - p.cy) < 170) && !p.dead && !stage.cutscene;
    if (s === 'wait') {
      if (!see || this.cd > 0) { this.fit(null); return; } const J = this.J, want = J.map((j, i) => [abs(j[0] - p.cx) + (i === this.i ? 40 : 0) + Math.random() * 30, i]).sort((a, b) => a[0] - b[0])[0][1], n = Math.min(J.length - 1, 2 + Math.floor(Math.random() * 2)), dir = want - n >= 0 ? 1 : want + n < J.length ? -1 : want > J.length / 2 ? 1 : -1; this.run = []; for (let k = n; k >= 0; k--) { const q = want - dir * k; if (q >= 0 && q < J.length) this.run.push(q); } this.k = -1; this.set('trace'); this.nx = 0; return;
    }
    if (s === 'trace') { this.fit(null); if ((this.nx -= dt) <= 0) { this.k++; if (this.k >= this.run.length) { this.i = this.run.at(-1); this.set('peek'); this.look(p); sfx('rattle'); return; } this.nx = c.step; this.lit[this.run[this.k]] = 1; if (near(stage, this.J[this.run[this.k]][0], 280)) sfx('seam', 1, 1 + this.k * .12); } return; }
    if (s === 'peek') { const j = this.J[this.i]; this.lit[this.i] = 1; this.head = [j[0], j[1]]; if (this.stT < c.peek - .1) this.look(p); this.fit(null); if (this.stT > c.peek) { this.set('lunge'); this.did = false; sfx('bite'); } return; }
    if (s === 'lunge') {
      const j = this.J[this.i], k = Math.min(1, this.stT / .13), d = c.reach * (1 - (1 - k) ** 2), x = j[0] + this.aim[0] * d, y = j[1] + this.aim[1] * d; if (stage.map.solidPx(x, y + 5)) this.wallK = 1; else this.head = [x, y]; this.fit(8); if (!this.did && stage.overlap({ x: this.head[0] - 8, y: this.head[1] - 7, w: 16, h: 14 }, p) && p.damage(c.dmg, sign(this.aim[0]) || 1, stage)) { this.did = true; this.set('back'); return; }
      if (k >= 1) this.set('taut'); return;
    }
    if (s === 'taut') { this.fit(13); if (this.stT > c.taut) { this.set('back'); } return; }
    if (s === 'back') { const j = this.J[this.i], k = Math.min(1, this.stT / .2); this.head = [this.head[0] + (j[0] - this.head[0]) * k, this.head[1] + (j[1] - this.head[1]) * k]; this.fit(null); if (k >= 1) { this.set('wait'); this.cd = c.cool; } return; }
    if (s === 'pulled') { this.settle(dt); const f = this.fall; if (this.stT > c.pulled) { this.set('wait'); this.cd = c.cool + .5; stage.fx.smoke(f.x - f.dir * 20, f.y, 12, GOLD.slice(1, 4)); } }
  }
  look(p) { const j = this.J[this.i], a = Math.atan2(p.cy + 4 - j[1], p.cx - j[0]); this.aim = [Math.cos(a), Math.sin(a)]; }
  /** 때릴 수 있는 자리: 뻗은 머리와 목 */
  fit(r) { if (r === null) { const j = this.J[this.i]; this.w = this.h = 8; this.x = j[0] - 4; this.y = j[1] - 4; return; } const j = this.J[this.i], a = [this.head[0] - (this.aim?.[0] || 0) * 26, this.head[1] - (this.aim?.[1] || 0) * 26], x0 = Math.min(a[0], this.head[0]) - r, y0 = Math.min(a[1], this.head[1]) - r; this.x = x0; this.y = y0; this.w = abs(a[0] - this.head[0]) + r * 2; this.h = abs(a[1] - this.head[1]) + r * 2; }
  update(dt, stage) { if (this.spawning > 0 || !this.alive) return super.update(dt, stage); this.t += dt; this.stT += dt; this.flash = Math.max(0, this.flash - dt); this.barT = Math.max(0, this.barT - dt); this.cd -= dt; this.think(dt, stage, stage.player); }
  draw(ctx, cam) {
    const J = this.J, white = this.flash > 0, s = this.st; J.forEach((j, i) => drawJoint(ctx, cam, j, this.lit[i], s === 'peek' && i === this.i, this.t)); const j = J[this.i]; if (s === 'wait' || s === 'trace') return;
    if (s === 'peek') { const o = 3 + Math.min(1, this.stT / .15) * 5; goldHead(ctx, cam, j[0] + this.aim[0] * o, j[1] + this.aim[1] * o, this.aim, 's', this.stT > .2); return; }
    if (s === 'weld') { const f = this.fall, d = f.dir, y = f.y, a = Math.sin(this.t * 11), b = Math.sin(this.t * 7 + 1), P = [[f.x + d * (3 + 5 * b), y - 14 - 5 * a], [f.x - d * 4, y - 9 - 2 * a], [f.x - d * 11, y], [f.x - d * 16, y + 2], [f.x - d * 28, y - 4 - 2 * b], [f.x - d * 40, y + 2], [f.x - d * 49, y - 2 + 2 * a], [f.x - d * 56, y - 8 + 5 * a]]; goldBody(ctx, cam, smooth(P), 4, white); goldHead(ctx, cam, ...P[0], [d, 0], 's', true, white); return; }
    if (s === 'pulled') { const f = this.fall, d = f.dir, b = Math.sin(this.t * 10) * (this.stT > 1 ? 2 : .6), k = Math.min(1, this.stT * 3), up = f.y; goldBody(ctx, cam, [[f.x, up], [f.x - d * 12, up + 3 - b], [f.x - d * 24, up - 2 + b], [f.x - d * 38, up + 3], [f.x - d * 52 * k - (1 - k) * 20 * d, up + 1]], 4, white); goldHead(ctx, cam, f.x, up, [d, 0], 's', true, white); return; }
    goldBody(ctx, cam, s === 'taut' ? wriggle(j, this.head, .8, 3, this.t * 60, 14) : [j, this.head], 4, white); goldHead(ctx, cam, this.head[0], this.head[1], this.aim, 's', s !== 'back', white); if (s === 'taut') drawJoint(ctx, cam, j, .5);
  }
}
Object.assign(FOES, { b: Gurney, c: Stitcher, i: Drip, n: PipeViper });
