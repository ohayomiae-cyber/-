// 몬스터 모션: 부위별(몸·발·날개·칼날·꼬리) 절차적 애니메이션과 파티클.
// 시뮬레이션 상태(위치, 행동 잠금, 이벤트)만 읽고 화면 연출을 만든다. 판정에는 관여하지 않는다.
import { SPECIES, MOVES } from './shared/data.js';

const TAU = Math.PI * 2;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const easeOut = k => 1 - (1 - k) ** 3;
const easeIn = k => k * k;
const easeOutBack = k => { const c = 1.9; return 1 + (c + 1) * (k - 1) ** 3 + c * (k - 1) ** 2; };

export const TYPE_COLOR = {
  Normal: '#c8c3b0', Fire: '#ff7a2f', Water: '#4aa3ff', Electric: '#ffd93b', Grass: '#56c46a', Ice: '#9be6ff',
  Poison: '#b46ad6', Flying: '#a8b8ff', Psychic: '#ff5fa2', Bug: '#9cc531', Dragon: '#7b6cff', Dark: '#8a7466',
  Steel: '#b8c2cf', Fairy: '#ffa6d8',
};

function shade(hex, f) {
  const n = parseInt(hex.slice(1), 16);
  const ch = s => clamp(Math.round(f < 0 ? s * (1 + f) : s + (255 - s) * f), 0, 255);
  return `rgb(${ch(n >> 16)},${ch((n >> 8) & 255)},${ch(n & 255)})`;
}

// 타입별 도트 파티클 스타일: 투사체 꼬리, 적중 파편
const TYPE_FX = {
  Fire: { trail: 'flame', hit: 'flame', cols: ['#ffd23a', '#ff7a2f'] },
  Dragon: { trail: 'flame', hit: 'flame', cols: ['#9b8cff', '#5a46e0'], ramp: ['#ffffff', '#d8d0ff', '#9b8cff', '#5a46e0', '#2e2470', '#201a3a'] },
  Water: { trail: 'bubble', hit: 'drop', cols: ['#bfe6ff', '#4aa3ff'] },
  Ice: { trail: 'star', hit: 'shard', cols: ['#ffffff', '#9be6ff'] },
  Electric: { trail: 'zap', hit: 'zap', cols: ['#ffffff', '#ffe25a'] },
  Grass: { trail: 'leaf', hit: 'leaf', cols: ['#9be38a', '#56c46a'] },
  Poison: { trail: 'bubble', hit: 'bubble', cols: ['#e0a8ff', '#b46ad6'] },
  Psychic: { trail: 'star', hit: 'star', cols: ['#ffffff', '#ff5fa2'] },
  Fairy: { trail: 'star', hit: 'star', cols: ['#ffffff', '#ffa6d8'] },
  Steel: { trail: 'dot', hit: 'shard', cols: ['#ffffff', '#b8c2cf'] },
  Bug: { trail: 'dot', hit: 'shard', cols: ['#e8ff9a', '#9cc531'] },
  Dark: { trail: 'smoke', hit: 'smoke', cols: ['#b9a6ff', '#4a3a5a'] },
  Flying: { trail: 'dot', hit: 'spark', cols: ['#ffffff', '#a8b8ff'] },
  Normal: { trail: 'dot', hit: 'spark', cols: ['#ffffff', '#c8c3b0'] },
  Blade: { trail: 'star', hit: 'shard', cols: ['#ffffff', '#9fd0ff'] },
  Crimson: { trail: 'flame', hit: 'flame', cols: ['#ff6070', '#c0102a'], ramp: ['#ffe0e4', '#ff5a6e', '#e0182e', '#8a0a1c', '#3a0812', '#1a0a10'] },
};
export const fxOf = t => TYPE_FX[t] || TYPE_FX.Normal;
export const moveColor = mv => mv.color || TYPE_COLOR[mv.type] || '#ffffff';
const fxOfMove = mv => fxOf(mv.fx || mv.type);

// 기본 자세(아이콘·HUD용)
const REST = { t: 0, walk: 0, moving: 0, wind: 0, release: 0, channel: 0, flash: 0, blink: false, delivery: null, od: 0 };

// ---------- 몬스터 그리기 ----------
// 원점 = 발밑. 오른쪽을 바라보는 자세로 그린 뒤 facing에 따라 좌우 반전.
export function drawMon(c, sid, form, sx, sy, facing, R, o = {}) {
  c.save();
  c.translate(sx, sy);
  c.globalAlpha = o.alpha ?? 1;
  drawBodyFx(c, sid, form, facing, R, { ...REST, ...(o.pose || {}) });
  c.restore();
}

function drawBody(c, sid, form, facing, R, ps) {
  const sp = SPECIES[sid], f = sp.forms[form] || sp.forms.base;
  const col = f.color || sp.color, acc = f.accent || sp.accent;
  const dark = shade(col, -0.35), light = shade(col, 0.35);
  const flip = Math.cos(facing) < 0 ? -1 : 1;
  const look = clamp(Math.sin(facing), -1, 1); // 위·아래 시선
  const t = ps.t, mv = ps.moving;
  c.save();
  c.scale(flip, 1);

  const circle = (x, y, r, fill) => { c.beginPath(); c.arc(x, y, r, 0, TAU); c.fillStyle = fill; c.fill(); };
  const ellipse = (x, y, rx, ry, rot, fill) => { c.beginPath(); c.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), rot, 0, TAU); c.fillStyle = fill; c.fill(); };
  const poly = (pts, fill, stroke) => {
    c.beginPath(); c.moveTo(pts[0][0], pts[0][1]);
    for (const p of pts.slice(1)) c.lineTo(p[0], p[1]);
    c.closePath();
    if (fill) { c.fillStyle = fill; c.fill(); }
    if (stroke) { c.strokeStyle = stroke; c.lineWidth = R * 0.06; c.stroke(); }
  };
  // 걷는 발: 위상이 반대인 두 발이 번갈아 들린다
  const feet = (spread, size, fill, hop = 0.28) => {
    for (const i of [0, 1]) {
      const ph = ps.walk + i * Math.PI;
      const lift = Math.max(0, Math.sin(ph)) * R * hop * mv;
      const fwd = Math.cos(ph) * R * 0.22 * mv;
      ellipse((i ? spread : -spread) * R + fwd, -lift - size * R * 0.4, size * R, size * R * 0.6, 0, fill);
    }
  };
  const eyes = (ex, ey, size, gap) => {
    const blink = ps.blink;
    for (const s of [-1, 1]) {
      const x = ex + s * gap * R * 0.55 + gap * R * 0.25, y = ey + look * R * 0.06;
      if (blink) { c.strokeStyle = '#111'; c.lineWidth = R * 0.06; c.beginPath(); c.moveTo(x - size * R, y); c.lineTo(x + size * R, y); c.stroke(); continue; }
      ellipse(x, y, size * R, size * R * 1.25, 0, '#fff');
      circle(x + size * R * 0.35, y + look * size * R * 0.3, size * R * 0.6, '#111');
      circle(x + size * R * 0.15, y - size * R * 0.45, size * R * 0.22, '#fff');
    }
  };

  const bodyY = -R * 0.95;
  switch (sp.shape) {
    case 'kit': { // 볼트킷: 둥근 몸, 번개 지느러미, 지그재그 꼬리
      const wag = Math.sin(t * (6 + mv * 6)) * (0.35 + mv * 0.3) + ps.wind * 0.8;
      c.save(); c.translate(-R * 0.7, bodyY + R * 0.3); c.rotate(-0.6 + wag * 0.4);
      c.strokeStyle = acc; c.lineWidth = R * 0.16; c.lineJoin = 'round'; c.beginPath();
      c.moveTo(0, 0); c.lineTo(-R * 0.35, -R * 0.15); c.lineTo(-R * 0.2, -R * 0.45); c.lineTo(-R * 0.6, -R * 0.65); c.stroke();
      c.restore();
      feet(0.38, 0.2, dark);
      const spark = ps.wind > 0 || ps.channel > 0 ? 0.25 + 0.2 * Math.sin(t * 50) : 0;
      poly([[-R * 0.45, bodyY - R * 0.55], [-R * 0.2, bodyY - R * (1.45 + spark)], [-R * 0.02, bodyY - R * 0.95], [R * 0.25, bodyY - R * (1.6 + spark)], [R * 0.42, bodyY - R * 0.55]], acc);
      ellipse(0, bodyY, R * 0.85, R * 0.8, 0, col);
      ellipse(R * 0.15, bodyY + R * 0.3, R * 0.45, R * 0.35, 0, light);
      circle(R * 0.55, bodyY + R * 0.15, R * 0.12, '#ff8fa3');
      eyes(R * 0.2, bodyY - R * 0.15, 0.13, 0.7);
      break;
    }
    case 'wyrm': { // 파이로웜: 날갯짓, 꼬리 불꽃
      const flapSpeed = 5 + mv * 6 + ps.wind * 10 + ps.channel * 8;
      const flap = Math.sin(t * flapSpeed) * (0.35 + mv * 0.25) - ps.wind * 0.5;
      const tailFlame = 0.8 + 0.25 * Math.sin(t * 23) + 0.15 * Math.sin(t * 37);
      // 꼬리
      c.strokeStyle = col; c.lineWidth = R * 0.28; c.lineCap = 'round';
      c.beginPath(); c.moveTo(-R * 0.4, bodyY + R * 0.5);
      c.quadraticCurveTo(-R * 1.1, bodyY + R * 0.6 + Math.sin(t * 4) * R * 0.1, -R * 1.2, bodyY + R * 0.05); c.stroke();
      ellipse(-R * 1.22, bodyY - R * 0.2 * tailFlame, R * 0.18, R * 0.32 * tailFlame, 0, form === 'od' ? '#3fb6ff' : '#ffb02e');
      ellipse(-R * 1.22, bodyY - R * 0.12 * tailFlame, R * 0.09, R * 0.18 * tailFlame, 0, '#fff3b0');
      // 뒷날개
      c.save(); c.translate(-R * 0.1, bodyY - R * 0.3); c.rotate(-0.4 - flap * 0.6);
      poly([[0, 0], [-R * 1.4, -R * 0.9], [-R * 1.0, -R * 0.2], [-R * 1.1, R * 0.15]], shade(acc, -0.25));
      c.restore();
      feet(0.3, 0.22, dark);
      ellipse(0, bodyY, R * 0.68, R * 0.95, 0.08 * mv, col);
      ellipse(R * 0.15, bodyY + R * 0.25, R * 0.38, R * 0.55, 0, '#f6d48a');
      // 앞날개
      c.save(); c.translate(R * 0.05, bodyY - R * 0.35); c.rotate(-0.2 - flap);
      poly([[0, 0], [-R * 1.5, -R * 1.0], [-R * 1.05, -R * 0.15], [-R * 1.2, R * 0.25]], acc);
      c.restore();
      // 머리·뿔
      ellipse(R * 0.35, bodyY - R * 0.75, R * 0.42, R * 0.36, 0, col);
      poly([[R * 0.2, bodyY - R * 1.05], [R * 0.05, bodyY - R * 1.45], [R * 0.38, bodyY - R * 1.08]], acc);
      // 입: 시전 중 벌어지고 불씨
      const mouth = Math.max(ps.wind, ps.channel, ps.release);
      if (mouth > 0.05) {
        ellipse(R * 0.72, bodyY - R * 0.62, R * 0.12, R * 0.08 + mouth * R * 0.1, 0, '#3a1206');
        circle(R * 0.82, bodyY - R * 0.62, R * (0.05 + 0.12 * mouth), form === 'od' ? '#7fd8ff' : '#ffcf3a');
      }
      eyes(R * 0.38, bodyY - R * 0.82, 0.1, 0.45);
      break;
    }
    case 'shell': { // 타이달셸: 등껍질, 반동하는 포신
      const recoil = ps.release > 0 ? Math.sin(ps.release * Math.PI) * R * 0.35 : 0;
      feet(0.45, 0.26, dark, 0.18);
      ellipse(-R * 0.1, bodyY, R * 0.98, R * 0.9, 0, acc);
      for (let i = 0; i < 5; i++) { // 껍질 무늬
        const a = Math.PI * 0.7 + i * 0.33;
        circle(-R * 0.1 + Math.cos(a) * R * 0.62, bodyY + Math.sin(a) * R * 0.55, R * 0.12, shade(acc, -0.25));
      }
      ellipse(R * 0.1, bodyY + R * 0.05, R * 0.72, R * 0.7, 0, col);
      ellipse(R * 0.25, bodyY + R * 0.35, R * 0.45, R * 0.3, 0, '#f0e2b6');
      const n = form === 'od' ? 2 : 1;
      for (let i = 0; i < n; i++) {
        const off = n === 2 ? (i ? 0.25 : -0.25) * R : 0;
        const aim = -0.35 - ps.wind * 0.2 + look * 0.3;
        c.save(); c.translate(-R * 0.1 + off, bodyY - R * 0.55); c.rotate(aim);
        c.fillStyle = form === 'od' ? '#d0d6e0' : '#6b5a3c';
        c.fillRect(-recoil, -R * 0.13, R * 0.95, R * 0.26);
        c.fillStyle = shade(form === 'od' ? '#d0d6e0' : '#6b5a3c', -0.35);
        c.fillRect(R * 0.8 - recoil, -R * 0.17, R * 0.2, R * 0.34);
        if (ps.wind > 0) { circle(R * 1.05 - recoil, 0, R * 0.12 * ps.wind, '#bfe6ff'); }
        c.restore();
      }
      eyes(R * 0.35, bodyY - R * 0.2, 0.11, 0.55);
      break;
    }
    case 'bloom': { // 쏜블룸: 뒤뚱걸음, 흔들리는 꽃잎
      const sway = Math.sin(t * 2.5) * 0.12 + Math.sin(ps.walk) * 0.12 * mv;
      feet(0.45, 0.24, dark, 0.15);
      ellipse(0, bodyY + R * 0.15, R * 0.92, R * 0.82, 0, col);
      for (let i = 0; i < 3; i++) circle(-R * 0.45 + i * R * 0.18, bodyY + R * 0.2 - i * R * 0.15, R * 0.1, light);
      c.save(); c.translate(0, bodyY - R * 0.55); c.rotate(sway);
      const open = 1 + ps.wind * 0.3 + ps.channel * 0.2;
      for (let i = 0; i < 6; i++) {
        const a = -Math.PI / 2 + (i - 2.5) * 0.48 * open;
        ellipse(Math.cos(a) * R * 0.6, Math.sin(a) * R * 0.32, R * 0.34, R * 0.2, a, i % 2 ? acc : shade(acc, -0.15));
      }
      circle(0, -R * 0.15, R * (0.2 + ps.wind * 0.08), '#ffe36e');
      c.restore();
      eyes(R * 0.3, bodyY + R * 0.05, 0.11, 0.55);
      break;
    }
    case 'mantis': { // 아이언맨티스: 가는 다리, 칼날 들기→베기
      for (const i of [0, 1, 2]) { // 다리 세 쌍(측면)
        const ph = ps.walk + i * 2.1;
        const lift = Math.max(0, Math.sin(ph)) * R * 0.25 * mv;
        const kx = (i - 1) * R * 0.38;
        c.strokeStyle = dark; c.lineWidth = R * 0.08; c.lineCap = 'round';
        c.beginPath(); c.moveTo(kx * 0.6, bodyY + R * 0.5); c.lineTo(kx + R * 0.15, bodyY + R * 0.55 - lift - R * 0.2); c.lineTo(kx + Math.cos(ph) * R * 0.18 * mv, -lift); c.stroke();
      }
      ellipse(-R * 0.25, bodyY + R * 0.15, R * 0.55, R * 0.7, -0.3, col);
      ellipse(R * 0.15, bodyY - R * 0.25, R * 0.38, R * 0.62, 0.15, shade(col, 0.1));
      // 칼날: 대기 → 선딜에서 뒤로 치켜들고 → 발동에서 앞으로 휘두름
      const raise = -0.6 - ps.wind * 1.4 + ps.release * 2.6 + Math.sin(t * 3) * 0.06;
      for (const s of [0, 1]) {
        c.save(); c.translate(R * 0.3, bodyY - R * 0.45 + s * R * 0.18); c.rotate(raise + s * 0.25);
        c.strokeStyle = shade(col, -0.2); c.lineWidth = R * 0.14; c.beginPath(); c.moveTo(0, 0); c.lineTo(R * 0.45, 0); c.stroke();
        poly([[R * 0.4, -R * 0.12], [R * 1.25, -R * 0.02], [R * 0.4, R * 0.16]], s ? shade(acc, -0.15) : acc, '#7d8594');
        c.restore();
      }
      ellipse(R * 0.35, bodyY - R * 0.85, R * 0.32, R * 0.28, 0, col);
      c.strokeStyle = acc; c.lineWidth = R * 0.05;
      c.beginPath(); c.moveTo(R * 0.4, bodyY - R * 1.05); c.quadraticCurveTo(R * 0.5, bodyY - R * 1.5, R * 0.85, bodyY - R * 1.45 + Math.sin(t * 5) * R * 0.05); c.stroke();
      ellipse(R * 0.55, bodyY - R * 0.9, R * 0.12, R * 0.1, 0, '#ffe36e');
      break;
    }
    case 'seer': { // 루미시어: 떠다니며 옷자락이 흔들림, 시전 시 빛 구슬
      const float = R * (0.25 + Math.sin(t * 2.2) * 0.08);
      const hem = Math.sin(t * 3 + ps.walk) * R * 0.15 + mv * R * 0.2;
      c.save(); c.translate(0, -float);
      c.beginPath(); c.moveTo(0, bodyY - R * 1.15);
      c.bezierCurveTo(R * 0.9, bodyY - R * 0.6, R * 0.95, bodyY + R * 0.5, R * 0.5 - hem, bodyY + R * 0.95);
      c.quadraticCurveTo(0, bodyY + R * 0.75, -R * 0.5 - hem, bodyY + R * 0.95);
      c.bezierCurveTo(-R * 0.95, bodyY + R * 0.5, -R * 0.9, bodyY - R * 0.6, 0, bodyY - R * 1.15);
      c.fillStyle = col; c.fill();
      c.strokeStyle = acc; c.lineWidth = R * 0.16; c.lineCap = 'round';
      c.beginPath(); c.arc(0, bodyY - R * 0.4, R * 0.55, Math.PI * 1.05, Math.PI * 1.95); c.stroke();
      ellipse(R * 0.1, bodyY + R * 0.2, R * 0.14, R * 0.2, 0, '#ff7fb0');
      eyes(R * 0.15, bodyY - R * 0.35, 0.1, 0.5);
      const glow = Math.max(ps.wind, ps.channel, ps.release * 0.8);
      if (glow > 0.05) {
        circle(R * 0.85, bodyY - R * 0.1, R * (0.12 + glow * 0.25), 'rgba(255,140,200,0.35)');
        circle(R * 0.85, bodyY - R * 0.1, R * (0.06 + glow * 0.12), '#fff');
      }
      c.restore();
      break;
    }
    case 'swordsman': drawSwordsman(c, R, ps, form, col, t, mv, circle, ellipse, poly, look); break;
    default: circle(0, bodyY, R, col);
  }
  c.restore();
}

// ---------- 검사(카엘) ----------
// 기술별 검 자세 키프레임(단위 R): 손 위치(hx, hy), 검 각도 a(0 = 앞, 양수 = 아래), 웅크림, 기울기, 앞발 내딛기
const SWORD_KEYS = {
  cleave: { wind: { hx: -0.15, hy: -1.45, a: -2.5, crouch: 0.05, lean: -0.2, step: 0 }, hit: { hx: 0.75, hy: -1.15, a: 0.25, crouch: 0.14, lean: 0.3, step: 0.3 } },
  lunge: { wind: { hx: -0.1, hy: -1.15, a: -0.05, crouch: 0.2, lean: -0.15, step: -0.1 }, hit: { hx: 0.95, hy: -1.2, a: 0, crouch: 0.1, lean: 0.5, step: 0.5 } },
  rising: { wind: { hx: 0.25, hy: -0.7, a: 2.2, crouch: 0.26, lean: 0.15, step: 0.2 }, hit: { hx: 0.45, hy: -1.95, a: -1.35, crouch: -0.05, lean: -0.1, step: 0 } },
  wave: { wind: { hx: 0, hy: -2.05, a: -1.9, crouch: 0, lean: -0.15, step: -0.1 }, hit: { hx: 0.8, hy: -1.15, a: 0.35, crouch: 0.22, lean: 0.4, step: 0.4 } },
};
const lerpPose = (A, B, k) => { const o = {}; for (const key in A) o[key] = A[key] + (B[key] - A[key]) * k; return o; };
function swordPose(ps, t, mv) {
  const idle = { hx: 0.4 - mv * 0.05, hy: -1.08, a: 0.7 + mv * 0.25 + Math.sin(t * 2.4) * 0.04, crouch: 0, lean: 0, step: 0 };
  const K = ps.moveAnim && SWORD_KEYS[ps.moveAnim];
  if (!K) return { ...idle, smear: null };
  if (ps.phase === 'wind') return { ...lerpPose(idle, K.wind, easeOut(clamp(ps.wind * 1.6, 0, 1))), smear: null };
  if (ps.phase === 'strike') { const k = easeOut(clamp(1 - ps.release, 0, 1)); return { ...lerpPose(K.wind, K.hit, k), smear: { from: K.wind.a, k } }; }
  return { ...lerpPose(K.hit, idle, easeIn(ps.rec || 0)), smear: null };
}
function drawSwordsman(c, R, ps, form, col, t, mv, circle, ellipse, poly, look) {
  const od = form === 'od';
  const trim = od ? '#d01e36' : '#e0b54a', coatD = shade(col, -0.3), coatL = shade(col, 0.18);
  const skin = '#f0cfb4', hair = '#e3e7f0', hairD = '#a9b1c3', boot = '#231c28', pants = '#353148';
  const SW = swordPose(ps, t, mv);
  const cr = SW.crouch * R, hipY = -R * 0.95 + cr, shY = -R * 1.68 + cr, lean = SW.lean * R;
  const line = (pts, w, color) => { c.strokeStyle = color; c.lineWidth = w; c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath(); c.moveTo(pts[0][0], pts[0][1]); for (const q of pts.slice(1)) c.lineTo(q[0], q[1]); c.stroke(); };
  // 다리: 뒤(0)·앞(1)
  const legPts = i => {
    const ph = ps.walk + i * Math.PI;
    const stance = i ? 0.3 + SW.step : -0.25 - SW.step * 0.3;
    const fx = (stance + Math.cos(ph) * 0.32 * mv) * R, lift = Math.max(0, Math.sin(ph)) * R * 0.28 * mv;
    const hx = (i ? 0.08 : -0.1) * R + lean * 0.2;
    return [[hx, hipY], [(hx + fx) / 2 + R * 0.1, (hipY - lift) / 2 - R * 0.05 + cr * 0.3], [fx, -lift - R * 0.08]];
  };
  const leg = (i, shadeK) => {
    const pts = legPts(i);
    line(pts, R * 0.27, shade(pants, shadeK));
    const f = pts[2];
    ellipse(f[0] + R * 0.08, f[1] + R * 0.02, R * 0.2, R * 0.11, 0, shade(boot, shadeK));
  };
  leg(0, -0.25);
  // 코트 자락(뒤로 휘날림)
  const flare = mv * 0.45 + Math.sin(t * 5) * 0.06 + (od ? 0.18 + Math.sin(t * 11) * 0.06 : 0) + (ps.phase === 'strike' ? 0.3 : 0);
  poly([[-R * 0.28 + lean * 0.5, shY + R * 0.15], [R * 0.24 + lean * 0.6, shY + R * 0.15], [R * 0.3 + lean * 0.3, hipY + R * 0.55],
    [-R * (0.45 + flare * 0.7), hipY + R * (0.55 - flare * 0.35)], [-R * (0.62 + flare), hipY + R * (0.3 - flare * 0.4)]], coatD);
  if (od) { // 혈면: 자락 끝이 찢어진 듯한 붉은 술
    for (let i = 0; i < 3; i++) poly([[-R * (0.4 + flare * 0.6 + i * 0.08), hipY + R * (0.5 - flare * 0.3 - i * 0.08)], [-R * (0.75 + flare * 1.1 + i * 0.1), hipY + R * (0.45 - flare * 0.5 - i * 0.12) + Math.sin(t * 9 + i) * R * 0.06], [-R * (0.5 + flare * 0.7 + i * 0.08), hipY + R * (0.3 - flare * 0.35 - i * 0.08)]], i === 1 ? '#8a0a1c' : '#d01e36');
  }
  // 뒤 팔
  const hand = [SW.hx * R + lean * 0.3, SW.hy * R + cr];
  line([[-R * 0.12 + lean * 0.5, shY + R * 0.08], [(hand[0] - R * 0.12) * 0.6, (shY + hand[1]) / 2 + R * 0.12], [hand[0] - R * 0.06, hand[1] + R * 0.03]], R * 0.18, coatD);
  leg(1, 0);
  // 몸통
  poly([[-R * 0.3 + lean * 0.5, shY], [R * 0.28 + lean * 0.6, shY], [R * 0.3 + lean * 0.3, hipY + R * 0.25], [-R * 0.3 + lean * 0.2, hipY + R * 0.25]], col);
  line([[R * 0.05 + lean * 0.55, shY + R * 0.04], [R * 0.08 + lean * 0.3, hipY + R * 0.22]], R * 0.06, trim); // 앞섶 장식
  c.fillStyle = coatL; c.fillRect(-R * 0.3 + lean * 0.5, shY, R * 0.58, R * 0.1); // 어깨 망토 깃
  c.fillStyle = '#4a3828'; c.fillRect(-R * 0.3 + lean * 0.25, hipY - R * 0.02, R * 0.6, R * 0.1); // 허리띠
  c.fillStyle = trim; c.fillRect(R * 0.02 + lean * 0.25, hipY - R * 0.02, R * 0.1, R * 0.1);
  // 머리
  const hx = R * 0.06 + lean * 0.75, hy = -R * 2.0 + cr;
  const tail = Math.sin(t * 4) * 0.08 + mv * 0.25 + (ps.phase === 'strike' ? 0.25 : 0);
  line([[hx - R * 0.22, hy - R * 0.08], [hx - R * (0.55 + tail * 0.4), hy + R * 0.05], [hx - R * (0.78 + tail), hy + R * (0.3 - tail * 0.4)]], R * 0.16, hairD); // 묶은 머리
  ellipse(hx, hy, R * 0.3, R * 0.33, 0, skin);
  poly([[hx - R * 0.34, hy + R * 0.08], [hx - R * 0.3, hy - R * 0.26], [hx - R * 0.05, hy - R * 0.4], [hx + R * 0.25, hy - R * 0.32], [hx + R * 0.36, hy - R * 0.08],
    [hx + R * 0.22, hy - R * 0.14], [hx + R * 0.12, hy - R * 0.02], [hx + R * 0.02, hy - R * 0.16], [hx - R * 0.12, hy + R * 0.02]], hair); // 매끈한 앞머리
  if (od) { // 뿔 달린 철가면(얼굴 앞쪽 절반)
    poly([[hx - R * 0.02, hy - R * 0.22], [hx + R * 0.33, hy - R * 0.18], [hx + R * 0.36, hy + R * 0.12], [hx + R * 0.18, hy + R * 0.3], [hx, hy + R * 0.2]], '#6a6f80');
    poly([[hx + R * 0.04, hy - R * 0.2], [hx - R * 0.06, hy - R * 0.55], [hx + R * 0.12, hy - R * 0.24]], '#2a2632');
    poly([[hx + R * 0.2, hy - R * 0.2], [hx + R * 0.28, hy - R * 0.56], [hx + R * 0.3, hy - R * 0.2]], '#2a2632');
    c.fillStyle = '#ff2a44'; c.fillRect(hx + R * 0.12, hy - R * 0.04 + look * R * 0.03, R * 0.2, R * 0.07); // 붉은 눈 틈
    c.fillStyle = '#3e4250'; c.fillRect(hx + R * 0.05, hy + R * 0.14, R * 0.22, R * 0.04);
  } else if (!ps.blink) {
    c.fillStyle = '#1d2236'; c.fillRect(hx + R * 0.14, hy - R * 0.02 + look * R * 0.03, R * 0.07, R * 0.12);
    c.fillStyle = '#5a8ad8'; c.fillRect(hx + R * 0.14, hy + R * 0.05 + look * R * 0.03, R * 0.07, R * 0.04);
  } else { c.fillStyle = '#1d2236'; c.fillRect(hx + R * 0.12, hy + R * 0.04, R * 0.1, R * 0.03); }
  // 검
  const L = R * 1.6, ca = Math.cos(SW.a), sa = Math.sin(SW.a);
  const blade = od ? '#2a0c14' : '#dfe7f2', edge = od ? '#ff3048' : '#ffffff', spine = od ? '#5a1020' : '#97a3b8';
  const charge = ps.phase === 'wind' ? ps.wind : 0;
  if (SW.smear) { // 휘두르는 잔상(반투명 부채꼴)
    const a0 = SW.smear.from, a1 = SW.a;
    c.beginPath(); c.moveTo(hand[0], hand[1]);
    c.arc(hand[0], hand[1], L * 1.05, Math.min(a0, a1), Math.max(a0, a1));
    c.closePath(); c.fillStyle = od ? 'rgba(255,48,72,0.62)' : 'rgba(200,230,255,0.62)'; c.fill();
  }
  line([[hand[0] - ca * R * 0.32, hand[1] - sa * R * 0.32], [hand[0], hand[1]]], R * 0.11, '#2b2230'); // 손잡이
  c.save(); c.translate(hand[0], hand[1]); c.rotate(SW.a);
  c.fillStyle = trim; c.fillRect(R * 0.02, -R * 0.17, R * 0.08, R * 0.34); // 코등이
  c.fillStyle = blade; c.beginPath(); c.moveTo(R * 0.1, -R * 0.08); c.lineTo(L, -R * 0.06); c.lineTo(L + R * 0.18, 0); c.lineTo(L, R * 0.07); c.lineTo(R * 0.1, R * 0.08); c.closePath(); c.fill();
  c.fillStyle = spine; c.fillRect(R * 0.1, -R * 0.08, L - R * 0.1, R * 0.04);
  c.fillStyle = edge; c.fillRect(R * 0.1, R * 0.04, L - R * 0.05, R * 0.04);
  if (charge > 0.2 || od) { c.fillStyle = od ? `rgba(255,42,68,${0.5 + 0.3 * Math.sin(t * 20)})` : `rgba(160,210,255,${charge})`; c.fillRect(R * 0.1, -R * 0.12, L, R * 0.04); }
  c.restore();
  // 앞 팔
  line([[R * 0.18 + lean * 0.6, shY + R * 0.08], [(R * 0.18 + hand[0]) / 2 + R * 0.05, (shY + hand[1]) / 2 + R * 0.12], [hand[0], hand[1]]], R * 0.19, col);
  circle(hand[0], hand[1], R * 0.1, skin);
}

// ---------- 도트 스프라이트 ----------
// 벡터 몸체를 저해상도로 그린 뒤 반투명 가장자리를 잘라 내고, 1px 윤곽선과
// 위쪽 하이라이트·아래쪽 그림자를 넣어 도트 스프라이트로 만든다.
let sprC = null, sprX = null, outC = null, outX = null;
function makeSprite(sid, form, facing, R, ps, rot = 0, sx = 1, sy = 1) {
  const size = Math.ceil(R * 6) + 4;
  if (!sprC) {
    sprC = document.createElement('canvas'); sprX = sprC.getContext('2d', { willReadFrequently: true });
    outC = document.createElement('canvas'); outX = outC.getContext('2d');
  }
  if (sprC.width !== size) { sprC.width = sprC.height = size; outC.width = outC.height = size; }
  sprX.setTransform(1, 0, 0, 1, 0, 0);
  sprX.clearRect(0, 0, size, size);
  const ax = Math.round(size / 2), ay = Math.round(size * 0.75);
  sprX.translate(ax, ay); sprX.rotate(rot); sprX.scale(sx, sy);
  drawBody(sprX, sid, form, facing, R, ps);
  sprX.setTransform(1, 0, 0, 1, 0, 0);
  const img = sprX.getImageData(0, 0, size, size), d = img.data, n = size * size;
  const op = new Uint8Array(n);
  for (let i = 0; i < n; i++) op[i] = d[i * 4 + 3] >= 120 ? 1 : 0;
  const out = outX.createImageData(size, size), o = out.data;
  const fl = clamp(ps.flash || 0, 0, 1);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const i = y * size + x, j = i * 4;
    if (op[i]) {
      let r = d[j], g = d[j + 1], b = d[j + 2];
      const up = y > 0 && op[i - size], dn = y < size - 1 && op[i + size];
      const up2 = y > 1 && op[i - 2 * size];
      let f = 0;
      if (!up) f = 0.28; else if (!up2) f = 0.12;
      if (!dn) f = -0.3;
      // 안쪽 경계: 아래 픽셀과 색이 크게 다르면 어두운 선
      if (dn && f === 0) {
        const k = j + size * 4, diff = Math.abs(d[k] - r) + Math.abs(d[k + 1] - g) + Math.abs(d[k + 2] - b);
        if (diff > 150 && (d[k] + d[k + 1] + d[k + 2]) < r + g + b) f = -0.18;
      }
      if (f > 0) { r += (255 - r) * f; g += (255 - g) * f; b += (255 - b) * f; }
      else if (f < 0) { r *= 1 + f; g *= 1 + f; b *= 1 + f; }
      // 색 단계 줄이기
      r = Math.round(r / 12) * 12; g = Math.round(g / 12) * 12; b = Math.round(b / 12) * 12;
      if (fl) { r += (255 - r) * fl; g += (255 - g) * fl; b += (255 - b) * fl; }
      o[j] = r; o[j + 1] = g; o[j + 2] = b; o[j + 3] = 255;
    } else if ((x > 0 && op[i - 1]) || (x < size - 1 && op[i + 1]) || (y > 0 && op[i - size]) || (y < size - 1 && op[i + size])) {
      const w = fl * 255;
      o[j] = 24 + w * 0.8; o[j + 1] = 18 + w * 0.8; o[j + 2] = 34 + w * 0.8; o[j + 3] = 255;
    }
  }
  outX.putImageData(out, 0, 0);
  return { c: outC, ax, ay };
}
function blit(ctx, spr, x, y) {
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(spr.c, Math.round(x - spr.ax), Math.round(y - spr.ay));
}
function drawBodyFx(c, sid, form, facing, R, ps) {
  blit(c, makeSprite(sid, form, facing, R, ps), 0, 0);
}

// ---------- 애니메이터 ----------
export class Animator {
  constructor() { this.reset(); }
  reset() {
    this.st = [this.fresh(), this.fresh()];
    this.parts = [];
    this.ghosts = [];
    this.exits = [];
    this.clock = 10;
    this.stopUntil = 0;
  }
  fresh() { return { x: null, y: null, vx: 0, vy: 0, speed: 0, walk: 0, dustAcc: 0, hitT: -1e9, kx: 0, ky: 0, entryT: -1e9, faintT: -1e9, key: null, species: null, form: null, odT: -1e9, ghostAcc: 0, blinkAt: 2 + Math.random() * 3, roll: 0 } }

  // 애니메이션 시계: 히트스톱 동안 거의 멈춘다
  now() { return this.clock; }
  hitstop(ms) { this.stopUntil = Math.max(this.stopUntil, performance.now() + ms); }

  spawn(n, x, y, opt) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * TAU, sp = (opt.speed ?? 2) * (0.4 + Math.random() * 0.8);
      this.parts.push({
        x, y, z: opt.z ?? 0.5, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, vz: (opt.vz ?? 1.5) * (0.5 + Math.random()),
        g: opt.g ?? 4, life: 0, max: (opt.life ?? 0.5) * (0.7 + Math.random() * 0.6), size: opt.size ?? 0.08, color: opt.color, kind: opt.kind || 'dot', ramp: opt.ramp,
      });
    }
  }

  // 타입별 적중 파편
  typeBurst(type, x, y, amt = 1) {
    const f = typeof type === 'object' ? fxOfMove(type) : fxOf(type), n = Math.round(10 * amt);
    const pick = () => f.cols[Math.random() < 0.35 ? 0 : 1];
    // 공통: 흰 섬광 파편
    this.spawn(Math.round(5 * amt), x, y, { color: '#ffffff', speed: 5, vz: 2, z: 0.7, life: 0.18, size: 0.06, kind: 'spark' });
    switch (f.hit) {
      case 'flame': for (let i = 0; i < n * 1.5; i++) this.spawn(1, x, y, { color: f.cols[1], ramp: f.ramp, speed: 2.5, vz: 2.5, g: -1, z: 0.6, life: 0.45, size: 0.15, kind: 'flame' }); break;
      case 'drop': this.spawn(n, x, y, { color: pick(), speed: 3, vz: 4, g: 12, z: 0.7, life: 0.5, size: 0.07, kind: 'drop' }); this.spawn(4, x, y, { color: '#ffffff', speed: 1, vz: 1, g: -1, z: 0.6, life: 0.5, size: 0.1, kind: 'bubble' }); break;
      case 'zap': this.spawn(Math.round(n * 0.8), x, y, { color: pick(), speed: 3, vz: 1.5, g: 0, z: 0.4 + Math.random(), life: 0.2, size: 0.06, kind: 'zap' }); this.spawn(n, x, y, { color: f.cols[1], speed: 5, vz: 2, z: 0.7, life: 0.3, size: 0.05, kind: 'spark' }); break;
      case 'leaf': this.spawn(n, x, y, { color: pick(), speed: 3, vz: 2.5, g: 2, z: 0.7, life: 0.7, size: 0.08, kind: 'leaf' }); break;
      case 'star': this.spawn(n, x, y, { color: pick(), speed: 2.5, vz: 1.5, g: 0, z: 0.8, life: 0.5, size: 0.08, kind: 'star' }); break;
      case 'shard': this.spawn(n, x, y, { color: pick(), speed: 4.5, vz: 3, g: 9, z: 0.7, life: 0.45, size: 0.07, kind: 'shard' }); break;
      case 'bubble': this.spawn(n, x, y, { color: pick(), speed: 1.5, vz: 1.5, g: -1, z: 0.6, life: 0.7, size: 0.1, kind: 'bubble' }); break;
      case 'smoke': this.spawn(n, x, y, { color: pick(), speed: 1.5, vz: 1, g: -0.5, z: 0.6, life: 0.6, size: 0.15, kind: 'smoke' }); break;
      default: this.spawn(n, x, y, { color: pick(), speed: 4, vz: 2.5, z: 0.7, life: 0.4, size: 0.08, kind: 'spark' });
    }
  }

  // 시뮬레이션 이벤트 → 연출
  onEvent(e, posOf, snap) {
    const n = this.now();
    if (e.type === 'hit') {
      const st = this.st[e.p];
      st.hitT = n;
      const ap = posOf(1 - e.p);
      const dx = e.x - ap.x, dy = e.y - ap.y, d = Math.hypot(dx, dy) || 1;
      const k = e.eff > 1 ? 0.4 : 0.22;
      st.kx = dx / d * k; st.ky = dy / d * k;
      if (MOVES[e.moveId]) this.typeBurst(MOVES[e.moveId], e.x, e.y, e.eff > 1 ? 1.7 : 1);
    } else if (e.type === 'residual') {
      const p = posOf(e.p);
      this.spawn(5, p.x, p.y, { color: e.kind === 'psn' ? '#c77dff' : '#7ddc85', speed: 0.6, vz: 1.5, g: -1, life: 0.7, size: 0.1, kind: 'bubble' });
    } else if (e.type === 'switch') {
      const st = this.st[e.p];
      const p = posOf(e.p);
      if (!e.forced && st.species) this.exits.push({ p: e.p, species: st.species, form: st.form, x: p.x, y: p.y, t0: n, facing: snap.players[e.p].actor?.facing ?? 0 });
      st.entryT = n; st.faintT = -1e9;
      this.spawn(14, p.x, p.y, { color: '#ffffff', speed: 3, vz: 0.5, g: 0, life: 0.35, size: 0.06 });
    } else if (e.type === 'ko') {
      this.st[e.p].faintT = n;
      const p = posOf(e.p);
      this.spawn(12, p.x, p.y, { color: '#9aa1b8', speed: 1.2, vz: 1, g: -0.5, life: 0.9, size: 0.16, kind: 'smoke' });
    } else if (e.type === 'overdrive') {
      this.st[e.p].odT = n;
      const p = posOf(e.p);
      if (e.species === 'kael') { // 가면 착용: 검붉은 불꽃이 회오리친다
        const f = TYPE_FX.Crimson;
        for (let i = 0; i < 60; i++) { const a = Math.random() * TAU, r = 0.3 + Math.random() * 0.8; this.parts.push({ x: p.x + Math.cos(a) * r, y: p.y + Math.sin(a) * r * 0.6, z: Math.random() * 1.6, vx: -Math.sin(a) * 3, vy: Math.cos(a) * 2, vz: 1.5 + Math.random() * 2, g: 0, life: 0, max: 0.7, size: 0.18, color: f.cols[1], ramp: f.ramp, kind: 'flame', drag: 0 }); }
      }
      this.spawn(30, p.x, p.y, { color: '#ffffff', speed: 5, vz: 3, life: 0.6, size: 0.08, kind: 'spark' });
      this.spawn(20, p.x, p.y, { color: '#ffd34d', speed: 3, vz: 4, life: 0.8, size: 0.07, kind: 'spark' });
    } else if (e.type === 'cast') {
      const mv = MOVES[e.moveId];
      const p = posOf(e.p);
      if (mv.arena.delivery === 'self') this.spawn(10, p.x, p.y, { color: '#ff9a7a', speed: 1.5, vz: 3, g: 1, life: 0.6, size: 0.06, kind: 'spark' });
    } else if (e.type === 'blink') {
      this.spawn(14, e.fx, e.fy, { color: '#ff9ed2', speed: 2, vz: 1, g: 0, life: 0.4, size: 0.07, kind: 'spark' });
      this.spawn(14, e.x, e.y, { color: '#ffffff', speed: 2, vz: 1, g: 0, life: 0.4, size: 0.07, kind: 'spark' });
    } else if (e.type === 'burst') {
      this.typeBurst(MOVES[e.moveId], e.x, e.y, 2.2);
      this.spawn(16, e.x, e.y, { color: '#8a8070', speed: e.r * 2, vz: 0.6, g: 0, z: 0.1, life: 0.6, size: 0.16, kind: 'smoke' });
    } else if (e.type === 'fizzle') {
      this.spawn(5, e.x, e.y, { color: '#cfd6e6', speed: 1.5, vz: 1, life: 0.25, size: 0.05 });
    }
  }

  // 매 프레임: 이동량으로 걷기 위상, 먼지, 잔상, 파티클 갱신
  tick(dt, snap, posOf, T) {
    const stopped = performance.now() < this.stopUntil;
    dt *= stopped ? 0.06 : 1;
    this.clock += dt;
    const n = this.now();
    this.effectFx(dt, snap, posOf, T);
    for (const p of [0, 1]) {
      const pl = snap.players[p], st = this.st[p];
      if (!pl.actor || !pl.team) continue;
      const m = pl.team[pl.active];
      const pos = posOf(p);
      const key = `${pl.active}:${m.species}`;
      if (st.key !== key) { if (st.key !== null && st.entryT < n - 0.05) st.entryT = n; st.key = key; st.x = pos.x; st.y = pos.y; }
      st.species = m.species; st.form = m.form;
      if (st.x === null) { st.x = pos.x; st.y = pos.y; }
      const dx = pos.x - st.x, dy = pos.y - st.y, dist = Math.hypot(dx, dy);
      st.x = pos.x; st.y = pos.y;
      const inst = dt > 0 ? Math.min(dist / dt, 20) : 0;
      st.speed += (inst - st.speed) * Math.min(1, dt * 12);
      if (dist < 1.5) { st.vx += (dx / Math.max(dt, 1e-3) - st.vx) * Math.min(1, dt * 10); st.vy += (dy / Math.max(dt, 1e-3) - st.vy) * Math.min(1, dt * 10); }
      st.walk += dist / 0.9 * Math.PI;
      // 발걸음 먼지
      if (st.speed > 1 && !pl.actor.dodging && m.species !== 'lumiseer') {
        st.dustAcc += dist;
        if (st.dustAcc > 0.7) { st.dustAcc = 0; this.spawn(2, pos.x, pos.y, { color: 'rgba(200,205,220,0.6)', speed: 0.4, vz: 0.4, g: 0.5, z: 0.05, life: 0.4, size: 0.1, kind: 'smoke' }); }
      }
      // 회피·돌진 잔상
      if (pl.actor.dodging || pl.actor.dashing) {
        st.ghostAcc += dt;
        if (st.ghostAcc > 0.03) { st.ghostAcc = 0; this.ghosts.push({ p, species: m.species, form: m.form, x: pos.x, y: pos.y, facing: pl.actor.facing, t0: n, col: pl.actor.dodging ? '#9cc8ff' : '#ffb27a' }); }
        if (pl.actor.dashing && Math.random() < 0.6) this.spawn(1, pos.x, pos.y, { color: '#ffffff', speed: 0.3, vz: 0.5, g: 0, z: 0.4, life: 0.2, size: 0.05 });
      }
      // 상태이상 파티클
      if (!m.fainted && m.status?.kind === 'par' && Math.random() < dt * 6) this.spawn(1, pos.x + (Math.random() - 0.5) * 0.8, pos.y, { color: '#ffe25a', speed: 0.5, vz: 1.5, z: 1 + Math.random(), life: 0.15, size: 0.06, kind: 'zap' });
      if (!m.fainted && m.status?.kind === 'psn' && Math.random() < dt * 4) this.spawn(1, pos.x + (Math.random() - 0.5) * 0.6, pos.y, { color: '#c77dff', speed: 0.2, vz: 0.6, g: -1, z: 1, life: 0.8, size: 0.07, kind: 'bubble' });
      if (!m.fainted && m.seed > 0 && Math.random() < dt * 3) this.spawn(1, pos.x, pos.y, { color: '#7ddc85', speed: 0.3, vz: 0.8, g: -0.5, z: 0.6, life: 0.6, size: 0.06, kind: 'leaf' });
      // 혈면 카엘: 몸에서 피어오르는 붉은·검은 기운
      if (!m.fainted && m.species === 'kael' && m.form === 'od' && Math.random() < dt * 28) {
        const f = TYPE_FX.Crimson;
        this.parts.push({ x: pos.x + (Math.random() - 0.5) * 0.9, y: pos.y + (Math.random() - 0.5) * 0.4, z: 0.1 + Math.random() * 1.2, vx: 0, vy: 0, vz: 1 + Math.random(), g: 0, life: 0, max: 0.5, size: 0.12, color: f.cols[1], ramp: f.ramp, kind: 'flame', drag: 0 });
      }
      // 시전 중 기운 모으기
      const lk = pl.actor.lock;
      if (lk && T < lk.activeAt && Math.random() < dt * 30) {
        const col = moveColor(MOVES[lk.moveId]);
        const a = Math.random() * TAU;
        this.parts.push({ x: pos.x + Math.cos(a) * 1.2, y: pos.y + Math.sin(a) * 1.2, z: 0.4 + Math.random() * 0.8, vx: -Math.cos(a) * 3, vy: -Math.sin(a) * 3, vz: 0, g: 0, life: 0, max: 0.3, size: 0.05, color: col, kind: 'dot' });
      }
      if (n > st.blinkAt + 0.12) st.blinkAt = n + 2 + Math.random() * 3.5;
    }
    for (const q of this.parts) {
      q.life += dt;
      q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; q.vz -= q.g * dt;
      if (q.drag !== 0) { q.vx *= 1 - dt * 2; q.vy *= 1 - dt * 2; }
      if (q.z < 0) { q.z = 0; q.vz *= -0.3; }
    }
    this.parts = this.parts.filter(q => q.life < q.max);
    this.ghosts = this.ghosts.filter(g => n - g.t0 < 0.22);
    this.exits = this.exits.filter(g => n - g.t0 < 0.35);
  }

  // 기술별 파티클: 투사체 꼬리, 화염 분사, 빔 불꽃, 충격파 파편, 포물선 탄 꼬리
  effectFx(dt, snap, posOf, T) {
    if (dt <= 0) return;
    for (const e of snap.effects) {
      const mv = MOVES[e.moveId];
      if (!mv) continue;
      const col = moveColor(mv), ar = mv.arena;
      if (e.kind === 'proj') {
        const f = fxOfMove(mv), kind = mv.cat === 'status' ? 'star' : f.trail;
        const rate = kind === 'flame' ? 90 : kind === 'dot' ? 60 : 35;
        if (Math.random() < dt * rate) this.parts.push({ x: e.x + (Math.random() - 0.5) * 0.15, y: e.y + (Math.random() - 0.5) * 0.15, z: 0.45 + (Math.random() - 0.5) * 0.15, vx: -Math.cos(e.dir) * 0.8 + (Math.random() - 0.5), vy: -Math.sin(e.dir) * 0.8 + (Math.random() - 0.5), vz: kind === 'flame' || kind === 'bubble' ? 0.6 : 0, g: 0, life: 0, max: kind === 'flame' ? 0.28 : 0.35, size: Math.max(0.06, Math.min(0.25, (e.radius || 0.2) * (kind === 'flame' ? 0.9 : 0.6))), color: mv.cat === 'status' ? '#ffffff' : f.cols[Math.random() < 0.4 ? 0 : 1], ramp: f.ramp, kind });
        if (mv.anim === 'wave') { // 검기: 초승달 양 끝에서 흩날리는 조각
          for (const sgn of [-1, 1]) if (Math.random() < dt * 40) { const a = e.dir + sgn * 1.3; this.parts.push({ x: e.x + Math.cos(a) * e.radius * 1.4, y: e.y + Math.sin(a) * e.radius * 1.4, z: 0.45, vx: -Math.cos(e.dir) * 2, vy: -Math.sin(e.dir) * 2, vz: 0.3, g: 0, life: 0, max: 0.3, size: 0.12, color: f.cols[1], ramp: f.ramp, kind: f.trail === 'flame' ? 'flame' : 'star' }); }
        }
      } else if (e.kind === 'cone') {
        const o = posOf(e.owner), half = (ar.angle / 2) * Math.PI / 180;
        const n = Math.floor(dt * 190 + Math.random());
        for (let i = 0; i < n; i++) {
          const a = e.dir + (Math.random() * 2 - 1) * half * 0.9, sp = ar.range / 0.35 * (0.45 + Math.random() * 0.75);
          const d0 = 0.4 + Math.random() * ar.range * 0.35;
          this.parts.push({ x: o.x + Math.cos(a) * d0, y: o.y + Math.sin(a) * d0, z: 0.5, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, vz: 0.3 + Math.random() * 0.6, g: -0.5, life: 0, max: 0.3 + Math.random() * 0.1, size: Math.random() < 0.3 ? 0.09 : 0.22, color: col, kind: 'flame', drag: 0 });
        }
      } else if (e.kind === 'beam') {
        const o = posOf(e.owner), len = e.len ?? ar.range;
        if (Math.random() < dt * 50) {
          const k = Math.random() * len;
          this.spawn(1, o.x + Math.cos(e.dir) * k, o.y + Math.sin(e.dir) * k, { color: Math.random() < 0.5 ? '#ffffff' : col, speed: 1.5, vz: 1, g: 0, z: 0.4, life: 0.25, size: 0.06, kind: 'spark' });
        }
        if (Math.random() < dt * 30) this.spawn(2, o.x + Math.cos(e.dir) * len, o.y + Math.sin(e.dir) * len, { color: col, speed: 2.5, vz: 1.5, z: 0.4, life: 0.3, size: 0.07, kind: 'spark' });
      } else if (e.kind === 'ring') {
        if (Math.random() < dt * 40) {
          const a = Math.random() * TAU;
          this.spawn(1, e.x + Math.cos(a) * e.r, e.y + Math.sin(a) * e.r, { color: col, speed: 1, vz: 2, z: 0.05, life: 0.35, size: 0.08, kind: 'spark' });
        }
      } else if (e.kind === 'zone' && ar.delivery === 'lob') {
        const total = ar.active, k = clamp(1 - (e.at - T) / total, 0, 1);
        const x = e.sx + (e.x - e.sx) * k, y = e.sy + (e.y - e.sy) * k, z = 0.5 + Math.sin(k * Math.PI) * 2.5;
        if (Math.random() < dt * 40) this.parts.push({ x, y, z, vx: 0, vy: 0, vz: 0, g: 0, life: 0, max: 0.3, size: 0.12, color: col, kind: 'smoke' });
      }
    }
  }

  // 플레이어 p의 현재 자세 계산
  pose(p, snap, T) {
    const n = this.now(), st = this.st[p], pl = snap.players[p], a = pl.actor;
    const ps = { t: n + p * 1.7, walk: st.walk, moving: clamp(st.speed / 4, 0, 1), wind: 0, release: 0, channel: 0, flash: 0, blink: n > st.blinkAt && n < st.blinkAt + 0.12 };
    const tf = { ox: 0, oy: 0, lift: 0, rot: 0, sx: 1, sy: 1, alpha: 1, scale: 1 };
    // 숨쉬기 + 걷기 통통
    const breathe = Math.sin(ps.t * 2.4) * 0.025;
    tf.sx += breathe * 0.6; tf.sy -= breathe * 0.6;
    tf.lift += Math.abs(Math.sin(st.walk)) * 0.1 * ps.moving;
    const vlen = Math.hypot(st.vx, st.vy);
    if (vlen > 0.5) tf.rot += clamp(st.vx / 6, -1, 1) * 0.14 * ps.moving;
    const fx = Math.cos(a.facing), fy = Math.sin(a.facing);
    // 시전: 선딜(웅크림·뒤로 젖힘) → 발동(앞으로 내지름·늘어남) → 후딜(복귀)
    const lk = a.lock;
    if (lk) {
      const mv = MOVES[lk.moveId], ar = mv.arena;
      ps.delivery = ar.delivery;
      ps.moveAnim = mv.anim || null;
      if (T < lk.activeAt) ps.phase = 'wind';
      else if (T - lk.activeAt < 160) ps.phase = 'strike';
      else { ps.phase = 'rec'; ps.rec = clamp((T - lk.activeAt - 160) / Math.max(1, lk.until - lk.activeAt - 160), 0, 1); }
      if (ar.delivery === 'dash' && a.dashing) { ps.phase = 'strike'; ps.release = 0.001; }
      if (T < lk.activeAt) {
        const k = easeIn(clamp((T - lk.start) / Math.max(1, lk.activeAt - lk.start), 0, 1));
        ps.wind = k;
        const deep = ar.delivery === 'dash' || ar.delivery === 'melee' ? 1.4 : ar.delivery === 'self' ? 0.6 : 1;
        tf.sy *= 1 - 0.16 * k * deep; tf.sx *= 1 + 0.1 * k * deep;
        tf.ox -= fx * 0.22 * k * deep; tf.oy -= fy * 0.22 * k * deep;
        tf.rot -= Math.sign(fx || 1) * 0.12 * k * deep;
        if (ar.delivery === 'self') tf.rot += Math.sin(ps.t * 18) * 0.25 * k; // 춤
        if (ar.delivery === 'ring') tf.scale *= 1 - 0.08 * k;
      } else {
        const since = T - lk.activeAt;
        const act = ar.channel ? (ar.active || 0) : 0;
        if (since < 160) {
          const r = since / 160;
          ps.release = 1 - r;
          const punch = Math.sin(r * Math.PI);
          tf.ox += fx * 0.3 * punch; tf.oy += fy * 0.3 * punch;
          tf.sx *= 1 + 0.18 * punch; tf.sy *= 1 - 0.1 * punch;
          tf.rot += Math.sign(fx || 1) * 0.15 * punch;
          if (ar.delivery === 'ring') tf.scale *= 1 + 0.15 * punch;
        }
        if (ar.channel && since < act) { ps.channel = 1; tf.ox += (Math.random() - 0.5) * 0.04; tf.sx *= 1.05; }
      }
    }
    if (a.dashing) { tf.sx *= 1.25; tf.sy *= 0.85; tf.rot += Math.sign(fx || 1) * 0.25; tf.lift += 0.05; }
    if (a.dodging) { // 구르기
      st.roll += 0.5;
      tf.rot += Math.sign(fx || 1) * Math.min(TAU, st.roll);
      tf.sy *= 0.8; tf.alpha = 0.75;
    } else st.roll = 0;
    if (T < a.invulnUntil) tf.alpha = Math.min(tf.alpha, 0.6);
    // 피격 반응: 번쩍임·밀림·찌그러짐·떨림
    const h = (n - st.hitT) / 0.25;
    if (h >= 0 && h < 1) {
      ps.flash = h < 0.35 ? 0.85 * (1 - h / 0.35) : 0;
      const e = 1 - easeOut(h);
      tf.ox += st.kx * e; tf.oy += st.ky * e;
      tf.sx *= 1 + 0.12 * e; tf.sy *= 1 - 0.12 * e;
      tf.ox += Math.sin(n * 90) * 0.04 * e;
    }
    // 등장: 빛기둥에서 튀어나옴
    const en = (n - st.entryT) / 0.3;
    if (en >= 0 && en < 1) { tf.scale *= Math.max(0.05, easeOutBack(en)); tf.lift += (1 - en) * 0.6; }
    // 오버드라이브 변신: 회전·맥동
    if (a.megaUntil > T) {
      const k = 1 - (a.megaUntil - T) / 300;
      tf.rot += Math.sin(k * TAU * 2) * 0.3; tf.scale *= 1 + Math.sin(k * Math.PI) * 0.25; tf.lift += Math.sin(k * Math.PI) * 0.4;
      ps.flash = Math.max(ps.flash, 0.5 + 0.5 * Math.sin(k * Math.PI * 6));
    }
    // 기절: 옆으로 쓰러지며 가라앉음
    const fa = (n - st.faintT) / 0.7;
    if (st.faintT > 0 && fa >= 0) {
      const k = clamp(fa, 0, 1);
      tf.rot = Math.sign(fx || 1) * -1.4 * easeOut(k); tf.alpha = 1 - k * 0.85; tf.sy *= 1 - 0.3 * k; tf.lift = 0;
    }
    return { ps, tf };
  }

  drawGround(ctx, P, S, K) { // 그림자 아래 파티클(먼지, 지면 고리)
    for (const q of this.parts) if (q.kind === 'smoke' && q.z < 0.2) this.drawPart(ctx, q, P, S);
  }
  drawFront(ctx, P, S) {
    for (const q of this.parts) if (!(q.kind === 'smoke' && q.z < 0.2)) this.drawPart(ctx, q, P, S);
  }
  drawPart(ctx, q, P, S) {
    const k = q.life / q.max;
    let [x, y] = P(q.x, q.y, q.z);
    x = Math.round(x); y = Math.round(y);
    const px = Math.max(1, Math.round(q.size * S));
    const sq = (xx, yy, w, col) => { ctx.fillStyle = col; ctx.fillRect(xx, yy, w, w); };
    // 모서리를 깎은 도트 덩어리
    const blob = (cx, cy, w, col) => {
      ctx.fillStyle = col;
      if (w < 3) { ctx.fillRect(cx - (w >> 1), cy - (w >> 1), w, w); return; }
      const h = w >> 1, c = w >= 5 ? 2 : 1;
      ctx.fillRect(cx - h + c, cy - h, w - 2 * c, w); ctx.fillRect(cx - h, cy - h + c, w, w - 2 * c);
      if (c === 2) ctx.fillRect(cx - h + 1, cy - h + 1, w - 2, w - 2);
    };
    ctx.globalAlpha = q.kind === 'smoke' ? 0.55 * (1 - k) : (k > 0.7 ? (1 - k) / 0.3 : 1);
    if (q.kind === 'zap') { // 지그재그 전기
      ctx.fillStyle = q.color;
      const pts = [[0, 0], [2, 1], [1, 2], [3, 3], [2, 4], [4, 5]];
      for (const [a, b] of pts) ctx.fillRect(x + a, y + b, 1, 1);
    } else if (q.kind === 'spark') { // 머리 + 꼬리 픽셀
      const l = Math.hypot(q.vx, q.vy * 0.72 - q.vz) || 1;
      const ux = -q.vx / l, uy = -(q.vy * 0.72 - q.vz) / l;
      sq(x, y, px, k < 0.3 ? '#ffffff' : q.color);
      for (let i = 1; i <= 3; i++) {
        ctx.globalAlpha = Math.max(0, (1 - k) * (1 - i * 0.28));
        sq(Math.round(x + ux * i * px), Math.round(y + uy * i * px), Math.max(1, px - (i > 1 ? 1 : 0)), q.color);
      }
    } else if (q.kind === 'flame') { // 흰 심→노랑→주황→빨강→연기 색 단계
      const ramp = q.ramp || ['#ffffff', '#fff1a8', '#ffd23a', q.color, '#c2361c', '#5a4a4a'];
      const col = ramp[Math.min(ramp.length - 1, Math.floor(k * ramp.length))];
      const w = Math.max(1, Math.round(px * (0.7 + k * 1.3)));
      blob(x, y, w, col);
      if (w >= 4 && k < 0.6) blob(x - 1, y - 1, Math.max(1, w >> 1), ramp[Math.max(0, Math.floor(k * ramp.length) - 1)]);
    } else if (q.kind === 'star') { // 십자 반짝임
      const tw = Math.sin(q.life * 30) > 0;
      ctx.fillStyle = q.color; ctx.fillRect(x, y - 1, 1, 3); ctx.fillRect(x - 1, y, 3, 1);
      if (tw && px > 1) { ctx.fillRect(x, y - 2, 1, 5); ctx.fillRect(x - 2, y, 5, 1); }
      ctx.fillStyle = '#ffffff'; ctx.fillRect(x, y, 1, 1);
    } else if (q.kind === 'drop') { // 물방울: 세로로 긴 2픽셀 + 하이라이트
      ctx.fillStyle = q.color; ctx.fillRect(x, y, 1, 2); ctx.fillRect(x + 1, y + 1, 1, 1);
      ctx.fillStyle = '#ffffff'; ctx.fillRect(x, y, 1, 1);
    } else if (q.kind === 'shard') { // 금속 파편: 회전하는 사선 조각
      const r = Math.floor(q.life * 20) % 3;
      ctx.fillStyle = q.color;
      if (r === 0) { ctx.fillRect(x, y, 2, 1); ctx.fillRect(x + 1, y + 1, 1, 1); }
      else if (r === 1) { ctx.fillRect(x, y, 1, 2); ctx.fillRect(x + 1, y, 1, 1); }
      else { ctx.fillRect(x, y, 1, 1); ctx.fillRect(x + 1, y + 1, 1, 1); }
      ctx.fillStyle = '#ffffff'; ctx.fillRect(x, y, 1, 1);
    } else if (q.kind === 'leaf') {
      ctx.fillStyle = q.color; ctx.fillRect(x, y, 2, 1);
      ctx.fillStyle = '#2f7a3d'; ctx.fillRect(x + (Math.sin(q.life * 8) > 0 ? 1 : 0), y + 1, 1, 1);
    } else if (q.kind === 'bubble') { // 속 빈 방울
      ctx.fillStyle = q.color;
      ctx.fillRect(x, y - 1, 1, 1); ctx.fillRect(x - 1, y, 1, 1); ctx.fillRect(x + 1, y, 1, 1); ctx.fillRect(x, y + 1, 1, 1);
      ctx.fillStyle = '#ffffff'; ctx.fillRect(x, y - 1, 1, 1);
    } else if (q.kind === 'smoke') {
      const w = Math.max(1, Math.round(px * (1 + k)));
      blob(x, y, w, q.color);
    } else {
      sq(x - (px >> 1), y - (px >> 1), px, q.color);
    }
    ctx.globalAlpha = 1;
  }

  // 잔상·퇴장 연출(몬스터 본체보다 먼저 그림)
  drawGhosts(ctx, P, S) {
    const n = this.now();
    for (const g of this.ghosts) {
      const k = (n - g.t0) / 0.22;
      const [x, y] = P(g.x, g.y);
      ctx.save(); ctx.globalAlpha = 0.45 * (1 - k);
      blit(ctx, makeSprite(g.species, g.form, g.facing, S * 0.62, { ...REST, flash: 0.75 }), x, y);
      ctx.restore();
    }
    for (const g of this.exits) { // 교체로 나가는 몬스터: 빛으로 줄어들며 위로
      const k = (n - g.t0) / 0.35;
      const [x, y] = P(g.x, g.y, k * 0.8);
      ctx.save(); ctx.globalAlpha = 1 - k;
      blit(ctx, makeSprite(g.species, g.form, g.facing, S * 0.62, { ...REST, flash: Math.min(1, k * 2) }, 0, 1 - k * 0.9, 1 - k * 0.9), x, y);
      ctx.restore();
    }
  }

  // 등장 빛기둥
  drawEntry(ctx, p, P, S, K) {
    const n = this.now(), st = this.st[p];
    const k = (n - st.entryT) / 0.45;
    if (k < 0 || k > 1 || st.x === null) return;
    const [x, y] = P(st.x, st.y);
    const w = S * 0.9 * (1 - k * 0.6);
    const g = ctx.createLinearGradient(0, y - S * 4, 0, y);
    g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(1, `rgba(255,255,255,${0.7 * (1 - k)})`);
    ctx.fillStyle = g; ctx.fillRect(x - w / 2, y - S * 4, w, S * 4);
    ctx.beginPath(); ctx.ellipse(x, y, S * (0.6 + k * 1.4), S * (0.6 + k * 1.4) * K, 0, 0, TAU);
    ctx.strokeStyle = `rgba(255,255,255,${1 - k})`; ctx.lineWidth = 1.5; ctx.stroke();
  }

  // 오버드라이브 형태의 상시 오라
  drawAura(ctx, p, x, y, S, form, species) {
    if (form !== 'od') return;
    const n = this.now();
    const col = species === 'pyrowyrm' ? '#3fb6ff' : '#cfe3ff';
    for (let i = 0; i < 3; i++) {
      const a = n * 2 + i * TAU / 3;
      const qx = Math.round(x + Math.cos(a) * S * 0.75), qy = Math.round(y - S * 0.7 + Math.sin(a * 1.3) * S * 0.4);
      ctx.fillStyle = col; ctx.fillRect(qx - 1, qy, 3, 1); ctx.fillRect(qx, qy - 1, 1, 3);
    }
  }
}

// 자세를 적용해 도트 스프라이트로 그리기(ctx는 저해상도 캔버스)
export function drawPosed(ctx, sid, form, sx, sy, facing, R, S, pose) {
  const { ps, tf } = pose;
  const spr = makeSprite(sid, form, facing, R, ps, tf.rot, tf.sx * tf.scale, tf.sy * tf.scale);
  ctx.save();
  ctx.globalAlpha = tf.alpha;
  blit(ctx, spr, sx + tf.ox * S, sy + tf.oy * S * 0.72 - tf.lift * S);
  ctx.restore();
}
