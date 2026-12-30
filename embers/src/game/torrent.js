// 카론의 최강기 〈지옥의 물길〉. 같은 용 한 마리가 물에 잠겼다가 방향을 바꿔 네 번 솟구친다.
// ① 수염이 모인 뱃전에서 수직으로 솟는다  ② 물밑에서 코끝으로 겨눈 뒤 갑판 안쪽까지 비스듬히 물어 올린다  ③ 지나간 몸통이 물속에서 꺾여 되돌아 솟는다  ④ 눈이 밝아지면 앞쪽 두 발판을 차례로 휩쓴다
import { CHARON as D } from './tuning.js';
import { U, view } from '../core/view.js';
import { sfx } from '../core/audio.js';
import { Drake, strand } from './drake.js';

const abs = Math.abs, sign = Math.sign, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), R = (a, b) => a + Math.random() * (b - a), LEN = 660;
export class Torrent {
  d = new Drake(); step = 'hush'; t = 0; n = 0; over = false; wh = null; mark = null; bright = 0; hits = 0; key = 0;          // wh: 물 위로 흘러온 수염 { x, k }, mark: 솟을 자리, bright: 눈이 밝아진 정도, key: 한 번 솟을 때 한 번만 맞는다
  constructor(boss, stage) { this.b = boss; this.s = stage; this.WY = stage.water.y; }
  get p() { return this.s.player; }
  set(st) { this.step = st; this.t = 0; }
  stop(stage) { stage.water.calm = 1; this.d.on = false; this.over = true; for (const d of stage.decks) d.heel = d.dip = 0; }
  deck(x = this.p.cx) { const p = this.p; return p.deck || this.s.decks.reduce((a, b) => abs(b.x - x) < abs(a.x - x) ? b : a); }

  update(dt, stage) {
    const d = this.d, W = stage.water, WY = this.WY; this.t += dt; const y0 = d.on ? d.y : 0; d.update(dt);
    if (d.on) {
      for (const [x, up] of d.breaks(WY)) { if (Math.random() < dt * 60) { W.spray(x + R(-26, 26), WY - 2, 1, up ? 130 : 90, 70); W.foam(x + R(-34, 34), 2); } W.hit(x, (up ? -60 : 60) * dt * 14, 22); }
      const y = d.y; if ((y0 - WY) * (y - WY) < 0) { const x = d.x; W.splash(x, y < y0 ? 2.6 : 2.2); stage.shake(y < y0 ? 8 : 5); if (y < y0) { sfx('surge'); for (const q of stage.decks) if (abs(x - q.x) < q.w / 2 + 60) { q.slam(x, 2.4); q.vy -= 60; } } }
      if (!this.p.dead && this.hot && d.v > 200) { const k = d.touch(this.p, WY) || this.rake(), dir = sign(this.p.cx - d.x) || 1; if (k && !this.key && this.p.damage(k === 'head' ? D.head : D.body, dir, stage)) { this.key = 1; this.hits++; this.p.vy = -220; } }
    }
    this[this.step](dt, stage, W, WY); W.calm += ((d.on && d.v > 200 ? 1.5 : .14) - W.calm) * Math.min(1, dt * 3);
  }

  /** 마지막 물길에서는 머리와 앞발이 지나가는 아래도 쓸린다. 숙여서는 피할 수 없다 */
  rake() { const d = this.d, p = this.p; if (this.step !== 'sweep') return ''; for (let i = 0; i < 7; i++) { const [x, y] = d.at(d.s - i * 21).map(v => v / U); if (abs(p.cx - x) < 22 && p.foot > y - 20 && (x - this.x4) * this.o > 34) return 'body'; } return ''; }

  // ① 수직 출수
  hush(dt, s, W, WY) {
    const p = this.p; if (!this.wh) { const q = this.deck(), sd = p.cx > q.x ? 1 : -1; this.side = sd; this.q = q; this.wh = { x: q.x + sd * (q.w / 2 + 22), k: 0 }; }
    const h = this.wh, q = this.q; if (this.t < .75) { const n = this.deck(); if (n !== q || abs(p.cx - q.x) > 20) { this.q = n; this.side = p.cx > n.x ? 1 : -1; } } else if (!this.set1) { this.set1 = 1; sfx('sonar', .6, .5); } const X = this.q.x + this.side * (this.q.w / 2 + 22); h.x += (X - h.x) * Math.min(1, dt * 7); h.k = Math.min(1, h.k + dt * 1.5); if (Math.random() < dt * 30 * h.k) W.foam(h.x + R(-12, 12), 1); if (this.t < 1.75) return;
    const x = h.x, o = this.side; this.wh = null; this.d.swim([[x, WY + 520], [x, WY + 300], [x, WY + 60], [x, WY - 180], [x + o * 14, WY - 330], [x + o * 74, WY - 400], [x + o * 140, WY - 340], [x + o * 168, WY - 180], [x + o * 172, WY + 40], [x + o * 150, WY + 330], [x + o * 140, WY + 560]], { face: o, v: 1180, s: 330 }); this.d.turn = this.d.apex(); this.d.jaw = 1; this.hot = 1; this.key = 0; sfx('roar'); this.set('rise');
  }
  rise() { const d = this.d; d.jaw = this.t < 1 ? 1 : 0; if (d.s - LEN > d.turn + 60) d.v = 2600; if (d.gone) { d.on = false; this.hot = 0; this.set('nose'); } }

  // ② 비스듬히 물어 올리기: 머리가 물밑에 먼저 보이고, 코끝이 갑판 안쪽을 겨눈다
  nose(dt, s, W, WY) {
    const d = this.d; if (this.t < .3) return; if (!d.on) {
      const q = this.q = this.deck(), room = [q.x - this.b.a.x0, this.b.a.x1 - q.x], o = this.o = room[0] > room[1] ? 1 : -1, e = q.x - o * (q.w / 2 + 8);          // 넓은 쪽 물에서 떠올라 갑판을 가로질러 겨눈다
      d.swim([[e - o * 330, WY + 250], [e - o * 200, WY + 150], [e - o * 90, WY + 86], [e - o * 24, WY + 46], [e + o * 26, WY - 10], [e + o * 64, WY - 78], [e + o * 100, WY - 142], [e + o * 146, WY - 168], [e + o * 190, WY - 120], [e + o * 206, WY - 10], [e + o * 210, WY + 180], [e + o * 220, WY + 420]], { face: o, v: 300, s: 60 }); d.turn = d.apex(); this.stopAt = d.find((x, y) => y < WY + 44); d.jaw = 0; sfx('sonar', .7, .45); this.hold = 0;
    }
    if (!this.hold) { d.v = Math.max(40, Math.min(620, (this.stopAt - d.s) * 5)); if (d.s < this.stopAt - 5) { this.t = Math.min(this.t, .4); return; } this.hold = 1; this.t = .4; sfx('latch', .5, .6); } d.v = 0; this.bright = clamp((this.t - .4) / .5); d.jaw = this.t > .85 ? .5 : 0; if (Math.random() < dt * 40) W.foam(d.x + this.o * 20 + R(-20, 20), 1); this.q.heel = -this.o * .05 * this.bright; if (this.t < 1.2) return;
    d.v = 980; d.jaw = 1; this.hot = 1; this.key = 0; this.bright = 0; this.q.heel = 0; sfx('roar', .8, 1.15); this.set('bite');
  }
  bite() { const d = this.d; if (d.s > d.turn) d.jaw = 0; if (d.s - LEN > d.turn + 60) d.v = 2400; if (d.gone) { d.on = false; this.hot = 0; this.set('pass'); } }

  // ③ 되돌아 솟기: 등줄기가 수면을 가르며 지나갔다가 물속에서 꺾인다
  pass(dt, s, W, WY) {
    const d = this.d, p = this.p; if (this.t < .25) return; if (!d.on) { const o = this.o = p.cx < this.b.a.C + 70 ? 1 : -1, x = p.cx; this.end = x + o * 196; d.swim([[x - o * 420, WY + 220], [x - o * 300, WY + 90], [x - o * 180, WY + 40], [x, WY + 38], [x + o * 110, WY + 40], [this.end, WY + 66], [this.end + o * 30, WY + 120], [this.end, WY + 180]], { face: -o, v: 640, s: 120 }); this.bend = d.find((x, y, i) => (x - this.end) * o > -14 && y > WY + 55); this.hot = 0; sfx('surge', .6); }
    if (d.s < this.bend) return; const o = this.o, tx = clamp(p.cx, this.b.a.x0 + 10, this.b.a.x1 - 10); this.mark = { x: tx, t: 0 }; sfx('sonar', .8, .6);
    d.extend([[this.end + o * 34, WY + 116], [this.end - o * 6, WY + 168], [(this.end + tx) / 2 + o * 20, WY + 176], [tx + o * 26, WY + 140], [tx, WY + 60], [tx, WY - 90], [tx - o * 6, WY - 210], [tx - o * 50, WY - 300], [tx - o * 118, WY - 300], [tx - o * 160, WY - 190], [tx - o * 170, WY + 20], [tx - o * 160, WY + 420]], 10); d.turn = d.apex(d.s); d.v = 760; this.key = 0; this.set('back');
  }
  back(dt, s, W, WY) { const d = this.d, m = this.mark; if (m) { m.t += dt; if (Math.random() < dt * 70) { W.foam(m.x + R(-22, 22), 1); W.spray(m.x + R(-20, 20), W.at(m.x) - 1, 1, 60 + m.t * 90, 14); } } if (d.y < WY + 40 && d.dir(d.s)[1] < -.6 && !this.hot) { this.hot = 1; d.jaw = 1; d.v = 1120; sfx('roar', .8, 1.05); } if (d.y < WY) this.mark = null; if (d.s > d.turn) d.jaw = 0; if (d.s - LEN > d.turn + 60) d.v = 2400; if (d.gone) { d.on = false; this.hot = 0; this.set('last'); sfx('still'); } }

  // ④ 마지막 물길: 배 사이에서 머리를 들고, 눈이 밝아지는 순간 조준이 굳는다
  last(dt, s, W, WY) {
    const d = this.d, B = s.decks, p = this.p; if (this.t < 1.35) return;
    if (!d.on) {
      const i = B.indexOf(this.deck()), o = this.o = i === 0 ? -1 : i === 2 ? 1 : p.cx < B[1].x ? -1 : 1, g = o < 0 ? [B[1], B[2]] : [B[0], B[1]], x = this.x4 = (g[0].x1 + g[1].x0) / 2;          // 머리 뒤쪽에 남는 배 하나가 안전하다
      d.swim([[x - o * 90, WY + 420], [x - o * 40, WY + 250], [x - o * 6, WY + 120], [x, WY], [x + o * 2, WY - 92], [x + o * 24, WY - 140], [x + o * 62, WY - 138], [x + o * 92, WY - 98], [x + o * 128, WY - 60], [x + o * 190, WY - 48], [x + o * 260, WY - 47], [x + o * 330, WY - 44], [x + o * 390, WY - 8], [x + o * 440, WY + 90], [x + o * 470, WY + 260], [x + o * 490, WY + 520]], { face: o, v: 420, s: 300 }); this.stopAt = d.find((q, y) => (q - x) * o > 38 && y < WY - 100); this.hold = 0; this.hot = 0; d.jaw = 0; this.bright = 0; return;
    }
    if (!this.hold) { d.v = clamp((this.stopAt - d.s) * 4, 60, 640); if (d.s < this.stopAt - 5) return; this.hold = 1; this.t = 2; d.v = 0; } const q = this.t - 2; this.bright = q > .34 ? 1 : 0; if (q > .34 && !this.lock) { this.lock = 1; sfx('latch'); sfx('giant', .5, 1.4); } d.jaw = q > .34 ? .5 : 0; if (q < 1.25) return;
    d.v = 900; d.jaw = 1; this.hot = 1; this.key = 0; sfx('roar'); s.shake(6); this.set('sweep');
  }
  sweep(dt, s, W, WY) { const d = this.d; this.bright = Math.max(0, this.bright - dt); if (d.y > WY + 60) d.jaw = 0; if (d.y > WY + 300) d.v = 2000; for (const q of s.decks) if (abs(d.x - q.x) < q.w / 2 && d.y < WY) { q.dip = 5; } else q.dip = 0; if (!d.gone) return; for (const q of s.decks) q.dip = 0; d.on = false; this.hot = 0; W.splash(d.x, 2); this.over = true; }

  /** 물 위로 흘러온 자줏빛 수염 두 가닥. 어둠 위에 그린다 */
  feelers(ctx, cam) {
    const h = this.wh; if (!h) return; const g = ctx.g, X = (h.x - cam.x) * U, Y = (this.WY - cam.y) * U; for (const i of [0, 1]) { const o = i ? 1 : -1, n = 30, P = []; for (let k = 0; k < n; k++) { const u = k / n, a = u * h.k; P.push([X + o * (8 + Math.sin(u * 3.2) * 34 * h.k + u * u * 26) + Math.sin(this.t * 3.4 + k * .28 + i * 2) * 10 * u, Y + 14 - a * 150 + Math.sin(u * 2.6) * 26 * (1 - h.k * .4)]); } strand(g, P, 9); }
  }
  draw(ctx, cam, back) { this.d.draw(ctx, cam, back); }
}
