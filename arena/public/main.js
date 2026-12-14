import { Game, moveSpeedOf, rayClip } from './shared/game.js';
import { Bot } from './shared/bot.js';
import { CONFIG, ARENA, SPECIES, MOVES, ABILITIES, TYPES, ROSTER, calcStats } from './shared/data.js';

const $ = id => document.getElementById(id);
const cv = $('game'), ctx = cv.getContext('2d');
let W = 0, H = 0, DPR = 1;
function resize() {
  DPR = window.devicePixelRatio || 1;
  W = innerWidth; H = innerHeight;
  cv.width = W * DPR; cv.height = H * DPR;
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
}
addEventListener('resize', resize);
resize();

const TYPE_COLOR = {
  Normal: '#c8c3b0', Fire: '#ff7a2f', Water: '#4aa3ff', Electric: '#ffd93b', Grass: '#56c46a', Ice: '#9be6ff',
  Poison: '#b46ad6', Flying: '#a8b8ff', Psychic: '#ff5fa2', Bug: '#9cc531', Dragon: '#7b6cff', Dark: '#8a7466',
  Steel: '#b8c2cf', Fairy: '#ffa6d8',
};
const CAT = { physical: '물리', special: '특수', status: '변화' };
const KEYS = ['좌클릭', '우클릭', 'Q', 'E'];
const STATUS_NAME = { par: '마비', psn: '독' };

// ---------------- 상태 ----------------
let transport = null;
let snap = null, snapAt = 0;
const buffer = []; // 보간용 [{at, s}]
let pending = [], seq = 1, rtt = 0;
let myName = () => ($('name').value.trim() || '나');
const floaters = []; // 떠오르는 글자
const banners = []; // 특성 배너
const flashes = []; // 차단·무효 연출
let toastTimer = 0;
let pred = null; // 자기 위치 예측
let pickSel = [];
let pickBuiltFor = null;
let lastReady = {};

// ---------------- 소리 ----------------
let actx = null;
function beep(freq, dur = 0.08, type = 'sine', vol = 0.08, slide = 0) {
  try {
    actx = actx || new AudioContext();
    const o = actx.createOscillator(), g = actx.createGain();
    o.type = type; o.frequency.value = freq;
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), actx.currentTime + dur);
    g.gain.value = vol;
    g.gain.exponentialRampToValueAtTime(0.0001, actx.currentTime + dur);
    o.connect(g); g.connect(actx.destination);
    o.start(); o.stop(actx.currentTime + dur);
  } catch { /* 소리 없음 */ }
}
const SFX = {
  blocked: () => { beep(1400, 0.12, 'triangle', 0.07); setTimeout(() => beep(2100, 0.15, 'triangle', 0.06), 40); },
  immune: () => beep(110, 0.18, 'square', 0.06, -40),
  hit: () => beep(240, 0.07, 'sawtooth', 0.05, -120),
  ready: () => beep(880, 0.04, 'sine', 0.04),
  ko: () => beep(400, 0.5, 'sawtooth', 0.06, -330),
  switch: () => beep(500, 0.12, 'sine', 0.05, 500),
  ability: () => beep(660, 0.1, 'triangle', 0.05, 200),
};

function toast(msg) {
  const el = $('toast');
  el.textContent = msg; el.style.display = 'block';
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => (el.style.display = 'none'), 1400);
}
function notice(msg, ms = 4000) {
  const el = $('notice');
  el.textContent = msg; el.style.display = 'block';
  setTimeout(() => (el.style.display = 'none'), ms);
}

// ---------------- 전송 ----------------
function startLocal() {
  const g = new Game({ names: [myName(), '봇'], seed: (Math.random() * 1e9) | 0 });
  const bot = new Bot(1, (Math.random() * 1e6) | 0);
  let acc = 0, last = performance.now(), botAcc = 0;
  transport = {
    kind: 'local',
    send(input, cmds) { g.setInput(0, input); for (const c of cmds) g.submit(0, c); },
    frame(now) {
      acc += Math.min(now - last, 250); last = now;
      while (acc >= CONFIG.tickMs) {
        acc -= CONFIG.tickMs;
        g.step();
        botAcc += CONFIG.tickMs;
        if (botAcc >= 50) {
          botAcc = 0;
          const r = bot.update(g.snapshot(1));
          g.setInput(1, r.input);
          for (const c of r.cmds) g.submit(1, c);
        }
      }
      onSnap(g.snapshot(0), now);
    },
    close() {},
  };
  showScreen(null);
}

function wsUrl() { return (location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host; }
function startNet(first) {
  const ws = new WebSocket(wsUrl());
  let joined = false, lastInput = 0;
  transport = {
    kind: 'net', ws,
    send(input, cmds) {
      const now = performance.now();
      if (ws.readyState !== 1 || (now - lastInput < 16 && !cmds.length)) return;
      lastInput = now;
      ws.send(JSON.stringify({ type: 'input', i: input, cmds })); // 미확인 명령은 매번 재전송, 서버가 seq로 중복 제거
    },
    frame() {},
    close() { ws.close(); },
  };
  ws.onopen = () => ws.send(JSON.stringify(first));
  ws.onmessage = ev => {
    const m = JSON.parse(ev.data);
    if (m.type === 'joined') {
      joined = true;
      try { sessionStorage.setItem('arena', JSON.stringify({ code: m.code, token: m.token })); } catch { /* 무시 */ }
      if (m.seat === 0 && !snap) { $('roomCode').textContent = m.code; showScreen('lobby'); }
      if (m.reconnected) notice('다시 연결되었습니다.');
    } else if (m.type === 'snap') onSnap(m.s, performance.now());
    else if (m.type === 'pong') rtt = rtt ? rtt * 0.8 + (performance.now() - m.c) * 0.2 : performance.now() - m.c;
    else if (m.type === 'notice') notice(m.msg);
    else if (m.type === 'error') { $('netHint').textContent = m.msg; sessionStorage.removeItem('arena'); transport = null; snap = null; showScreen('menu'); }
  };
  ws.onerror = () => { if (!joined) $('netHint').textContent = '서버에 연결할 수 없습니다. 이 페이지가 아레나 서버에서 열렸는지 확인하세요.'; };
  ws.onclose = () => {
    if (!joined || !snap || snap.phase === 'ended') return;
    // 재접속 시도(서버는 최대 15 s 기다림)
    const saved = JSON.parse(sessionStorage.getItem('arena') || 'null');
    if (!saved) return;
    notice('연결이 끊겼습니다. 다시 연결하는 중…', 15000);
    setTimeout(() => startNet({ type: 'join', code: saved.code, token: saved.token }), 1000);
  };
  setInterval(() => { if (ws.readyState === 1) ws.send(JSON.stringify({ type: 'ping', c: performance.now() })); }, 1000);
}

function queueCmd(c) { c.seq = seq++; pending.push(c); }

// ---------------- 스냅샷 처리 ----------------
function onSnap(s, now) {
  snap = s; snapAt = now;
  buffer.push({ at: now, s });
  while (buffer.length > 12) buffer.shift();
  pending = pending.filter(c => c.seq > (s.ack || 0));
  for (const e of s.events) handleEvent(e);
  updateScreens();
}

function estT() {
  if (!snap) return 0;
  if (snap.phase !== 'battle' || snap.paused) return snap.t;
  return snap.t + Math.min(performance.now() - snapAt, 200);
}

function actorPos(p) {
  const a = snap?.players[p]?.actor;
  if (!a) return { x: 0, y: 0 };
  if (p === snap.you && pred) return pred;
  return interpActor(p) || a;
}

function handleEvent(e) {
  const me = snap.you;
  const posOf = p => actorPos(p);
  switch (e.type) {
    case 'reject': toast(e.msg); break;
    case 'hit': {
      let label = String(e.damage);
      floaters.push({ x: e.x, y: e.y, text: label, color: e.eff > 1 ? '#ffd34d' : e.eff < 1 ? '#c9cfdd' : '#ffffff', big: e.eff > 1, born: performance.now() });
      if (e.eff > 1) floaters.push({ x: e.x, y: e.y - 0.6, text: '효과 굉장!', color: '#ffd34d', born: performance.now(), small: true });
      if (e.eff < 1) floaters.push({ x: e.x, y: e.y - 0.6, text: '효과 별로', color: '#9aa1b8', born: performance.now(), small: true });
      SFX.hit();
      break;
    }
    case 'blocked':
      flashes.push({ kind: e.reason === 'protect' ? 'protect' : 'dodge', x: e.x, y: e.y, born: performance.now() });
      floaters.push({ x: e.x, y: e.y, text: e.reason === 'protect' ? '차단' : '회피', color: '#ffffff', born: performance.now(), small: true });
      SFX.blocked();
      break;
    case 'immune': {
      const pp = e.x != null ? e : posOf(e.p);
      flashes.push({ kind: 'immune', x: pp.x, y: pp.y, born: performance.now() });
      floaters.push({ x: pp.x, y: pp.y, text: '효과 없음', color: '#8b93a8', born: performance.now(), small: true });
      SFX.immune();
      break;
    }
    case 'ability': {
      const ab = ABILITIES[e.ability];
      if (!ab) break;
      const recent = banners.find(b => b.p === e.p && b.text === ab.name && performance.now() - b.born < 600);
      if (!recent) { banners.push({ p: e.p, text: ab.name, born: performance.now() }); if (!e.quiet) SFX.ability(); }
      break;
    }
    case 'status': {
      const pp = posOf(e.p);
      floaters.push({ x: pp.x, y: pp.y - 0.4, text: e.kind === 'seed' ? '씨앗!' : `${STATUS_NAME[e.kind]}!`, color: e.kind === 'par' ? '#ffd93b' : e.kind === 'psn' ? '#c77dff' : '#7ddc85', born: performance.now(), small: true });
      break;
    }
    case 'residual': {
      const pp = posOf(e.p);
      floaters.push({ x: pp.x, y: pp.y, text: String(e.amount), color: e.kind === 'psn' ? '#c77dff' : '#7ddc85', born: performance.now(), small: true });
      break;
    }
    case 'recoil': {
      const pp = posOf(e.p);
      floaters.push({ x: pp.x, y: pp.y, text: `반동 ${e.amount}`, color: '#ff9a7a', born: performance.now(), small: true });
      break;
    }
    case 'ko': SFX.ko(); break;
    case 'switch': SFX.switch(); if (e.p === me) pred = null; break;
    case 'overdrive': banners.push({ p: e.p, text: '오버드라이브!', born: performance.now(), big: true }); SFX.ability(); break;
    case 'blink': if (e.p === me) pred = null; break;
    default: break;
  }
}

// ---------------- 화면 ----------------
function showScreen(id) {
  for (const s of ['menu', 'lobby', 'pick', 'replace', 'result']) $(s).classList.toggle('on', s === id);
}

function typeBadges(types) {
  return types.map(t => `<span class="type" style="background:${TYPE_COLOR[t]}">${TYPES[t]}</span>`).join('');
}

function buildPick() {
  const grid = $('pickGrid');
  grid.innerHTML = '';
  pickSel = [];
  snap.players[snap.you].roster.forEach((sid, i) => {
    const sp = SPECIES[sid], f = sp.forms.base, st = calcStats(f.base);
    const el = document.createElement('div');
    el.className = 'mon';
    const moves = sp.moves.map((m, k) => {
      const mv = MOVES[m];
      return `${KEYS[k]} <b>${mv.name}</b> ${TYPES[mv.type]}·${CAT[mv.cat]}${mv.arena.power ? ` ${mv.arena.power}${mv.arena.hits ? '×' + mv.arena.hits.length : ''}` : ''} · ${mv.arena.cooldown / 1000}s`;
    }).join('<br>');
    const od = sp.forms.od ? `<br>오버드라이브 → <b>${sp.forms.od.name}</b> ${typeBadges(sp.forms.od.types)} ${ABILITIES[sp.forms.od.ability].name}` : '';
    el.innerHTML = `<div class="row" style="margin:0 0 6px"><canvas width="64" height="64"></canvas><div><h3>${sp.name}</h3>${typeBadges(f.types)}</div></div>
      <div class="t">HP ${st.hp} · 공 ${st.atk} · 방 ${st.def} · 특공 ${st.spa} · 특방 ${st.spd} · 스피드 ${st.spe}<br>
      특성 <b>${ABILITIES[f.ability].name}</b>: ${ABILITIES[f.ability].desc}<br>${moves}${od}</div>`;
    const c = el.querySelector('canvas').getContext('2d');
    drawMon(c, sid, 'base', 32, 50, 0, 22, {});
    el.onclick = () => {
      if (snap.players[snap.you].picked) return;
      const k = pickSel.indexOf(i);
      if (k >= 0) pickSel.splice(k, 1); else if (pickSel.length < 3) pickSel.push(i);
      renderPickSel();
    };
    grid.appendChild(el);
  });
  renderPickSel();
}
function renderPickSel() {
  [...$('pickGrid').children].forEach((el, i) => {
    const k = pickSel.indexOf(i);
    el.classList.toggle('sel', k >= 0);
    el.querySelector('.badge')?.remove();
    if (k >= 0) { const b = document.createElement('div'); b.className = 'badge'; b.textContent = k + 1; el.appendChild(b); }
  });
  $('btnPick').disabled = pickSel.length !== 3 || snap.players[snap.you].picked;
}
$('btnPick').onclick = () => { if (pickSel.length === 3) { queueCmd({ type: 'pick', order: pickSel.slice() }); $('btnPick').disabled = true; } };

function updateScreens() {
  const s = snap, me = s.players[s.you], op = s.players[1 - s.you];
  if (s.phase === 'pick') {
    if (pickBuiltFor !== s.players[0].roster.join() + s.you + (s.t === 0 ? 'x' : '')) { buildPick(); pickBuiltFor = s.players[0].roster.join() + s.you + (s.t === 0 ? 'x' : ''); }
    showScreen('pick');
    $('pickTimer').textContent = `${Math.ceil(s.phaseRemain / 1000)} s`;
    $('pickOpp').textContent = op.picked ? '상대 선택 완료.' : '';
    $('pickState').textContent = me.picked ? '확정됨. 상대를 기다립니다.' : '';
    if (me.picked) $('btnPick').disabled = true;
    return;
  }
  pickBuiltFor = null;
  if (s.phase === 'replace' && me.needsReplace) {
    if (!$('replace').classList.contains('on')) {
      const box = $('repOpts');
      box.innerHTML = '';
      me.team.forEach((m, i) => {
        if (!m || m.fainted) return;
        const b = document.createElement('button');
        b.textContent = `${i + 1}. ${monName(m)} (${m.hp}/${m.maxHp})`;
        b.onclick = () => queueCmd({ type: 'replace', slot: i });
        box.appendChild(b);
      });
    }
    showScreen('replace');
    $('repTimer').textContent = `${(s.phaseRemain / 1000).toFixed(1)} s`;
    return;
  }
  if (s.phase === 'ended') {
    showScreen('result');
    const r = s.result;
    $('resTitle').textContent = r.winner === null ? '무승부' : r.winner === s.you ? '승리' : '패배';
    $('resReason').textContent = r.reason;
    $('resWait').textContent = s.rematch[s.you] ? (s.rematch[1 - s.you] ? '' : '상대의 재대결 수락을 기다립니다.') : (s.rematch[1 - s.you] ? '상대가 재대결을 원합니다.' : '');
    return;
  }
  showScreen(null);
}
$('btnRematch').onclick = () => queueCmd({ type: 'rematch' });
$('btnMenu').onclick = () => { transport?.close(); transport = null; snap = null; buffer.length = 0; sessionStorage.removeItem('arena'); showScreen('menu'); };

function monName(m) {
  const sp = SPECIES[m.species];
  return m.form === 'od' ? sp.forms.od.name : sp.name;
}

// ---------------- 입력 ----------------
const keys = new Set();
let mouse = { x: W / 2, y: H / 2 };
addEventListener('keydown', e => {
  if (document.activeElement && document.activeElement.tagName === 'INPUT') return;
  if (e.repeat) return;
  keys.add(e.code);
  if (!snap) return;
  const map = { KeyQ: 2, KeyE: 3 };
  if (e.code in map) cmdMove(map[e.code]);
  else if (e.code === 'Space') { e.preventDefault(); cmdDodge(); }
  else if (/^Digit[123]$/.test(e.code)) cmdSlot(Number(e.code.slice(5)) - 1);
  else if (e.code === 'KeyR') cmdMega();
});
addEventListener('keyup', e => keys.delete(e.code));
addEventListener('blur', () => keys.clear());
cv.addEventListener('mousemove', e => { mouse = { x: e.clientX, y: e.clientY }; });
cv.addEventListener('mousedown', e => { if (e.button === 0) cmdMove(0); else if (e.button === 2) cmdMove(1); });
cv.addEventListener('contextmenu', e => e.preventDefault());

function inBattle() { return snap && snap.phase === 'battle'; }
function myMon() { const me = snap.players[snap.you]; return me.team?.[me.active]; }
function busyLocal() {
  const a = snap.players[snap.you].actor, T = estT();
  if (!a) return '행동 중';
  if (T < a.protectUntil) return '진입 보호 중';
  if ((a.lock && T < a.lock.until) || a.dodging || a.dashing || a.megaUntil > T) return '행동 중';
  return null;
}
// 즉시 로컬 피드백: 확실히 거부될 입력은 보내지 않는다(거부된 명령은 아무것도 소모하지 않음)
function cmdMove(slot) {
  if (!inBattle()) return;
  const m = myMon(), id = SPECIES[m.species].moves[slot], mv = MOVES[id], T = estT();
  const ready = m.cd[id] || 0;
  if (ready - T > 50) return toast(`${mv.name} 준비까지 ${((ready - T) / 1000).toFixed(1)} s`);
  queueCmd({ type: 'move', slot });
}
function cmdDodge() {
  if (!inBattle()) return;
  const m = myMon(), T = estT();
  if (m.dodgeReadyAt - T > 50) return toast(`회피 가능까지 ${((m.dodgeReadyAt - T) / 1000).toFixed(1)} s`);
  queueCmd({ type: 'dodge' });
}
function cmdSlot(slot) {
  const me = snap.players[snap.you];
  if (snap.phase === 'replace' && me.needsReplace) { queueCmd({ type: 'replace', slot }); return; }
  if (!inBattle()) return;
  const T = estT();
  if (slot === me.active) return toast('이미 나와 있음');
  if (me.team[slot].fainted) return toast('기절한 몬스터');
  if (me.switchReadyAt - T > 50) return toast(`교체 가능까지 ${((me.switchReadyAt - T) / 1000).toFixed(1)} s`);
  queueCmd({ type: 'switch', slot });
}
function cmdMega() {
  if (!inBattle()) return;
  const me = snap.players[snap.you], m = myMon();
  if (me.megaUsed) return toast('오버드라이브 사용됨');
  if (!SPECIES[m.species].forms.od || m.form === 'od') return toast('이 몬스터는 오버드라이브할 수 없음');
  queueCmd({ type: 'mega' });
}

function currentInput() {
  let mx = 0, my = 0;
  if (keys.has('KeyW')) my -= 1;
  if (keys.has('KeyS')) my += 1;
  if (keys.has('KeyA')) mx -= 1;
  if (keys.has('KeyD')) mx += 1;
  const l = Math.hypot(mx, my);
  if (l > 0) { mx /= l; my /= l; }
  const w = unproj(mouse.x, mouse.y);
  return { mx, my, ax: w.x, ay: w.y };
}

// ---------------- 투영 ----------------
const K = 0.72; // 쿼터뷰 세로 압축
let S = 30, OX = 0, OY = 0;
function layout() {
  S = Math.min(W / 25.5, (H - 170) / (16.8 * K));
  OX = W / 2; OY = (H - 120) / 2 + 20;
}
const P = (x, y, z = 0) => [OX + x * S, OY + y * S * K - z * S];
function unproj(sx, sy) { return { x: (sx - OX) / S, y: (sy - OY) / (S * K) }; }

// ---------------- 보간·예측 ----------------
function interpActor(p) {
  if (transport?.kind !== 'net' || buffer.length < 2) return null;
  const rt = performance.now() - 100;
  for (let i = buffer.length - 1; i > 0; i--) {
    const a = buffer[i - 1], b = buffer[i];
    if (a.at <= rt && rt <= b.at) {
      const pa = a.s.players[p].actor, pb = b.s.players[p].actor;
      if (!pa || !pb) return pb || null;
      const f = (rt - a.at) / Math.max(1, b.at - a.at);
      if (Math.hypot(pb.x - pa.x, pb.y - pa.y) > 2.5) return pb; // 순간이동·교체
      return { x: pa.x + (pb.x - pa.x) * f, y: pa.y + (pb.y - pa.y) * f };
    }
  }
  return null;
}
function updatePrediction(dt, input) {
  if (transport?.kind !== 'net' || !inBattle()) { pred = null; return; }
  const me = snap.players[snap.you], a = me.actor, m = myMon();
  if (!a || !m || a.dodging || a.dashing || a.megaUntil > estT()) { pred = null; return; }
  let sp = moveSpeedOf(m.stats);
  if (a.lock && estT() < a.lock.until) sp *= CONFIG.castMoveMul;
  if (m.status?.kind === 'par') sp *= CONFIG.paralysisMoveMul;
  const lead = Math.min(rtt / 2000, 0.15);
  const target = { x: a.x + input.mx * sp * lead, y: a.y + input.my * sp * lead };
  if (!pred || Math.hypot(pred.x - target.x, pred.y - target.y) > 1.5) pred = { ...target };
  pred.x += input.mx * sp * dt; pred.y += input.my * sp * dt;
  const k = Math.min(1, dt * 8);
  pred.x += (target.x - pred.x) * k; pred.y += (target.y - pred.y) * k;
}

// ---------------- 그리기: 몬스터 ----------------
function drawMon(c, sid, form, sx, sy, facing, R, o) {
  const sp = SPECIES[sid], f = sp.forms[form] || sp.forms.base;
  const col = f.color || sp.color, acc = f.accent || sp.accent;
  const fx = Math.cos(facing), fy = Math.sin(facing);
  const cy = sy - R * 0.9;
  c.save();
  c.globalAlpha = o.alpha ?? 1;
  const circle = (x, y, r, fill) => { c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fillStyle = fill; c.fill(); };
  const tri = (pts, fill) => { c.beginPath(); c.moveTo(...pts[0]); for (const p of pts.slice(1)) c.lineTo(...p); c.closePath(); c.fillStyle = fill; c.fill(); };
  switch (sp.shape) {
    case 'kit': {
      // 등의 번개 지느러미 + 둥근 몸
      tri([[sx - R * 0.5, cy - R * 0.6], [sx - R * 0.1, cy - R * 1.5], [sx + R * 0.05, cy - R * 0.9], [sx + R * 0.35, cy - R * 1.6], [sx + R * 0.5, cy - R * 0.6]], acc);
      circle(sx, cy, R * 0.85, col);
      c.strokeStyle = acc; c.lineWidth = R * 0.12; c.beginPath(); c.moveTo(sx - fx * R * 0.8, cy + R * 0.3); c.lineTo(sx - fx * R * 1.3, cy - R * 0.1); c.lineTo(sx - fx * R * 1.1, cy - R * 0.4); c.stroke();
      break;
    }
    case 'wyrm': {
      tri([[sx - R * 0.3, cy - R * 0.2], [sx - R * 1.5, cy - R * 1.0], [sx - R * 0.9, cy + R * 0.2]], acc);
      tri([[sx + R * 0.3, cy - R * 0.2], [sx + R * 1.5, cy - R * 1.0], [sx + R * 0.9, cy + R * 0.2]], acc);
      c.beginPath(); c.ellipse(sx, cy, R * 0.75, R * 0.95, 0, 0, Math.PI * 2); c.fillStyle = col; c.fill();
      tri([[sx + fx * R * 0.2 - R * 0.15, cy - R * 0.8], [sx + fx * R * 0.3, cy - R * 1.35], [sx + fx * R * 0.2 + R * 0.15, cy - R * 0.8]], acc);
      break;
    }
    case 'shell': {
      circle(sx, cy, R * 0.95, acc);
      circle(sx, cy - R * 0.05, R * 0.72, col);
      const n = form === 'od' ? 2 : 1;
      for (let i = 0; i < n; i++) {
        const off = n === 2 ? (i ? 0.35 : -0.35) * R : 0;
        c.strokeStyle = form === 'od' ? '#d0d6e0' : '#6b5a3c'; c.lineWidth = R * 0.28; c.lineCap = 'round';
        c.beginPath(); c.moveTo(sx + off, cy - R * 0.5); c.lineTo(sx + off + fx * R * 0.9, cy - R * 0.5 + fy * R * 0.5 - R * 0.35); c.stroke();
      }
      break;
    }
    case 'bloom': {
      circle(sx, cy + R * 0.1, R * 0.9, col);
      for (let i = 0; i < 5; i++) {
        const a = -Math.PI / 2 + (i - 2) * 0.55;
        circle(sx + Math.cos(a) * R * 0.75, cy - R * 0.55 + Math.sin(a) * R * 0.35, R * 0.33, acc);
      }
      circle(sx, cy - R * 0.75, R * 0.22, '#ffe36e');
      break;
    }
    case 'mantis': {
      c.beginPath(); c.ellipse(sx, cy, R * 0.6, R * 1.0, 0, 0, Math.PI * 2); c.fillStyle = col; c.fill();
      for (const sgn of [-1, 1]) {
        const bx = sx + sgn * R * 0.55, by = cy - R * 0.1;
        tri([[bx, by - R * 0.25], [bx + fx * R * 1.1 + sgn * R * 0.2, by + fy * R * 0.5 - R * 0.3], [bx, by + R * 0.25]], acc);
      }
      break;
    }
    case 'seer': {
      c.beginPath(); c.moveTo(sx, cy - R * 1.2); c.quadraticCurveTo(sx + R * 1.1, cy + R * 0.4, sx, cy + R * 0.95); c.quadraticCurveTo(sx - R * 1.1, cy + R * 0.4, sx, cy - R * 1.2); c.fillStyle = col; c.fill();
      c.strokeStyle = acc; c.lineWidth = R * 0.18; c.beginPath(); c.arc(sx, cy - R * 0.35, R * 0.55, Math.PI * 1.05, Math.PI * 1.95); c.stroke();
      circle(sx, cy + R * 0.2, R * 0.16, '#ff7fb0');
      break;
    }
    default: circle(sx, cy, R, col);
  }
  // 눈: 바라보는 방향으로 치우침
  const ex = fx * R * 0.3, ey = cy - R * 0.2 + fy * R * 0.1;
  for (const sgn of [-1, 1]) {
    const x = sx + ex + sgn * R * 0.22 * Math.abs(fy * 0.6 + 0.4);
    circle(x, ey, R * 0.13, '#fff');
    circle(x + fx * R * 0.04, ey + 1, R * 0.07, '#111');
  }
  c.restore();
}

// ---------------- 그리기: 전장 ----------------
function drawArena() {
  const [x0, y0] = P(ARENA.minX, ARENA.minY), [x1, y1] = P(ARENA.maxX, ARENA.maxY);
  ctx.fillStyle = '#1b2233';
  ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
  ctx.strokeStyle = 'rgba(255,255,255,0.05)'; ctx.lineWidth = 1;
  for (let x = ARENA.minX; x <= ARENA.maxX; x += 2) { const [a, b] = P(x, ARENA.minY), [c, d] = P(x, ARENA.maxY); ctx.beginPath(); ctx.moveTo(a, b); ctx.lineTo(c, d); ctx.stroke(); }
  for (let y = ARENA.minY; y <= ARENA.maxY; y += 2) { const [a, b] = P(ARENA.minX, y), [c, d] = P(ARENA.maxX, y); ctx.beginPath(); ctx.moveTo(a, b); ctx.lineTo(c, d); ctx.stroke(); }
  // 경계: 선 + 빗금 띠
  ctx.strokeStyle = '#e6c15a'; ctx.lineWidth = 3; ctx.setLineDash([12, 8]);
  ctx.strokeRect(x0, y0, x1 - x0, y1 - y0); ctx.setLineDash([]);
  ctx.beginPath(); ctx.arc(...P(0, 0), S * 1.5, 0, Math.PI * 2); ctx.strokeStyle = 'rgba(255,255,255,0.08)'; ctx.lineWidth = 2; ctx.stroke();
  for (const sp of ARENA.spawns) { ctx.beginPath(); const [a, b] = P(sp.x, sp.y); ctx.ellipse(a, b, S * 0.9, S * 0.9 * K, 0, 0, Math.PI * 2); ctx.strokeStyle = 'rgba(255,255,255,0.12)'; ctx.stroke(); }
}
function drawObstacle(b) {
  const h = 0.6;
  const [ax, ay] = P(b.x, b.y), [bx, by] = P(b.x + b.w, b.y + b.h);
  ctx.fillStyle = '#4a4f63';
  ctx.fillRect(ax, by - h * S, bx - ax, h * S); // 앞면
  ctx.fillStyle = '#6d7490';
  ctx.fillRect(ax, ay - h * S, bx - ax, by - ay); // 윗면
  ctx.strokeStyle = '#8b92ad'; ctx.lineWidth = 1; ctx.strokeRect(ax, ay - h * S, bx - ax, by - ay);
}

function wedge(x, y, dir, range, angleDeg, fill, stroke) {
  ctx.beginPath();
  const [cx, cy] = P(x, y);
  ctx.moveTo(cx, cy);
  const half = angleDeg / 2 * Math.PI / 180;
  for (let i = 0; i <= 16; i++) {
    const a = dir - half + (2 * half) * i / 16;
    ctx.lineTo(...P(x + Math.cos(a) * range, y + Math.sin(a) * range));
  }
  ctx.closePath();
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 2; ctx.stroke(); }
}
function groundCircle(x, y, r, fill, stroke, dash) {
  const [cx, cy] = P(x, y);
  ctx.beginPath(); ctx.ellipse(cx, cy, r * S, r * S * K, 0, 0, Math.PI * 2);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 2; if (dash) ctx.setLineDash(dash); ctx.stroke(); ctx.setLineDash([]); }
}
function alpha(hex, a) {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`;
}

function drawTelegraph(p, pos) {
  const a = snap.players[p].actor, T = estT();
  if (!a?.lock || T >= a.lock.activeAt) return;
  const mv = MOVES[a.lock.moveId], ar = mv.arena, col = TYPE_COLOR[mv.type];
  const prog = (T - a.lock.start) / Math.max(1, a.lock.activeAt - a.lock.start);
  const dir = a.facing;
  const st = alpha(col, 0.5 + 0.4 * prog), fi = alpha(col, 0.08 + 0.12 * prog);
  switch (ar.delivery) {
    case 'cone': wedge(pos.x, pos.y, dir, ar.range, ar.angle, fi, st); break;
    case 'melee': wedge(pos.x, pos.y, dir, ar.range, ar.angle || 40, fi, st); break;
    case 'beam': case 'dash': case 'projectile': {
      const len = ar.range || ar.distance;
      const [x0, y0] = P(pos.x, pos.y), [x1, y1] = P(pos.x + Math.cos(dir) * len, pos.y + Math.sin(dir) * len);
      ctx.strokeStyle = st; ctx.lineWidth = ar.delivery === 'projectile' ? 2 : Math.max(3, (ar.width || 0.8) * S); ctx.setLineDash([8, 6]);
      ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke(); ctx.setLineDash([]);
      break;
    }
    case 'ring': groundCircle(pos.x, pos.y, ar.radius, fi, st, [6, 6]); break;
    default: break;
  }
  // 선딜 진행 고리
  const [cx, cy] = P(pos.x, pos.y);
  ctx.beginPath(); ctx.ellipse(cx, cy, S * 0.85, S * 0.85 * K, 0, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * prog);
  ctx.strokeStyle = col; ctx.lineWidth = 3; ctx.stroke();
}

function drawEffects(T) {
  for (const e of snap.effects) {
    const mv = MOVES[e.moveId];
    if (!mv) continue;
    const col = TYPE_COLOR[mv.type];
    const pos = (e.kind === 'cone' || e.kind === 'beam') ? actorPos(e.owner) : e;
    if (e.kind === 'cone') wedge(pos.x, pos.y, e.dir, mv.arena.range, mv.arena.angle, alpha(col, 0.45), alpha(col, 0.9));
    else if (e.kind === 'beam') {
      const len = e.len ?? mv.arena.range;
      const [x0, y0] = P(pos.x, pos.y, 0.4), [x1, y1] = P(pos.x + Math.cos(e.dir) * len, pos.y + Math.sin(e.dir) * len, 0.4);
      ctx.strokeStyle = alpha(col, 0.85); ctx.lineWidth = mv.arena.width * S; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = mv.arena.width * S * 0.3; ctx.stroke();
    } else if (e.kind === 'ring') {
      groundCircle(e.x, e.y, e.r, alpha(col, 0.18), alpha(col, 0.9));
    } else if (e.kind === 'zone') {
      const left = Math.max(0, e.at - T), total = mv.arena.active;
      const f = 1 - left / total;
      groundCircle(e.x, e.y, e.r, alpha(col, 0.1 + 0.25 * f), alpha(col, 0.9), [6, 5]);
      groundCircle(e.x, e.y, e.r * f, alpha(col, 0.25), null);
      if (mv.arena.delivery === 'lob') { // 날아가는 탄
        const sf = Math.min(1, (T - (e.at - total)) / total);
        const x = e.x, y = e.y;
        const [px, py] = P(x, y, Math.sin(sf * Math.PI) * 2.5 * (1 - sf * 0.0));
        ctx.beginPath(); ctx.arc(px, py, S * 0.25, 0, Math.PI * 2); ctx.fillStyle = col; ctx.fill();
      }
    } else if (e.kind === 'swing') {
      wedge(e.x, e.y, e.dir, mv.arena.range, mv.arena.angle || 50, alpha(col, 0.5), null);
    }
  }
}
function drawProjectiles() {
  for (const e of snap.effects) {
    if (e.kind !== 'proj') continue;
    const mv = MOVES[e.moveId], col = TYPE_COLOR[mv.type];
    const [x, y] = P(e.x, e.y, 0.45);
    ctx.beginPath(); ctx.arc(x, y, Math.max(4, e.radius * S * 1.2), 0, Math.PI * 2);
    ctx.fillStyle = alpha(col, 0.35); ctx.fill();
    ctx.beginPath(); ctx.arc(x, y, Math.max(3, e.radius * S * 0.8), 0, Math.PI * 2);
    ctx.fillStyle = mv.cat === 'status' ? '#ffffff' : col; ctx.fill();
    const [sx, sy] = P(e.x, e.y);
    ctx.beginPath(); ctx.ellipse(sx, sy, e.radius * S, e.radius * S * K * 0.6, 0, 0, Math.PI * 2); ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.fill();
  }
}

function hexagon(cx, cy, r) {
  ctx.beginPath();
  for (let i = 0; i < 6; i++) { const a = Math.PI / 6 + i * Math.PI / 3; const x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r * 1.1; i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }
  ctx.closePath();
}

function drawActors(T) {
  const list = [0, 1].map(p => ({ p, pos: actorPos(p), pl: snap.players[p] })).filter(o => o.pl.actor && o.pl.team);
  list.sort((a, b) => a.pos.y - b.pos.y);
  for (const { p, pos, pl } of list) {
    const m = pl.team[pl.active];
    if (!m || m.fainted) continue;
    const a = pl.actor;
    const [sx, sy] = P(pos.x, pos.y);
    const R = S * 0.62;
    ctx.beginPath(); ctx.ellipse(sx, sy, R * 0.9, R * 0.9 * K * 0.6, 0, 0, Math.PI * 2); ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fill();
    // 팀 고리
    ctx.beginPath(); ctx.ellipse(sx, sy, R * 1.05, R * 1.05 * K, 0, 0, Math.PI * 2); ctx.strokeStyle = p === snap.you ? '#5aa9ff' : '#ff6b6b'; ctx.lineWidth = 2; ctx.stroke();
    const invul = T < a.invulnUntil || a.dodging;
    const mega = a.megaUntil > T;
    drawMon(ctx, m.species, m.form, sx, sy, a.facing, R, { alpha: invul ? 0.5 : 1 });
    if (mega) { ctx.beginPath(); ctx.arc(sx, sy - R, R * (1.4 + 0.3 * Math.sin(performance.now() / 30)), 0, Math.PI * 2); ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3; ctx.stroke(); }
    if (T < a.protectUntil) { // 진입 보호: 흰 육각 보호막
      hexagon(sx, sy - R * 0.9, R * 1.45);
      ctx.fillStyle = 'rgba(255,255,255,0.18)'; ctx.fill();
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3; ctx.stroke();
    }
    // 머리 위 정보
    const top = sy - R * 2.3;
    const w = S * 1.6;
    ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.fillRect(sx - w / 2, top, w, 6);
    const ratio = m.hp / m.maxHp;
    ctx.fillStyle = ratio > 0.5 ? '#4cd08a' : ratio > 0.2 ? '#f2c14e' : '#ff6b6b';
    ctx.fillRect(sx - w / 2, top, w * ratio, 6);
    ctx.font = '600 12px system-ui'; ctx.textAlign = 'center'; ctx.fillStyle = '#fff';
    ctx.fillText(monName(m) + (m.status ? ` · ${STATUS_NAME[m.status.kind]}` : ''), sx, top - 4);
    // 특성 배너
    const now = performance.now();
    let k = 0;
    for (const b of banners) {
      if (b.p !== p || now - b.born > 900) continue;
      const by = top - 22 - k * 20; k++;
      ctx.font = b.big ? '800 15px system-ui' : '700 12px system-ui';
      const tw = ctx.measureText(b.text).width + 14;
      ctx.fillStyle = b.big ? 'rgba(255,255,255,0.9)' : 'rgba(30,34,52,0.9)'; ctx.fillRect(sx - tw / 2, by - 13, tw, 18);
      ctx.strokeStyle = '#ffd34d'; ctx.lineWidth = 1; ctx.strokeRect(sx - tw / 2, by - 13, tw, 18);
      ctx.fillStyle = b.big ? '#111' : '#ffd34d'; ctx.fillText(b.text, sx, by);
    }
  }
}

function drawFlashes() {
  const now = performance.now();
  for (const f of flashes) {
    const age = (now - f.born) / 400;
    if (age > 1) continue;
    const [x, y] = P(f.x, f.y, 0.9);
    ctx.save(); ctx.globalAlpha = 1 - age;
    if (f.kind === 'protect' || f.kind === 'dodge') { // 스파크 별
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 3;
      for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; ctx.beginPath(); ctx.moveTo(x + Math.cos(a) * S * 0.3, y + Math.sin(a) * S * 0.3); ctx.lineTo(x + Math.cos(a) * S * (0.6 + age * 0.6), y + Math.sin(a) * S * (0.6 + age * 0.6)); ctx.stroke(); }
    } else { // 무효: 회색 사선 방패
      ctx.fillStyle = '#5c6378'; ctx.strokeStyle = '#c3c8d6'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(x, y - S * 0.5); ctx.lineTo(x + S * 0.4, y - S * 0.3); ctx.lineTo(x + S * 0.3, y + S * 0.3); ctx.lineTo(x, y + S * 0.5); ctx.lineTo(x - S * 0.3, y + S * 0.3); ctx.lineTo(x - S * 0.4, y - S * 0.3); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(x - S * 0.3, y + S * 0.3); ctx.lineTo(x + S * 0.3, y - S * 0.3); ctx.strokeStyle = '#ff6b6b'; ctx.lineWidth = 3; ctx.stroke();
    }
    ctx.restore();
  }
  while (flashes.length && now - flashes[0].born > 500) flashes.shift();
}
function drawFloaters() {
  const now = performance.now();
  ctx.textAlign = 'center';
  for (const f of floaters) {
    const age = (now - f.born) / 900;
    if (age > 1) continue;
    const [x, y] = P(f.x, f.y, 1.6 + age * 1.2);
    ctx.globalAlpha = 1 - age * age;
    ctx.font = f.big ? '800 24px system-ui' : f.small ? '700 13px system-ui' : '800 19px system-ui';
    ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(0,0,0,0.7)'; ctx.strokeText(f.text, x, y);
    ctx.fillStyle = f.color; ctx.fillText(f.text, x, y);
  }
  ctx.globalAlpha = 1;
  while (floaters.length && now - floaters[0].born > 1000) floaters.shift();
  while (banners.length && now - banners[0].born > 1000) banners.shift();
}

function drawAim(input) {
  const me = snap.players[snap.you];
  if (!me.actor || !inBattle()) return;
  const pos = actorPos(snap.you);
  const dx = input.ax - pos.x, dy = input.ay - pos.y, d = Math.hypot(dx, dy) || 1;
  const m = myMon();
  const mv = MOVES[SPECIES[m.species].moves[0]];
  const len = Math.min(d, mv.arena.range || 7);
  const ex = pos.x + dx / d * len, ey = pos.y + dy / d * len;
  const clip = rayClip(pos.x, pos.y, ex, ey);
  const bx = pos.x + (ex - pos.x) * clip, by = pos.y + (ey - pos.y) * clip;
  ctx.strokeStyle = 'rgba(255,255,255,0.45)'; ctx.lineWidth = 2; ctx.setLineDash([4, 6]);
  ctx.beginPath(); ctx.moveTo(...P(pos.x, pos.y)); ctx.lineTo(...P(bx, by)); ctx.stroke(); ctx.setLineDash([]);
  if (clip < 1) { // 장애물에 막힘: X 표시
    const [x, y] = P(bx, by);
    ctx.strokeStyle = '#ff6b6b'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(x - 7, y - 7); ctx.lineTo(x + 7, y + 7); ctx.moveTo(x + 7, y - 7); ctx.lineTo(x - 7, y + 7); ctx.stroke();
  }
  ctx.beginPath(); ctx.arc(mouse.x, mouse.y, 8, 0, Math.PI * 2); ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = 1.5; ctx.stroke();
}

// ---------------- HUD ----------------
function fmtCd(ms) { return ms > 3000 ? String(Math.ceil(ms / 1000)) : (ms / 1000).toFixed(1); }
function roundRect(x, y, w, h, r, fill, stroke) {
  ctx.beginPath(); ctx.roundRect(x, y, w, h, r);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 1; ctx.stroke(); }
}
function hpBar(x, y, w, h, m) {
  ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.fillRect(x, y, w, h);
  const r = m.fainted ? 0 : m.hp / m.maxHp;
  ctx.fillStyle = r > 0.5 ? '#4cd08a' : r > 0.2 ? '#f2c14e' : '#ff6b6b';
  ctx.fillRect(x, y, w * r, h);
}

function drawHUD(T) {
  const me = snap.players[snap.you], op = snap.players[1 - snap.you];
  ctx.textAlign = 'center';
  // 매치 시간
  const left = Math.max(0, snap.phase === 'battle' || snap.phase === 'replace' ? CONFIG.matchDurationMs - T : CONFIG.matchDurationMs);
  ctx.font = '800 26px system-ui'; ctx.fillStyle = left < 30000 ? '#ff6b6b' : '#fff';
  ctx.fillText(`${Math.floor(left / 60000)}:${String(Math.floor(left / 1000) % 60).padStart(2, '0')}`, W / 2, 34);
  if (snap.paused) { ctx.font = '700 14px system-ui'; ctx.fillStyle = '#f2c14e'; ctx.fillText('일시 정지 — 재접속 대기', W / 2, 56); }
  if (!me.team) return;
  const m = me.team[me.active];
  const sp = SPECIES[m.species];
  const by = H - 112;
  // 좌하단: 내 몬스터
  roundRect(16, by, 300, 96, 10, 'rgba(20,24,36,0.9)', '#323850');
  drawMon(ctx, m.species, m.form, 54, by + 78, 0, 22, {});
  ctx.textAlign = 'left'; ctx.font = '700 16px system-ui'; ctx.fillStyle = '#fff';
  ctx.fillText(monName(m), 92, by + 24);
  ctx.font = '12px system-ui'; ctx.fillStyle = '#9aa1b8';
  ctx.fillText(`${ABILITIES[m.ability].name} · ${m.types.map(t => TYPES[t]).join('/')}`, 92, by + 42);
  hpBar(92, by + 50, 150, 10, m);
  ctx.fillStyle = '#fff'; ctx.font = '600 12px system-ui'; ctx.fillText(`${m.hp} / ${m.maxHp}`, 92, by + 76);
  if (m.status) {
    const col = m.status.kind === 'par' ? '#ffd93b' : '#c77dff';
    roundRect(170, by + 64, 64, 18, 5, col, null);
    ctx.fillStyle = '#111'; ctx.textAlign = 'center'; ctx.fillText(`${STATUS_NAME[m.status.kind]} ${Math.ceil(m.status.remain / 1000)}`, 202, by + 77);
  }
  if (m.atkBoostUntil > T) { ctx.textAlign = 'left'; ctx.fillStyle = '#ff9a7a'; ctx.fillText(`공격↑ ${((m.atkBoostUntil - T) / 1000).toFixed(1)}`, 92, by + 92); }
  // 회피 게이지
  const dLeft = Math.max(0, m.dodgeReadyAt - T);
  const dx = 270, dy = by + 30;
  ctx.beginPath(); ctx.arc(dx, dy, 16, 0, Math.PI * 2); ctx.fillStyle = 'rgba(0,0,0,0.4)'; ctx.fill();
  ctx.beginPath(); ctx.moveTo(dx, dy); ctx.arc(dx, dy, 16, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (1 - dLeft / CONFIG.dodgeRechargeMs)); ctx.closePath(); ctx.fillStyle = dLeft ? '#3b5a85' : '#5aa9ff'; ctx.fill();
  ctx.textAlign = 'center'; ctx.font = '700 10px system-ui'; ctx.fillStyle = '#fff'; ctx.fillText(dLeft ? fmtCd(dLeft) : '회피', dx, dy + 4);
  // 오버드라이브
  const odOk = !me.megaUsed && sp.forms.od && m.form === 'base';
  roundRect(254, by + 56, 32, 28, 6, odOk ? '#ffd34d' : 'rgba(255,255,255,0.08)', null);
  ctx.fillStyle = odOk ? '#111' : '#6a7088'; ctx.font = '800 13px system-ui'; ctx.fillText('R', 270, by + 75);
  ctx.font = '10px system-ui'; ctx.fillStyle = '#9aa1b8'; ctx.fillText(me.megaUsed ? '사용됨' : 'OD', 270, by + 94);

  // 하단 중앙: 기술 4칸
  const sw = 112, gap = 8, total = sw * 4 + gap * 3, sx0 = W / 2 - total / 2;
  sp.moves.forEach((id, i) => {
    const mv = MOVES[id], x = sx0 + i * (sw + gap), y = by + 6;
    const rem = Math.max(0, (m.cd[id] || 0) - T);
    const key = `${m.species}:${id}`;
    if (lastReady[key] === false && rem === 0) SFX.ready();
    lastReady[key] = rem === 0;
    roundRect(x, y, sw, 84, 8, 'rgba(20,24,36,0.92)', rem === 0 ? TYPE_COLOR[mv.type] : '#323850');
    ctx.fillStyle = TYPE_COLOR[mv.type]; ctx.fillRect(x + 8, y + 8, 4, 30);
    ctx.textAlign = 'left'; ctx.fillStyle = '#fff'; ctx.font = '700 13px system-ui'; ctx.fillText(mv.name, x + 18, y + 22);
    ctx.font = '11px system-ui'; ctx.fillStyle = '#9aa1b8'; ctx.fillText(`${TYPES[mv.type]} · ${CAT[mv.cat]}`, x + 18, y + 38);
    ctx.fillText(KEYS[i], x + 8, y + 76);
    if (rem > 0) {
      const frac = rem / mv.arena.cooldown;
      ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(x, y + 84 * (1 - frac), sw, 84 * frac);
      ctx.textAlign = 'center'; ctx.font = '800 20px system-ui'; ctx.fillStyle = '#fff'; ctx.fillText(fmtCd(rem), x + sw / 2, y + 66);
    }
  });

  // 우하단: 리저브 + 교체 타이머
  const rx = W - 316;
  roundRect(rx, by, 300, 96, 10, 'rgba(20,24,36,0.9)', '#323850');
  const swLeft = Math.max(0, me.switchReadyAt - T);
  ctx.textAlign = 'left'; ctx.font = '700 13px system-ui'; ctx.fillStyle = swLeft ? '#9aa1b8' : '#4cd08a';
  ctx.fillText(swLeft ? `교체 ${fmtCd(swLeft)} s` : '교체 가능', rx + 14, by + 22);
  let row = 0;
  me.team.forEach((r, i) => {
    if (i === me.active) return;
    const y = by + 36 + row * 28; row++;
    drawMon(ctx, r.species, r.form, rx + 28, y + 22, 0, 10, { alpha: r.fainted ? 0.3 : 1 });
    ctx.fillStyle = r.fainted ? '#6a7088' : '#fff'; ctx.font = '600 12px system-ui';
    ctx.fillText(`${i + 1}  ${monName(r)}${r.status ? ' · ' + STATUS_NAME[r.status.kind] : ''}`, rx + 46, y + 12);
    hpBar(rx + 46, y + 17, 160, 6, r);
    ctx.fillStyle = '#9aa1b8'; ctx.font = '11px system-ui'; ctx.fillText(r.fainted ? '기절' : `${r.hp}/${r.maxHp}`, rx + 214, y + 23);
  });

  // 우상단: 상대
  if (op.team) {
    const om = op.team[op.active];
    const ox = W - 316, oy = 16;
    roundRect(ox, oy, 300, 74, 10, 'rgba(20,24,36,0.9)', '#5a3036');
    if (om) {
      drawMon(ctx, om.species, om.form, ox + 34, oy + 58, Math.PI, 18, {});
      ctx.textAlign = 'left'; ctx.font = '700 14px system-ui'; ctx.fillStyle = '#fff';
      ctx.fillText(`${op.name} · ${monName(om)}`, ox + 64, oy + 22);
      hpBar(ox + 64, oy + 30, 160, 8, om);
      ctx.font = '11px system-ui'; ctx.fillStyle = '#9aa1b8';
      ctx.fillText(`${Math.ceil(om.hp / om.maxHp * 100)}% · ${om.types.map(t => TYPES[t]).join('/')}${om.status ? ' · ' + STATUS_NAME[om.status.kind] : ''}${op.megaUsed ? ' · OD 사용' : ''}`, ox + 64, oy + 54);
    }
    // 공개된 리저브만
    op.team.forEach((r, i) => {
      const x = ox + 240 + i * 18, y = oy + 66;
      ctx.beginPath(); ctx.arc(x, y - 30, 7, 0, Math.PI * 2);
      ctx.fillStyle = !r ? '#3a3f55' : r.fainted ? '#555' : SPECIES[r.species].color; ctx.fill();
      if (!r) { ctx.fillStyle = '#9aa1b8'; ctx.textAlign = 'center'; ctx.font = '700 9px system-ui'; ctx.fillText('?', x, y - 27); }
    });
  }
  // 좌상단
  ctx.textAlign = 'left'; ctx.font = '600 13px system-ui'; ctx.fillStyle = '#9aa1b8';
  ctx.fillText(`${me.name}${transport?.kind === 'net' ? ` · 지연 ${Math.round(rtt)} ms` : ' · 봇 연습'}`, 16, 28);

  // 단계 오버레이
  if (snap.phase === 'countdown') {
    ctx.textAlign = 'center'; ctx.font = '800 72px system-ui'; ctx.fillStyle = '#fff';
    ctx.fillText(String(Math.ceil(snap.phaseRemain / 1000)), W / 2, H / 2 - 40);
    ctx.font = '600 16px system-ui'; ctx.fillStyle = '#9aa1b8';
    ctx.fillText(`${monName(me.team[0])}  vs  ${op.team?.[0] ? monName(op.team[0]) : '?'}`, W / 2, H / 2);
  }
  if (snap.phase === 'replace' && !me.needsReplace) {
    ctx.textAlign = 'center'; ctx.font = '700 20px system-ui'; ctx.fillStyle = '#fff';
    ctx.fillText('상대가 다음 몬스터를 고르는 중… (전장 정지)', W / 2, 90);
  }
}

// ---------------- 루프 ----------------
let lastFrame = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - lastFrame) / 1000);
  lastFrame = now;
  layout();
  const input = currentInput();
  if (transport) {
    transport.frame(now);
    if (snap) transport.send(input, pending.slice());
    if (transport.kind === 'local') pending = [];
  }
  ctx.fillStyle = '#12141c'; ctx.fillRect(0, 0, W, H);
  if (snap && snap.phase !== 'pick') {
    const T = estT();
    updatePrediction(dt, input);
    drawArena();
    // 장애물과 몬스터 깊이 정렬은 단순화: 장애물 먼저
    for (const b of ARENA.obstacles) drawObstacle(b);
    drawEffects(T);
    for (const p of [0, 1]) if (snap.players[p].actor) drawTelegraph(p, actorPos(p));
    drawActors(T);
    drawProjectiles();
    drawFlashes();
    drawFloaters();
    drawAim(input);
    drawHUD(T);
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// ---------------- 메뉴 ----------------
try { $('name').value = localStorage.getItem('arenaName') || ''; } catch { /* 저장소 없음 */ }
$('name').addEventListener('change', () => { try { localStorage.setItem('arenaName', $('name').value); } catch { /* 무시 */ } });
const resetClient = () => { snap = null; buffer.length = 0; pending = []; seq = 1; pred = null; pickBuiltFor = null; };
$('btnBot').onclick = () => { transport?.close(); resetClient(); startLocal(); };
$('btnCreate').onclick = () => { transport?.close(); resetClient(); startNet({ type: 'create', name: myName() }); };
$('btnJoin').onclick = () => {
  const code = $('joinCode').value.trim().toUpperCase();
  if (code.length !== 6) { $('netHint').textContent = '6자리 룸 코드를 입력하세요.'; return; }
  transport?.close(); resetClient();
  startNet({ type: 'join', code, name: myName() });
};
if (location.protocol === 'file:' || !/^https?:/.test(location.protocol)) {
  $('netHint').textContent = '온라인 대전은 아레나 서버(npm start)로 열어야 합니다. 봇 연습은 지금 바로 가능합니다.';
}

// 새로고침 후 자동 재접속(서버는 플레이어당 1회, 15 s까지 기다림)
let savedRoom = null;
try { savedRoom = JSON.parse(sessionStorage.getItem('arena') || 'null'); } catch { savedRoom = null; }
if (savedRoom && /^https?:/.test(location.protocol)) {
  showScreen(null);
  startNet({ type: 'join', code: savedRoom.code, token: savedRoom.token });
}
