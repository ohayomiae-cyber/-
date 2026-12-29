// 분기기를 돌린 뒤의 사고: 위에서 본 분기기, 데메테르가 세운 짚 울타리, 한 칸씩 무너지는 온실, 쏟아지는 씨앗.
// 여기서는 무엇이 어떻게 부서지는지만 다룬다. 언제 부서지는지는 vault.js 의 대본이 정한다
import { T, clamp, ease, put } from './common.js';
import { FY, HOUSE, SIGN } from './yard.js';
import { chaff } from '../../game/harvest.js';
import { drawProp, glow, propSize } from '../../core/assets.js';
import { U } from '../../core/view.js';
import { sfx } from '../../core/audio.js';

const R = (a, b) => a + Math.random() * (b - a), PANE = 47 / U, GLASS = ['#c8f0dc', '#8fd0b4', '#f4fff8', '#5a9684'], SEED = ['#f5d48b', '#edbd70', '#dfa957', '#ce954c', '#fff0c0'];
export const PANES = 7;
const SHELF = [104 / U, 62 / U];                                                                  // 병을 둔 선반과 포대를 둔 선반의 높이
// 온실에 놓여 있던 것: [무엇, 왼쪽 끝, 선반]. 그림(vtHouse1)에 남아 있는 병 하나와 포대 하나는 뺀다
const STOCK = [...Array.from({ length: 13 }, (_, i) => ['jar', 20 + i * 22, 0]).filter(q => q[1] !== 240), ...Array.from({ length: 10 }, (_, i) => ['sack', 26 + i * 26, 1])].map(([k, x, j]) => ({ k, x: HOUSE + x / U, y: FY - SHELF[j] }));
const HEAPS = [['vtPile0', 52, .1], ['vtPile1', 96, 0], ['vtPile2', 122, .22]], POUR = [[128, 0, 0, 1.5], [139, 1, .15, 1.7], [158, 0, .3, 1.6], [177, 1, .1, 1.4], [197, 0, .45, 1.5]];          // 씨앗 더미 [그림, 자리, 늦게 쌓이는 정도], 쏟아지는 줄기 [자리, 선반, 시작, 길이]

export class Smash {
  n = 0; falls = []; heap = 0; pour = 0; crack = 0; wall = null; plate = null;
  constructor(s) { this.s = s; }
  /** 다 무너진 뒤. 다시 들어온 방은 처음부터 이 모습이다 */
  settle() { this.n = PANES; this.falls = []; this.heap = 1; this.pour = 0; this.wall = null; this.plate = { lie: 1 }; const s = this.s; s.prop('house').n = 'vtHouse1'; s.prop('house').hide = false; s.prop('shelf').n = 'vtShelf1'; s.prop('sign').hide = true; return this; }
  /** 왼쪽부터 유리 한 칸이 터지고, 그 칸에 있던 병과 포대가 떨어진다 */
  pane() {
    if (this.n >= PANES) return; const s = this.s, x0 = HOUSE + this.n * PANE, m = this.n++, house = s.prop('house'); house.hide = this.n < PANES; if (this.n === PANES) { house.n = 'vtHouse1'; s.prop('shelf').n = 'vtShelf1'; }
    sfx('glass', .9, .8 + Math.random() * .5); s.shake(7); for (let i = 0; i < 26; i++) s.fx.p.push({ x: x0 + R(0, PANE), y: FY - R(14, 138), vx: R(-60, 170 - m * 26), vy: R(-170, 40), g: 520, l: R(.8, 1.9), c: GLASS[i % 4], z: 1 + i % 3, solid: 1 });
    for (const q of STOCK) if (q.x >= x0 && q.x < x0 + PANE) this.falls.push({ ...q, wait: R(0, .34), vx: R(4, 54 - m * 8), vy: R(-60, 0), r: 0, w: R(6, 13) }); if (m === 3) { s.prop('sign').hide = true; this.plate = { x: HOUSE + SIGN[0], y: FY - SIGN[1], vy: -30, t: 0 }; }
  }
  drop(x, j, wait = 0) { this.falls.push({ k: 'jar', x, y: FY - SHELF[j], wait, vx: 34, vy: -30, r: 0, w: 7, last: 1 }); }
  update(dt) {
    const s = this.s; if (this.pour) { this.pour += dt; this.heap = Math.min(1, this.heap + dt / 1.9); }
    for (const q of this.falls) {
      if ((q.wait -= dt) > 0) continue; q.vy += 640 * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.r += q.w * dt; if (q.y < FY - 1) continue; q.dead = 1; const jar = q.k === 'jar', n = jar ? 7 : 14;
      if (jar) sfx('glass', q.last ? 1 : .4, 1.25 + Math.random() * .4); else sfx('thud', .5); sfx('grain', jar ? .35 : .6); for (let i = 0; i < n; i++) s.fx.p.push({ x: q.x + R(0, 12), y: FY - 4, vx: R(-80, 90), vy: R(-150, -30), g: 460, l: R(.4, 1.1), c: SEED[i % 5], z: 1 + i % 2, solid: 1 }); if (jar) for (let i = 0; i < 6; i++) s.fx.p.push({ x: q.x + R(0, 10), y: FY - 5, vx: R(-90, 90), vy: R(-170, -40), g: 560, l: R(.5, 1.2), c: GLASS[i % 4], z: 2, solid: 1 }); else s.fx.dust(q.x + 14, FY); if (!this.pour) this.heap = Math.min(.4, this.heap + .02);
    }
    this.falls = this.falls.filter(q => !q.dead); const p = this.plate; if (p && !p.lie) { p.t += dt; p.vy += 520 * dt; p.y += p.vy * dt; p.x += 26 * dt; if (p.y > FY - 6) { p.lie = 1; sfx('clang', .5, 1.3); s.shake(3); s.fx.dust(p.x + 24, FY); } }
  }
  /** 울타리가 한 뼘씩 자란다 */
  grow(k) { const w = this.wall; w.k = k; sfx('straw', .9, .8 + k * .12); chaff(this.s, w.x, FY - 14 - k * 22, 12, 0, 90); }
  /** 부서지는 온실: 무너진 칸은 무너진 그림, 아직 멀쩡한 칸은 멀쩡한 그림 */
  house(ctx, cam) {
    if (this.n && this.n < PANES) { const x = HOUSE + this.n * PANE - cam.x; for (const [n, a, b] of [['vtHouse1', HOUSE - cam.x - 40, x], ['vtHouse0', x, x + 400]]) { ctx.save(); ctx.beginPath(); ctx.rect(a, 0, b - a, 900); ctx.clip(); put(ctx, cam, n, HOUSE, FY + 1 / U); ctx.restore(); } const q = this.s.prop('sign'); if (!q.hide) drawProp(ctx, 'vtSign0', q.x - cam.x, q.y - cam.y); }
    if (this.crack && !this.n) put(ctx, cam, 'vtCrack' + (this.crack - 1), HOUSE, FY - 20);
  }
  piles(ctx, cam) {
    if (!this.heap) return; const y = FY + 1 - cam.y; ctx.save(); ctx.beginPath(); ctx.rect(0, 0, 900, y); ctx.clip(); const pile = i => { const [n, dx, late] = HEAPS[i], k = ease(clamp((this.heap - late) / (1 - late))), h = propSize(n)[1]; if (k > .02) drawProp(ctx, n, HOUSE + dx - cam.x, y - h * k); };
    pile(2); if (this.plate?.lie) drawProp(ctx, 'vtSign3', HOUSE + 134 - cam.x, y - propSize('vtSign3')[1] - 11 * ease(this.heap)); pile(1); pile(0); ctx.restore();
  }
  /** 떨어지는 병과 포대, 이름판, 선반에서 쏟아지는 씨앗, 짚 울타리 */
  front(ctx, cam, t) {
    if (this.pour) for (const [dx, j, t0, dur] of POUR) {
      const a = this.pour - t0; if (a < 0 || a > dur + .5) continue; const y0 = FY - SHELF[j] + 3 + Math.max(0, a - dur) * 240, y1 = Math.min(FY - 10, FY - SHELF[j] + 3 + a * 260), w = Math.round(5 * clamp((dur + .5 - a) * 3)); for (let y = y0; y < y1; y += 1.4) { const k = Math.floor((y - a * 210) / 2.8), z = Math.sin(k * 12.9) * 43758.5, q = z - Math.floor(z); ctx.fillStyle = SEED[Math.floor(q * 5)]; ctx.dots(HOUSE + dx - cam.x + (q - .5) * 2, y - cam.y, 0, 0, Math.max(1, w - (k & 1)), 2); }
    }
    for (const q of this.falls) if (q.k === 'jar') { const n = 'vtJar' + Math.floor(q.r) % 4, [w, h] = propSize(n); drawProp(ctx, n, q.x + 5 - w / 2 - cam.x, q.y - 9 - h / 2 - cam.y); } else drawProp(ctx, 'frSack1', q.x - cam.x, q.y - propSize('frSack1')[1] - cam.y);
    const p = this.plate; if (p && !p.lie) { const n = 'vtSign' + (p.t < .1 ? 0 : p.t < .24 ? 1 : 2), [w, h] = propSize(n); drawProp(ctx, n, p.x + 24 - w / 2 - cam.x, p.y - h - cam.y); }
    if (this.wall) put(ctx, cam, 'vtWall' + this.wall.k, this.wall.x - 70 / U, FY + 7 / U);
  }
}

// ── 위에서 내려다본 분기기 ──
const FX = 150, WAY = (() => { const a = [], P = [[FX, 52], [FX, 108], [FX + 62, 128], [FX + 172, 176]]; for (let y = -190; y < 52; y += 2) a.push([FX, y]); for (let i = 0; i <= 120; i++) { const t = i / 120, q = 1 - t; a.push([0, 1].map(j => P[0][j] * q ** 3 + 3 * P[1][j] * t * q * q + 3 * P[2][j] * t * t * q + P[3][j] * t ** 3)); } const o = [[...a[0], 0]]; for (let i = 1; i < a.length; i++) o.push([...a[i], o[i - 1][2] + Math.hypot(a[i][0] - a[i - 1][0], a[i][1] - a[i - 1][1])]); return o; })();
const at = d => { let i = 1; while (i < WAY.length - 1 && WAY[i][2] < d) i++; const a = WAY[Math.max(0, i - 6)], b = WAY[Math.min(WAY.length - 1, i + 6)]; return [WAY[i][0], WAY[i][1], Math.atan2(b[0] - a[0], b[1] - a[1]) * 180 / Math.PI]; };
export const FORK = 2.15, SNAP = .5;                                                              // 보여 주는 시간, 날이 넘어가는 때
/** 날이 왼쪽에서 오른쪽으로 넘어가고, 열차가 새 길을 따라 온실 쪽으로 꺾인다 */
export function drawFork(g, q, W, H) {
  const t = q.t, a = Math.min(1, t * 7, Math.max(0, (FORK - t) * 7)), w = 300, h = 178, x = Math.round((W - w) / 2), y = Math.round((H - h) / 2) - 6; g.globalAlpha = a * .72; g.fillStyle = '#04070c'; g.fillRect(0, 0, W, H); g.globalAlpha = a; g.fillStyle = '#04070c'; g.fillRect(x - 5, y - 5, w + 10, h + 10); g.fillStyle = '#8a94a3'; g.fillRect(x - 4, y - 4, w + 8, h + 8); g.fillStyle = '#04070c'; g.fillRect(x - 2, y - 2, w + 4, h + 4);
  g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); const jolt = t > SNAP && t < SNAP + .12 ? 2 : 0; drawProp(g, 'vtFork' + (t < SNAP - .06 ? 0 : t < SNAP ? 1 : 2), x + jolt, y);
  const d = 60 + Math.max(0, t - .55) * 205; for (const [name, back] of [['vtCar', 184], ['vtCar', 94], ['vtRoof', 0]]) { const [px, py, deg] = at(d - back), n = name + Math.max(0, Math.min(4, Math.round(deg / 16))), s = 124 / 2; drawProp(g, n, Math.round(x + px - s), Math.round(y + py - s)); }
  g.globalCompositeOperation = 'lighter'; for (let i = 0; i < 5; i++) { const [px, py] = at(d + 54 + i * 17); glow(g, x + px, y + py, (15 + i * 5) * 1, '#ffd98a', a * (.55 - i * .09)); } if (t > SNAP && t < SNAP + .3) glow(g, x + FX, y + 78, 40, '#fff0b0', (SNAP + .3 - t) * 3); g.globalCompositeOperation = 'source-over'; g.restore(); g.globalAlpha = 1;
}
