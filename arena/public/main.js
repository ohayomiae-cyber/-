import { Game, moveSpeedOf, rayClip } from './shared/game.js';
import { Bot } from './shared/bot.js';
import { CONFIG, ARENA, SPECIES, MOVES, ABILITIES, TYPES, ROSTER, calcStats, movesOf, cdKey } from './shared/data.js';
import { Animator, drawMon, drawPosed, TYPE_COLOR, moveColor } from './anim.js';
import { ditherLayer, pxEllipse, pxRing, hash } from './pixel.js';

const anim = new Animator();

const $ = id => document.getElementById(id);
const cv = $('game'), mainCtx = cv.getContext('2d');
let ctx = mainCtx;
// 도트 화면: 전장은 PX배 작은 캔버스에 그린 뒤 확대한다
const PX = 3;
const lo = document.createElement('canvas'), loCtx = lo.getContext('2d');
const fx = document.createElement('canvas'), fxCtx = fx.getContext('2d', { willReadFrequently: true });
let LW = 1, LH = 1;
let W = 0, H = 0, DPR = 1;
function resize() {
  DPR = window.devicePixelRatio || 1;
  W = innerWidth; H = innerHeight;
  cv.width = W * DPR; cv.height = H * DPR;
  mainCtx.setTransform(DPR, 0, 0, DPR, 0, 0);
  LW = Math.ceil(W / PX); LH = Math.ceil(H / PX);
  lo.width = fx.width = LW; lo.height = fx.height = LH;
}
addEventListener('resize', resize);
resize();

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
  for (const e of s.events) { handleEvent(e); anim.onEvent(e, actorPos, s); }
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

let hurtAt = -1e9;
const impacts = [];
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
      const big = e.eff > 1 || e.damage >= 40;
      if (e.p === me) { addShake(big ? 0.55 : 0.32); hurtAt = performance.now(); }
      else { addShake(big ? 0.3 : 0.14); cam.punch = Math.max(cam.punch, big ? 0.035 : 0.015); }
      anim.hitstop(big ? 90 : 45);
      impacts.push({ x: e.x, y: e.y, born: performance.now(), col: MOVES[e.moveId] ? moveColor(MOVES[e.moveId]) : '#fff', big });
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
    case 'ko': SFX.ko(); addShake(0.6); anim.hitstop(160); break;
    case 'switch': SFX.switch(); if (e.p === me) pred = null; break;
    case 'overdrive': addShake(0.4); banners.push({ p: e.p, text: '오버드라이브!', born: performance.now(), big: true }); SFX.ability(); break;
    case 'blink': if (e.p === me) pred = null; break;
    case 'burst': addShake(0.18); impacts.push({ x: e.x, y: e.y, born: performance.now(), col: moveColor(MOVES[e.moveId]), big: true, r: e.r }); break;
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
    const od = sp.forms.od ? `<br>오버드라이브 → <b>${sp.forms.od.name}</b> ${typeBadges(sp.forms.od.types)} ${ABILITIES[sp.forms.od.ability].name}${sp.forms.od.moves ? `<br>강화 기술: ${sp.forms.od.moves.map(m => MOVES[m].name).join(' · ')}` : ''}` : '';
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
const held = new Set();
cv.addEventListener('mousedown', e => { if (e.button === 0) { held.add(0); cmdMove(0); } else if (e.button === 2) { held.add(1); cmdMove(1); } });
addEventListener('mouseup', e => { held.delete(e.button === 2 ? 1 : 0); });
addEventListener('blur', () => held.clear());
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
// 선입력 버퍼: 행동이 끝나기 직전·재사용 직전에 누른 입력을 기억했다가 가능해지는 순간 보낸다
const BUFFER_MS = 280;
let buffered = null;
let lastIssue = { move0: 0, move1: 0, move2: 0, move3: 0, dodge: 0 };
function busyLeft() {
  const a = snap.players[snap.you].actor, T = estT();
  if (!a) return 1e9;
  let left = 0;
  if (a.lock && T < a.lock.until) left = Math.max(left, a.lock.until - T);
  if (a.megaUntil > T) left = Math.max(left, a.megaUntil - T);
  if (T < a.protectUntil) left = Math.max(left, a.protectUntil - T);
  if (a.dodging || a.dashing) left = Math.max(left, 120);
  return left;
}
function issue(kind, slot) {
  const k = kind === 'move' ? 'move' + slot : 'dodge', now = performance.now();
  if (now - lastIssue[k] < 140) return true; // 같은 입력 중복 전송 방지
  lastIssue[k] = now;
  queueCmd(kind === 'move' ? { type: 'move', slot } : { type: 'dodge' });
  return true;
}
function tryAction(kind, slot, quiet) {
  if (!inBattle()) return false;
  const m = myMon(), T = estT();
  const cdLeft = kind === 'move' ? (m.cd[cdKey(movesOf(m.species, m.form)[slot])] || 0) - T : m.dodgeReadyAt - T;
  const busy = kind === 'dodge' ? (snap.players[snap.you].actor.dodging ? 120 : 0) : busyLeft();
  const wait = Math.max(cdLeft, busy);
  if (wait <= 30) return issue(kind, slot);
  if (wait <= BUFFER_MS) { buffered = { kind, slot, until: performance.now() + wait + 120 }; return false; }
  if (!quiet) {
    if (cdLeft > 30) toast(kind === 'move' ? `${MOVES[movesOf(m.species, m.form)[slot]].name} 준비까지 ${(cdLeft / 1000).toFixed(1)} s` : `회피 가능까지 ${(cdLeft / 1000).toFixed(1)} s`);
    else if (busyLeft() > 0) { buffered = { kind, slot, until: performance.now() + BUFFER_MS }; }
  }
  return false;
}
function cmdMove(slot) { tryAction('move', slot, false); }
function cmdDodge() { tryAction('dodge', 0, false); }
// 매 프레임: 버퍼 소비, 버튼을 누르고 있으면 준비되는 즉시 다시 사용
function pumpInput() {
  if (!snap || !inBattle()) { buffered = null; return; }
  if (buffered) {
    if (performance.now() > buffered.until) buffered = null;
    else if (tryAction(buffered.kind, buffered.slot, true)) buffered = null;
  }
  const holds = [...held];
  if (keys.has('KeyQ')) holds.push(2);
  if (keys.has('KeyE')) holds.push(3);
  if (!buffered) for (const slot of holds) {
    const m = myMon(), T = estT();
    if (((m.cd[cdKey(movesOf(m.species, m.form)[slot])] || 0) - T) <= 30 && busyLeft() <= 30) { issue('move', slot); break; }
  }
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
// 추적 카메라: 내 몬스터를 따라가며 조준 방향으로 살짝 앞을 보여 주고,
// 상대가 멀어지면 화면 안에 들어오도록 줌아웃한다. 타격 시 흔들림·줌 펀치.
const cam = { x: 0, y: 0, s: 0, trauma: 0, punch: 0, lastAim: null };
const clampN = (v, a, b) => Math.max(a, Math.min(b, v));
function addShake(t) { cam.trauma = Math.min(1, cam.trauma + t); }
function layout(dt = 0) {
  const full = Math.min(W / 25.5, (H - 170) / (16.8 * K));
  const close = Math.min(W / 17, (H - 150) / (11 * K));
  let tx = 0, ty = 0, ts = full;
  const live = snap && snap.phase !== 'pick' && snap.phase !== 'end' && snap.players[snap.you].actor;
  if (live) {
    const me = actorPos(snap.you), opA = snap.players[1 - snap.you].actor;
    const aim = cam.lastAim || me;
    tx = me.x + clampN(aim.x - me.x, -5, 5) * 0.22;
    ty = me.y + clampN(aim.y - me.y, -4, 4) * 0.22;
    if (opA) {
      const op = actorPos(1 - snap.you);
      const needW = Math.abs(op.x - tx) + 3.2, needH = Math.abs(op.y - ty) + 2.6;
      ts = clampN(Math.min(W / 2 / needW, (H - 160) / 2 / (needH * K)), full, close);
    } else ts = close;
    if (snap.phase === 'countdown') { tx = 0; ty = 0; ts = full; }
  }
  if (!cam.s) { cam.s = ts; cam.x = tx; cam.y = ty; }
  const kf = dt ? Math.min(1, dt * 7) : 1, kz = dt ? Math.min(1, dt * 2.5) : 1;
  cam.x += (tx - cam.x) * kf; cam.y += (ty - cam.y) * kf; cam.s += (ts - cam.s) * kz;
  // 전장 밖이 너무 많이 보이지 않게 중심 제한
  const halfW = W / 2 / cam.s, halfH = (H - 140) / 2 / (cam.s * K), m = 1.2;
  cam.x = halfW > (ARENA.maxX - ARENA.minX) / 2 + m ? 0 : clampN(cam.x, ARENA.minX - m + halfW, ARENA.maxX + m - halfW);
  cam.y = halfH > (ARENA.maxY - ARENA.minY) / 2 + m ? 0 : clampN(cam.y, ARENA.minY - m + halfH, ARENA.maxY + m - halfH);
  cam.trauma = Math.max(0, cam.trauma - dt * 2.2);
  cam.punch *= Math.max(0, 1 - dt * 14);
  const sh = cam.trauma * cam.trauma * 16;
  S = cam.s * (1 + cam.punch);
  OX = W / 2 - cam.x * S + (Math.random() * 2 - 1) * sh;
  OY = (H - 120) / 2 + 20 - cam.y * S * K + (Math.random() * 2 - 1) * sh;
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

// ---------------- 그리기: 전장 ----------------
function drawArena() {
  // 바깥: 어두운 흙바닥
  ctx.fillStyle = '#14161f'; ctx.fillRect(0, 0, LW, LH);
  const tl = unproj(0, 0), br = unproj(LW, LH);
  for (let i = Math.floor(tl.x) - 1; i <= Math.ceil(br.x); i++) for (let j = Math.floor(tl.y) - 1; j <= Math.ceil(br.y); j++) {
    const inside = i >= ARENA.minX && i < ARENA.maxX && j >= ARENA.minY && j < ARENA.maxY;
    const [x0, y0] = P(i, j), [x1, y1] = P(i + 1, j + 1);
    const X0 = Math.round(x0), Y0 = Math.round(y0), X1 = Math.round(x1), Y1 = Math.round(y1);
    const w = X1 - X0, h = Y1 - Y0;
    if (inside) { // 돌 타일
      const v = hash(i, j);
      ctx.fillStyle = (i + j) & 1 ? (v < 0.5 ? '#3b4157' : '#394055') : (v < 0.5 ? '#41485f' : '#3f465d');
      ctx.fillRect(X0, Y0, w, h);
      ctx.fillStyle = '#4a5270'; ctx.fillRect(X0, Y0, w, 1); ctx.fillRect(X0, Y0, 1, h); // 윗·왼 밝은 모서리
      ctx.fillStyle = '#2e3346'; ctx.fillRect(X0, Y1 - 1, w, 1); ctx.fillRect(X1 - 1, Y0, 1, h); // 아래·오른 홈
      for (let k = 0; k < 4; k++) { // 얼룩 점
        const r = hash(i, j, k + 1);
        ctx.fillStyle = r < 0.5 ? '#353b50' : '#4b5370';
        ctx.fillRect(X0 + 2 + Math.floor(hash(i, j, k + 9) * (w - 4)), Y0 + 2 + Math.floor(hash(i, j, k + 17) * (h - 4)), r < 0.25 ? 2 : 1, 1);
      }
      if (hash(i, j, 40) < 0.12) { // 금
        ctx.fillStyle = '#2b3042';
        let cx = X0 + Math.floor(w * 0.3), cy = Y0 + Math.floor(h * 0.3);
        for (let k = 0; k < 6; k++) { ctx.fillRect(cx, cy, 1, 1); cx += 1; cy += hash(i, j, 50 + k) < 0.5 ? 1 : 0; }
      }
    } else { // 바깥 흙 + 풀포기
      ctx.fillStyle = (i + j) & 1 ? '#1b1e2a' : '#1d2030'; ctx.fillRect(X0, Y0, w, h);
      if (hash(i, j, 3) < 0.35) {
        const gx = X0 + Math.floor(hash(i, j, 4) * (w - 3)), gy = Y0 + Math.floor(hash(i, j, 5) * (h - 3));
        ctx.fillStyle = '#2c4a37'; ctx.fillRect(gx, gy + 1, 1, 2); ctx.fillRect(gx + 2, gy + 1, 1, 2); ctx.fillStyle = '#3a6347'; ctx.fillRect(gx + 1, gy, 1, 3);
      }
    }
  }
  // 경계: 노랑·검정 경고 띠
  const [ax, ay] = P(ARENA.minX, ARENA.minY), [bx, by] = P(ARENA.maxX, ARENA.maxY);
  const AX = Math.round(ax), AY = Math.round(ay), BX = Math.round(bx), BY = Math.round(by);
  for (let x = AX; x < BX; x += 4) { ctx.fillStyle = ((x - AX) >> 2) & 1 ? '#1c1c22' : '#e6c15a'; ctx.fillRect(x, AY - 2, Math.min(4, BX - x), 2); ctx.fillRect(x, BY, Math.min(4, BX - x), 2); }
  for (let y = AY; y < BY; y += 4) { ctx.fillStyle = ((y - AY) >> 2) & 1 ? '#1c1c22' : '#e6c15a'; ctx.fillRect(AX - 2, y, 2, Math.min(4, BY - y)); ctx.fillRect(BX, y, 2, Math.min(4, BY - y)); }
  // 중앙 문양, 시작 지점
  const [cx, cy] = P(0, 0);
  pxRing(ctx, cx, cy, S * 1.5, S * 1.5 * K, '#4f5878', 1);
  pxRing(ctx, cx, cy, S * 0.35, S * 0.35 * K, '#4f5878', 1);
  for (const sp of ARENA.spawns) { const [a, b] = P(sp.x, sp.y); pxRing(ctx, a, b, S * 0.9, S * 0.9 * K, '#4a5270', 1); }
}
function drawObstacle(b) {
  const h = 0.6;
  const [ax, ay] = P(b.x, b.y), [bx, by] = P(b.x + b.w, b.y + b.h);
  const X0 = Math.round(ax), X1 = Math.round(bx), top = Math.round(ay - h * S), mid = Math.round(by - h * S), bot = Math.round(by);
  const w = X1 - X0;
  // 그림자
  ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fillRect(X0 + 2, bot, w, 3);
  // 앞면: 벽돌
  ctx.fillStyle = '#4c5168'; ctx.fillRect(X0, mid, w, bot - mid);
  ctx.fillStyle = '#3a3e52';
  for (let y = mid + 4, r = 0; y < bot; y += 4, r++) {
    ctx.fillRect(X0, y, w, 1);
    for (let x = X0 + (r & 1 ? 4 : 0); x < X1; x += 8) ctx.fillRect(x, y - 3, 1, 3);
  }
  ctx.fillStyle = '#5a6079'; ctx.fillRect(X0, mid, w, 1);
  // 윗면
  ctx.fillStyle = '#737a98'; ctx.fillRect(X0, top, w, mid - top);
  ctx.fillStyle = '#8a92b2'; ctx.fillRect(X0, top, w, 1); ctx.fillRect(X0, top, 1, mid - top);
  ctx.fillStyle = '#656c88';
  for (let k = 0; k < 5; k++) ctx.fillRect(X0 + 2 + Math.floor(hash(b.x * 7, b.y * 7, k) * (w - 4)), top + 2 + Math.floor(hash(b.x * 5, b.y * 3, k) * Math.max(1, mid - top - 4)), 2, 1);
  // 외곽선
  ctx.fillStyle = '#1e2130';
  ctx.fillRect(X0 - 1, top - 1, w + 2, 1); ctx.fillRect(X0 - 1, bot, w + 2, 1);
  ctx.fillRect(X0 - 1, top, 1, bot - top); ctx.fillRect(X1, top, 1, bot - top);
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
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 1.5; ctx.stroke(); }
}
function groundCircle(x, y, r, fill, stroke, dash) {
  const [cx, cy] = P(x, y);
  ctx.beginPath(); ctx.ellipse(cx, cy, r * S, r * S * K, 0, 0, Math.PI * 2);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 1.5; if (dash) ctx.setLineDash(dash); ctx.stroke(); ctx.setLineDash([]); }
}
function alpha(hex, a) {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`;
}

function drawTelegraph(p, pos) {
  const a = snap.players[p].actor, T = estT();
  if (!a?.lock || T >= a.lock.activeAt) return;
  const mv = MOVES[a.lock.moveId], ar = mv.arena, col = moveColor(mv);
  const prog = (T - a.lock.start) / Math.max(1, a.lock.activeAt - a.lock.start);
  const dir = a.facing;
  const st = alpha(col, 0.75 + 0.25 * prog), fi = alpha(col, 0.1 + 0.12 * prog);
  switch (ar.delivery) {
    case 'cone': wedge(pos.x, pos.y, dir, ar.range, ar.angle, fi, st); break;
    case 'melee': wedge(pos.x, pos.y, dir, ar.range, ar.angle || 40, fi, st); break;
    case 'beam': case 'dash': case 'projectile': {
      const len = ar.range || ar.distance;
      const [x0, y0] = P(pos.x, pos.y), [x1, y1] = P(pos.x + Math.cos(dir) * len, pos.y + Math.sin(dir) * len);
      ctx.strokeStyle = st; ctx.lineWidth = ar.delivery === 'projectile' ? 1.5 : Math.max(2, (ar.width || 0.8) * S); ctx.setLineDash([4, 3]);
      ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke(); ctx.setLineDash([]);
      break;
    }
    case 'ring': groundCircle(pos.x, pos.y, ar.radius, fi, st, [3, 3]); break;
    default: break;
  }
  // 선딜 진행 고리
  const [cx, cy] = P(pos.x, pos.y);
  ctx.beginPath(); ctx.ellipse(cx, cy, S * 0.85, S * 0.85 * K, 0, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * prog);
  ctx.strokeStyle = col; ctx.lineWidth = 2; ctx.stroke();
}

function glowDot(x, y, r, col) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, alpha(col, 0.9)); g.addColorStop(0.4, alpha(col, 0.45)); g.addColorStop(1, alpha(col, 0));
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
}
const GROUND_FX = new Set(['cone', 'ring', 'zone']);
function drawEffects(T, layer) {
  const nowMs = performance.now();
  for (const e of snap.effects) {
    const mv = MOVES[e.moveId];
    if (!mv) continue;
    if ((layer === 'ground') !== GROUND_FX.has(e.kind)) { if (!(layer === 'air' && e.kind === 'zone')) continue; }
    const col = moveColor(mv), ar = mv.arena;
    const pos = (e.kind === 'cone' || e.kind === 'beam') ? actorPos(e.owner) : e;
    if (e.kind === 'cone') { // 화염 분사: 옅은 범위 + 파티클(anim.js)
      wedge(pos.x, pos.y, e.dir, ar.range, ar.angle, alpha(col, 0.05), alpha(col, 0.4));
    } else if (e.kind === 'beam') { // 빔: 맥동하는 외곽 + 흰 심지 + 끝 섬광
      const len = e.len ?? ar.range;
      const [x0, y0] = P(pos.x, pos.y, 0.45), [x1, y1] = P(pos.x + Math.cos(e.dir) * len, pos.y + Math.sin(e.dir) * len, 0.45);
      const pulse = 1 + 0.18 * Math.sin(nowMs / 25);
      ctx.lineCap = 'round';
      ctx.globalCompositeOperation = 'lighter';
      ctx.strokeStyle = alpha(col, 0.35); ctx.lineWidth = ar.width * S * 1.8 * pulse; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
      ctx.strokeStyle = alpha(col, 0.9); ctx.lineWidth = ar.width * S * pulse; ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,0.95)'; ctx.lineWidth = ar.width * S * 0.32; ctx.stroke();
      glowDot(x0, y0, S * 0.6 * pulse, col); glowDot(x1, y1, S * 0.8 * pulse, col);
      ctx.globalCompositeOperation = 'source-over';
    } else if (e.kind === 'ring') { // 충격파: 두 겹 고리
      groundCircle(e.x, e.y, e.r, alpha(col, 0.2), null);
      const [cx, cy] = P(e.x, e.y);
      for (const [rr, w, a] of [[e.r, 2, 0.95], [e.r * 0.85, 1.5, 0.6]]) {
        ctx.beginPath(); ctx.ellipse(cx, cy, Math.max(1, rr * S), Math.max(1, rr * S * K), 0, 0, Math.PI * 2);
        ctx.strokeStyle = alpha(col, a); ctx.lineWidth = w; ctx.stroke();
      }
    } else if (e.kind === 'zone') { // 착탄 예고: 회전 점선 + 채워지는 원
      const left = Math.max(0, e.at - T), total = ar.active;
      const f = 1 - left / total;
      if (layer === 'ground') {
      groundCircle(e.x, e.y, e.r, alpha(col, 0.16 + 0.2 * f), null);
      const [cx, cy] = P(e.x, e.y);
      ctx.save(); ctx.translate(cx, cy); ctx.scale(1, K);
      ctx.rotate(nowMs / 400);
      ctx.beginPath(); ctx.arc(0, 0, e.r * S, 0, Math.PI * 2); ctx.setLineDash([4, 3]); ctx.strokeStyle = alpha(col, 0.95); ctx.lineWidth = 1.5; ctx.stroke(); ctx.setLineDash([]);
      ctx.restore();
      groundCircle(e.x, e.y, e.r * f, alpha(col, 0.28), alpha(col, 0.6));
      }
      if (layer === 'air' && ar.delivery === 'lob' && e.sx != null) { // 포물선으로 날아가는 탄 + 그림자
        const k = Math.min(1, Math.max(0, f));
        const x = e.sx + (e.x - e.sx) * k, y = e.sy + (e.y - e.sy) * k, z = 0.5 + Math.sin(k * Math.PI) * 2.5;
        const [gx, gy] = P(x, y);
        ctx.beginPath(); ctx.ellipse(gx, gy, S * 0.25, S * 0.25 * K * 0.6, 0, 0, Math.PI * 2); ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.fill();
        const [px, py] = P(x, y, z);
        glowDot(px, py, S * 0.5, col);
        ctx.beginPath(); ctx.arc(px, py, S * 0.22, 0, Math.PI * 2); ctx.fillStyle = col; ctx.fill();
        ctx.beginPath(); ctx.arc(px - S * 0.06, py - S * 0.06, S * 0.08, 0, Math.PI * 2); ctx.fillStyle = 'rgba(255,255,255,0.8)'; ctx.fill();
      }
    } else if (e.kind === 'swing') { // 근접: 휘두르는 초승달 궤적
      const life = Math.max(60, (e.until ?? T) - (e.born ?? T) + 120);
      const k = Math.min(1, Math.max(0, (T - (e.born ?? T)) / life));
      const half = ((ar.angle || 50) / 2) * Math.PI / 180;
      const o = actorPos(e.owner);
      const sweep = -half + 2 * half * Math.min(1, k * 2.2);
      const r = ar.range;
      ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 10; i++) {
        const t0 = -half + (sweep + half) * (i / 10), t1 = -half + (sweep + half) * ((i + 1) / 10);
        const w = (i + 1) / 10;
        const [ax, ay] = P(o.x + Math.cos(e.dir + t0) * r * 0.95, o.y + Math.sin(e.dir + t0) * r * 0.95, 0.5);
        const [bx, by] = P(o.x + Math.cos(e.dir + t1) * r * 0.95, o.y + Math.sin(e.dir + t1) * r * 0.95, 0.5);
        ctx.strokeStyle = alpha(i > 7 ? '#ffffff' : col, (1 - k) * (0.25 + 0.75 * w));
        ctx.lineWidth = Math.max(1.5, S * 0.28 * w); ctx.lineCap = 'butt';
        ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx, by); ctx.stroke();
      }
      ctx.globalCompositeOperation = 'source-over';
    }
  }
}
function drawProjectiles() {
  for (const e of snap.effects) {
    if (e.kind !== 'proj') continue;
    const mv = MOVES[e.moveId], col = moveColor(mv);
    if (mv.anim === 'wave') { // 검기: 진행 방향으로 휜 초승달
      const crimson = mv.fx === 'Crimson';
      const r = e.radius * S * 1.7, [cx, cy] = P(e.x - Math.cos(e.dir) * e.radius * 0.9, e.y - Math.sin(e.dir) * e.radius * 0.9, 0.5);
      const dir = Math.atan2(Math.sin(e.dir) * K, Math.cos(e.dir));
      ctx.save(); ctx.translate(cx, cy);
      const crescent = (rad, w, fill) => {
        ctx.beginPath(); ctx.arc(0, 0, rad, dir - 1.25, dir + 1.25);
        ctx.arc(rad * 0.28, 0, rad * 0.85, dir + 1.15, dir - 1.15, true);
        ctx.closePath(); ctx.fillStyle = fill; ctx.fill();
      };
      ctx.rotate(0);
      ctx.globalCompositeOperation = 'lighter';
      crescent(r * 1.25, 0, alpha(col, 0.35));
      ctx.globalCompositeOperation = 'source-over';
      crescent(r, 0, crimson ? '#c0102a' : col);
      crescent(r * 0.92, 0, crimson ? '#1a0a10' : '#ffffff');
      ctx.restore();
      continue;
    }
    const [sx, sy] = P(e.x, e.y);
    ctx.beginPath(); ctx.ellipse(sx, sy, e.radius * S, e.radius * S * K * 0.6, 0, 0, Math.PI * 2); ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.fill();
    const [x, y] = P(e.x, e.y, 0.45);
    // 진행 방향으로 늘어난 탄
    const [tx, ty] = P(e.x - Math.cos(e.dir) * 0.6, e.y - Math.sin(e.dir) * 0.6, 0.45);
    ctx.globalCompositeOperation = 'lighter';
    ctx.strokeStyle = alpha(col, 0.5); ctx.lineCap = 'round'; ctx.lineWidth = Math.max(1.5, e.radius * S * 1.6);
    ctx.beginPath(); ctx.moveTo(tx, ty); ctx.lineTo(x, y); ctx.stroke();
    glowDot(x, y, Math.max(3, e.radius * S * 2.6), mv.cat === 'status' ? '#ffffff' : col);
    ctx.globalCompositeOperation = 'source-over';
    const r0 = Math.max(1.5, e.radius * S * 0.8), X = Math.round(x), Y = Math.round(y), R0 = Math.round(r0);
    ctx.fillStyle = mv.cat === 'status' ? '#ffffff' : col;
    if (mv.cat === 'status') { // 그물·씨앗: 격자 무늬
      for (let i = -R0; i <= R0; i++) { ctx.fillRect(X + i, Y - R0, 1, R0 * 2 + 1); i++; }
      ctx.fillRect(X - R0, Y, R0 * 2 + 1, 1);
    } else if (mv.type === 'Electric') { // 번쩍이는 가시
      ctx.beginPath(); ctx.arc(x, y, r0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffffff';
      for (let i = 0; i < 4; i++) { const a = Math.random() * Math.PI * 2, l = R0 + 1 + Math.floor(Math.random() * 3); ctx.fillRect(Math.round(X + Math.cos(a) * l), Math.round(Y + Math.sin(a) * l), 1, 1); }
    } else if (mv.type === 'Grass') { // 마름모 잎
      ctx.beginPath(); ctx.moveTo(x + r0 * 1.6, y); ctx.lineTo(x, y - r0); ctx.lineTo(x - r0 * 1.6, y); ctx.lineTo(x, y + r0); ctx.closePath(); ctx.fill();
    } else if (mv.type === 'Psychic' || mv.type === 'Fairy') { // 고리 구슬
      ctx.beginPath(); ctx.arc(x, y, r0 + 1, 0, Math.PI * 2); ctx.lineWidth = 1.5; ctx.strokeStyle = col; ctx.stroke();
      ctx.beginPath(); ctx.arc(x, y, Math.max(1, r0 - 1), 0, Math.PI * 2); ctx.fill();
    } else if (mv.type === 'Water') { // 물방울: 진행 방향으로 뾰족
      ctx.beginPath(); ctx.arc(x, y, r0, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.moveTo(x - Math.cos(e.dir) * r0 * 2.2, y - Math.sin(e.dir) * r0 * 2.2 * K);
      ctx.lineTo(x + Math.sin(e.dir) * r0, y - Math.cos(e.dir) * r0); ctx.lineTo(x - Math.sin(e.dir) * r0, y + Math.cos(e.dir) * r0); ctx.closePath(); ctx.fill();
    } else {
      ctx.beginPath(); ctx.arc(x, y, r0, 0, Math.PI * 2); ctx.fill();
    }
    ctx.beginPath(); ctx.arc(x, y, Math.max(0.8, e.radius * S * 0.4), 0, Math.PI * 2); ctx.fillStyle = 'rgba(255,255,255,0.95)'; ctx.fill();
  }
}
// 착탄 충격: 지면 고리 + 섬광
function drawImpacts() {
  const now = performance.now();
  for (const f of impacts) {
    const k = (now - f.born) / (f.big ? 420 : 300);
    if (k > 1) continue;
    const [cx, cy] = P(f.x, f.y);
    const r = (f.r || (f.big ? 1.6 : 1.0)) * (0.3 + easeOutQ(k) * 0.9) * S;
    ctx.beginPath(); ctx.ellipse(cx, cy, r, r * K, 0, 0, Math.PI * 2);
    ctx.strokeStyle = alpha(f.col, 1 - k); ctx.lineWidth = (f.big ? 2.5 : 1.5) * (1 - k) + 1; ctx.stroke();
    if (k < 0.35) {
      const [hx, hy] = P(f.x, f.y, 0.8);
      ctx.globalCompositeOperation = 'lighter';
      glowDot(hx, hy, S * (f.big ? 1.3 : 0.9) * (1 - k / 0.35 * 0.5), f.col);
      ctx.globalCompositeOperation = 'source-over';
    }
  }
  while (impacts.length && now - impacts[0].born > 500) impacts.shift();
}
const easeOutQ = k => 1 - (1 - k) * (1 - k);
// 화면 가장자리 연출: 피격 비네트, 화면 밖 상대 화살표, 미니맵
function drawScreenFx() {
  const hk = (performance.now() - hurtAt) / 380;
  if (hk < 1) {
    const g = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.35, W / 2, H / 2, Math.max(W, H) * 0.7);
    g.addColorStop(0, 'rgba(255,40,40,0)'); g.addColorStop(1, `rgba(255,40,40,${0.45 * (1 - hk)})`);
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  }
  const opA = snap.players[1 - snap.you].actor;
  if (opA && snap.players[1 - snap.you].team) {
    const op = actorPos(1 - snap.you);
    const [x, y] = P(op.x, op.y, 0.6), pad = 40;
    if (x < pad || x > W - pad || y < pad + 30 || y > H - 140) {
      const ex = clampN(x, pad, W - pad), ey = clampN(y, pad + 30, H - 140);
      const a = Math.atan2(y - ey, x - ex);
      ctx.save(); ctx.translate(ex, ey); ctx.rotate(a);
      ctx.beginPath(); ctx.moveTo(14, 0); ctx.lineTo(-8, -10); ctx.lineTo(-8, 10); ctx.closePath();
      ctx.fillStyle = '#ff6b6b'; ctx.fill(); ctx.restore();
    }
  }
  // 미니맵(좌상단)
  const mw = 168, mh = mw * (ARENA.maxY - ARENA.minY) / (ARENA.maxX - ARENA.minX), mx = 16, my = 40;
  const sc = mw / (ARENA.maxX - ARENA.minX);
  const M = (x, y) => [mx + (x - ARENA.minX) * sc, my + (y - ARENA.minY) * sc];
  ctx.fillStyle = 'rgba(15,18,28,0.75)'; ctx.fillRect(mx, my, mw, mh);
  ctx.strokeStyle = '#e6c15a'; ctx.lineWidth = 1; ctx.strokeRect(mx, my, mw, mh);
  ctx.fillStyle = '#6d7490';
  for (const b of ARENA.obstacles) { const [ax, ay] = M(b.x, b.y); ctx.fillRect(ax, ay, b.w * sc, b.h * sc); }
  const vx0 = unproj(0, 0), vx1 = unproj(W, H - 120);
  const [ra, rb] = M(vx0.x, vx0.y), [rc, rd] = M(vx1.x, vx1.y);
  ctx.save(); ctx.beginPath(); ctx.rect(mx, my, mw, mh); ctx.clip();
  ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.strokeRect(ra, rb, rc - ra, rd - rb); ctx.restore();
  for (const p of [0, 1]) {
    if (!snap.players[p].actor) continue;
    const q = actorPos(p), [dx, dy] = M(q.x, q.y);
    ctx.beginPath(); ctx.arc(dx, dy, 4, 0, Math.PI * 2); ctx.fillStyle = p === snap.you ? '#5aa9ff' : '#ff6b6b'; ctx.fill();
  }
}

function hexagon(cx, cy, r) {
  ctx.beginPath();
  for (let i = 0; i < 6; i++) { const a = Math.PI / 6 + i * Math.PI / 3; const x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r * 1.1; i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }
  ctx.closePath();
}

function drawActors(T) {
  const nowS = anim.now();
  const list = [0, 1].map(p => ({ p, pos: actorPos(p), pl: snap.players[p] })).filter(o => o.pl.actor && o.pl.team);
  list.sort((a, b) => a.pos.y - b.pos.y);
  anim.drawGhosts(ctx, P, S);
  for (const { p, pos, pl } of list) {
    const m = pl.team[pl.active];
    if (!m) continue;
    const fainting = m.fainted && nowS - anim.st[p].faintT < 0.8;
    if (m.fainted && !fainting) continue;
    const a = pl.actor;
    const [sx, sy] = P(pos.x, pos.y);
    const R = S * 0.62;
    const pose = anim.pose(p, snap, T);
    const sh = 1 / (1 + pose.tf.lift * 0.8);
    pxEllipse(ctx, sx, sy, R * 0.9 * sh, R * 0.9 * K * 0.6 * sh, `rgba(0,0,0,${0.35 * sh})`);
    if (!m.fainted) pxRing(ctx, sx, sy, R * 1.05, R * 1.05 * K, p === snap.you ? '#5aa9ff' : '#ff6b6b', 1);
    drawPosed(ctx, m.species, m.form, sx, sy, a.facing, R, S, pose);
  }
}
// 몬스터 위 이펙트(이펙트 레이어): 등장 빛기둥, 오버드라이브, 진입 보호막
function drawActorFx(T) {
  for (const p of [0, 1]) {
    const pl = snap.players[p], a = pl.actor, m = pl.team?.[pl.active];
    if (!a || !m || m.fainted) continue;
    const pos = actorPos(p), [sx, sy] = P(pos.x, pos.y), R = S * 0.62;
    anim.drawEntry(ctx, p, P, S, K);
    anim.drawAura(ctx, p, sx, sy, S, m.form, m.species);
    if (a.megaUntil > T) { ctx.beginPath(); ctx.arc(sx, sy - R, R * (1.4 + 0.3 * Math.sin(performance.now() / 30)), 0, Math.PI * 2); ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.5; ctx.stroke(); }
    if (T < a.protectUntil) {
      hexagon(sx, sy - R * 0.9, R * 1.45);
      ctx.fillStyle = 'rgba(255,255,255,0.3)'; ctx.fill();
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.5; ctx.stroke();
    }
  }
}
// 머리 위 정보(원래 해상도): 도트풍 체력 바, 이름, 특성 배너
function drawActorInfo(T) {
  const nowMs = performance.now();
  for (const p of [0, 1]) {
    const pl = snap.players[p], a = pl.actor, m = pl.team?.[pl.active];
    if (!a || !m || m.fainted) continue;
    const pos = actorPos(p), [sx0, sy] = P(pos.x, pos.y), R = S * 0.62;
    const sx = Math.round(sx0 / PX) * PX;
    const top = Math.round((sy - R * (SPECIES[m.species].tall ? 2.85 : 2.4)) / PX) * PX;
    const w = Math.round(S * 1.6 / PX) * PX;
    const x0 = sx - Math.round(w / 2 / PX) * PX;
    const ratio = m.hp / m.maxHp;
    ctx.fillStyle = '#16131f'; ctx.fillRect(x0 - PX, top - PX, w + PX * 2, PX * 4);
    ctx.fillStyle = '#3a3346'; ctx.fillRect(x0, top, w, PX * 2);
    const fw = Math.round(w * ratio / PX) * PX;
    ctx.fillStyle = ratio > 0.5 ? '#4cd08a' : ratio > 0.2 ? '#f2c14e' : '#ff6b6b'; ctx.fillRect(x0, top, fw, PX * 2);
    ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.fillRect(x0, top, fw, PX);
    ctx.font = '700 12px system-ui'; ctx.textAlign = 'center';
    const label = monName(m) + (m.status ? ` · ${STATUS_NAME[m.status.kind]}` : '');
    ctx.lineWidth = 3; ctx.strokeStyle = '#16131f'; ctx.strokeText(label, sx, top - 6);
    ctx.fillStyle = p === snap.you ? '#cfe4ff' : '#ffd0d0'; ctx.fillText(label, sx, top - 6);
    let k = 0;
    for (const b of banners) {
      if (b.p !== p || nowMs - b.born > 900) continue;
      const by = top - 26 - k * 22; k++;
      ctx.font = b.big ? '800 15px system-ui' : '700 12px system-ui';
      const tw = Math.ceil((ctx.measureText(b.text).width + 16) / PX) * PX;
      ctx.fillStyle = '#16131f'; ctx.fillRect(sx - tw / 2 - PX, by - 15 - PX, tw + PX * 2, 21 + PX * 2);
      ctx.fillStyle = b.big ? '#ffd34d' : '#2a2540'; ctx.fillRect(sx - tw / 2, by - 15, tw, 21);
      ctx.fillStyle = b.big ? '#16131f' : '#ffd34d'; ctx.fillText(b.text, sx, by);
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
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.5;
      for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; ctx.beginPath(); ctx.moveTo(x + Math.cos(a) * S * 0.3, y + Math.sin(a) * S * 0.3); ctx.lineTo(x + Math.cos(a) * S * (0.6 + age * 0.6), y + Math.sin(a) * S * (0.6 + age * 0.6)); ctx.stroke(); }
    } else { // 무효: 회색 사선 방패
      ctx.fillStyle = '#5c6378'; ctx.strokeStyle = '#c3c8d6'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(x, y - S * 0.5); ctx.lineTo(x + S * 0.4, y - S * 0.3); ctx.lineTo(x + S * 0.3, y + S * 0.3); ctx.lineTo(x, y + S * 0.5); ctx.lineTo(x - S * 0.3, y + S * 0.3); ctx.lineTo(x - S * 0.4, y - S * 0.3); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(x - S * 0.3, y + S * 0.3); ctx.lineTo(x + S * 0.3, y - S * 0.3); ctx.strokeStyle = '#ff6b6b'; ctx.lineWidth = 1.5; ctx.stroke();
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
  const mv = MOVES[movesOf(m.species, m.form)[0]];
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
  // 도트풍 패널: 각진 모서리 + 이중 테두리
  x = Math.round(x); y = Math.round(y); w = Math.round(w); h = Math.round(h);
  if (fill) { ctx.fillStyle = fill; ctx.fillRect(x + 2, y, w - 4, h); ctx.fillRect(x, y + 2, w, h - 4); ctx.fillRect(x + 1, y + 1, w - 2, h - 2); }
  if (stroke) {
    ctx.fillStyle = stroke;
    ctx.fillRect(x + 2, y, w - 4, 2); ctx.fillRect(x + 2, y + h - 2, w - 4, 2);
    ctx.fillRect(x, y + 2, 2, h - 4); ctx.fillRect(x + w - 2, y + 2, 2, h - 4);
    ctx.fillRect(x + 1, y + 1, 2, 2); ctx.fillRect(x + w - 3, y + 1, 2, 2); ctx.fillRect(x + 1, y + h - 3, 2, 2); ctx.fillRect(x + w - 3, y + h - 3, 2, 2);
  }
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
  movesOf(m.species, m.form).forEach((id, i) => {
    const mv = MOVES[id], x = sx0 + i * (sw + gap), y = by + 6;
    const rem = Math.max(0, (m.cd[cdKey(id)] || 0) - T);
    const key = `${m.species}:${id}`;
    if (lastReady[key] === false && rem === 0) SFX.ready();
    lastReady[key] = rem === 0;
    roundRect(x, y, sw, 84, 8, 'rgba(20,24,36,0.92)', rem === 0 ? moveColor(mv) : '#323850');
    ctx.fillStyle = moveColor(mv); ctx.fillRect(x + 8, y + 8, 4, 30);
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
  layout(dt);
  const input = currentInput();
  cam.lastAim = { x: input.ax, y: input.ay };
  pumpInput(input);
  if (transport) {
    transport.frame(now);
    if (snap) transport.send(input, pending.slice());
    if (transport.kind === 'local') pending = [];
  }
  ctx = mainCtx;
  ctx.fillStyle = '#12141c'; ctx.fillRect(0, 0, W, H);
  if (snap && snap.phase !== 'pick') {
    const T = estT();
    updatePrediction(dt, input);
    anim.tick(dt, snap, actorPos, T);
    // ---- 저해상도 전장 ----
    const fS = S, fOX = OX, fOY = OY;
    S = fS / PX; OX = Math.round(fOX / PX); OY = Math.round(fOY / PX);
    ctx = loCtx; ctx.imageSmoothingEnabled = false;
    drawArena();
    for (const b of ARENA.obstacles) drawObstacle(b);
    // 바닥 이펙트(디더링)
    ctx = fxCtx; ctx.clearRect(0, 0, LW, LH);
    drawEffects(T, 'ground');
    for (const p of [0, 1]) if (snap.players[p].actor) drawTelegraph(p, actorPos(p));
    anim.drawGround(ctx, P, S, K);
    ditherLayer(fxCtx, LW, LH);
    loCtx.drawImage(fx, 0, 0);
    // 몬스터
    ctx = loCtx;
    drawActors(T);
    // 공중 이펙트(디더링)
    ctx = fxCtx; ctx.clearRect(0, 0, LW, LH);
    drawActorFx(T);
    drawEffects(T, 'air');
    drawProjectiles();
    drawImpacts();
    drawFlashes();
    ditherLayer(fxCtx, LW, LH);
    loCtx.drawImage(fx, 0, 0);
    // 작은 파티클은 디더링 없이 또렷하게
    ctx = loCtx;
    anim.drawFront(ctx, P, S);
    S = fS; OX = OX * PX; OY = OY * PX;
    // ---- 확대 + 원래 해상도 UI ----
    ctx = mainCtx;
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(lo, 0, 0, LW * PX, LH * PX);
    drawActorInfo(T);
    drawFloaters();
    drawAim(input);
    drawScreenFx();
    drawHUD(T);
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// ---------------- 메뉴 ----------------
try { $('name').value = localStorage.getItem('arenaName') || ''; } catch { /* 저장소 없음 */ }
$('name').addEventListener('change', () => { try { localStorage.setItem('arenaName', $('name').value); } catch { /* 무시 */ } });
const resetClient = () => { anim.reset(); cam.s = 0; buffered = null; snap = null; buffer.length = 0; pending = []; seq = 1; pred = null; pickBuiltFor = null; };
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
