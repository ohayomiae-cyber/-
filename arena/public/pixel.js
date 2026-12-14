// 도트 그리기 도구: 이펙트 레이어 디더링, 정수 픽셀 타원.
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => (v + 0.5) / 16);

// 반투명 픽셀을 4×4 바이어 패턴으로 켜고/끄고, 색 단계를 줄인다.
export function ditherLayer(c, w, h) {
  const img = c.getImageData(0, 0, w, h), d = img.data;
  for (let y = 0; y < h; y++) {
    const row = (y & 3) * 4;
    for (let x = 0; x < w; x++) {
      const j = (y * w + x) * 4, a = d[j + 3];
      if (a === 0) continue;
      const f = a / 255;
      if (f < 0.03) { d[j + 3] = 0; continue; }
      d[j + 3] = f >= 0.7 || f > BAYER[row + (x & 3)] * 0.75 ? 255 : 0;
      d[j] = Math.min(255, Math.round(d[j] / 20) * 20);
      d[j + 1] = Math.min(255, Math.round(d[j + 1] / 20) * 20);
      d[j + 2] = Math.min(255, Math.round(d[j + 2] / 20) * 20);
    }
  }
  c.putImageData(img, 0, 0);
}

// 정수 픽셀 채운 타원
export function pxEllipse(c, cx, cy, rx, ry, col) {
  cx = Math.round(cx); cy = Math.round(cy);
  const R = Math.max(1, Math.round(ry));
  c.fillStyle = col;
  for (let dy = -R; dy <= R; dy++) {
    const hw = Math.round(rx * Math.sqrt(Math.max(0, 1 - (dy / (R + 0.5)) ** 2)));
    if (hw > 0) c.fillRect(cx - hw, cy + dy, hw * 2, 1);
  }
}
// 정수 픽셀 타원 테두리(두께 t)
export function pxRing(c, cx, cy, rx, ry, col, t = 1) {
  cx = Math.round(cx); cy = Math.round(cy);
  const R = Math.max(1, Math.round(ry));
  c.fillStyle = col;
  const half = (r, dy, RR) => Math.round(r * Math.sqrt(Math.max(0, 1 - (dy / (RR + 0.5)) ** 2)));
  const Ri = R - t, rxi = rx - t * (rx / Math.max(1, ry));
  for (let dy = -R; dy <= R; dy++) {
    const ho = half(rx, dy, R);
    const hi = Math.abs(dy) <= Ri ? half(rxi, dy, Ri) : 0;
    const w = Math.max(1, ho - hi);
    c.fillRect(cx - ho, cy + dy, w, 1);
    c.fillRect(cx + ho - w, cy + dy, w, 1);
  }
}
// 좌표 해시(타일 무늬용)
export function hash(i, j, k = 0) {
  let h = (i * 374761393 + j * 668265263 + k * 2147483647) | 0;
  h = (h ^ (h >>> 13)) * 1274126177 | 0;
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
