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
    default: circle(0, bodyY, R, col);
  }
  c.restore();
}

// 번쩍임은 몸 모양에만 칠하도록 별도 캔버스에서 합성
let scratch = null;
function drawBodyFx(c, sid, form, facing, R, ps) {
  if (!(ps.flash > 0)) { drawBody(c, sid, form, facing, R, ps); return; }
  const size = Math.ceil(R * 6);
  if (!scratch) scratch = document.createElement('canvas');
  if (scratch.width < size) { scratch.width = size; scratch.height = size; }
  const x = scratch.getContext('2d');
  x.setTransform(1, 0, 0, 1, 0, 0);
  x.clearRect(0, 0, scratch.width, scratch.height);
  x.translate(size / 2, size * 0.75);
  drawBody(x, sid, form, facing, R, ps);
  x.setTransform(1, 0, 0, 1, 0, 0);
  x.globalCompositeOperation = 'source-atop';
  x.fillStyle = `rgba(255,255,255,${clamp(ps.flash, 0, 1)})`;
  x.fillRect(0, 0, size, size);
  x.globalCompositeOperation = 'source-over';
  c.drawImage(scratch, 0, 0, size, size, -size / 2, -size * 0.75, size, size);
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
        g: opt.g ?? 4, life: 0, max: (opt.life ?? 0.5) * (0.7 + Math.random() * 0.6), size: opt.size ?? 0.08, color: opt.color, kind: opt.kind || 'dot',
      });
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
      const col = TYPE_COLOR[MOVES[e.moveId]?.type] || '#fff';
      this.spawn(e.eff > 1 ? 16 : 9, e.x, e.y, { color: col, speed: 4, vz: 2.5, life: 0.45, size: 0.09, kind: 'spark' });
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
      this.spawn(22, e.x, e.y, { color: TYPE_COLOR[MOVES[e.moveId].type], speed: e.r * 2.5, vz: 2, life: 0.5, size: 0.1, kind: 'spark' });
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
      // 시전 중 기운 모으기
      const lk = pl.actor.lock;
      if (lk && T < lk.activeAt && Math.random() < dt * 30) {
        const col = TYPE_COLOR[MOVES[lk.moveId].type];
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
      const col = TYPE_COLOR[mv.type], ar = mv.arena;
      if (e.kind === 'proj') {
        if (Math.random() < dt * 60) this.parts.push({ x: e.x + (Math.random() - 0.5) * 0.1, y: e.y + (Math.random() - 0.5) * 0.1, z: 0.45, vx: -Math.cos(e.dir) * 0.5, vy: -Math.sin(e.dir) * 0.5, vz: 0, g: 0, life: 0, max: 0.22, size: (e.radius || 0.2) * 0.7, color: mv.cat === 'status' ? '#ffffff' : col, kind: 'dot' });
      } else if (e.kind === 'cone') {
        const o = posOf(e.owner), half = (ar.angle / 2) * Math.PI / 180;
        const n = Math.round(dt * 140);
        for (let i = 0; i < n; i++) {
          const a = e.dir + (Math.random() * 2 - 1) * half * 0.9, sp = ar.range / 0.35 * (0.7 + Math.random() * 0.4);
          this.parts.push({ x: o.x + Math.cos(e.dir) * 0.5, y: o.y + Math.sin(e.dir) * 0.5, z: 0.5, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, vz: 0.3, g: 0, life: 0, max: 0.33, size: 0.12, color: Math.random() < 0.3 ? '#fff1a8' : col, kind: 'flame', drag: 0 });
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
    const [x, y] = P(q.x, q.y, q.z);
    ctx.globalAlpha = (1 - k) * (q.kind === 'smoke' ? 0.5 : 1);
    ctx.fillStyle = q.color;
    if (q.kind === 'zap') {
      ctx.strokeStyle = q.color; ctx.lineWidth = 2; ctx.beginPath();
      ctx.moveTo(x, y); ctx.lineTo(x + S * 0.12, y + S * 0.08); ctx.lineTo(x + S * 0.02, y + S * 0.16); ctx.lineTo(x + S * 0.16, y + S * 0.26); ctx.stroke();
    } else if (q.kind === 'spark') {
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - q.vx * S * 0.04, y - q.vy * S * 0.03 + q.vz * S * 0.03);
      ctx.strokeStyle = q.color; ctx.lineWidth = Math.max(1.5, q.size * S * 0.6); ctx.lineCap = 'round'; ctx.stroke();
    } else if (q.kind === 'flame') {
      ctx.globalCompositeOperation = 'lighter';
      ctx.beginPath(); ctx.arc(x, y, Math.max(2, q.size * S * (0.6 + k * 1.6)), 0, TAU); ctx.fill();
      ctx.globalCompositeOperation = 'source-over';
    } else if (q.kind === 'leaf') {
      ctx.beginPath(); ctx.ellipse(x, y, q.size * S, q.size * S * 0.5, q.life * 6, 0, TAU); ctx.fill();
    } else {
      ctx.beginPath(); ctx.arc(x, y, Math.max(1, q.size * S * (q.kind === 'smoke' ? 1 + k : 1)), 0, TAU); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  // 잔상·퇴장 연출(몬스터 본체보다 먼저 그림)
  drawGhosts(ctx, P, S) {
    const n = this.now();
    for (const g of this.ghosts) {
      const k = (n - g.t0) / 0.22;
      const [x, y] = P(g.x, g.y);
      ctx.save(); ctx.globalAlpha = 0.35 * (1 - k);
      ctx.translate(x, y);
      drawBodyFx(ctx, g.species, g.form, g.facing, S * 0.62, { ...REST, flash: 0.7 });
      ctx.restore();
    }
    for (const g of this.exits) { // 교체로 나가는 몬스터: 빛으로 줄어들며 위로
      const k = (n - g.t0) / 0.35;
      const [x, y] = P(g.x, g.y, k * 0.8);
      ctx.save(); ctx.globalAlpha = 1 - k;
      ctx.translate(x, y); ctx.scale(1 - k * 0.9, 1 - k * 0.9);
      drawBodyFx(ctx, g.species, g.form, g.facing, S * 0.62, { ...REST, flash: Math.min(1, k * 2) });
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
    ctx.strokeStyle = `rgba(255,255,255,${1 - k})`; ctx.lineWidth = 3; ctx.stroke();
  }

  // 오버드라이브 형태의 상시 오라
  drawAura(ctx, p, x, y, S, form, species) {
    if (form !== 'od') return;
    const n = this.now();
    const col = species === 'pyrowyrm' ? '#3fb6ff' : '#cfe3ff';
    for (let i = 0; i < 3; i++) {
      const a = n * 2 + i * TAU / 3;
      ctx.beginPath(); ctx.arc(x + Math.cos(a) * S * 0.75, y - S * 0.7 + Math.sin(a * 1.3) * S * 0.4, S * 0.07, 0, TAU);
      ctx.fillStyle = col; ctx.globalAlpha = 0.7; ctx.fill(); ctx.globalAlpha = 1;
    }
  }
}

// 자세를 적용해 그리기
export function drawPosed(ctx, sid, form, sx, sy, facing, R, S, pose) {
  const { ps, tf } = pose;
  ctx.save();
  ctx.globalAlpha = tf.alpha;
  ctx.translate(sx + tf.ox * S, sy + tf.oy * S * 0.72 - tf.lift * S);
  ctx.rotate(tf.rot);
  ctx.scale(tf.sx * tf.scale, tf.sy * tf.scale);
  drawBodyFx(ctx, sid, form, facing, R, ps);
  ctx.restore();
}
