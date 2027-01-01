// 헤르메스의 지팡이에서 풀려난 쇠뱀 케우스: 조준 → 발사 → 매달리기 / 적을 걸고 → 당겨 들이받기 · 점용접 / 두 지점을 잇기 / 문 너머로 보내기
// 지형에 닿으면 손을 떼도 매달려 있고, 적에게 닿으면 물고 있는다. 그때 케우스 버튼은 돌진, 위나 아래는 점용접이다
import { added, fresh } from './boons.js';
import { drawReap, TIME } from './gather.js';
import { SNAKE, TILE } from './tuning.js';
import { input } from '../core/input.js';
import { sfx } from '../core/audio.js';
import { U } from '../core/view.js';

/** 물어도 튕겨 내는 보스 */
const shut = (f, stage) => f === stage.boss && !!f.guarded;
const angDiff = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));

export class Snake {
  state = 'idle';            // idle | fly | hold(지형에 매달림) | grip(적을 걸고 있음) | zip | back | door(문 너머로 뻗는 중) | brace(난간을 붙잡고 버팀)
  next = null;               // 날아가는 동안 미리 누른 다음 동작: 'zip' | 'weld'
  mute = 0;                  // 막 용접하고 케우스를 거둔 직후. 위아래와 케우스 버튼을 함께 눌러도 다시 던지지 않는다
  link = null;               // 물고 있는 단자. 꼬리가 거기 물린 채로도 머리는 자유롭게 쓴다
  tip = { x: 0, y: 0 }; target = null; len = 0; t = 0; boosted = false; preview = null;
  constructor(player) { this.p = player; }
  get origin() { return { x: this.p.cx, y: this.p.y + 12 }; }
  get busy() { return this.state === 'hold' || this.state === 'zip'; }

  /** 지금 쏘면 걸릴 곳: {x, y, foe?, ring?} | {blocked} | null. skip: 지금 매달려 있는 고리 */
  find(stage, skip = null) {
    const o = this.origin, map = stage.map;
    const points = [
      ...stage.hooks.filter(h => h !== skip && h.on()).map(h => ({ x: h.x, y: h.y, ring: h.kind === 'ring' ? h : null, thing: h })),
      ...[...stage.foes, stage.boss].filter(f => f?.alive && f.canHook(stage)).map(f => ({ ...f.hookAt(), foe: f })),
    ].filter(t => { const d = Math.hypot(t.x - o.x, t.y - o.y); return d < SNAKE.range && d > 14 && (t.thing?.kind !== 'ring' || t.y < o.y) && (t.thing?.thru || map.clear(o.x, o.y, t.x, t.y)); });
    const wall = a => { const h = map.ray(o.x, o.y, Math.cos(a), Math.sin(a), SNAKE.range); return h && { x: h.x, y: h.y, ny: h.ny }; };

    if (input.aimMode === 'mouse') {
      const m = { x: input.aim.x / U + stage.cam.x, y: input.aim.y / U + stage.cam.y }, a = Math.atan2(m.y - o.y, m.x - o.x);
      let best = null, bd = 1e9;
      for (const t of points) { const d = Math.hypot(t.x - m.x, t.y - m.y), q = angDiff(Math.atan2(t.y - o.y, t.x - o.x), a); if ((d < (t.thing?.near || 26) || q < .13) && d < bd) { bd = d; best = t; } }
      if (best) return best;
      for (const k of [0, .07, -.07, .14, -.14]) { const h = wall(a + k); if (h) return h; }
      return null;
    }
    const d = input.dir, f = this.p.face; let want;
    if (Math.abs(d.x) < .3 && Math.abs(d.y) < .3) want = Math.atan2(-.85, f * .6); else if (Math.abs(d.y) < .3) want = Math.atan2(-.55, Math.sign(d.x)); else want = Math.atan2(d.y, d.x);
    const ahead = Math.abs(d.y) < .3 && (Math.abs(d.x) >= .3 || this.p.ground) ? Math.atan2(.1, Math.sign(d.x) && Math.abs(d.x) >= .3 ? d.x : f) : want;          // 눈앞의 적은 머리 위 천장보다 먼저 물린다
    let best = null, bs = .95;
    const face = t => Math.atan2(Math.max(t.foe.y, Math.min(t.foe.y + t.foe.h, o.y)) - o.y || 0, t.x - o.x);          // 몸을 접은 바퀴처럼 낮은 적도 눈앞에 있으면 눈앞의 적이다. 바닥에 놓인 부품도 눈앞에 있으면 물어 온다
    for (const t of points) { const q = Math.atan2(t.y - o.y, t.x - o.x), part = t.thing?.kind === 'part', s = Math.min(angDiff(q, want), t.foe ? angDiff(t.foe === stage.boss ? q : face(t), ahead) : part ? angDiff(q, ahead) : 9) - (part ? .45 : t.thing ? .4 : shut(t.foe, stage) ? -.3 : .2) + Math.hypot(t.x - o.x, t.y - o.y) / SNAKE.range * .12; if (s < bs) { bs = s; best = t; } }
    for (let i = -8; i <= 8; i++) { const h = wall(want + i * .1); if (!h || (h.ny < 0 && d.y < .5)) continue; const s = Math.abs(i) * .1 + (h.ny > 0 ? 0 : .12); if (s < bs) { bs = s; best = h; } }
    return best;
  }

  fire(stage, t = this.find(stage)) {
    const o = this.origin; this.target = t; this.next = null; this.state = 'fly'; this.t = 0; this.tip = { ...o }; sfx('snake');
    if (!t) { const m = input.aimMode === 'mouse' ? { x: input.aim.x / U + stage.cam.x - o.x, y: input.aim.y / U + stage.cam.y - o.y } : { x: this.p.face * .6, y: -.85 }, d = Math.hypot(m.x, m.y) || 1; this.end = { x: o.x + m.x / d * SNAKE.range, y: o.y + m.y / d * SNAKE.range }; } else this.end = t;
    if (this.end.x !== o.x) this.p.face = Math.sign(this.end.x - o.x);
  }
  release() { if (this.state !== 'idle') { this.state = 'back'; this.t = 0; } this.target = this.next = null; }
  /** 적에게 닿았다. 보스가 막고 있거나 손잡이처럼 바로 뽑히는 것이 아니면 걸어 둔다 */
  bite(stage) {
    const f = this.target.foe; if (f.quick || shut(f, stage)) return this.yank(stage);
    this.state = 'grip'; this.t = this.cut = 0; stage.shake(1); const k = this.next; this.next = null; if (k === 'zip') this.yank(stage); else if (k) this.seal(stage);
  }
  /** 걸린 적 쪽으로 끌려가 들이받는다 */
  yank(stage) { if (this.target.foe.welded > 0 || this.target.foe.onHook(stage, this) === 'zip') { this.p.refresh(); this.state = 'zip'; this.t = 0; stage.shake(1.5); } else this.release(); }
  /** 물고 있는 동안(또는 날아가는 동안 미리) 위나 아래를 새로 눌렀다: 그 자리에 붙인다. 붙였으면 true */
  seal(stage) {
    const f = this.target?.foe; if (!f) return false; if (this.state === 'fly') { this.next = 'weld'; return false; } if (this.state !== 'grip') return false;
    if (f.weldable?.(stage)) { f.weld(stage); this.release(); this.mute = .25; return true; }
    const q = f.hookAt(); sfx('deny'); stage.fx.sparks(q.x, q.y, '#8a94a3', 5, 90); if (f !== stage.boss) stage.fx.pop(f.cx, f.y, f.welded > 0 ? '이미 붙었습니다' : f.sear > 0 ? '아직 뜨겁습니다' : !f.seams && !stage.sun ? fresh(stage.env).includes('sun') ? '금빛 현을 아직 박지 않았습니다' : '붙일 쇠가 없습니다' : '떠 있어서 붙일 데가 없습니다', '#b8c4cc'); return false;
  }

  update(dt, stage) {
    this.gold = stage.sun || !!stage.def.calm && added(stage.env, 'sun'); const p = this.p, o = this.origin; this.t += dt; this.mute = Math.max(0, this.mute - dt);
    if (this.state === 'fly') {
      const q = this.target?.foe; if (q) { if (!q.alive || q.hidden) return this.release(); this.end = q.hookAt(); }                  // 날아가는 사이 사라진 적
      const dx = this.end.x - this.tip.x, dy = this.end.y - this.tip.y, d = Math.hypot(dx, dy), s = SNAKE.speed * dt;
      if (d > s) { this.tip.x += dx / d * s; this.tip.y += dy / d * s; return; }
      this.tip = { x: this.end.x, y: this.end.y };
      if (!this.target) return this.release();
      sfx('clink'); stage.fx.sparks(this.tip.x, this.tip.y, '#dff', 6);
      if (this.target.foe) return this.bite(stage);
      if (this.target.thing && this.target.thing.kind !== 'ring') { const t = this.target.thing; if (t.on && !t.on()) { this.release(); return; } const k = t.onHook(stage, this);          // 날아가는 사이에 사라진 것은 물지 않는다
        if (k === 'door') { this.state = 'door'; this.door = t; this.t = 0; this.far = { x: t.other.x, y: t.other.y, d: 0 }; } else if (k === 'brace') { this.state = 'brace'; this.t = 0; p.vx = 0; stage.shake(1); } else this.release(); return; }
      p.refresh();
      this.state = 'hold'; this.boosted = false; this.len = Math.hypot(this.tip.x - o.x, this.tip.y - o.y);
      if (p.ground) { this.len -= 16; if (p.vy >= 0) p.vy = -120; }
      if (this.target.ring) this.target.ring.hit = 1;
    } else if (this.state === 'grip') {                  // 줄이 팽팽한 채 적을 따라다닌다. 멀어지거나 벽에 가리거나 오래 끌면 풀린다
      const f = this.target.foe, boss = f === stage.boss; if (!f.alive || f.hidden || !f.canHook(stage)) return this.release(); const q = f.hookAt(); this.tip = { x: q.x, y: q.y };
      this.cut = stage.map.clear(o.x, o.y, q.x, q.y) ? 0 : this.cut + dt; if (this.cut > .35 || this.t > (boss ? SNAKE.gripBoss : SNAKE.grip) || Math.hypot(q.x - o.x, q.y - o.y) > SNAKE.range * SNAKE.slack) { sfx('clink', .5); stage.fx.sparks(q.x, q.y, '#dff', 4, 80); this.release(); }
    } else if (this.state === 'door') {                  // 반대편 문에서 나온 머리가 계속 뻗는다
      this.tip = { x: this.door.x, y: this.door.y }; const f = this.far, dir = this.door.other.dir; f.d += SNAKE.speed * .5 * dt; f.x = this.door.other.x + dir * f.d;
      if (stage.boss?.snaked(f, dir, stage) || f.d > SNAKE.doorReach) { this.far = null; this.release(); }
    } else if (this.state === 'brace') {                 // 두 발을 딛고 줄을 당겨 버틴다. 발이 떨어지거나 버틸 일이 끝나면 놓는다
      const t = this.target.thing; this.tip = { x: t.x, y: t.y }; if (!t.on() || !p.ground && this.t > .06 || p.dashT > 0 || p.hurtT > 0 || Math.hypot(t.x - o.x, t.y - o.y) > SNAKE.range * 1.1) this.release();
    } else if (this.state === 'back') {
      const dx = o.x - this.tip.x, dy = o.y - this.tip.y, d = Math.hypot(dx, dy), s = SNAKE.speed * 1.3 * dt; if (d <= s || this.t > .4) this.state = 'idle'; else { this.tip.x += dx / d * s; this.tip.y += dy / d * s; }
    } else if (this.state === 'hold') {
      const r = this.target?.ring; if (r) { if (r.gone) return this.release(); this.tip = { x: r.x, y: r.y }; }                  // 배에 달린 고리는 배와 함께 움직인다
      if (!stage.map.clear(o.x, o.y, this.tip.x + Math.sign(o.x - this.tip.x), this.tip.y + Math.sign(o.y - this.tip.y))) { this.cut = (this.cut || 0) + dt; if (this.cut > .3) this.release(); } else this.cut = 0;
    }
  }

  /** 단자에 물린 꼬리: 너무 멀어지면 놓친다 */
  tether(stage) { if (this.link && Math.hypot(this.link.x - this.p.cx, this.link.y - this.p.cy) > SNAKE.linkRange) { this.link = null; sfx('deny'); } }

  /** 진자 구속. 플레이어가 중력까지 적용한 뒤에 부른다. */
  constrain(dt, stage) {
    const p = this.p, w = this.target?.ring?.wind; if (w && input.y <= 0) this.len = Math.max(SNAKE.minLen, this.len - w * dt); else if (input.y) this.len = Math.max(SNAKE.minLen, Math.min(SNAKE.range, this.len + input.y * SNAKE.reel * dt));
    const o = this.origin, dx = o.x - this.tip.x, dy = o.y - this.tip.y, d = Math.hypot(dx, dy) || 1; if (d <= this.len) return;
    const nx = dx / d, ny = dy / d, vn = p.vx * nx + p.vy * ny; if (vn > 0) { p.vx -= vn * nx; p.vy -= vn * ny; }
    const pull = Math.min(d - this.len, 420 * dt); stage.map.move(p, -nx * pull, -ny * pull, { drop: true });
    const s = Math.hypot(p.vx, p.vy); if (s > SNAKE.maxSpeed) { p.vx *= SNAKE.maxSpeed / s; p.vy *= SNAKE.maxSpeed / s; }
  }

  /** 마디가 엇갈려 반짝이는 강철 뱀 한 줄 */
  body(ctx, cam, a, b, wave, head = 0) {
    const g = ctx.g, ax = (a.x - cam.x) * U, ay = (a.y - cam.y) * U, dx = (b.x - a.x) * U, dy = (b.y - a.y) * U, d = Math.hypot(dx, dy) || 1, n = Math.max(1, Math.floor(d / 4)), pts = [];
    for (let i = 0; i <= n; i++) { const t = i / n, w = wave(t, d / U) * U; pts.push([Math.round(ax + dx * t - dy / d * w), Math.round(ay + dy * t + dx / d * w)]); }
    g.fillStyle = '#0a1014'; for (const [x, y] of pts) g.fillRect(x - 3, y - 3, 7, 7);
    pts.forEach(([x, y], i) => { const o = i % 2; g.fillStyle = o ? '#a3b8bd' : '#5f7480'; g.fillRect(x - 2, y - 2, 5, 5); g.fillStyle = o ? '#eef6ee' : '#7f959c'; g.fillRect(x - 2, y - 2, 4, 2); if (o) { g.fillStyle = '#34424c'; g.fillRect(x - 1, y + 2, 4, 1); } });
    if (!head) return; const x = Math.round(ax + dx), y = Math.round(ay + dy), s = Math.sign(dx) || 1, r = (X, Y, w, h, c) => { g.fillStyle = c; g.fillRect(s > 0 ? x + X : x - X - w + 1, y + Y, w, h); };        // 납작한 머리와 벌어진 턱
    r(-7, -5, 13, 11, '#0a1014'); r(6, -4, 4, 9, '#0a1014'); r(-6, -4, 12, 9, '#5f7480'); r(-6, -4, 12, 5, '#a3b8bd'); r(-5, -4, 10, 2, '#eef6ee'); r(6, -3, 3, 3, '#a3b8bd'); r(6, 2, 3, 2, '#5f7480'); r(3, 1, 7, 1, '#0a1014'); r(1, -2, 3, 2, this.gold ? '#d9992b' : '#2fc9b4'); r(3, -2, 1, 1, this.gold ? '#fffbe0' : '#eafff6'); if (this.gold) r(-6, 0, 7, 1, '#ffd66b');          // 태양 용접을 얻으면 눈과 턱에 금빛이 돈다
  }
  draw(ctx, cam, time) {
    const h = this.p.hand(); if (this.link) { const l = this.link; this.body(ctx, cam, l, h, (t, d) => -Math.sin(t * Math.PI) * Math.min(34, 260 / (d / 40 + 1)) * Math.sign(h.x - l.x || 1)); }
    if (this.p.reap) { drawReap(ctx, cam, this.p, this.p.reap.t / TIME); return; } if (this.state === 'idle') return;
    const amp = this.state === 'fly' ? 5 : this.state === 'back' ? 7 : this.state === 'hold' ? Math.max(0, this.len - Math.hypot(this.tip.x - h.x, this.tip.y - h.y)) * .3 : 2;
    this.body(ctx, cam, h, this.tip, t => Math.sin(t * Math.PI) * Math.sin(t * 12 - time * 40) * amp * .7, this.state !== 'door');
    if (this.state === 'door' && this.far) this.body(ctx, cam, this.door.other, this.far, t => Math.sin(t * 14 - time * 40) * 4 * t, 1);
  }

  drawAim(ctx, cam, time, boss) {
    const t = this.preview; if (this.state !== 'idle' || !t) return; const x = t.x - cam.x, y = t.y - cam.y, r = t.foe ? 20 : t.thing?.kind === 'door' ? 27 : 10 + Math.round(Math.sin(time * 7)); ctx.fillStyle = t.foe && t.foe === boss && boss.guarded ? '#76838a' : t.foe ? '#ff8a6a' : t.thing ? '#7fe8d6' : '#dfeae6';
    if (t.thing?.kind === 'door') { const q = t.thing.other, ox = q.x - cam.x, oy = q.y - cam.y; const end = Math.min(SNAKE.doorReach, boss ? Math.max(40, (boss.cx - q.x) * q.dir - 16) : 105); for (let d = 14 + time * 60 % 13; d < end; d += 13) { ctx.globalAlpha = d > end - 60 ? 1 : .45; ctx.dots(ox + q.dir * d, oy, -3, -1, 6, 3); } ctx.globalAlpha = 1; for (let i = 0; i < 5; i++) ctx.dots(ox + q.dir * end, oy, q.dir * (i - 6) * 2 - 1, -(5 - i) * 2, 2, (5 - i) * 4); }          // 반대편 문에서 나올 길
    for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { ctx.dots(x, y, a * r - (a > 0 ? 4 : 0), b * r - (b > 0 ? 1 : 0), 5, 2); ctx.dots(x, y, a * r - (a > 0 ? 1 : 0), b * r - (b > 0 ? 4 : 0), 2, 5); } if (!t.foe) ctx.dots(x, y, -1, -1, 2, 2);
  }
}
