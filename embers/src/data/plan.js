// 글자 지도를 짜는 도우미.
//   #  콘크리트    =  위에서만 밟히는 발판   ^  전류가 흐르는 물 (닿으면 다침)   ~  전류가 끊긴 물
//   C  객차 지붕   c  객차 바닥   E  객차 끝벽
//   r  분장실 복도의 벽지
//   :  벽타일 배경   v  콘크리트 배경   k  객차 안벽   K  객차 창문   .  비어 있음(먼 배경이 보임)
export class Plan {
  constructor(w, h) { this.w = w; this.h = h; this.g = Array.from({ length: h }, () => Array(w).fill('.')); }
  /** (x0, y0) 부터 (x1, y1) 까지 양 끝 포함 */
  box(x0, y0, x1, y1, c) { for (let y = Math.max(0, y0); y <= Math.min(this.h - 1, y1); y++) for (let x = Math.max(0, x0); x <= Math.min(this.w - 1, x1); x++) this.g[y][x] = c; return this; }
  /** 단면이 보이는 객차 한 칸. holes: 지붕의 구멍 [[x0, x1]] */
  car(x0, x1, roof, floor, { left = true, right = true, holes = [] } = {}) {
    this.box(x0, roof, x1, roof, 'C').box(x0, floor, x1, floor, 'c').box(x0, roof + 1, x1, floor - 1, 'k'); for (let x = x0 + 2; x < x1 - 4; x += 7) this.box(x, roof + 2, x + 4, roof + 3, 'K');
    if (left) this.box(x0, roof + 1, x0, floor - 1, 'E'); if (right) this.box(x1, roof + 1, x1, floor - 1, 'E'); for (const [a, b] of holes) this.box(a, roof, b, roof, '.'); return this;
  }
  get rows() { return this.g.map(r => r.join('')); }
}
