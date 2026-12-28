// 시차 배경. 도시(비 · 번개)와 지하철역 세 곳.
import { img } from '../core/assets.js';
import { view, U } from '../core/view.js';
import { sfx } from '../core/audio.js';

// k: 가로 시차, ky: 세로 시차, up: 화면 바닥에서 그림 윗변까지의 높이(도트), fill: 그림 아래를 채울 색
const LAYERS = [
  { im: 'far', k: .1, ky: .05, up: 294, fill: '#1f454e' },
  { im: 'mid', k: .24, ky: .13, up: 294, fill: '#16303b' },
  { im: 'near', k: .46, ky: .3, up: 168, fill: '#0f1f2a' },
];

/** 지하 배경. hz: 그림 속 바닥선 */
const METRO = { platform: { im: 'm_plat', hz: 324, k: .5 }, tunnel: { im: 'm_tunnel', hz: 333, k: .4 }, hall: { im: 'm_hall', hz: 339, k: .45 }, lobby: { im: 'm_tunnel', hz: 333, k: .25 }, ward: { im: 'm_ward', hz: 440, k: .2 }, plant: { im: 'm_plant', hz: 430, k: .4 } };
export class Metro {
  constructor(theme, floor) { this.d = METRO[theme]; this.floor = floor; } update() { }
  draw({ g }, cam) {
    const im = img[this.d.im], cx = Math.round(cam.x * U), rise = (cam.y0 - cam.y) * U, y = Math.round((this.floor - cam.y0) * U - this.d.hz - 3 + rise * (this.d.k + .2)); let x = -Math.round(cx * this.d.k) % im.width; if (x > 0) x -= im.width;
    g.fillStyle = '#0a1013'; g.fillRect(0, 0, view.w, view.h); for (; x < view.w; x += im.width) g.drawImage(im, x, y);
  }
  drawFront() { }
}

export class Backdrop {
  constructor() { this.t = 0; this.next = 4; this.fl = 0; this.rain = Array.from({ length: 190 }, (_, i) => ({ x: Math.random() * 1000, y: Math.random() * 520, z: i % 3 })); }
  strike(power = 1) { this.fl = power; this.thunder = .35 + Math.random() * .5; }
  update(dt) {
    this.t += dt; this.next -= dt; this.fl = Math.max(0, this.fl - dt * 2.2);
    if (this.next <= 0) { this.next = 7 + Math.random() * 9; this.strike(); }
    if (this.thunder > 0 && (this.thunder -= dt) <= 0) sfx('thunder');
    for (const r of this.rain) { const s = 480 + r.z * 160; r.y += s * dt; r.x -= s * .22 * dt; if (r.y > 520) { r.y -= 530; r.x = Math.random() * 1080; } if (r.x < -20) r.x += 1060; }
  }
  get lit() { return this.fl > .75 || this.fl > .28 && this.fl < .5; }

  /** cam.y0 = 카메라가 가장 아래일 때의 y. 그 상태를 기준으로 층을 맞춘다. */
  draw({ g }, cam) {
    const W = view.w, H = view.h, rise = (cam.y0 - cam.y) * U, X = cam.x * U, lit = this.lit, sky = lit ? img.sky_lit : img.sky, sh = sky.height;
    g.drawImage(sky, -Math.round(Math.min(sky.width - W, 135 + X * .018)), Math.round(H - sh + Math.min(Math.max(0, sh - H), rise * .02)));
    const cx = Math.round(W * .56 - 168 - X * .034 + 60), cy = Math.round(H - 393 + rise * .035 + Math.max(0, 405 - H) * .6); g.drawImage(img.colossus, cx, cy);
    if (lit) { g.globalCompositeOperation = 'lighter'; g.globalAlpha = .35; g.drawImage(img.colossus, cx, cy); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; }
    for (const [i, l] of LAYERS.entries()) {
      const im = img[l.im], y = Math.round(H - l.up + rise * l.ky); let x = -Math.round(X * l.k + i * 135) % im.width; if (x > 0) x -= im.width;
      for (; x < W; x += im.width) g.drawImage(im, x, y); const b = y + im.height; if (b < H) { g.fillStyle = l.fill; g.fillRect(0, b, W, H - b); }
      if (i === 1) this.drops(g, 0, '#2f6265', 10);
    }
  }
  drops(g, z, c, len) { g.fillStyle = c; for (const r of this.rain) if (r.z === z) { const x = Math.round(r.x), y = Math.round(r.y), h = len >> 1; g.fillRect(x, y, 1, h); g.fillRect(x - 1, y + h, 1, h); } }
  drawFront({ g }, cam) {
    this.drops(g, 1, '#4b877c', 14); this.drops(g, 2, '#7dae92', 18);
    const im = img.fore; let x = -Math.round(cam.x * U * 1.35 + 750) % im.width; if (x > 0) x -= im.width; const y = Math.round(Math.min(0, -20 + (cam.y0 - cam.y) * U * .12)); for (; x < view.w; x += im.width) g.drawImage(im, x, y);
  }
}
