// 물길의 용. 머리 · 갈기 · 다리는 그림(tools/art/dragon.py)이고, 긴 몸통은 헤엄치는 길을 따라 비늘을 한 칸씩 찍는다.
// 길은 세계 단위의 점들이고, 용은 그 위를 머리부터 미끄러져 간다. 몸통이 길을 그대로 따라오므로 어디로 솟아 어디로 꺾이는지 눈으로 읽힌다.
import { anchor, drawChar, glow, makeCanvas } from '../core/assets.js';
import { view, U } from '../core/view.js';

const abs = Math.abs, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), DEG = 180 / Math.PI;
const abgr = h => (255 << 24 | parseInt(h.slice(4, 6), 16) << 16 | parseInt(h.slice(2, 4), 16) << 8 | parseInt(h.slice(0, 2), 16)) >>> 0, ramp = a => a.map(abgr);
// 등은 짙은 자줏빛, 옆구리는 붉은빛, 배는 금빛. 머리 그림과 같은 색이다 [선, 그늘, 어두움, 가운데, 밝음, 빛]
const RED = ramp(['1d0a20', '43123a', '74194a', 'a8264f', 'd4454f', 'f08a62']), WINE = ramp(['1d0a20', '3d1140', '661a55', '93245f', 'bd3a68', 'e27a86']), PLUM = ramp(['1d0a20', '35103f', '571a5c', '7c2872', 'a24487', 'd084b4']), GOLD = ramp(['2c0f28', '6e2647', 'ab4b55', 'db8a68', 'f4c791', 'fdeac0']);
const INK = RED[0], NA = 128, PU = 15, BELLY = 86;          // NA: 등(-90도)에서 배(90도)까지 나눈 칸, PU: 비늘 하나의 길이(도트), BELLY: 여기부터 배
/** 몸의 굵기(반지름, 도트). u: 뒤통수에서 꼬리 쪽으로 잰 거리 */
const LEN = 660, girth = u => u < 0 ? 0 : u < 130 ? 31 + 11 * Math.sin(u / 130 * 1.5708) : u < 400 ? 42 : u < LEN ? 42 - 37 * ((u - 400) / (LEN - 400)) ** 1.25 : 0;
const PAT = new Int8Array(PU * NA), ROW = new Uint8Array(NA), LIT = new Float32Array(NA), DIM = new Float32Array(NA), ASIN = new Uint8Array(512);          // 비늘 무늬: 0 틈, 1 앞 비늘 밑의 그늘, 2 비늘, 3 비늘 끝의 빛
{
  const D = NA / 9; for (let a = 0; a < NA; a++) {
    const q = (a + .5) / D, row = Math.floor(q), d = (q - row) * 2 - 1, belly = a >= BELLY, ph = (a / NA - .5) * Math.PI; ROW[a] = belly ? 9 : row; LIT[a] = Math.sin(ph); DIM[a] = Math.cos(ph) * .55;
    for (let u = 0; u < PU; u++) { const s = belly ? (u + (a - BELLY) * .12 + 40) % PU : (u + (row & 1 ? PU / 2 : 0) + d * d * 6) % PU; PAT[a * PU + u] = a === BELLY || a === BELLY + 1 ? 0 : s < 1.25 ? 0 : s < 3.6 ? 1 : s < (belly ? 11 : 9.4) ? 2 : 3; }
  }
  for (let i = 0; i < 512; i++) ASIN[i] = clamp(Math.round((Math.asin(clamp(i / 255.5 - 1, -1, 1)) / Math.PI + .5) * (NA - 1)), 0, NA - 1);
}
const RAMPS = [PLUM, PLUM, PLUM, WINE, RED, RED, RED, RED, RED, GOLD];

/** 점들을 지나는 매끄러운 길. 1도트 간격으로 다시 나눈다 */
export function route(P, gap = 1) {
  const out = [], q = [P[0], ...P, P[P.length - 1]]; let last = null, carry = 0;
  for (let i = 0; i + 3 < q.length; i++) { const [a, b, c, d] = q.slice(i, i + 4), n = Math.ceil(Math.hypot(c[0] - b[0], c[1] - b[1]) * U * 2) + 2; for (let k = 0; k < n; k++) { const t = k / n, t2 = t * t, t3 = t2 * t, f = j => .5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t2 + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t3) * U, x = f(0), y = f(1); if (last) { const l = Math.hypot(x - last[0], y - last[1]); carry += l; while (carry >= gap) { carry -= gap; const m = l ? 1 - carry / l : 1; out.push(last[0] + (x - last[0]) * m, last[1] + (y - last[1]) * m); } } else out.push(x, y); last = [x, y]; } }
  return Float32Array.from(out);
}

let sheet = null;                                                                 // 몸통을 찍는 화면 크기의 판
function paper() { if (!sheet || sheet.w !== view.w || sheet.h !== view.h) { const [c, x] = makeCanvas(view.w, view.h), d = x.createImageData(view.w, view.h); sheet = { c, x, d, px: new Uint32Array(d.data.buffer), w: view.w, h: view.h }; } return sheet; }

export class Drake {
  s = 0; v = 0; face = 1; jaw = 0; eye = 1; t = 0; on = false; turn = 1e9;          // s: 머리가 길에서 나아간 도트, v: 1초에 나아가는 도트, turn: 길의 이 자리부터는 발판 뒤쪽을 지난다
  B = new Float32Array((LEN / 2 + 1) * 2); whisk = [[], []];
  /** P: 지나갈 점들, face: 1 이면 나아가는 쪽의 왼편이 등 */
  swim(P, { face = 1, s = LEN + 40, v = 0, turn = 1e9 } = {}) { this.path = route(P); this.n = this.path.length / 2; Object.assign(this, { face, s, v, on: true, jaw: 0, eye: 1, turn }); this.lay(); this.whisk = [[], []]; }
  /** 머리 앞의 길을 바꾼다. 이미 지나온 길은 그대로 남아 몸통이 따라간다 */
  extend(P, ahead = 24) { const k = Math.min(this.n - 1, Math.floor(this.s + ahead)), a = this.at(k - 40), b = this.at(k - 14), c = this.at(k), q = route([a, b, c].map(v => [v[0] / U, v[1] / U]).concat(P)), i0 = 40, keep = this.path.subarray(0, k * 2), rest = q.subarray(i0 * 2), out = new Float32Array(keep.length + rest.length); out.set(keep); out.set(rest, keep.length); this.path = out; this.n = out.length / 2; }
  /** 길에서 조건에 맞는 첫 자리(도트) */
  find(f, from = 0) { for (let i = Math.max(0, from | 0); i < this.n; i++) if (f(this.path[i * 2] / U, this.path[i * 2 + 1] / U, i)) return i; return this.n; }
  /** 길에서 가장 높이 오르는 자리 */
  apex(from = 0) { let b = from | 0, y = 1e9; for (let i = b; i < this.n; i++) if (this.path[i * 2 + 1] < y) { y = this.path[i * 2 + 1]; b = i; } return b; }
  /** 길 위의 자리(도트) */
  at(s) { const i = clamp(s, 0, this.n - 1.001), k = i | 0, f = i - k, p = this.path; return [p[k * 2] + (p[k * 2 + 2] - p[k * 2]) * f, p[k * 2 + 1] + (p[k * 2 + 3] - p[k * 2 + 1]) * f]; }
  dir(s) { const a = this.at(s - 12), b = this.at(s + 12), d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / d, (b[1] - a[1]) / d]; }
  /** 몸통이 지금 놓인 자리: 헤엄치며 옆으로 물결친다 */
  lay() { const B = this.B; for (let i = 0; i <= LEN / 2; i++) { const u = i * 2, s = this.s - u, [x, y] = this.at(s), [tx, ty] = this.dir(s), w = 8 * Math.min(1, u / 170) * Math.sin(u * .021 - this.t * 7.5); B[i * 2] = x + ty * w; B[i * 2 + 1] = y - tx * w; } }
  get gone() { return this.s - LEN > this.n - 4; }
  /** 머리가 향한 각도(도). 0 오른쪽, 90 위 */
  get deg() { const [x, y] = this.dir(this.s); return Math.atan2(-y, x) * DEG; }
  get x() { return this.at(this.s)[0] / U; } get y() { return this.at(this.s)[1] / U; }
  /** 머리 그림의 [장, 좌우, 반 바퀴] */
  pose() { let d = this.deg, f = this.face; if (f < 0) d = 180 - d; d = ((d + 180) % 360 + 360) % 360 - 180; let half = 0; if (d < -95.6 || d > 118) { half = 2; d = ((d + 360) % 360) - 180; } return [clamp(Math.round((d + 90) / 11.25), 0, 18), f, half]; }
  /** 머리에 딸린 자리(세계 단위) */
  part(k) { const [i, f, half] = this.pose(), q = anchor('dragon', 'j0', i, k) || [0, 0], m = half ? -1 : 1; return { x: this.x + q[0] * f * m, y: this.y + q[1] * m }; }
  update(dt) {
    if (!this.on) return; this.t += dt; this.s += this.v * dt; this.lay(); const l = this.part('lip'), [dx, dy] = this.dir(this.s);
    this.whisk.forEach((c, i) => {          // 주둥이에서 위아래로 벌어졌다가 뒤로 길게 흐른다
      const g = 7.6, side = (i ? 1 : -1) * this.face, nx = -dy * side, ny = dx * side, home = k => { const q = Math.sin(Math.min(1, k / 10) * 1.5708), w = (i ? 62 : 88) * q + Math.sin(this.t * 5 + i * 1.7 - k * .38) * k * .55; return [l.x + (-dx * k * g * .86 + nx * w) / 1.5, l.y + (-dy * k * g * .86 + ny * w) / 1.5]; };
      if (!c.length) for (let k = 0; k < 24; k++) c.push(home(k)); c[0] = [l.x, l.y]; const e = Math.min(1, dt * 7);
      for (let k = 1; k < c.length; k++) { const a = c[k - 1], b = c[k], h = home(k); b[0] += (h[0] - b[0]) * e; b[1] += (h[1] - b[1]) * e; const ex = b[0] - a[0], ey = b[1] - a[1], d = Math.hypot(ex, ey) || 1, m = g / 1.5; b[0] = a[0] + ex / d * m; b[1] = a[1] + ey / d * m; }
    });
  }
  /** 몸통이 수면을 가르는 자리들 [x, 위로 나오는 중인가] */
  breaks(y) { const B = this.B, Y = y * U, out = []; for (let i = 1; i <= LEN / 2; i++) { const a = B[i * 2 - 1] - Y, b = B[i * 2 + 1] - Y; if (a * b < 0 && this.s - i * 2 > 0 && this.s - i * 2 < this.n) out.push([B[i * 2] / U, a < 0]); } return out; }
  /** 네모 p 에 닿은 곳: 'head' | 'body' | '' */
  touch(p, water = 1e9) {
    const near = (x, y, r) => { const dx = x - clamp(x, p.x, p.x + p.w), dy = y - clamp(y, p.y, p.y + p.h); return dx * dx + dy * dy < r * r; }, [dx, dy] = this.dir(this.s); if (this.s > this.turn) { if (this.s - LEN > this.turn) return ''; } else for (const [k, r] of [[4, 23], [30, 19], [50, 14]]) { const x = this.x + dx * k, y = this.y + dy * k; if (y < water + 6 && near(x, y, r)) return 'head'; }
    const B = this.B; for (let i = 6; i <= LEN / 2; i += 7) { const s = this.s - i * 2; if (s > this.turn || s < 0) continue; const y = B[i * 2 + 1] / U; if (y < water + 6 && near(B[i * 2] / U, y, girth(i * 2) / U * .78)) return 'body'; } return '';
  }

  /** back: 발판 뒤로 지나가는 부분만, 아니면 발판 앞의 부분만 그린다 */
  draw(ctx, cam, back = false) {
    if (!this.on || back && this.s < this.turn) return; const g = ctx.g, ox = Math.round(cam.x * U), oy = Math.round(cam.y * U), W = view.w, H = view.h, B = this.B, P = paper(), px = P.px, F = this.face, T = LEN / 2, mine = u => this.s - u > this.turn === back && this.s - u > 0;
    const pt = i => [B[i * 2] - ox, B[i * 2 + 1] - oy], see = (x, y, r) => x > -r && x < W + r && y > -r && y < H + r, tan = i => { const a = Math.max(0, i - 3), b = Math.min(T, i + 3), x = B[a * 2] - B[b * 2], y = B[a * 2 + 1] - B[b * 2 + 1], d = Math.hypot(x, y) || 1; return [x / d, y / d]; };          // 나아가는 쪽
    const leg = (u, a, far) => { const i = u >> 1; if (!mine(u)) return; const [x, y] = pt(i), [tx, ty] = tan(i), r = girth(u), nx = -ty * F, ny = tx * F; if (!see(x, y, 160)) return; let d = Math.atan2(-ty, tx) * DEG; if (F < 0) d = 180 - d; drawChar(g, 'drakeclaw', a, Math.round(((d % 360) + 360) % 360 / 15) % 24, x + nx * r * (far ? .7 : .34) + tx * (far ? 26 : 0), y + ny * r * (far ? .7 : .34) + ty * (far ? 26 : 0), F, far ? { sheet: '_dim' } : {}); }, curl = this.grab ? 'b' : 'a';
    leg(150, curl, 1); leg(420, 'b', 1);
    // 몸통
    let any = false; px.fill(0); for (let i = T - 1; i >= 0; i--) {
      const u0 = i * 2; if (!mine(u0)) continue; const [x0, y0] = pt(i + 1), [x1, y1] = pt(i), r0 = girth(u0 + 2), r1 = girth(u0); if (!see(x1, y1, 48) || r1 < 1) continue; any = true; const [ax, ay] = tan(i + 1), [bx, by] = tan(i), n = Math.max(3, Math.ceil(2 / .8 * (1 + r1 * abs(ax * by - ay * bx) / 2 * .9)));
      for (let k = 0; k < n; k++) {
        const f = k / n, cx = x0 + (x1 - x0) * f, cy = y0 + (y1 - y0) * f; let tx = ax + (bx - ax) * f, ty = ay + (by - ay) * f; const l = Math.hypot(tx, ty) || 1; tx /= l; ty /= l; const nx = -ty * F, ny = tx * F, r = r0 + (r1 - r0) * f, U0 = u0 + 2 - 2 * f, side = nx * .42 - ny * .72;
        for (let v = -r - .5; v <= r + .5; v += .78) {
          const X = Math.round(cx + nx * v), Y = Math.round(cy + ny * v); if (X < 0 || Y < 0 || X >= W || Y >= H) continue; const ex = X - cx, ey = Y - cy, w = ex * nx + ey * ny; if (w > r + .6 || w < -r - .6) continue; if (w > r - .8 || w < -r + .8) { px[Y * W + X] = INK; continue; }
          const a = ASIN[(w / r + 1) * 255.5 | 0], u = U0 - (ex * tx + ey * ty), m = PAT[a * PU + ((u % PU + PU) % PU | 0)], lam = LIT[a] * side + DIM[a]; let L = lam < -.12 ? 1 : lam < .2 ? 2 : lam < .52 ? 3 : lam < .78 ? 4 : 5; L = m === 0 ? (L > 3 ? 2 : 1) : m === 1 ? L - 1 : m === 3 ? L + (lam > .1 ? 1 : 0) : L; px[Y * W + X] = RAMPS[ROW[a]][L < 1 ? 1 : L > 5 ? 5 : L];
        }
      }
    }
    if (any) { P.x.putImageData(P.d, 0, 0); g.drawImage(P.c, 0, 0); }
    // 등줄기의 갈기: 꼬리에서 머리 쪽으로 겹쳐 올린다
    const lock = (i, a, k, lean) => { const [x, y] = pt(i), [tx, ty] = tan(i), r = girth(i * 2), nx = ty * F, ny = -tx * F, w = lean + Math.sin(this.t * 5 - i * .16) * .13, dx = -tx * Math.cos(w) + nx * Math.sin(w), dy = -ty * Math.cos(w) + ny * Math.sin(w); if (see(x, y, 110)) drawChar(g, 'drakemane', a, Math.round(((Math.atan2(-dy, dx) * DEG % 360) + 360) % 360 / 15) % 24, x + nx * r * k, y + ny * r * k, 1); };
    if (mine(LEN - 8)) for (const [o, w] of [[0, -.9], [4, .9], [2, -.45], [6, .45], [3, 0]]) lock(T - 3 - o, 'a', 0, w); for (let i = T - 14; i > 12; i -= 8) if (mine(i * 2)) lock(i, i < 214 ? 'a' : 'b', .74, .5);
    leg(170, curl, 0); leg(440, 'b', 0);
    if (this.s > this.turn !== back) return; const [i, f, half] = this.pose(), hx = this.at(this.s), X = hx[0] - ox, Y = hx[1] - oy; this.threads(g, ox, oy, 0);
    drawChar(g, 'dragon', this.eye ? 'j' + clamp(Math.round(this.jaw * 2), 0, 2) : 'shut', this.eye ? i : 0, X, Y, f, { turn: half, pivot: 0 }); this.threads(g, ox, oy, 1);
  }
  /** 긴 수염 두 가닥 */
  threads(g, ox, oy, i) { const c = this.whisk[i]; if (!c.length) return; strand(g, c.map(([x, y]) => [x * U - ox, y * U - oy]), 5); }
  /** 눈빛. 물속에서도 비친다 */
  shine(ctx, cam, k = 1) { if (!this.on || !this.eye) return; const e = this.part('eye'); ctx.globalCompositeOperation = 'lighter'; glow(ctx, e.x - cam.x, e.y - cam.y, 26 + 30 * k, '#ffb04a', .5 + .5 * k); if (k > .6) glow(ctx, e.x - cam.x, e.y - cam.y, 14, '#fff2b0', 1); ctx.globalCompositeOperation = 'source-over'; }
}
/** 끝으로 갈수록 가늘어지는 자줏빛 가닥. pts: 화면의 도트, w: 뿌리의 굵기 */
export function strand(g, pts, w = 5, c = ['#170a26', '#4c1f6a', '#a96fd0']) {
  const q = []; for (let k = 0; k + 1 < pts.length; k++) { const [a, b] = pts[k], [x, y] = pts[k + 1], n = Math.max(1, Math.ceil(Math.max(abs(x - a), abs(y - b)))), z = Math.max(1, Math.round(w * (1 - k / pts.length))); for (let i = 0; i < n; i++) q.push([Math.round(a + (x - a) * i / n), Math.round(b + (y - b) * i / n), z]); }
  g.fillStyle = c[0]; for (const [x, y, z] of q) g.fillRect(x - (z >> 1) - 1, y - (z >> 1) - 1, z + 2, z + 2); g.fillStyle = c[1]; for (const [x, y, z] of q) g.fillRect(x - (z >> 1), y - (z >> 1), z, z); g.fillStyle = c[2]; for (const [x, y, z] of q) if (z > 1) g.fillRect(x - (z >> 1), y - (z >> 1), Math.max(1, z >> 1), 1);
}
