// 쓰러졌을 때의 화면. 몇 스테이지의 어느 방에서 쓰러지든 이것 하나만 쓴다.
// 세상이 그 자리에서 멈추고(stage.fallen), 둘레의 빛이 주인공에게로 오므라들고, 몸에서 불티가 날린다. 다 날아간 뒤에도 가슴의 불씨 하나는 남아 있다.
import { U, view } from '../core/view.js';
import { glow, text } from '../core/assets.js';

/** time: 쓰러지고 나서 비상등 앞에서 다시 일어나기까지(초) */
export const FALL = { line: '불씨는 아직 꺼지지 않았습니다', time: 1.9 };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), R = (i, k) => { const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return v - Math.floor(v); };
const HEAT = ['#fff3b8', '#ffce70', '#ff7e36', '#c63628', '#6a1f20'], DARK = '#05070b', BASE = .5, RINGS = [[0, .4], [9, .5], [22, .72]];          // BASE: 빛 안쪽의 어둠, RINGS: [빛의 가장자리에서 바깥으로 몇 도트, 짙기]. 겹칠수록 어둡다

/** X, Y 는 주인공의 가슴이다. 무릎을 꿇으면(low) 함께 낮아진다 */
export function drawFall(g, s) {
  const p = s.player, t = p.deadT, { w: W, h: H } = view, f = (c, x, y, w, h) => { g.fillStyle = c; g.fillRect(x, y, w, h); }, k = clamp((t - .04) / .5, 0, 1);
  const low = p.ground ? clamp((t - p.fellT) / .18, 0, 1) : 0, X = Math.round(clamp((p.cx - s.cam.x) * U + p.face * (3 + 9 * low), 20, W - 20)), Y = Math.round(clamp((p.foot - s.cam.y) * U - 56 + 22 * low, 40, H - 14)), r = Math.round(74 + (W * .9 - 74) * (1 - k) ** 3 - 16 * clamp((t - .6) / 1.3, 0, 1) + (k === 1 ? Math.floor(t * 9) % 2 : 0));
  g.fillStyle = DARK; g.globalAlpha = BASE * Math.min(1, k * 2); g.fillRect(0, 0, W, H); for (const [out, a] of RINGS) { const q = r + out, y0 = clamp(Y - q, 0, H), y1 = clamp(Y + q, 0, H); g.globalAlpha = a * Math.min(1, k * 3); g.fillRect(0, 0, W, y0); g.fillRect(0, y1, W, H - y1); for (let y = y0; y < y1; y++) { const h = Math.round(Math.sqrt(Math.max(0, q * q - (y + .5 - Y) ** 2))); if (X - h > 0) g.fillRect(0, y, X - h, 1); if (X + h < W) g.fillRect(X + h, y, W - X - h, 1); } } g.globalAlpha = 1;
  for (let i = 0; i < 44; i++) { const a = t - .08 - (i < 14 ? 0 : (i - 14) * .05), q = a / (.55 + R(i, 1) * .75); if (q <= 0 || q >= 1) continue; const x = X + (R(i, 2) - .5) * 30 + Math.sin(a * 5 + i) * 4 + (R(i, 3) - .5) * (i < 14 ? 130 : 40) * a, y = Y + (R(i, 4) - .4) * 46 - (44 + R(i, 5) * 60) * a, z = q < .55 ? 2 : 1; f(HEAT[Math.floor(q * 5)], Math.round(x), Math.round(y), z, z); }
  const lit = (r, c, a) => { g.globalCompositeOperation = 'lighter'; glow(g, X, Y, r, c, a); g.globalCompositeOperation = 'source-over'; }; lit(70, '#ff7e36', k * (.6 - .25 * clamp((t - .7) / 1.1, 0, 1) + .05 * Math.sin(t * 11))); p.draw(s.pen, s.cam); lit(26, '#ff7e36', k * .45); lit(12, '#ffce70', k * (.55 + .3 * Math.sin(t * 7)));                    // 어두워진 세상과 불티 앞에 주인공을 다시 그린다
  if (k === 1) f(HEAT[Math.floor(t * 6) % 2], X - 1, Y - 1, 2, 2);
  const y = Y - 90 > H * .2 + 34 ? H * .2 : H * .68; text(g, FALL.line, W >> 1, Math.round(y), { font: 'Galmuri11B', color: '#ffc27a', align: 'center', scale: 2, alpha: clamp((t - .45) * 2.6, 0, 1) });
}
