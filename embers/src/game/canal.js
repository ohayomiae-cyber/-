// 5스테이지의 배경: 철길 아래로 뚫린 지하 수로. 먼 어귀의 도시, 교각과 아치, 머리 위의 철길. 열차가 지나가면 침목 사이로 창문의 빛이 떨어진다.
import { img, wash } from '../core/assets.js';
import { view, U } from '../core/view.js';
import { TILE as T } from './tuning.js';
import { sfx } from '../core/audio.js';

// k, ky: 가로 · 세로 시차, up: 화면 바닥에서 그림 윗변까지(도트)
const LAYER = { arch: { im: 'c_arch', k: .34, ky: .5, up: 470 }, near: { im: 'c_near', k: .6, ky: .72, up: 470 }, dock: { im: 'c_dock', k: .3, ky: .4, up: 452 } };
const WIN = 46, CAR = 13;                                                     // 창문 사이의 간격(도트), 한 칸의 창문 수
export class Canal {
  run = 0; t = 0; train = null; every = 0; next = 0; dark = 0;                  // run: 배가 나아가 뒤로 흘러간 거리(도트), every: 열차가 지나가는 간격(초). 0 이면 부를 때만
  /** def.air: { layers: ['arch', 'near'], wash: [색, 짙기], sx: 먼 그림이 옆으로 밀린 정도, dx, every } */
  constructor(def, stage) { this.d = { layers: ['arch', 'near'], sx: 310, dx: 0, ...def.air }; this.stage = stage; this.floor = def.floor * T; this.every = this.d.every || 0; this.next = this.every * .55; }
  /** 머리 위로 열차가 지나간다. dir: 1 오른쪽으로, cars: 칸 수 */
  pass(dir = Math.random() < .5 ? 1 : -1, cars = 5, v = 920) { if (this.train) return; this.train = { x: dir > 0 ? -cars * CAR * WIN - 60 : view.w + 60, dir, cars, v, len: cars * CAR * WIN, k: 0 }; sfx('overhead'); }
  update(dt) { this.t += dt; if (this.every && !this.stage.cutscene && (this.next -= dt) <= 0) { this.next = this.every * (.8 + Math.random() * .4); this.pass(); } const r = this.train; if (r) { r.x += r.dir * r.v * dt; r.k += dt; if (Math.random() < dt * 20) this.stage.shake(.5); if (r.dir > 0 ? r.x > view.w + 80 : r.x + r.len < -80) this.train = null; } }
  pic(n) { const w = this.d.wash; return w ? wash(n, w[0], w[1]) : img[n]; }
  /** 지금 화면의 x(도트)에 창문 빛이 떨어지고 있는가 0..1 */
  lit(x) { const r = this.train; if (!r) return 0; const q = x - r.x; if (q < 0 || q > r.len) return 0; const i = Math.floor(q / WIN); return i % CAR === CAR - 1 ? 0 : q % WIN < 30 ? 1 : .15; }
  draw({ g }, cam) {
    const W = view.w, H = view.h, rise = (cam.y0 - cam.y) * U, X = cam.x * U + this.run, f = this.pic('c_far'); g.drawImage(f, -Math.round(Math.max(0, Math.min(f.width - W, this.d.sx + X * .02))), Math.round(H - f.height + Math.min(Math.max(0, f.height - H), rise * .12)));
    for (const n of this.d.layers) {
      const l = LAYER[n], im = this.pic(l.im), y = Math.round(H - l.up + rise * l.ky); let x = -Math.round(X * l.k + this.d.dx) % im.width; if (x > 0) x -= im.width; if (n === 'near') this.windows(g, y); for (; x < W; x += im.width) g.drawImage(im, x, y); if (y + im.height < H) { g.fillStyle = '#0a111f'; g.fillRect(0, y + im.height, W, H); }
    }
    this.stage.def.air0?.(g, cam, this.stage);                      // 배경 위에 덧그리는 것(철길에 난 구멍)
  }
  /** 침목 사이로 비치는 창문 */
  windows(g, y, clip) { const r = this.train; if (!r) return; if (clip) { g.save(); g.beginPath(); g.rect(clip[0], y - 60, clip[1] - clip[0], 140); g.clip(); this.windows(g, y); g.restore(); return; } g.fillStyle = '#05070f'; g.fillRect(Math.round(r.x) - 14, y - 44, Math.round(r.len) + 14, 70); for (let i = 0; i < r.cars * CAR; i++) { if (i % CAR === CAR - 1) continue; const x = Math.round(r.x + i * WIN); if (x > view.w || x < -40) continue; g.fillStyle = '#f2b24c'; g.fillRect(x, y - 30, 30, 54); g.fillStyle = '#ffdf90'; g.fillRect(x + 2, y - 28, 26, 40); } }
  /** 창문에서 떨어지는 빛줄기. 물과 배 위를 훑고 지나간다 */
  shafts(g, cam, y0, y1, a = .1) {
    const r = this.train; if (!r) return; const sl = -r.dir * .22; g.globalCompositeOperation = 'lighter'; g.fillStyle = '#ffcf7a'; for (let i = 0; i < r.cars * CAR; i++) { if (i % CAR === CAR - 1) continue; const x = r.x + i * WIN; if (x > view.w + 90 || x < -120) continue; g.globalAlpha = a; for (let y = y0; y < y1; y += 6) { const w = 26 + (y - y0) * .06; g.fillRect(Math.round(x + (y - y0) * sl), y, Math.round(w), Math.min(6, y1 - y)); } g.globalAlpha = a * 2.6; g.fillRect(Math.round(x + (y1 - y0) * sl) - 2, y1 - 2, Math.round(30 + (y1 - y0) * .06), 3); } g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
  }
  drawFront(ctx, cam) { const w = this.stage.water; this.shafts(ctx.g, cam, Math.max(0, Math.round(view.h - LAYER.near.up + (cam.y0 - cam.y) * U * LAYER.near.ky) + 66), Math.round(((w ? w.y : this.floor) - cam.y) * U) + 2, this.stage.gloom ? .115 : .09); }
}
