// 5스테이지 보스: 밤나루의 뱃사공, 카론. 좀처럼 자기 배에서 발을 떼지 않고, 노를 어디에 대느냐로 딛고 있는 발판을 움직인다.
// 1페이즈는 배 사이를 벌리고 홋줄을 당긴다. 2페이즈에는 뱃등을 끄고 겉옷을 벗는다. 손보다 노가 물에 남기는 물결을 먼저 읽어야 한다.
// 공격은 '박자'의 줄로 적는다: [[동작, 장], 초, 시작할 때, 하는 동안]
import { CHARON as D } from './tuning.js';
import { anchor, drawChar, glow } from '../core/assets.js';
import { U, view } from '../core/view.js';
import { sfx } from '../core/audio.js';
import { cord, hang, hitch } from './water.js';
import { drip } from './river.js';
import { CURL, PLUME, curl, plume } from './swell.js';
import { Torrent } from './torrent.js';

const abs = Math.abs, sign = Math.sign, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), R = (a, b) => a + Math.random() * (b - a);
const SEQ1 = ['sweep', 'line', 'thrust', 'push', 'sweep', 'thrust', 'line', 'push'], SEQ2 = ['under', 'berth', 'row', 'swing', 'under', 'thrust', 'row', 'berth', 'swing'];
const FOAM = ['#eafaf2', '#a9d6d4', '#5fa0a8', '#33646e'], HOME = 18;          // HOME: 배의 가운데에서 카론이 서는 자리까지

/** 갑판 높이로 밀려오는 물마루 */
export class Crest {
  alive = true; t = 0; w = 40; h = 32; did = false;
  constructor(stage, x, dir, v, end) { this.px = x; this.dir = dir; this.v = v; this.end = end; this.y0 = stage.water.y - 16; }
  get x() { return this.px - this.w / 2; } get y() { return this.y0 - this.h; } get cx() { return this.px; } get cy() { return this.y0 - 16; }
  update(dt, stage) {
    const p = stage.player, W = stage.water; this.t += dt; this.px += this.dir * this.v * dt; W.hit(this.px, -190 * dt * 9, 26); if (Math.random() < dt * 90) W.spray(this.px + this.dir * R(0, 20), this.y0 - R(4, 30), 1, 80, 40); if (Math.random() < dt * 40) W.foam(this.px - this.dir * R(0, 40), 2);
    if (!this.did && !p.dead && stage.overlap({ x: this.x, y: this.y, w: this.w, h: this.h + 30 }, p) && p.damage(D.wave, this.dir, stage)) this.did = true; if ((this.end - this.px) * this.dir < 0) this.alive = false;
  }
  parry() { return false; }
  draw(ctx, cam) {
    const g = ctx.g, X = Math.round((this.px - cam.x) * U), Y = Math.round((this.y0 + 17 - cam.y) * U), k = Math.min(1, this.t * 5, Math.max(0, (this.px - this.end) * -this.dir / 60)), im = curl(Math.floor(this.t * 12) % 4), h = Math.round(CURL.h * k); if (X < -200 || X > view.w + 200 || h < 4) return; g.save(); g.translate(X, 0); if (this.dir > 0) g.scale(-1, 1); g.drawImage(im, 0, 0, CURL.w, h, -44, Y - h, CURL.w, h); g.restore();
  }
}

/** 뱃전 아래 한 획. 노를 물속에 숨기면 가느다란 물결이 배 밑으로 다가오고, 그 배의 뱃전을 따라 물이 통째로 베여 솟는다 */
export class Stroke {
  alive = true; t = 0; st = 'run'; did = false; h = 118;
  constructor(boss, stage, x, quick) { this.b = boss; this.px = x; [this.v, this.wait] = quick ? D.underNext : D.under; this.y0 = stage.water.y; this.d = null; }
  get x() { return this.d ? this.d.x0 - 6 : this.px; } get w() { return this.d ? this.d.w + 12 : 1; } get y() { return this.y0 - this.h - 14; } get cx() { return this.px; } get cy() { return this.y0 - 40; }
  update(dt, stage) {
    const p = stage.player, W = stage.water; this.t += dt;
    if (this.st === 'run') {
      const d = p.deck || this.near(stage, p.cx), dx = d.x - this.px, s = this.v * dt; if (abs(dx) <= s || this.t > 1.7) { this.px = d.x; this.d = d; this.st = 'set'; this.wait -= Math.min(.36, this.t); this.t = 0; d.dip = 3; sfx('sonar', .5, .7); } else { this.px += sign(dx) * s; W.hit(this.px, 26, 9); if (Math.random() < dt * 50) W.foam(this.px, 1); } return;
    }
    if (this.st === 'set') { this.px = this.d.x; const k = this.t / this.wait; this.d.heel = Math.sin(this.t * 42) * .016 * k; if (Math.random() < dt * 60 * k) { const x = this.d.x + R(-.5, .5) * this.d.w; W.foam(x, 1); W.spray(x, W.at(x) - 1, 1, 50, 12); } if (this.t < this.wait) return; this.st = 'burst'; this.t = 0; this.d.heel = 0; this.d.dip = 0; this.d.slam(this.d.x, -1.6); for (let i = -3; i < 4; i++) W.hit(this.d.x + i * this.d.w / 6, -150, 12); W.spray(this.d.x0, this.y0 - 20, 14, 240, 60); W.spray(this.d.x1, this.y0 - 20, 14, 240, 60); sfx('plunge'); sfx('swing', 1, .6); stage.shake(6); this.b.cut?.(stage); return; }
    if (this.t < .2 && !this.did && !p.dead && stage.overlap(this, p) && p.damage(D.stroke, sign(p.cx - this.d.x) || 1, stage)) { this.did = true; p.vy = -250; } if (this.t > .52) this.alive = false;
  }
  near(stage, x) { return stage.decks.reduce((a, b) => abs(b.x - x) < abs(a.x - x) ? b : a); }
  parry() { return false; }
  draw(ctx, cam) {
    const g = ctx.g, Y = Math.round((this.y0 - cam.y) * U); if (this.st !== 'burst') { const X = Math.round((this.px - cam.x) * U); g.fillStyle = FOAM[0]; if (this.st === 'run') for (let i = -1; i < 2; i += 2) for (let j = 0; j < 22; j++) if (j % 5 < 4) g.fillRect(X + i * j * 2, Y - 2 + (j >> 3), 2, 1); if (this.st === 'set') { const w = this.d.w * U / 2 * Math.min(1, this.t * 5); g.globalAlpha = .55 + .45 * Math.sin(this.t * 40); g.fillRect(X - w, Y - 2, w * 2, 2); g.globalAlpha = 1; } return; }
    const w = this.d.w * U, X = Math.round((this.d.x - cam.x) * U); g.save(); g.beginPath(); g.rect(0, 0, view.w, Y); g.clip(); for (let i = 0; i < 7; i++) { const u = [-1, 1, -.34, .4, -.7, .72, .02][i], q = this.t - Math.abs(u) * .035, h = [112, 124, 186, 176, 150, 158, 218][i] * (q < 0 ? 0 : q < .09 ? 1 - (1 - q / .09) ** 2 : 1 - Math.max(0, (q - .15) / .33) ** 1.7); if (h < 6) continue; const im = plume((i * 3 + 1) % 4); g.globalAlpha = q > .28 ? Math.max(.2, 1 - (q - .28) * 3) : 1; g.drawImage(im, 0, 0, PLUME.w, h, Math.round(X + u * w * .43 - PLUME.w / 2), Math.round(Y - h), PLUME.w, Math.round(h)); } g.restore(); g.globalAlpha = 1;
  }
}

export class Charon {
  name = '밤나루의 뱃사공, 카론';
  skin = { key: 'C', cool: ['#33256e', '#7a5fd0', '#d2c4ff'], hot: ['#6a1a48', '#d4454f', '#ffcfa0'], low: ['#c5341f', '#ff8a4a', '#fff0b0'], text: '#cdbcff', textHot: '#ffb08a', tide: true, frame: [['#b9a27a', '#6b4a3a', '#2e2131'], ['#e0a868', '#7a2f4a', '#2c0f28']] };
  hp = D.hp; hpLag = D.hp; max = D.hp; phase = 1; look = 1; alive = true; hot = false; broke = 0; deadT = 0; flash = 0; st = 'idle'; stT = 0; t = 0; face = -1; cd = 1.1; m = 0; bit = 0; hurtSum = 0; hidden = false; box = null; act = null; sink = 0;
  q = null; i = 0; bt = 0; did = new Set(); arcs = []; cords = []; slip = 0; open = 0; flood = null; done1 = 0; re = 0; just = '';          // act: 대본이 정한 [동작, 장], cords: 튀어 오르는 중인 홋줄, open: 틈의 크기(배수), flood: 최강기
  /** a: { x0, x1, y, C }, decks: [점검정, 부잔교, 카론의 배] */
  constructor(a, decks, base) { this.a = a; this.d = decks; this.base = base; this.deck = decks[2]; this.off = HOME; this.px = this.deck.x + HOME; this.fy = a.y; }
  get two() { return this.phase === 2; } get big() { return this.look === 2; } get w() { return D.w; } get h() { return this.big ? D.h2 : D.h; } get x() { return this.px - this.w / 2; } get y() { return this.fy - this.h; } get cx() { return this.px; } get cy() { return this.fy - this.h * .55; } get foot() { return this.fy; } get sheet() { return this.big ? 'charon2' : 'charon'; }
  /** 카론과 주인공이 한 화면에 들어오도록. 배가 멀리 물러난 동안에는 주인공을 따라간다 */
  camX(p) { const far = this.st === 'berth' && !this.close; return p.cx + clamp((this.px + this.face * 24 - p.cx) * .5, far ? -60 : -178, far ? 60 : 178); }
  get top() { const q = this.at('eye'); return q[1] - (this.big ? 12 : 15); }
  set(s) { this.st = s; this.stT = 0; if (s === 'idle') { this.q = this.box = null; this.open = 0; } }
  canHook() { return this.alive && this.bit <= 0 && !['shift', 'cut'].includes(this.st); }
  hookAt() { return { x: this.px, y: this.fy - (this.big ? 74 : 66) }; }
  onHook() { this.bit = D.bite; return 'zip'; }
  ride() { if (this.deck) { this.off = clamp(this.off, -this.deck.w / 2 + 16, this.deck.w / 2 - 16); this.px = this.deck.x + this.off; this.fy = this.deck.top(this.px); } }
  /** 배들을 제자리로 */
  home(v = 60) { this.d.forEach((d, i) => { d.heel = d.dip = 0; d.pull = 0; d.go(this.base[i], v); }); }

  hurt(n, kx, ky, { heavy = false, stage }) {
    if (!this.alive || ['shift', 'cut'].includes(this.st)) return ''; const p = stage.player, back = this.slip && (p.cx - this.px) * this.face < -4, k = this.open || (back ? D.back : 1); n = Math.max(1, Math.round(n * k)); this.flash = .08; sfx('hit'); stage.fx.pop(this.px, this.fy - (this.big ? 122 : 106), n, k > 1 ? '#ffd66b' : heavy ? '#7fe8d6' : '#eafff6');
    const half = this.max / 2; if (this.phase === 1) { this.hp = Math.max(half, this.hp - n); if (this.hp <= half) { this.calm(stage); this.set('shift'); stage.freeze(.14); stage.shake(5); stage.run(stage.def.shift(stage)); return 'hit'; } }
    else { this.hp = Math.max(this.spent ? 0 : Math.round(this.max * D.floor), this.hp - n); if (!this.hp) { this.fall(stage); return 'hit'; } } this.hurtSum += n; return 'hit';
  }
  fall(stage) { this.alive = false; this.calm(stage); this.set('cut'); stage.freeze(.3); stage.shake(8); stage.onBossDown(); }
  calm(stage) { stage.shots = []; this.cords = []; this.arcs = []; this.flood?.stop(stage); this.flood = null; this.slip = 0; this.open = 0; this.home(70); }

  update(dt, stage) {
    const p = stage.player; this.stage = stage; this.t += dt; this.stT += dt; this.flash = Math.max(0, this.flash - dt); if (this.glint) this.glint.t += dt; this.bit = Math.max(0, this.bit - dt); this.hpLag += (this.hp - this.hpLag) * Math.min(1, dt * 3); if (this.two) { this.broke += dt; this.hot = this.broke > .9; } for (const a of this.arcs) a.t += dt / a.z; this.arcs = this.arcs.filter(a => a.t < .26); this.ride(); this.sink += ((this.flood && !['last', 'sweep'].includes(this.flood.step) ? 34 : 0) - this.sink) * Math.min(1, dt * 2.2);
    if (!this.alive) { this.deadT += dt; return; } if (this.st === 'shift' || this.act) return;
    if (p.dead || stage.cutscene) { if (this.st !== 'idle') { this.calm(stage); this.set('idle'); } this.cd = 1; return; }
    this.snapCords(dt, stage, p); this.box = null; if (this.flood) { this.flood.update(dt, stage); if (this.flood?.over) { this.flood = null; this.do_brace(stage); } else if (this.st === 'flood') return; } if (this.q) { this.beat(dt, stage, p); return; } this.rest(dt, stage, p);
  }
  rest(dt, stage, p) {
    const dx = p.cx - this.px, want = this.face < 0 ? HOME : -HOME; if (dx * this.face < -8) { this.turn(); return; } this.cd -= dt; if (this.hurtSum >= D.poise) { this.hurtSum = 0; this.cd = Math.min(this.cd, .08); } if (this.cd > 0) return; this.re = 0; if (this.two && !this.spent && this.hp <= this.max * D.last) { this.do_flood(stage); return; }
    this.two ? this.play2(stage, p, abs(dx)) : this.play1(stage, p, abs(dx));
  }
  turn(then = null) { const cd = this.cd; this.go('turn', [[['turn', 0], .08], [['turn', 1], .1, () => { this.face *= -1; sfx('cloth', .4); }]], () => { this.set('idle'); this.cd = cd; then?.(); }); }

  // ── 박자 ──
  go(name, beats, done = null) { this.set(name); this.did.clear(); this.hurtSum = 0; this.slip = 0; this.open = 0; this.q = beats; this.done = done; this.i = 0; this.bt = 0; this.from = this.off; this.fresh = 1; }
  beat(dt, stage, p) {
    const Q = this.q; let b = Q[this.i]; if (this.fresh) { this.fresh = 0; b[2]?.(stage, p); if (this.q !== Q) return; } this.bt += dt; b[3]?.(dt, this.bt, p, stage); if (this.q !== Q || this.bt < b[1]) return; this.bt -= b[1]; this.i++; b = Q[this.i]; if (b) { b[2]?.(stage, p); return; } const f = this.done; this.set('idle'); this.slip = 0; this.cd = this.two ? .5 : .75; f?.(stage, p);
  }
  reach(stage, p, x0, x1, y0, y1, dmg, key = 'a', dir = this.face) { const b = this.box = { x: this.face > 0 ? this.px + x0 : this.px - x1, y: this.fy - y1, w: x1 - x0, h: y1 - y0 }; if (this.did.has(key) || p.dead || !stage.overlap(b, p) || !p.damage(dmg, dir, stage)) return false; this.did.add(key); return true; }
  /** 준비하는 동안 등 뒤로 돌아가면 몸을 돌리고 마저 한다. 두 번까지만 따라 돌고, 그다음에는 그대로 휘두른다 */
  aim(again) { return (dt, t, p) => { if ((p.cx - this.px) * this.face < -12 && this.re < 2) { this.re++; this.turn(() => again()); } }; }
  /** 노가 지나간 자리에 남는 물의 호. a0 → a1: 각도(도, 0 = 앞, 90 = 위) */
  /** 노가 지나간 물빛 자국. a0 → a1 도(앞이 0, 위가 90). blade: 앞머리를 노 머리에 맞춘다(없으면 시간으로 돈다), sq: 납작한 정도, z: 느려진 배수 */
  arc(a0, a1, r0, r1, y = 62, o = {}) { this.arcs.push({ t: 0, u: 0, sq: 1, z: 1, st: this.st, a0, a1, r0, r1, y, x: this.px, f: this.face, fy: this.fy, ...o }); }
  /** 자국의 앞머리(u)를 지금 장면의 노 머리에 맞춘다. 몸이 미끄러져 나아가면 자국도 함께 간다 */
  trail(a) {
    if (a.blade && a.st === this.st && a.f === this.face && a.t < .2) { const q = this.at('blade'), d = Math.atan2(this.fy - a.y - q[1], (q[0] - this.px) * a.f) * 180 / Math.PI; a.x = this.px; a.fy = this.fy; a.u = Math.max(a.u, clamp((a.a0 - d) / (a.a0 - a.a1))); }
    return a;
  }
  /** 배 위에서 앞으로 미끄러져 나간다 */
  lunge(p, near, max) { const to = clamp(this.off + this.face * clamp(abs(p.cx - this.px) - near, 0, max), -this.deck.w / 2 + 16, this.deck.w / 2 - 16); return to; }
  slide(a, b, k) { this.off = a + (b - a) * (1 - (1 - clamp(k)) ** 2); }
  here(p) { return p.deck === this.deck || !p.deck && p.cx > this.deck.x0 - 6 && p.cx < this.deck.x1 + 6; }

  // ── 1페이즈 ──
  play1(stage, p, dist) {
    let a = SEQ1[this.m++ % SEQ1.length]; const here = this.here(p); if (a === 'sweep' && !here) a = 'line'; if (a === 'thrust' && dist > 178) a = 'line'; if (a === 'push' && this.face > 0) a = 'thrust'; if (a === 'line' && this.face > 0) a = 'sweep'; if (a === this.just) a = a === 'line' ? 'push' : a === 'sweep' ? 'thrust' : here ? 'sweep' : 'line'; if (a === 'push' && this.face > 0 || a === 'thrust' && dist < 44) a = 'sweep'; this.just = a; this['do_' + a](stage, p);
  }
  /** 크게 휘둘러 갑판을 내리찍는다 */
  do_sweep(s, p, quick = false) {
    const n = 'sweep', z = D.wind.sweep / .68, go = this.aim(() => this.do_sweep(0, 0, true)); let to = 0, from = 0; this.go(n, [[[n, 0], (quick ? .14 : .24) * z, () => sfx('cloth', .6), go], [[n, 1], (quick ? .3 : .44) * z, () => sfx('creak', .5), go], [[n, 2], .06 * z, (s, p) => { from = this.off; to = this.lunge(p, 52, 44); sfx('swing', 1, .56); this.arc(118, -34, 68, 116, 62, { blade: 1, z }); }, (dt, t, p, s) => { this.slide(from, to, t / z / .2); this.reach(s, p, -12, 84, 26, 118, D.sweep); }], [[n, 3], .1 * z, null, (dt, t, p, s) => { this.slide(from, to, (t / z + .06) / .2); this.reach(s, p, -4, 104, 0, 84, D.sweep); }],
      [[n, 4], .34, s => { this.pound(s, this.px + this.face * 74, 1.2); }], [[n, 5], .26, null, (dt, t) => this.slide(to, this.face < 0 ? HOME : -HOME, t / .26)]]);
  }
  /** 노가 갑판을 친다 */
  pound(s, x, p = 1) { const d = s.decks.find(d => x > d.x0 && x < d.x1); sfx('thump'); s.shake(3.4 * p); if (d) { d.slam(x, 1.3 * p); s.fx.dust(x, d.top(x)); s.fx.dust(x + this.face * 14, d.top(x)); } else s.water.splash(x, 1.2 * p); }
  /** 날을 세워 곧게 찌른다. 긴 노를 되거두는 동안 등 뒤가 빈다 */
  do_thrust(s, p, quick = false) {
    const n = 'thrust', z = this.two ? 1 : D.wind.thrust / .72, z2 = this.two ? 1 : D.wind.again / .42, go = this.aim(() => this.do_thrust(0, 0, true)), twice = this.two || this.hp < this.max * .74; let to = 0, from = 0;
    const stab = (key, pre, w = z) => [[[n, 1], .1 * w, null, go], [[n, 2], pre * w, () => sfx('creak', .5)], [[n, 3], .06 * z, (s, p) => { from = this.off; to = this.lunge(p, 70, this.deck.w); sfx('swing', 1, 1.2); sfx('scythe', .5, 1.3); }, (dt, t, p, s) => { this.slide(from, to, t / z / .16); this.reach(s, p, 14, 122, 24, 64, D.thrust, key); }], [[n, 4], .16 * z, s => { s.shake(2); const q = this.at('blade'); s.water.spray(q[0], q[1], 7, 110, 60); }, (dt, t, p, s) => { this.slide(from, to, (t / z + .06) / .16); if (t < .08 * z) this.reach(s, p, 14, 122, 24, 64, D.thrust, key); }]];
    this.go(n, [[[n, 0], (quick ? .22 : .42) * z, s => { sfx('latch', .8); const q = this.at('blade'); this.glint = { x: q[0], y: q[1], t: 0 }; }, go], ...stab('a', quick ? .12 : .2), ...twice ? [[[n, 5], .12 * z2], ...stab('b', .2, z2)] : [],
      [[n, 5], .34, () => { this.slip = 1; }], [[n, 6], .4, () => sfx('scrape', .3), (dt, t) => this.slide(to, to * .5 + (this.face < 0 ? HOME : -HOME) * .5, t / .4)], [[n, 7], .26, null, (dt, t) => this.slide(to * .5 + (this.face < 0 ? HOME : -HOME) * .5, this.face < 0 ? HOME : -HOME, t / .26)]]);
  }
  /** 노의 넓은 면으로 뱃전을 밀어 발판 사이를 벌린다 */
  do_push() {
    const n = 'push', [T, P, F] = this.d; this.go(n, [[[n, 0], .2], [[n, 1], .24, () => sfx('creak')], [[n, 2], .42, () => { F.heel = -.05; P.heel = .06; sfx('row', .7); }], [[n, 3], .07, s => { sfx('oar'); sfx('row'); s.shake(3); F.heel = P.heel = 0; for (const d of [F, P, T]) d.pull = 8; F.go(this.base[2] + 84, 300); P.go(this.base[1] - 86, 300); T.go(this.base[0] - 96, 300); s.water.splash((F.x0 + P.x1) / 2, 1.2); this.arc(8, -8, 60, 112, 30); }, (dt, t, p, s) => this.shove(s, p)],
      [[n, 4], D.lean, () => { this.open = 1.15; }, (dt, t, p, s) => { if (t < .1) this.shove(s, p); }], [[n, 5], .24, () => { this.open = 0; for (const d of [F, P, T]) d.pull = 1.4; this.home(48); }]]);
  }
  shove(s, p) { if (this.reach(s, p, 18, 116, 0, 58, D.push)) { p.vx = this.face * 430; p.vy = -230; } }
  /** 홋줄 넘기기: 가까운 기둥부터 줄이 차례로 튀어 오르고, 마지막에는 배들이 끌려온다 */
  do_line() {
    const n = 'lift', N = this.hp < this.max * .74 ? 3 : 2, beat = .98; let k = 0; this.go(n, [[[n, 0], .2], [[n, 1], .34, () => { sfx('taut', .7); this.lineOn = 1; }], [() => [n, k < .12 ? 2 : k < .2 ? 3 : k < beat - .26 ? 4 : 2], beat * N + .26, null, (dt, t, p, s) => { k = t % beat; if (t < beat * N && Math.floor(t / beat) !== this.lineN) { this.lineN = Math.floor(t / beat); sfx('twang', .7); sfx('row', .5); for (let j = 0; j < 5; j++) this.cords.push({ j, t: -j * .17, did: 0 }); } }],
      [[n, 4], 1, s => { const [T, P, F] = this.d; sfx('creak'); P.go(F.x0 - P.w / 2 - 16, 130); T.go(F.x0 - P.w - T.w / 2 - 34, 130); this.open = 1.15; }], [[n, 2], .2, () => { this.open = 0; this.home(40); }]], () => { this.lineN = -1; this.lineOn = 0; this.cd = .7; }); this.lineN = -1;
  }
  /** 홋줄이 묶인 자리들: 노 끝, 카론의 배, 부잔교의 두 기둥, 점검정 */
  posts() { const [T, P, F] = this.d, q = (d, o, h) => [d.x + o, d.top(d.x + o) - h], b = this.at('blade'); return [this.lineOn ? b : q(F, -40, 4), q(F, -66, 13), q(P, 46, 13), q(P, -46, 13), q(T, 50, 13), q(T, -52, 13)]; }
  snapCords(dt, s, p) {
    if (!this.cords.length) return; const P = this.posts(); for (const c of this.cords) { const t0 = c.t; c.t += dt; if (t0 < 0 && c.t >= 0) sfx('taut', .3); if (t0 < .3 && c.t >= .3) { sfx('snap', .4); s.shake(1.4); for (let i = 0; i < 5; i++) { const k = Math.random(), [a, b] = [P[c.j], P[c.j + 1]]; drip(s, a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, 1, 60); } } if (c.t < .3 || c.t > .48 || c.did || p.dead) continue; const a = P[c.j], b = P[c.j + 1], k = (p.cx - a[0]) / (b[0] - a[0]); if (k < 0 || k > 1) continue; const y = Math.max(a[1], b[1]) - 1; if (p.foot > y && p.y < y + 12 && p.damage(D.line, sign((p.deck || this.d[0]).x - p.cx) || -1, s)) c.did = 1; } this.cords = this.cords.filter(c => c.t < .8);
  }
  /** 홋줄. 늘어져 있다가 차례로 떨고, 발목 높이로 튀어 오른다 */
  drawLines(ctx, cam) {
    const P = this.posts(); for (let j = this.lineOn ? 0 : 1; j < 5; j++) { const c = this.cords.find(c => c.j === j && c.t > 0), [a, b] = [P[j], P[j + 1]], len = Math.hypot(b[0] - a[0], b[1] - a[1]), rest = Math.min(24, 10 + len * .06), hot = c && c.t > .3 && c.t < .48, k = !c ? 0 : c.t < .3 ? 0 : c.t < .34 ? (c.t - .3) / .04 : c.t < .5 ? 1 : Math.max(0, 1 - (c.t - .5) / .3), sag = rest * (1 - k * 1.06), Q = hang(a, b, sag); if (c) { const m = c.t < .3 ? .8 + c.t * 4 : (1 - Math.min(1, (c.t - .3) * 2)) * 2.6; Q.forEach((q, i) => { q[1] += Math.sin(i / 18 * Math.PI) * Math.sin(this.t * 90) * m; }); } cord(ctx, cam, Q, hot ? 6 : 5, hot && c.t < .36 ? 2 : j === 1 || j === 3 ? 1 : 0); if (j) hitch(ctx, cam, a[0], a[1] - 3, j === 1 || j === 4 ? 13 : 16); }
    hitch(ctx, cam, P[5][0], P[5][1] - 3, 13);
  }

  // ── 2페이즈 ──
  play2(stage, p, dist) {
    let a = SEQ2[this.m++ % SEQ2.length]; const here = this.here(p); if (here && a === 'berth') a = 'swing'; if (!here && a === 'swing') a = 'under'; if (a === 'thrust' && dist > 200) a = 'row'; if (a === this.just) a = here ? a === 'swing' ? 'thrust' : 'swing' : a === 'under' ? 'berth' : 'under'; if ((a === 'row' || a === 'berth') && this.face > 0) a = 'swing' === this.just ? 'under' : 'swing'; if (a === 'thrust' && dist < 44) a = 'swing'; this.just = a; this['do_' + a](stage, p);
  }
  /** 두 번 이어 휘두른다 */
  do_swing(s, p, quick = false) {
    const n = 'swing', go = this.aim(() => this.do_swing(0, 0, true)); let to = 0, from = 0;
    const cut = (key, pre) => [[[n, 0], pre, () => sfx('creak', .5), key === 'a' ? go : null], [[n, 1], .06, (s, p) => { if (key === 'b' && (p.cx - this.px) * this.face < -10) this.face *= -1; from = this.off; to = this.lunge(p, 54, 60); sfx('swing', 1, .55); this.arc(126, -28, 72, 122, 68, { blade: 1 }); }, (dt, t, p, s) => { this.slide(from, to, t / .2); this.reach(s, p, -14, 90, 26, 128, D.swing, key); }], [[n, 2], .1, null, (dt, t, p, s) => { this.slide(from, to, (t + .06) / .2); this.reach(s, p, -6, 110, 0, 90, D.swing, key); }], [[n, 3], .2, s => this.pound(s, this.px + this.face * 78, 1.4)]];
    this.go(n, [...cut('a', quick ? .3 : .52), [[n, 4], .1], ...cut('b', .34), [[n, 4], .36, null, (dt, t) => this.slide(to, this.face < 0 ? HOME : -HOME, t / .36)]]);
  }
  /** 뱃전 아래 한 획. 노를 물속에 숨긴다 */
  do_under(s) {
    const N = this.spent ? 3 : 2, stay = [() => ['dip', 2 + Math.floor(this.t * 3) % 2], 9, s => { this.hit = 0; const e = this.face < 0 ? this.deck.x0 : this.deck.x1; s.shots.push(new Stroke(this, s, this.px + this.face * 30, this.n > 0)); this.n++; sfx('drops', .8); }, (dt, t) => { if (this.hit) this.bt = 9; }], B = [[['burst', 0], .06, () => sfx('oar', .6)], [['burst', 1], .08], [['burst', 2], .3]]; this.n = 0; const Q = [[['dip', 0], .18, () => sfx('drops', .6)], [['dip', 1], .16, s => s.water.splash(this.px + this.face * 34, .4)]]; for (let i = 0; i < N; i++) Q.push(...i ? [[['dip', 1], .12]] : [], stay, ...B); this.go('under', [...Q, [['dip', 0], .24]]);
  }
  /** 물속의 노가 솟는 순간(Stroke 가 부른다) */
  cut() { this.hit = 1; }
  /** 역류 젓기. 물결이 두 번 일고, 세 발판이 한쪽으로 밀려가며 물마루가 갑판을 쓸고 간다 */
  do_row() {
    const [T, P, F] = this.d, S = 214, roll = v => () => ['row', Math.floor(this.bt * v) % 6], ripple = s => { sfx('oar'); s.shake(2); for (let i = 0; i < 4; i++) s.water.hit(F.x0 - 10 - i * 90, 120 - i * 14, 26); this.rip = { x: F.x0, t: 0 }; }; this.go('row', [[roll(9), .56, ripple], [roll(9), .56, ripple], [roll(15), 1.34, s => { sfx('surge'); sfx('row'); s.shake(4); for (const [i, d] of this.d.entries()) { d.pull = 6; d.heel = .05; d.go(this.base[i] - S, 340); } s.shots.push(new Crest(s, F.x1 + 130, -1, 560, T.x0 - S - 70)); }, (dt, t, p, s) => { if (t > .7) for (const d of this.d) d.heel = 0; }],
      [() => ['row', 5], 1.5, s => { this.open = D.weak; sfx('creak'); sfx('breathOut2', .4, .6); }], [['idle', 0], .1, () => { this.open = 0; for (const d of this.d) d.pull = 1.6; this.home(96); }]], () => { this.cd = .9; });
  }
  /** 마지막 접안. 노 젓는 소리가 세 번 들리고, 배가 부잔교로 미끄러져 들어온다 */
  do_berth() {
    const [T, P, F] = this.d, Y = P.w / 2 + F.w / 2 + 1, roll = () => ['row', Math.floor(this.t * 11) % 6], n = 'swing'; let from = 0; this.close = 0; const stroke = (i, wait) => [roll, wait, s => { sfx('oar', .55 + i * .22); s.water.hit(F.x0 - 14, 140, 24); this.rip = { x: F.x0, t: 0 }; }];
    this.go('berth', [[roll, 1.15, () => { F.pull = 3; F.go(this.base[2] + 236, 270); sfx('row', .6); }], stroke(0, .62), stroke(1, .62), [() => ['stride', Math.floor(this.bt * 9) % 4], 3, s => { sfx('oar', 1); sfx('surge', .8); this.close = 1; F.pull = 9; F.go(P.x + Y, 640); P.go(this.base[1], 40); from = this.off = 56; }, (dt, t, p, s) => { const k = clamp((F.x - P.x - Y) / 236); this.off = 3 + 53 * k; if (F.x - P.x - Y < 34) this.bt = 3; }],
      [[n, 0], .1, null, () => { this.off = 3; }], [[n, 1], .06, s => { sfx('bump'); s.shake(4); F.slam(F.x0, 1); P.slam(P.x1, 1); s.water.splash((F.x0 + P.x1) / 2, 1.2); sfx('swing', 1, .5); this.arc(168, -34, 120, 200, 34, { sq: .2 }); }, (dt, t, p, s) => this.reach(s, p, -14, 202, 0, 63, D.berth)], [[n, 2], .1, null, (dt, t, p, s) => this.reach(s, p, -14, 202, 0, 63, D.berth)],
      [['stuck', 0], .12, s => { this.open = D.weak; sfx('clang', .7, .6); sfx('thud'); s.freeze(.05); s.shake(6); const q = this.at('blade'); for (let i = 0; i < 14; i++) s.fx.p.push({ x: q[0], y: q[1], vx: R(-150, 60), vy: R(-170, 20), g: 640, l: .8, c: ['#a37e60', '#5e4343', '#d8b98a'][i % 3], z: 3, solid: 1 }); P.slam(P.x + 46, .8); }], [() => ['stuck', 1 + Math.floor(this.bt * 5) % 2], D.stuck, () => sfx('creak', .8), (dt, t, p, s) => { F.x += clamp(P.x + Y - F.x, -40 * dt, 40 * dt); if (Math.floor(t * 1.25) !== Math.floor((t - dt) * 1.25)) { sfx('creak', .5); P.slam(P.x + 46, .25); } }], [[n, 4], .3, s => { this.open = 0; sfx('snap', .7); this.home(80); }]], () => { this.cd = .7; });
  }

  // ── 최강기 〈지옥의 물길〉 ──
  do_flood(stage) {
    this.spent = 0; const n = 'heave'; this.home(80); this.go('heave', [[[n, 0], .3, () => sfx('creak')], [[n, 1], .3, s => { sfx('cloth', .7); s.shake(1); }], [[n, 2], .5, s => { sfx('still', .4); for (let i = 0; i < 12; i++) s.water.foam(this.px + R(-60, 60), 1); }], [() => [n, 2 + Math.floor(this.bt * 16) % 2], .55, () => sfx('giant', .5)], [['smash', 0], .06, () => { sfx('swing', 1, .4); this.arc(140, -40, 88, 140, 74, { blade: 1 }); }], [['smash', 1], .06], [['smash', 2], .3, s => { sfx('plunge'); sfx('thump'); sfx('roar', .35); s.shake(11); s.freeze(.08); const W = s.water; for (const d of this.d) { d.slam(d.x + (Math.random() < .5 ? -30 : 30), 3.4); d.vy -= 190; } W.splash(this.px + this.face * 92, 2.6); for (let i = -6; i < 7; i++) W.hit(this.px + i * 60, i % 2 ? 260 : -260, 30); }], [['smash', 3], .5, null, (dt, t, p, s) => { s.water.calm = Math.max(.12, 1 - t * 2); }]], s => { this.set('flood'); sfx('still'); this.flood = new Torrent(this, s); });
  }
  /** 용이 지나간 물살에 배가 돌아간다. 뒤집히지 않도록 노를 교각에 가로질러 짚고 버틴다. 가장 긴 틈 */
  do_brace(stage) {
    const F = this.d[2]; this.spent = 1; this.did.clear(); sfx('surge'); stage.shake(7); stage.water.calm = 1; F.pull = 3; F.go(this.base[2] + 14, 150); this.d[1].slam(this.d[1].x1, 1.4); F.slam(F.x0, 2.2); if (this.face > 0) this.face = -1;
    this.go('brace', [[() => ['brace', Math.floor(this.t * 9) % 4], D.brace, () => { this.open = D.weak; sfx('creak'); sfx('clang', .5, .5); }, (dt, t, p, s) => { const k = 1 - t / D.brace; F.heel = Math.sin(t * 2.6) * .15 * k; F.go(this.base[2] - 4 + 14 * Math.cos(t * 1.7) * k, 90); if (Math.random() < dt * 20 * k) s.water.foam(F.x + R(-90, 90), 2); if (Math.floor(t * 1.1) !== Math.floor((t - dt) * 1.1)) sfx('creak', .4); if (Math.random() < dt * 5) drip(s, this.px + R(-14, 14), this.fy - R(50, 100), 1, 16); }], [['idle', 0], .1, () => { this.open = 0; this.home(60); }]], () => { this.cd = .8; });
  }

  // ── 그리기 ──
  pose() {
    if (this.act) return this.act; if (this.st === 'flood') return ['dip', 2 + Math.floor(this.t * 2.4) % 2]; if (this.q && this.st !== 'idle') { const b = this.q[Math.min(this.i, this.q.length - 1)][0]; return typeof b === 'function' ? b() : b; } return ['idle', Math.floor(this.t * 5) % 6];
  }
  at(k) { const [a, f] = this.pose(), q = anchor(this.sheet, a, f, k) || [20, -80]; return [this.px + q[0] * this.face, this.fy + q[1]]; }
  /** 배 뒤로 지나가는 용의 몸통 */
  drawBack(ctx, cam) { this.flood?.draw(ctx, cam, true); }
  draw(ctx, cam) {
    if (this.hidden) return; const [a, f] = this.pose(); drawChar(ctx, this.sheet, a, f, this.px - cam.x, this.fy - cam.y, this.face, { sheet: this.flash > 0 ? '_white' : '' }); for (const q of this.arcs) sheen(ctx, cam, this.trail(q)); const G = this.glint; if (G && G.t < .3) { const x = Math.round((G.x - cam.x) * U), y = Math.round((G.y - cam.y) * U), l = Math.round(16 * Math.sin(G.t / .3 * Math.PI)), g = ctx.g; g.fillStyle = '#fff8e0'; g.fillRect(x - l, y - 1, l * 2, 2); g.fillRect(x - 1, y - l, 2, l * 2); } this.flood?.draw(ctx, cam, false);
  }
  /** 어둠 위에 떠오르는 눈빛 */
  eyes(ctx, cam) { if (!this.big || this.hidden) return; const [x, y] = this.at('eye'); glow(ctx, x - cam.x, y - cam.y, 15, '#b8401c', .7); glow(ctx, x + this.face - cam.x, y - cam.y, 5, '#ffc070', .9); }
}
/** 노가 지나간 물의 호를 한 도트씩 찍는다 */
function sheen(ctx, cam, q) {
  const g = ctx.g, X = Math.round((q.x - cam.x) * U), Y = Math.round((q.fy - q.y - cam.y) * U), k = q.t / .26, r0 = q.r0 * U, r1 = q.r1 * U, a0 = q.a0 * Math.PI / 180, a1 = q.a1 * Math.PI / 180, head = q.blade ? q.u : clamp(q.t / .1), tail = clamp((q.t - .06) / .2), n = Math.ceil(abs(a1 - a0) * r1 / 2);
  for (let i = 0; i < n; i++) { const u = i / n; if (u > head || u < tail) continue; const a = a0 + (a1 - a0) * u, c = Math.cos(a) * q.f, s = -Math.sin(a) * q.sq, w = (r1 - r0) * Math.sin(Math.min(1, u * 1.25) * Math.PI * .5) * (1 - k * .5); for (let v = 0; v < w; v += 2) { const m = v / w, h = (i * 7 + v * 3) % 11; if (m > .5 && h < 11 * (m - .5) * 1.6) continue; g.fillStyle = m < .12 ? FOAM[0] : m < .4 ? FOAM[1] : m < .7 ? FOAM[2] : FOAM[3]; g.fillRect(Math.round(X + c * (r1 - v)), Math.round(Y + s * (r1 - v)), 2, 2); } }
}
