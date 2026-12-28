// 시차 배경. 도시(비 · 번개)와 지하철역 세 곳.
import { img } from '../core/assets.js';
import { view } from '../core/view.js';
import { sfx } from '../core/audio.js';

// k: 가로 시차, ky: 세로 시차, up: 화면 바닥에서 그림 윗변까지의 높이, fill: 그림 아래를 채울 색
const LAYERS = [
  { im: 'far', k: .1, ky: .05, up: 196, fill: '#1f454e' },
  { im: 'mid', k: .24, ky: .13, up: 196, fill: '#16303b' },
  { im: 'near', k: .46, ky: .3, up: 112, fill: '#0f1f2a' },
];

/** 지하 배경. hz: 그림 속 바닥선 */
const METRO = { platform: { im: 'm_plat', hz: 216, k: .5 }, tunnel: { im: 'm_tunnel', hz: 222, k: .4 }, hall: { im: 'm_hall', hz: 226, k: .45 } };
export class Metro {
  constructor(theme, floor) { this.d = METRO[theme]; this.floor = floor; } update() { }
  draw(ctx, cam) {
    const im = img[this.d.im], rise = cam.y0 - cam.y, y = Math.round(this.floor - cam.y0 - this.d.hz - 2 + rise * (this.d.k + .2)); let x = -Math.round(cam.x * this.d.k) % im.width; if (x > 0) x -= im.width;
    ctx.fillStyle = '#0a1013'; ctx.fillRect(0, 0, view.w, view.h); for (; x < view.w; x += im.width) ctx.drawImage(im, x, y);
  }
  drawFront() { }
}

export class Backdrop {
  constructor() { this.t = 0; this.next = 4; this.fl = 0; this.rain = Array.from({ length: 130 }, (_, i) => ({ x: Math.random() * 700, y: Math.random() * 400, z: i % 3 })); }
  strike(power = 1) { this.fl = power; this.thunder = .35 + Math.random() * .5; }
  update(dt) {
    this.t += dt; this.next -= dt; this.fl = Math.max(0, this.fl - dt * 2.2);
    if (this.next <= 0) { this.next = 7 + Math.random() * 9; this.strike(); }
    if (this.thunder > 0 && (this.thunder -= dt) <= 0) sfx('thunder');
    for (const r of this.rain) { const s = 330 + r.z * 110; r.y += s * dt; r.x -= s * .22 * dt; if (r.y > 400) { r.y -= 410; r.x = Math.random() * 760; } if (r.x < -20) r.x += 740; }
  }
  get lit() { return this.fl > .75 || this.fl > .28 && this.fl < .5; }

  /** cam.y0 = 카메라가 가장 아래일 때의 y. 그 상태를 기준으로 층을 맞춘다. */
  draw(ctx, cam) {
    const W = view.w, H = view.h, rise = cam.y0 - cam.y, lit = this.lit;
    ctx.drawImage(lit ? img.sky_lit : img.sky, -Math.round(Math.min(860 - W, 90 + cam.x * .018)), Math.round(H - 330 + Math.min(330 - H, rise * .02)));
    const cx = Math.round(W * .56 - 112 - cam.x * .034 + 40), cy = Math.round(H - 262 + rise * .035 + Math.max(0, 270 - H) * .6);
    ctx.drawImage(img.colossus, cx, cy);
    if (lit) { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = .35; ctx.drawImage(img.colossus, cx, cy); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; }
    for (const [i, l] of LAYERS.entries()) {
      const im = img[l.im], y = Math.round(H - l.up + rise * l.ky); let x = -Math.round(cam.x * l.k + i * 90) % im.width; if (x > 0) x -= im.width;
      for (; x < W; x += im.width) ctx.drawImage(im, x, y); const b = y + im.height; if (b < H) { ctx.fillStyle = l.fill; ctx.fillRect(0, b, W, H - b); }
      if (i === 1) this.drops(ctx, 0, '#2f6265', 7);
    }
  }
  drops(ctx, z, c, len) { ctx.fillStyle = c; for (const r of this.rain) if (r.z === z) { const x = Math.round(r.x), y = Math.round(r.y); ctx.fillRect(x, y, 1, len >> 1); ctx.fillRect(x - 1, y + (len >> 1), 1, len >> 1); } }
  drawFront(ctx, cam) {
    this.drops(ctx, 1, '#4b877c', 9); this.drops(ctx, 2, '#7dae92', 12);
    const im = img.fore; let x = -Math.round(cam.x * 1.35 + 500) % im.width; if (x > 0) x -= im.width; const y = Math.round(Math.min(0, -14 + (cam.y0 - cam.y) * .12));
    for (; x < view.w; x += im.width) ctx.drawImage(im, x, y);
  }
}
