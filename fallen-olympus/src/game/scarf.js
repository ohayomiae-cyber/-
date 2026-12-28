// 목도리: 점을 이어 붙인 줄 물리. 캐릭터 실루엣을 살려 주는 유일한 붉은색.
const SEG = 2.7;
export class Scarf {
  constructor(n, wave) { this.n = n; this.wave = wave; this.p = null; }
  reset() { this.p = null; }
  update(dt, x, y, face, vx, vy, t) {
    if (!this.p) this.p = Array.from({ length: this.n }, (_, i) => ({ x: x - face * i * SEG, y, ox: x - face * i * SEG, oy: y }));
    const p = this.p; p[0].x = x; p[0].y = y;
    for (let i = 1; i < p.length; i++) {
      const q = p[i], nx = (q.x - q.ox) * .93, ny = (q.y - q.oy) * .93; q.ox = q.x; q.oy = q.y;
      const wind = -face * 250 - vx * 1.1 + Math.sin(t * 9 - i * .75 + this.wave) * 60;
      q.x += nx + wind * dt * dt * 3; q.y += ny + (190 + Math.sin(t * 11 - i * .9 + this.wave) * 330 - vy * .6) * dt * dt * 3;
    }
    for (let k = 0; k < 3; k++) for (let i = 1; i < p.length; i++) { const a = p[i - 1], b = p[i], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1, m = (d - SEG) / d; b.x -= dx * m; b.y -= dy * m; }
  }
  draw(ctx, cam, dim) {
    if (!this.p) return; const pts = [];
    for (let i = 1; i < this.p.length; i++) { const a = this.p[i - 1], b = this.p[i]; for (let k = 0; k < 3; k++) pts.push([a.x + (b.x - a.x) * k / 3 - cam.x, a.y + (b.y - a.y) * k / 3 - cam.y, (i - 1 + k / 3) / this.p.length]); }
    const w = t => t < .8 ? 3 : 2;
    ctx.fillStyle = '#1c0a0f'; for (const [x, y, t] of pts) { const s = w(t); ctx.fillRect(Math.round(x - s / 2) - 1, Math.round(y - s / 2) - 1, s + 2, s + 2); }
    for (const [x, y, t] of pts) { const s = w(t), X = Math.round(x - s / 2), Y = Math.round(y - s / 2); ctx.fillStyle = dim ? '#7c1a1e' : '#c5341f'; ctx.fillRect(X, Y, s, s); ctx.fillStyle = dim ? '#c5341f' : '#f2622a'; ctx.fillRect(X, Y, s, Math.max(1, s - 2)); }
  }
}
