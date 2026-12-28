// 도트가 찌그러지지 않도록 '정수배' 로만 확대하고, 남는 폭은 시야를 넓혀 채운다.
export const view = { w: 480, h: 270, scale: 1, css: 1, canvas: null, ctx: null };

export function initView(canvas) {
  view.canvas = canvas;
  view.ctx = canvas.getContext('2d', { alpha: false });
  addEventListener('resize', resize);
  resize();
}

function resize() {
  const dpr = devicePixelRatio || 1, W = innerWidth * dpr, H = innerHeight * dpr;
  let s = Math.max(1, Math.round(Math.min(W / 480, H / 270)));
  if (H > W) s = Math.max(1, Math.floor(W / 360));                       // 세로로 든 휴대폰
  else if (s > 1 && (W / s < 420 || H / s < 232)) s--;
  view.w = Math.max(320, Math.min(640, Math.ceil(W / s)));
  view.h = Math.max(200, Math.min(330, Math.ceil(H / s)));
  view.scale = s; view.css = s / dpr;
  view.canvas.width = view.w; view.canvas.height = view.h;
  view.canvas.style.width = view.w * view.css + 'px';
  view.canvas.style.height = view.h * view.css + 'px';
  view.ctx.imageSmoothingEnabled = false;
}

/** 화면 좌표(CSS px) → 게임 화면 좌표 */
export function toView(x, y) {
  const r = view.canvas.getBoundingClientRect();
  return { x: (x - r.left) / r.width * view.w, y: (y - r.top) / r.height * view.h };
}
