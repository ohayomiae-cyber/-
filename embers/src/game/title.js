// 시작 화면. 그림(assets/title.png)은 그대로 두고, 그 위에 등불과 신호등의 빛, 불씨만 움직인다.
import { view } from '../core/view.js';
import { img, atlas, glow, text } from '../core/assets.js';
import { input } from '../core/input.js';
import { sfx } from '../core/audio.js';
import { clock, wipe } from './hud.js';

export const VERSION = '0.245';

const LAMP = [499, 273], EYE = [529, 100], GREEN = [411, 174], RED = [496, 183];             // 그림 안의 자리

export class Title {
  t = 0; open = 0; fade = 1; fadeTo = 0; embers = []; keep = {};
  /** 그림의 왼쪽 위가 화면의 어디에 오는가. 세로로 든 태블릿에서는 인물 쪽을 보여 주고 로고를 위로 옮긴다 */
  get place() {
    const { w, h } = view, tall = w < 552 && h > 420, y = h > 360 ? h - 360 : Math.round((h - 360) * .55);
    if (tall) return { x: (w >> 1) - 440, y, logo: [w - 304 >> 1, 10], cx: (w >> 1) - 42, cy: y + 96, tall };
    return { x: Math.min((w >> 1) - (w >= 640 ? 320 : 314), w < 552 ? -36 : 999), y, cx: 0, cy: 0, tall };
  }
  update(dt) {
    this.t += dt; this.fade += (this.fadeTo - this.fade) * Math.min(1, dt * 5); if (this.open) this.open += dt; else if (this.t > .5 && input.any) this.start();
    for (const e of this.embers) { e.t += dt; e.x += (e.vx + Math.sin(this.t * 1.7 + e.s) * 7) * dt; e.y += e.vy * dt; } this.embers = this.embers.filter(e => e.t < e.life);
    if ((this.next = (this.next || 0) - dt) < 0) { this.next = .16; this.spark(Math.random() < .3); }
  }
  /** 불씨 하나: 로고의 달아오른 아래쪽이나 등불 위에서 */
  spark(lamp, k = 1) { const x = lamp ? LAMP[0] - 6 + Math.random() * 12 : 48 + Math.random() * 262; this.embers.push({ lamp, x, y: lamp ? 262 : 166 + Math.random() * 6, vx: 3 + Math.random() * 8, vy: -(14 + Math.random() * 20) * k, s: Math.random() * 9, t: 0, life: 1.4 + Math.random() * 1.8 }); }
  start() { this.open = .01; input.tap = null; input.pressed = {}; sfx('start'); for (let i = 0; i < 46; i++) this.spark(i % 5 === 0, 1 + Math.random() * 1.6); }

  /** best: 스테이지마다의 최고 기록, grade: 보통이 아닐 때 그 난이도의 이름 */
  draw(ctx, menu, best, grade = '') {
    const { w, h } = view, p = this.place, A = atlas.title, put = (n, x, y, a = 1) => { const [sx, sy, sw, sh] = A[n]; ctx.globalAlpha = a; ctx.drawImage(img.title, sx, sy, sw, sh, Math.round(x), Math.round(y), sw, sh); ctx.globalAlpha = 1; };
    ctx.fillStyle = '#04070b'; ctx.fillRect(0, 0, w, h); put('bg', p.x - A.pic[0], p.y - A.pic[1]);
    const lx = p.tall ? p.logo[0] : p.x + A.at[0], ly = p.tall ? p.logo[1] : p.y + A.at[1]; put(p.tall ? 'logo' : 'on', lx, ly);
    // 빛: 등불은 일렁이고, 신호등은 천천히 숨 쉬고, 눈은 아무 키나 누른 순간 한 번 밝아진다
    const hit = this.open ? Math.exp(-this.open * 2.2) : 0, n = Math.sin(this.t * 7.3) * .4 + Math.sin(this.t * 12.7 + 1) * .3 + Math.sin(this.t * 2.1) * .3, L = (q, r, c, a) => glow(ctx, p.x + q[0], p.y + q[1], r, c, a); ctx.globalCompositeOperation = 'lighter';
    L(LAMP, 58, '#ff8a30', .2 + n * .07 + hit * .5); L([LAMP[0], LAMP[1] + 56], 40, '#ff7a28', .1 + n * .05 + hit * .3); L(EYE, 13, '#2fe08a', .16 + Math.sin(this.t * 1.3) * .08 + hit * .8); L(GREEN, 15, '#4cff7a', .3 + Math.sin(this.t * 1.9) * .16); L(RED, 13, '#ff3c30', this.t % 2.4 < 1.3 ? .5 : .06); ctx.globalCompositeOperation = 'source-over';
    for (const e of this.embers) { const k = e.t / e.life, z = k < .4 ? 2 : 1, x = e.lamp || !p.tall ? p.x + e.x : lx - A.at[0] + e.x, y = e.lamp || !p.tall ? p.y + e.y : ly - A.at[1] + e.y; ctx.fillStyle = k < .25 ? '#ffd982' : k < .55 ? '#ff9a3c' : k < .8 ? '#d9541f' : '#7c2a1a'; ctx.fillRect(Math.round(x), Math.round(y), z, z); }
    text(ctx, 'v' + VERSION, w - 10, h - 18, { font: 'Galmuri9', color: '#6f8886', align: 'right' });
    const cx = p.tall ? p.cx : p.x + 174;
    if (!this.open) { if (this.t > .9) { const m = input.device === 'touch' || !input.used && matchMedia('(pointer: coarse)').matches ? 'tap' : 'any', q = this.t % 1.7; put(m, cx - (A[m][2] >> 1), p.tall ? p.cy + 14 : p.y + 235, q < 1.1 ? 1 : q < 1.2 || q > 1.6 ? .55 : .2); } return; }
    if (menu.title) return; const y = p.tall ? p.cy : p.y + 206, a = Math.min(1, this.open * 3); if (a < .15) return; ctx.globalAlpha = 1; menu.draw(ctx, cx, y + Math.round((1 - a) * 8), this.t, 'center');
    const R = best.map((v, i) => v && `${i + 1}스테이지 ${clock(v)}`).filter(Boolean), y1 = y + menu.height + 5; if (R.length) text(ctx, '최고 기록' + (grade && ` · ${grade}`), cx, y1, { font: 'Galmuri9', color: '#b98f5a', align: 'center' });
    for (let i = 0; i < R.length; i += 3) text(ctx, R.slice(i, i + 3).join('   '), cx, y1 + 13 + i / 3 * 12, { font: 'Galmuri9', color: '#8fa9a6', align: 'center' });
  }
  drawFade(ctx) { wipe(ctx, this.fade); }
}
