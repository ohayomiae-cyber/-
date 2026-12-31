// 화면. 그림은 전부 '도트 1칸 = 1픽셀' 인 작은 화면(약 640x360)에 그린 뒤, 모니터의 실제 픽셀에 정수배로 옮긴다.
// 그래서 화면 배율(125%, 150%)이나 창 크기가 어떻든 도트의 크기가 모두 같고 번지지 않는다.

/** 세계 1단위에 들어가는 도트 수. 물리와 대본은 세계 단위(타일 = 16)로, 그림은 도트로 센다 */
export const U = 1.5;
export const view = { w: 640, h: 360, ww: 640 / U, wh: 360 / U, scale: 1, ox: 0, oy: 0, dpr: 1, canvas: null, ctx: null, out: null, buf: null };
const BASE = [640, 360], MIN = [560, 320], MAX = [960, 480];

export function initView(canvas) {
  view.canvas = canvas; view.out = canvas.getContext('2d', { alpha: false }); view.buf = document.createElement('canvas'); view.ctx = view.buf.getContext('2d', { alpha: false });
  // 브라우저가 알려 준 실제 픽셀 크기를 쓰되, 배율로 어림한 값과 크게 다르면(일부 기기의 오류) 어림값을 쓴다
  const fit = e => { const d = e?.devicePixelContentBoxSize?.[0], r = devicePixelRatio || 1, w = Math.round(canvas.clientWidth * r), h = Math.round(canvas.clientHeight * r), ok = d && Math.abs(d.inlineSize - w) < 3 && Math.abs(d.blockSize - h) < 3; resize(ok ? d.inlineSize : w, ok ? d.blockSize : h); };
  const ro = new ResizeObserver(l => fit(l[0])); try { ro.observe(canvas, { box: 'device-pixel-content-box' }); } catch { ro.observe(canvas); addEventListener('resize', () => fit()); } fit();
}

function resize(W, H) {
  W = Math.max(1, W); H = Math.max(1, H); let s;
  if (H > W) s = Math.max(1, Math.floor(W / 480));                       // 세로로 든 태블릿
  else { s = Math.max(1, Math.round(Math.min(W / BASE[0], H / BASE[1]))); while (s > 1 && (W / s < MIN[0] || H / s < MIN[1])) s--; while (W / s > MAX[0] * 1.15 && H / s > MAX[1] * 1.15) s++; }
  view.w = Math.max(480, Math.min(MAX[0], Math.ceil(W / s))); view.h = Math.max(300, Math.min(MAX[1], Math.ceil(H / s))); view.ww = view.w / U; view.wh = view.h / U; view.scale = s; view.dpr = W / (view.canvas.clientWidth || W);
  if (W < view.w * s * .98 || H < view.h * s * .98) view.scale = Math.min(W / view.w, H / view.h);      // 화면이 아주 작을 때만 줄인다
  view.canvas.width = W; view.canvas.height = H; view.buf.width = view.w; view.buf.height = view.h; view.ctx.imageSmoothingEnabled = view.out.imageSmoothingEnabled = false;
  view.ox = Math.round((W - view.w * view.scale) / 2); view.oy = H > W ? Math.min(Math.round(72 * view.dpr), Math.max(0, H - view.h * view.scale)) : Math.round((H - view.h * view.scale) / 2); view.onResize?.();
}

/** 다 그린 작은 화면을 모니터로 옮긴다 */
export function present() { const { out, buf, ox, oy, scale: s, w, h, canvas } = view; if (ox > 0 || oy > 0) { out.fillStyle = '#05090f'; out.fillRect(0, 0, canvas.width, canvas.height); } out.imageSmoothingEnabled = false; out.drawImage(buf, ox, oy, w * s, h * s); }

/** 화면 좌표(CSS px) → 도트 좌표 */
export function toView(x, y) { const r = view.canvas.getBoundingClientRect(); return { x: ((x - r.left) * view.dpr - view.ox) / view.scale, y: ((y - r.top) * view.dpr - view.oy) / view.scale }; }
