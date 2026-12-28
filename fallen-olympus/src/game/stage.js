// 한 구역의 모든 것: 지도 · 사물 · 적 · 카메라 · 전투 판정
import { TILE as T } from './tuning.js';
import { TileMap } from '../core/tilemap.js';
import { TileArt } from './tiles.js';
import { Backdrop } from './backdrop.js';
import { Effects } from './effects.js';
import { Player } from './player.js';
import { FOES } from './foes.js';
import { view } from '../core/view.js';
import { atlas, drawProp, drawFx, glow, text, textWidth } from '../core/assets.js';
import { input } from '../core/input.js';
import { sfx } from '../core/audio.js';

export class Stage {
  ichor = 0; kills = 0; time = 0; deaths = 0;
  foes = []; rings = []; fires = []; bolts = []; lights = [];
  hold = 0; quake = 0; hurtFx = 0; fade = 1; fadeTo = 0; cutscene = false; t = 0; done = false; dead = 0; arena = null; debug = false; shakeOn = true;

  /** keep: 부활할 때 이어받을 값 { cp, cleared, ichor, kills, time, deaths } */
  constructor(def, keep = {}) {
    this.def = def; this.map = new TileMap(def.rows); this.art = new TileArt(this.map); this.back = new Backdrop(); this.fx = new Effects(this);
    this.cleared = new Set(keep.cleared || []); this.cp = keep.cp ?? -1; for (const k of ['ichor', 'kills', 'time', 'deaths']) this[k] = keep[k] || 0;
    let start = { x: 40, y: 40 };
    def.rows.forEach((row, y) => [...row].forEach((c, x) => {
      const px = x * T + T / 2, py = (y + 1) * T;
      if (c === 'P') start = { x: px, y: py };
      else if (c === 'r') this.rings.push({ x: px, y: y * T + T / 2, hit: 0 });
      else if (c === 'f') this.fires.push({ x: px, y: py, lit: false, t: 0 });
      else if (FOES[c]) this.foes.push(new FOES[c](px, py));
    }));
    this.fires.sort((a, b) => a.x - b.x); for (let i = 0; i <= this.cp; i++) this.fires[i].lit = true;
    if (this.cp >= 0) start = { x: this.fires[this.cp].x + 14, y: this.fires[this.cp].y };
    this.player = new Player(start.x, start.y); this.player.ground = true;
    this.props = def.props.map(([n, x, y]) => { const p = atlas.props[n]; return { n, x: Math.round(x * T), y: y * T - p[3] + (n === 'gate' ? 1 : 1) }; });
    this.signs = def.signs.map(([n, x, y, c]) => ({ n, x: Math.round(x * T), y: Math.round(y * T), c, w: atlas.props[n][2], h: atlas.props[n][3], ph: Math.random() * 9 }));
    for (const p of this.props) { if (p.n === 'lamp') this.lights.push([p.x + 19, p.y + 14, 46, '#dca233', .9]); if (p.n === 'vending') this.lights.push([p.x + 10, p.y + 18, 30, '#a8701f', .8]); if (p.n === 'gate') this.lights.push([p.x + 88, p.y + 106, 70, '#a8701f', .9]); }
    this.cam = { x: 0, y: 0, y0: 0 }; this.cx = this.cy = 0; this.look = 0; this.snap();
  }
  get keep() { return { cp: this.cp, cleared: [...this.cleared], ichor: this.ichor, kills: this.kills, time: this.time, deaths: this.deaths }; }

  // ── 연출 ──
  freeze(s) { this.hold = Math.max(this.hold, s); }
  shake(n) { if (this.shakeOn) this.quake = Math.max(this.quake, n); }
  flashHurt() { this.hurtFx = .25; }
  onDeath() { this.deaths++; this.dead = 1.7; this.msg = null; }
  warp(x, y) { this.fade = 1; const p = this.player; p.place(x, y); p.hurtT = 0; p.lock = 0; p.inv = 1.2; this.snap(); }

  // ── 판정 ──
  overlap(a, b) { return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y; }
  onPlatform(p) { const j = Math.floor((p.foot + 2) / T); let any = false; for (let i = Math.floor(p.x / T); i <= Math.floor((p.x + p.w - .01) / T); i++) { if (this.map.solid(i, j)) return false; any ||= this.map.at(i, j) === '='; } return any; }
  touchSpike(p) { for (let j = Math.floor(p.y / T); j <= Math.floor((p.foot - .01) / T); j++) for (let i = Math.floor(p.x / T); i <= Math.floor((p.x + p.w - .01) / T); i++) if (this.map.at(i, j) === '^' && p.foot > j * T + 6) return true; return false; }
  strike(box, a, pl) {
    let hit = false;
    for (const f of this.foes) if (f.alive && !f.spawning && !a.hit.has(f) && this.overlap(box, f)) { a.hit.add(f); hit = true; f.hurt(a.d.dmg, pl.face * a.d.kb, a.d.heavy ? -150 : -50, { heavy: a.d.heavy, stage: this }); this.fx.spark((f.cx + pl.cx + pl.face * 14) / 2, f.cy); this.fx.sparks(f.cx, f.cy, '#ffe19a', 7); }
    for (const b of this.bolts) if (b.foe && this.overlap(box, { x: b.x - 6, y: b.y - 6, w: 12, h: 12 })) { b.foe = false; b.vx *= -1.7; b.vy *= -1.7; b.dmg = 22; b.l = 2; hit = true; this.fx.spark(b.x, b.y); sfx('clink'); }     // 투사체 되받아치기
    return hit;
  }

  update(dt) {
    this.t += dt; this.fade += (this.fadeTo - this.fade) * Math.min(1, dt * 7); this.quake = Math.max(0, this.quake - dt * 16); this.hurtFx = Math.max(0, this.hurtFx - dt); this.back.update(dt);
    if (this.hold > 0) { this.hold -= dt; return; }
    const p = this.player; if (!this.done && !this.cutscene) this.time += dt; if (this.dead > 0) this.dead -= dt;
    p.update(dt, this); p.chain.preview = p.chain.state === 'idle' && !p.dead && !this.cutscene ? p.chain.find(this) : null;
    for (const f of this.foes) if (f.alive && Math.abs(f.cx - p.cx) < 560) f.update(dt, this); this.foes = this.foes.filter(f => f.alive);
    for (const b of this.bolts) {
      b.x += b.vx * dt; b.y += b.vy * dt; b.l -= dt; b.t += dt; if (this.map.solidPx(b.x, b.y)) { b.l = 0; this.fx.sparks(b.x, b.y, '#f7d264', 8); }
      if (b.foe) { if (this.overlap({ x: b.x - 4, y: b.y - 4, w: 8, h: 8 }, p) && p.damage(b.dmg, Math.sign(b.vx), this)) b.l = 0; } else for (const f of this.foes) if (b.l > 0 && f.alive && this.overlap({ x: b.x - 7, y: b.y - 7, w: 14, h: 14 }, f)) { b.l = 0; f.hurt(b.dmg, Math.sign(b.vx) * 160, -90, { heavy: true, stage: this }); this.fx.spark(f.cx, f.cy); this.shake(2.5); }
    }
    this.bolts = this.bolts.filter(b => b.l > 0); this.fx.update(dt); for (const r of this.rings) r.hit = Math.max(0, r.hit - dt * 2);
    this.fires.forEach((f, i) => { f.t += dt; if (f.lit) { if (Math.random() < dt * 9) this.fx.ember(f.x, f.y - 26); } else if (Math.abs(p.cx - f.x) < 16 && Math.abs(p.foot - f.y) < 30) { f.lit = true; f.t = 0; this.cp = Math.max(this.cp, i); p.hp = 100; sfx('fire'); this.fx.sparks(f.x, f.y - 24, '#ffa14a', 26, 190); this.msg = { s: '불씨를 되살렸다', t: 2.2 }; } });
    if (this.msg && (this.msg.t -= dt) <= 0) this.msg = null;
    this.runArena(dt); if (!this.cutscene) this.camera(dt);
    const g = this.def.goal; if (g && !this.done && p.ground && Math.abs(p.cx - (g.x + g.w / 2) * T) < g.w * T / 2 && Math.abs(p.foot - g.y * T) < 20) { this.done = true; sfx('open'); }
  }

  runArena(dt) {
    const p = this.player, a = this.arena;
    if (!a) { for (const [i, d] of (this.def.arenas || []).entries()) if (!this.cleared.has(i) && p.cx > (d.x0 + 1.5) * T && p.cx < d.x1 * T && Math.abs(p.foot - d.floor * T) < 200) { this.arena = { i, d, wave: -1, wait: .7, up: 0 }; sfx('seal'); this.back.strike(); this.msg = { s: '봉쇄', t: 1.6 }; } return; }
    const L = a.d.x0 * T + 6, Rr = (a.d.x1 + 1) * T - 6; a.up = Math.min(1, a.up + dt * 4);
    for (const b of [p, ...a.live || []]) { if (b.x < L) { b.x = L; b.vx = Math.max(0, b.vx); } if (b.x + b.w > Rr) { b.x = Rr - b.w; b.vx = Math.min(0, b.vx); } }
    if (a.live?.some(f => f.alive)) return; if ((a.wait -= dt) > 0) return;
    if (++a.wave >= a.d.waves.length) { this.cleared.add(a.i); this.arena = null; sfx('open'); this.msg = { s: '돌파', t: 1.8 }; return; }
    a.live = a.d.waves[a.wave].map(([k, x, y]) => { const f = new FOES[k](x * T + 8, (y ?? a.d.floor) * T); f.spawning = .35; if (k === 'g') f.set('chase'); this.fx.pillar(x * T + 8, (y ?? a.d.floor) * T); return f; });
    this.foes.push(...a.live); a.wait = .8; this.shake(3); this.back.strike(); sfx('bolt');
  }

  // ── 카메라 ──
  aimCam() {
    const p = this.player; let x = p.cx - view.w / 2 + this.look, y = p.cy - view.h * .64, x0 = 0, x1 = this.map.pw; if (this.arena) { x0 = this.arena.d.x0 * T; x1 = (this.arena.d.x1 + 1) * T; if (x1 - x0 < view.w) { const m = (x0 + x1 - view.w) / 2; x0 = m; x1 = m + view.w; } }
    return [Math.max(x0, Math.min(x1 - view.w, x)), Math.max(0, Math.min(this.map.ph - view.h, y))];
  }
  snap() { this.look = this.player.face * 24; [this.cx, this.cy] = this.aimCam(); this.setCam(); }
  setCam() { const q = this.quake, s = q > .2 ? [Math.round((Math.random() - .5) * q * 2), Math.round((Math.random() - .5) * q * 2)] : [0, 0]; this.cam.x = Math.round(this.cx) + s[0]; this.cam.y0 = this.map.ph - view.h; this.cam.y = Math.round(this.cy) + s[1]; }
  camera(dt) {
    const p = this.player; this.look += (p.face * 24 + p.vx * .16 - this.look) * Math.min(1, dt * 2.6); const [x, y] = this.aimCam();
    this.cx += (x - this.cx) * Math.min(1, dt * 9); this.cy += (y - this.cy) * Math.min(1, dt * (p.ground || p.vy > 250 ? 7 : 4)); this.setCam();
  }

  // ── 그리기 ──
  draw(ctx) {
    if (this.hold > 0) this.setCam();
    const cam = this.cam, W = view.w, H = view.h, on = (x, w) => x + w > cam.x && x < cam.x + W; this.back.draw(ctx, cam);
    this.art.draw(ctx, cam, W, this.t);
    for (const s of this.signs) if (on(s.x, s.w)) { ctx.fillStyle = '#17222c'; ctx.fillRect(s.x + 5 - cam.x, s.y - 5 - cam.y, 2, 6); ctx.fillRect(s.x + s.w - 7 - cam.x, s.y - 5 - cam.y, 2, 6); drawProp(ctx, s.n, s.x - cam.x, s.y - cam.y); }
    for (const p of this.props) if (on(p.x, 180)) drawProp(ctx, p.n, p.x - cam.x, p.y - cam.y);
    for (const f of this.fires) if (on(f.x - 20, 40)) { drawProp(ctx, f.lit ? 'brazier1' : 'brazier0', f.x - 12 - cam.x, f.y - 25 - cam.y); if (f.lit) drawFx(ctx, 'flame', Math.floor(f.t * 11) % 6, f.x - cam.x, f.y - 30 - cam.y); }
    for (const r of this.rings) if (on(r.x - 20, 40)) { const y = Math.round(r.y + Math.sin(this.t * 2 + r.x) * 1.5 - cam.y), x = Math.round(r.x - cam.x); for (let i = 0; i < 40; i += 4) { ctx.fillStyle = i % 8 ? '#93603a' : '#593323'; ctx.globalAlpha = 1 - i / 40; ctx.fillRect(x - (i % 8 ? 1 : 0), y - 11 - i, i % 8 ? 2 : 1, 3); } ctx.globalAlpha = 1; drawProp(ctx, 'ring', x - 9, y - 9); }
    this.drawHints(ctx, cam);
    for (const f of this.foes) if (on(f.x - 40, 100) && !(f.spawning > 0)) f.draw(ctx, cam);
    this.player.chain.draw(ctx, cam); this.player.draw(ctx, cam);
    for (const b of this.bolts) drawFx(ctx, 'bolt', Math.floor(b.t * 20) % 3, b.x - cam.x, b.y - cam.y, 1, Math.atan2(b.vy, b.vx));
    this.fx.draw(ctx, cam); if (this.arena) this.drawSeal(ctx, cam);

    // 빛
    ctx.globalCompositeOperation = 'lighter';
    for (const [x, y, r, c, a] of this.lights) if (on(x - r, r * 2)) glow(ctx, x - cam.x, y - cam.y, r, c, a);
    for (const s of this.signs) if (on(s.x - 30, s.w + 60)) { const fl = Math.sin(this.t * 31 + s.ph) > .985 ? .3 : 1; glow(ctx, s.x + s.w / 2 - cam.x, s.y + s.h / 2 - cam.y, 44, s.c, .5 * fl); }
    for (const f of this.fires) if (f.lit && on(f.x - 60, 120)) glow(ctx, f.x - cam.x, f.y - 26 - cam.y, 46 + Math.round(Math.sin(f.t * 9) * 1.4) * 2, '#c5341f', 1);
    for (const r of this.rings) if (on(r.x - 40, 80)) glow(ctx, r.x - cam.x, r.y - cam.y, 22, '#f2622a', .45 + r.hit * .5 + Math.sin(this.t * 3 + r.x) * .1);
    for (const b of this.bolts) glow(ctx, b.x - cam.x, b.y - cam.y, 20, b.foe ? '#dca233' : '#f2622a', 1);
    const p = this.player; if (!p.dead) glow(ctx, p.cx - cam.x, p.cy - cam.y, 34, '#7c1a1e', .55);
    ctx.globalCompositeOperation = 'source-over';

    if (!this.cutscene) for (const f of this.foes) f.bar(ctx, cam); if (!p.dead && !this.cutscene) p.chain.drawAim(ctx, cam, this.t);
    this.back.drawFront(ctx, cam); this.fx.drawPops(ctx, cam); if (this.debug) this.drawDebug(ctx, cam);
    if (this.hurtFx > 0) { ctx.globalAlpha = this.hurtFx * 1.4; ctx.fillStyle = '#7c1a1e'; for (const [x, y, w, h] of [[0, 0, W, 10], [0, H - 10, W, 10], [0, 0, 10, H], [W - 10, 0, 10, H]]) ctx.fillRect(x, y, w, h); ctx.globalAlpha = 1; }
  }
  drawFade(ctx) { if (this.fade < .02) return; const n = 16, w = view.w, h = view.h; ctx.fillStyle = '#05090f'; const k = this.fade * 1.25; for (let y = 0; y < h; y += n) for (let x = 0; x < w; x += n) { const s = Math.round(n * Math.max(0, Math.min(1, k * 1.6 - (x / w) * .6))); if (s > 0) ctx.fillRect(x + (n - s >> 1), y + (n - s >> 1), s, s); } }

  drawSeal(ctx, cam) {
    const a = this.arena; for (const X of [a.d.x0 * T, (a.d.x1 + 1) * T - 6]) { const x = X - cam.x, h = Math.round(150 * a.up), y = a.d.floor * T - cam.y - h; for (let j = 0; j < h; j += 2) { const s = Math.round(Math.sin(j * .3 + this.t * 14) * 2); ctx.fillStyle = (j >> 1) % 7 ? '#dca233' : '#fff3b8'; ctx.globalAlpha = Math.min(1, j / 40); ctx.fillRect(x + s, y + j, 3, 2); ctx.fillStyle = '#6e4416'; ctx.fillRect(x + 5 - s, y + j, 1, 2); } ctx.globalAlpha = 1; }
  }
  drawHints(ctx, cam) {
    const dev = input.device === 'touch' ? 'touch' : input.device === 'pad' ? 'pad' : 'kb', p = this.player;
    for (const h of this.def.hints || []) {
      const x = h.x * T, y = h.y * T, al = Math.max(0, Math.min(1, 1.9 - Math.abs(p.cx - x) / 105)) * Math.min(1, Math.max(0, this.t - 2.8) * 2); if (al <= 0 || p.dead) continue;
      const kw = textWidth(h[dev], 'Galmuri11B') + 12, lw = textWidth(h.label, 'Galmuri11'), X = Math.max(6, Math.min(view.w - kw - lw - 14, Math.round(x - cam.x - (kw + 6 + lw) / 2))), Y = Math.round(y - cam.y); ctx.globalAlpha = al * .72; ctx.fillStyle = '#05090f'; ctx.fillRect(X - 5, Y - 5, kw + lw + 17, 28); ctx.globalAlpha = al;
      ctx.fillStyle = '#04070c'; ctx.fillRect(X - 1, Y - 1, kw + 2, 20); ctx.fillStyle = '#e4e7df'; ctx.fillRect(X, Y, kw, 15); ctx.fillStyle = '#8a94a3'; ctx.fillRect(X, Y + 15, kw, 3); ctx.globalAlpha = 1;
      text(ctx, h[dev], X + 6, Y, { font: 'Galmuri11B', color: '#17222c', outline: '', alpha: al }); text(ctx, h.label, X + kw + 7, Y + 1, { alpha: al });
    }
  }
  drawDebug(ctx, cam) {
    const r = (b, c) => { if (!b) return; ctx.strokeStyle = c; ctx.strokeRect(Math.round(b.x - cam.x) + .5, Math.round(b.y - cam.y) + .5, b.w - 1, b.h - 1); }; r(this.player, '#a3f3ea'); r(this.player.box, '#f2622a'); for (const f of this.foes) { r(f, '#ff8fb0'); r(f.box, '#f7d264'); }
    const p = this.player; text(ctx, `x ${(p.cx / T).toFixed(1)}  y ${(p.foot / T).toFixed(1)}  vx ${p.vx | 0}  vy ${p.vy | 0}  ${p.anim[0]}  ${p.chain.state}`, 6, view.h - 18, { font: 'Galmuri9' });
  }
}
