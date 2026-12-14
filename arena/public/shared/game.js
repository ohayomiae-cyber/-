// 서버 권위 시뮬레이션. 서버·로컬(봇) 모드·테스트가 같은 코드를 쓴다.
// 시간은 정수 ms, 고정 10 ms 틱. 전투 시간(t)은 교대 동결·재접속 대기 중 멈춘다.
import { CONFIG, ARENA, SPECIES, ROSTER, MOVES, ABILITIES, STATUS_INFO, calcStats, typeMultiplier, TYPES, movesOf, cdKey } from './data.js';

const DEG = Math.PI / 180;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ---------- 기하 ----------
function segAABB(x0, y0, x1, y1, b) {
  // 선분이 사각형에 들어가는 첫 지점의 비율(0..1), 없으면 null
  let tmin = 0, tmax = 1;
  const dx = x1 - x0, dy = y1 - y0;
  for (const [p, d, lo, hi] of [[x0, dx, b.x, b.x + b.w], [y0, dy, b.y, b.y + b.h]]) {
    if (Math.abs(d) < 1e-12) {
      if (p < lo || p > hi) return null;
    } else {
      let t1 = (lo - p) / d, t2 = (hi - p) / d;
      if (t1 > t2) [t1, t2] = [t2, t1];
      tmin = Math.max(tmin, t1);
      tmax = Math.min(tmax, t2);
      if (tmin > tmax) return null;
    }
  }
  return tmin;
}
export function rayClip(x0, y0, x1, y1) {
  let best = 1;
  for (const b of ARENA.obstacles) {
    const t = segAABB(x0, y0, x1, y1, b);
    if (t !== null && t < best) best = t;
  }
  return best; // 1 = 막힘 없음
}
function losClear(x0, y0, x1, y1) { return rayClip(x0, y0, x1, y1) >= 1; }
function inObstacle(x, y, pad = 0) {
  return ARENA.obstacles.some(b => x > b.x - pad && x < b.x + b.w + pad && y > b.y - pad && y < b.y + b.h + pad);
}
function resolveCircle(pos, r) {
  pos.x = clamp(pos.x, ARENA.minX + r, ARENA.maxX - r);
  pos.y = clamp(pos.y, ARENA.minY + r, ARENA.maxY - r);
  for (const b of ARENA.obstacles) {
    const cx = clamp(pos.x, b.x, b.x + b.w), cy = clamp(pos.y, b.y, b.y + b.h);
    const dx = pos.x - cx, dy = pos.y - cy, d2 = dx * dx + dy * dy;
    if (d2 < r * r) {
      if (d2 > 1e-9) {
        const d = Math.sqrt(d2);
        pos.x = cx + dx / d * r; pos.y = cy + dy / d * r;
      } else {
        // 중심이 내부: 가장 가까운 변으로 밀어냄
        const opts = [
          [b.x - r - pos.x, 0], [b.x + b.w + r - pos.x, 0], [0, b.y - r - pos.y], [0, b.y + b.h + r - pos.y],
        ].sort((a, c) => Math.hypot(...a) - Math.hypot(...c));
        pos.x += opts[0][0]; pos.y += opts[0][1];
      }
    }
  }
}
function distPointSeg(px, py, x0, y0, x1, y1) {
  const dx = x1 - x0, dy = y1 - y0, l2 = dx * dx + dy * dy;
  let t = l2 > 0 ? ((px - x0) * dx + (py - y0) * dy) / l2 : 0;
  t = clamp(t, 0, 1);
  return Math.hypot(px - (x0 + dx * t), py - (y0 + dy * t));
}
function angDiff(a, b) {
  let d = a - b;
  while (d > Math.PI) d -= 2 * Math.PI;
  while (d < -Math.PI) d += 2 * Math.PI;
  return d;
}

// ---------- 몬스터(개체) ----------
function formOf(mon) { return SPECIES[mon.species].forms[mon.form]; }
export function moveSpeedOf(stats) {
  const s = CONFIG.moveSpeed;
  return s.min + (s.max - s.min) * clamp((stats.spe - s.speedLo) / (s.speedHi - s.speedLo), 0, 1);
}
function makeMon(speciesId) {
  const f = SPECIES[speciesId].forms.base;
  const stats = calcStats(f.base);
  return {
    species: speciesId, form: 'base', types: f.types.slice(), ability: f.ability, stats,
    maxHp: stats.hp, hp: stats.hp, status: null, seed: null, atkBoostUntil: -1,
    cd: {}, dodgeReadyAt: 0, fainted: false,
  };
}

export function damageFor(atkMon, move, power, defMon, opts = {}) {
  const eff = typeMultiplier(move.type, defMon.types);
  if (eff === 0) return { damage: 0, eff, mods: [] };
  const phys = move.cat === 'physical';
  let A = phys ? atkMon.stats.atk : atkMon.stats.spa;
  if (phys && opts.atkBoost) A *= opts.atkBoost;
  const D = phys ? defMon.stats.def : defMon.stats.spd;
  const base = (22 * power * A / D) / 50 + 2;
  let m = (atkMon.types.includes(move.type) ? CONFIG.stab : 1) * eff;
  const mods = [];
  const low = atkMon.hp <= Math.floor(atkMon.maxHp / 3);
  const ab = atkMon.ability;
  if (ab === 'last_ember' && low && move.type === 'Fire') { m *= 1.5; mods.push(ab); }
  if (ab === 'undertow' && low && move.type === 'Water') { m *= 1.5; mods.push(ab); }
  if (ab === 'last_bloom' && low && move.type === 'Grass') { m *= 1.5; mods.push(ab); }
  if (ab === 'keen_talons' && move.flags.contact) { m *= 1.3; mods.push(ab); }
  if (ab === 'resonance_cannon' && move.flags.pulse) { m *= 1.5; mods.push(ab); }
  if (ab === 'finesse' && move.refPower > 0 && move.refPower <= 60) { m *= 1.5; mods.push(ab); }
  if (ab === 'swordsmanship' && move.flags.blade) { m *= 1.2; mods.push(ab); }
  if (ab === 'crimson_mask') { m *= 1.25; mods.push(ab); }
  return { damage: Math.max(1, Math.floor(base * m)), eff, mods };
}

// ---------- 게임 ----------
export class Game {
  constructor(opts = {}) {
    this.cfg = { ...CONFIG, ...(opts.config || {}) };
    this.seed = opts.seed ?? 20261214;
    this.names = opts.names || ['플레이어 1', '플레이어 2'];
    this.reset();
  }

  reset() {
    this.rng = mulberry32(this.seed);
    this.phase = 'pick';
    this.phaseT = 0;
    this.t = 0;
    this.paused = false;
    this.result = null;
    this.effects = [];
    this.eventLog = [];
    this.eventCursor = [0, 0];
    this.nextEffectId = 1;
    this.rematch = [false, false];
    this.players = [0, 1].map(i => ({
      idx: i, name: this.names[i], roster: ROSTER.slice(), picks: null, team: [], active: 0,
      switchReadyAt: 0, megaUsed: false, lastSeq: 0, queue: [],
      input: { mx: 0, my: 0, ax: i === 0 ? 0 : 0, ay: 0 },
      revealed: [false, false, false], replaceChoice: null, needsReplace: false,
      actor: null, reconnectsLeft: this.cfg.reconnectsPerPlayer,
    }));
  }

  ev(e, onlyFor = null) {
    e.t = this.t;
    e.only = onlyFor;
    this.eventLog.push(e);
  }

  // ---------- 명령 ----------
  setInput(p, inp) {
    const pl = this.players[p];
    if (typeof inp.mx === 'number') {
      const l = Math.hypot(inp.mx, inp.my);
      pl.input.mx = l > 1 ? inp.mx / l : inp.mx;
      pl.input.my = l > 1 ? inp.my / l : inp.my;
    }
    if (typeof inp.ax === 'number' && isFinite(inp.ax)) { pl.input.ax = inp.ax; pl.input.ay = inp.ay; }
  }

  // 같은 seq는 한 번만 처리한다(재전송 방지). 반환: 처리 여부.
  submit(p, cmd) {
    const pl = this.players[p];
    if (cmd.seq != null) {
      if (cmd.seq <= pl.lastSeq) return false;
      pl.lastSeq = cmd.seq;
    }
    if (cmd.type === 'pick') return this.cmdPick(p, cmd.order);
    if (cmd.type === 'replace') {
      if (this.phase === 'replace' && pl.needsReplace) {
        const m = pl.team[cmd.slot];
        if (m && !m.fainted) pl.replaceChoice = cmd.slot;
        else this.ev({ type: 'reject', p, msg: '기절한 몬스터' }, p);
      }
      return true;
    }
    if (cmd.type === 'rematch') {
      if (this.phase === 'ended') {
        this.rematch[p] = true;
        if (this.rematch[0] && this.rematch[1]) this.reset();
      }
      return true;
    }
    if (['move', 'dodge', 'switch', 'mega'].includes(cmd.type)) {
      if (this.phase !== 'battle') {
        this.ev({ type: 'reject', p, msg: '지금은 행동할 수 없음' }, p);
        return true;
      }
      pl.queue.push(cmd);
      return true;
    }
    return false;
  }

  cmdPick(p, order) {
    const pl = this.players[p];
    if (this.phase !== 'pick' || pl.picks) return false;
    if (!Array.isArray(order) || order.length !== 3) return false;
    const set = new Set(order);
    if (set.size !== 3 || order.some(i => !Number.isInteger(i) || i < 0 || i >= pl.roster.length)) return false;
    pl.picks = order.slice();
    this.ev({ type: 'picked', p }, null);
    return true;
  }

  // ---------- 틱 ----------
  step() {
    if (this.paused) return;
    const dt = this.cfg.tickMs;
    switch (this.phase) {
      case 'pick':
        this.phaseT += dt;
        if ((this.players[0].picks && this.players[1].picks) || this.phaseT >= this.cfg.pickMs) this.finishPicks();
        break;
      case 'countdown':
        this.phaseT += dt;
        if (this.phaseT >= this.cfg.countdownMs) { this.phase = 'battle'; this.phaseT = 0; this.ev({ type: 'start' }); }
        break;
      case 'replace':
        this.phaseT += dt;
        if (this.players.every(pl => !pl.needsReplace || pl.replaceChoice !== null) || this.phaseT >= this.cfg.replacementPickMs) this.finishReplace();
        break;
      case 'battle':
        this.battleTick();
        break;
      default:
        break;
    }
  }

  finishPicks() {
    for (const pl of this.players) {
      // 시간 초과: 유효한 선택은 유지하고 빈 칸은 등록 순서로 채운다
      const order = (pl.picks || pl.pendingPicks || []).slice(0, 3);
      for (let i = 0; i < pl.roster.length && order.length < 3; i++) if (!order.includes(i)) order.push(i);
      pl.picks = order;
      pl.team = order.map(i => makeMon(pl.roster[i]));
      pl.active = 0;
      pl.revealed = [true, false, false];
      const s = ARENA.spawns[pl.idx];
      pl.actor = this.newActor(s.x, s.y, s.facing);
      pl.input.ax = s.x + Math.cos(s.facing) * 5; pl.input.ay = s.y;
    }
    this.phase = 'countdown';
    this.phaseT = 0;
    this.ev({ type: 'leads', leads: this.players.map(pl => pl.team[0].species) });
  }

  newActor(x, y, facing) {
    return { x, y, facing, lock: null, dash: null, dodge: null, megaUntil: -1, protectUntil: -1, invulnUntil: -1 };
  }

  mon(p) { const pl = this.players[p]; return pl.team[pl.active]; }

  busy(pl, T) {
    const a = pl.actor;
    return (a.lock && T < a.lock.until) || (a.dodge && T < a.dodge.until) || a.megaUntil > T || !!a.dash;
  }

  battleTick() {
    const T = this.t;
    // 1. 명령 선택: 플레이어당 하나, 우선순위 교체 > 회피 > 메가 > 기술
    const prio = { switch: 0, dodge: 1, mega: 2, move: 3 };
    const chosen = [null, null];
    for (const pl of this.players) {
      if (!pl.queue.length) continue;
      pl.queue.sort((a, b) => prio[a.type] - prio[b.type]);
      chosen[pl.idx] = pl.queue[0];
      for (const c of pl.queue.slice(1)) this.ev({ type: 'reject', p: pl.idx, msg: '같은 순간에는 행동 하나만' }, pl.idx);
      pl.queue = [];
    }
    for (const kind of ['switch', 'dodge', 'mega', 'move']) {
      for (const p of [0, 1]) {
        const c = chosen[p];
        if (!c || c.type !== kind) continue;
        if (kind === 'switch') this.trySwitch(p, c.slot, T);
        else if (kind === 'dodge') this.tryDodge(p, T);
        else if (kind === 'mega') this.tryMega(p, T);
        else this.tryMove(p, c.slot, T);
      }
    }
    // 2. 선딜 종료 → 효과 생성
    for (const pl of this.players) {
      const a = pl.actor;
      if (a.lock && !a.lock.spawned && T >= a.lock.activeAt) { a.lock.spawned = true; this.spawnEffect(pl.idx, a.lock, T); }
    }
    // 3. 이동
    for (const pl of this.players) this.moveActor(pl, T);
    // 4. 효과 판정
    const hits = [];
    this.flushMelee(hits);
    for (const e of this.effects) this.updateEffect(e, T, hits);
    for (const pl of this.players) {
      const a = pl.actor;
      if (a.dash) this.dashContact(pl, T, hits);
    }
    this.effects = this.effects.filter(e => !e.dead);
    // 5. 지속 피해(독·씨앗)
    for (const pl of this.players) this.statusTick(pl, T, hits);
    // 6. 일괄 판정
    this.resolveHits(hits, T);
    // 7. 기절·승패
    const ended = this.checkKnockouts(T);
    // 8. 시간
    this.t += this.cfg.tickMs;
    if (!ended && this.phase === 'battle' && this.t >= this.cfg.matchDurationMs) this.adjudicate();
  }

  // ---------- 행동 ----------
  reject(p, msg) { this.ev({ type: 'reject', p, msg }, p); return false; }

  trySwitch(p, slot, T) {
    const pl = this.players[p];
    if (!Number.isInteger(slot) || slot < 0 || slot > 2) return this.reject(p, '잘못된 슬롯');
    if (slot === pl.active) return this.reject(p, '이미 나와 있음');
    if (pl.team[slot].fainted) return this.reject(p, '기절한 몬스터');
    if (T < pl.switchReadyAt) return this.reject(p, `교체 가능까지 ${((pl.switchReadyAt - T) / 1000).toFixed(1)} s`);
    if (this.busy(pl, T)) return this.reject(p, '행동 중에는 교체할 수 없음');
    const out = pl.team[pl.active];
    out.seed = null; out.atkBoostUntil = -1; // 교체 시 해제되는 효과
    const a = pl.actor;
    pl.active = slot;
    pl.revealed[slot] = true;
    pl.actor = this.newActor(a.x, a.y, a.facing);
    pl.actor.protectUntil = T + this.cfg.entryProtectionMs;
    pl.switchReadyAt = T + this.cfg.switchCooldownMs;
    this.ev({ type: 'switch', p, slot, species: pl.team[slot].species, form: pl.team[slot].form, protectUntil: pl.actor.protectUntil });
    // onBattleEntry: 이 로스터에는 사용 특성 없음(이벤트 자리만 유지)
    return true;
  }

  tryDodge(p, T) {
    const pl = this.players[p], a = pl.actor, m = this.mon(p);
    if (T < a.protectUntil) return this.reject(p, '진입 보호 중');
    if (this.busy(pl, T)) return this.reject(p, '행동 중');
    if (T < m.dodgeReadyAt) return this.reject(p, `회피 가능까지 ${((m.dodgeReadyAt - T) / 1000).toFixed(1)} s`);
    let dx = pl.input.mx, dy = pl.input.my;
    const l = Math.hypot(dx, dy);
    if (l < 0.1) { dx = Math.cos(a.facing); dy = Math.sin(a.facing); } else { dx /= l; dy /= l; }
    a.dodge = { dx, dy, until: T + this.cfg.dodgeTravelMs };
    a.invulnUntil = T + this.cfg.dodgeInvulnMs;
    const mul = m.status?.kind === 'par' ? this.cfg.paralysisDodgeMul : 1;
    m.dodgeReadyAt = T + Math.round(this.cfg.dodgeRechargeMs * mul / 10) * 10;
    this.ev({ type: 'dodge', p });
    return true;
  }

  tryMega(p, T) {
    const pl = this.players[p], a = pl.actor, m = this.mon(p);
    if (pl.megaUsed) return this.reject(p, '오버드라이브 사용됨');
    const od = SPECIES[m.species].forms.od;
    if (!od || m.form === 'od') return this.reject(p, '오버드라이브 불가');
    if (T < a.protectUntil) return this.reject(p, '진입 보호 중');
    if (this.busy(pl, T)) return this.reject(p, '행동 중');
    pl.megaUsed = true;
    const ratio = m.hp / m.maxHp;
    m.form = 'od';
    m.types = od.types.slice();
    m.stats = calcStats(od.base);
    const oldMax = m.maxHp;
    m.maxHp = m.stats.hp;
    if (m.maxHp !== oldMax) m.hp = Math.max(1, Math.floor(m.maxHp * ratio));
    const oldAb = m.ability;
    m.ability = od.ability; // onFormChange: 기존 특성 해제, 새 특성 1회 등록
    a.megaUntil = T + this.cfg.overdriveTransformMs;
    this.ev({ type: 'overdrive', p, species: m.species, from: oldAb, ability: m.ability });
    return true;
  }

  tryMove(p, slot, T) {
    const pl = this.players[p], a = pl.actor, m = this.mon(p);
    const id = movesOf(m.species, m.form)[slot];
    if (!id) return this.reject(p, '잘못된 기술');
    const mv = MOVES[id];
    if (T < a.protectUntil) return this.reject(p, '진입 보호 중');
    if (this.busy(pl, T)) return this.reject(p, '행동 중');
    const ready = m.cd[cdKey(id)] ?? 0;
    if (T < ready) return this.reject(p, `${mv.name} 준비까지 ${((ready - T) / 1000).toFixed(1)} s`);
    const ar = mv.arena;
    m.cd[cdKey(id)] = T + ar.cooldown; // 수락 즉시 쿨다운 확정(강화판은 원래 기술과 공유)
    const active = ar.channel || ar.delivery === 'dash' ? (ar.active || 0) : 0;
    a.lock = {
      moveId: id, slot, start: T, activeAt: T + ar.startup, until: T + ar.startup + active + ar.recovery, spawned: false,
      aimX: pl.input.ax, aimY: pl.input.ay,
    };
    this.ev({ type: 'cast', p, moveId: id, species: m.species });
    return true;
  }

  // ---------- 효과 ----------
  aimDir(pl) {
    const a = pl.actor;
    const dx = pl.input.ax - a.x, dy = pl.input.ay - a.y;
    return Math.hypot(dx, dy) < 1e-6 ? a.facing : Math.atan2(dy, dx);
  }

  spawnEffect(p, lock, T) {
    const pl = this.players[p], a = pl.actor, mon = this.mon(p);
    const mv = MOVES[lock.moveId], ar = mv.arena;
    const dir = this.aimDir(pl);
    a.facing = dir;
    const base = { id: this.nextEffectId++, owner: p, mon, moveId: lock.moveId, born: T, hitSet: new Set() };
    switch (ar.delivery) {
      case 'projectile': {
        const n = ar.count || 1;
        for (let i = 0; i < n; i++) {
          const d = dir + (n > 1 ? (i - (n - 1) / 2) * ar.spread * DEG : 0);
          this.effects.push({ ...base, id: this.nextEffectId++, hitSet: new Set(), kind: 'proj', x: a.x + Math.cos(d) * 0.5, y: a.y + Math.sin(d) * 0.5, dir: d, traveled: 0, radius: ar.radius });
        }
        break;
      }
      case 'cone':
        this.effects.push({ ...base, kind: 'cone', dir, hits: ar.hits.map(h => ({ at: T + h.at, power: h.power })), until: T + ar.active });
        break;
      case 'beam':
        this.effects.push({ ...base, kind: 'beam', dir, hits: ar.hits.map(h => ({ at: T + h.at, power: h.power })), until: T + ar.active });
        break;
      case 'melee':
        this.meleeResolve(pl, mv, dir, T);
        break;
      case 'dash': {
        let d = dir;
        if (ar.homing) {
          const o = this.players[1 - p].actor;
          const toE = Math.atan2(o.y - a.y, o.x - a.x);
          const diff = angDiff(toE, dir);
          if (Math.abs(diff) <= ar.homing * DEG) d = toE;
        }
        a.dash = { dx: Math.cos(d), dy: Math.sin(d), speed: ar.distance / (ar.active / 1000), until: T + ar.active, moveId: lock.moveId, hit: false };
        break;
      }
      case 'ring':
        this.effects.push({ ...base, kind: 'ring', x: a.x, y: a.y, until: T + ar.active, r: 0 });
        break;
      case 'lob':
      case 'delayed': {
        let tx = pl.input.ax, ty = pl.input.ay;
        const d = Math.hypot(tx - a.x, ty - a.y);
        if (d > ar.range) { tx = a.x + (tx - a.x) / d * ar.range; ty = a.y + (ty - a.y) / d * ar.range; }
        this.effects.push({ ...base, kind: 'zone', x: tx, y: ty, r: ar.radius, at: T + ar.active, sx: a.x, sy: a.y });
        break;
      }
      case 'self':
        if (ar.effect === 'atkBoost') {
          mon.atkBoostUntil = T + ar.duration; // 재사용 시 지속 갱신, 배율은 중첩 안 됨
          this.ev({ type: 'buff', p, moveId: lock.moveId });
        }
        break;
      case 'blink': {
        let len = ar.distance;
        const ex = a.x + Math.cos(dir) * len, ey = a.y + Math.sin(dir) * len;
        const d = Math.hypot(pl.input.ax - a.x, pl.input.ay - a.y);
        if (d < len) len = Math.max(0.5, d);
        let tx = a.x + Math.cos(dir) * len, ty = a.y + Math.sin(dir) * len;
        // 장애물 안 착지 시 가장 가까운 유효점(뒤로 물림)
        let k = len;
        while (k > 0 && inObstacle(tx, ty, this.cfg.hurtboxRadiusM)) { k -= 0.1; tx = a.x + Math.cos(dir) * k; ty = a.y + Math.sin(dir) * k; }
        const from = { x: a.x, y: a.y };
        a.x = tx; a.y = ty;
        resolveCircle(a, this.cfg.hurtboxRadiusM);
        this.ev({ type: 'blink', p, fx: from.x, fy: from.y, x: a.x, y: a.y });
        void ex; void ey;
        break;
      }
      default: break;
    }
  }

  targetOf(p) { return this.players[1 - p]; }

  meleeResolve(pl, mv, dir, T) {
    const ar = mv.arena, a = pl.actor, o = this.targetOf(pl.idx), oa = o.actor, r = this.cfg.hurtboxRadiusM;
    const dx = oa.x - a.x, dy = oa.y - a.y, dist = Math.hypot(dx, dy);
    let inside = false;
    if (ar.width) {
      const fx = Math.cos(dir), fy = Math.sin(dir);
      const along = dx * fx + dy * fy, side = Math.abs(-dx * fy + dy * fx);
      inside = along >= -r && along <= ar.range + r && side <= ar.width / 2 + r;
    } else {
      const ang = Math.abs(angDiff(Math.atan2(dy, dx), dir));
      inside = dist <= ar.range + r && (dist < r || ang <= (ar.angle / 2) * DEG + Math.atan2(r, Math.max(dist, 0.01)));
    }
    if (inside && losClear(a.x, a.y, oa.x, oa.y)) {
      this.pendingMelee = this.pendingMelee || [];
      this.pendingMelee.push({ atk: pl.idx, atkMon: this.mon(pl.idx), moveId: a.lock.moveId, power: ar.power });
      this.effects.push({ id: this.nextEffectId++, owner: pl.idx, kind: 'swing', x: a.x, y: a.y, dir, moveId: a.lock.moveId, born: T, until: T + (ar.active || 60), hitSet: new Set(), mon: this.mon(pl.idx), done: true });
    } else {
      this.effects.push({ id: this.nextEffectId++, owner: pl.idx, kind: 'swing', x: a.x, y: a.y, dir, moveId: a.lock.moveId, born: T, until: T + (ar.active || 60), hitSet: new Set(), mon: this.mon(pl.idx), done: true });
      if (ar.recoveryMiss) a.lock.until = T + (ar.active || 0) + ar.recoveryMiss;
    }
  }

  ownerAlive(e) {
    const pl = this.players[e.owner];
    return pl.team[pl.active] === e.mon && !e.mon.fainted;
  }

  pushHit(hits, e, power, extra = {}) {
    const mv = MOVES[e.moveId];
    hits.push({ atk: e.owner, atkMon: e.mon, moveId: e.moveId, power, contact: !!mv.flags.contact, effectId: e.id, ...extra });
  }

  updateEffect(e, T, hits) {
    const mv = e.moveId ? MOVES[e.moveId] : null, ar = mv?.arena;
    const tgt = this.targetOf(e.owner), ta = tgt.actor, tmon = tgt.team[tgt.active], r = this.cfg.hurtboxRadiusM;
    switch (e.kind) {
      case 'proj': {
        const step = ar.speed * this.cfg.tickMs / 1000;
        const nx = e.x + Math.cos(e.dir) * step, ny = e.y + Math.sin(e.dir) * step;
        let clipT = ar.blocked ? rayClip(e.x, e.y, nx, ny) : 1;
        const ex = e.x + (nx - e.x) * clipT, ey = e.y + (ny - e.y) * clipT;
        // 대상 접촉
        if (!tmon.fainted && !e.hitSet.has(tmon) && distPointSeg(ta.x, ta.y, e.x, e.y, ex, ey) <= e.radius + r) {
          e.hitSet.add(tmon);
          this.pushHit(hits, e, ar.power, { effect: ar.effect || null, status: mv.cat === 'status' });
          e.dead = true; // 첫 접촉 소멸(보호 중이어도 소모)
        }
        e.x = ex; e.y = ey; e.traveled += step * clipT;
        if (clipT < 1) { e.dead = true; this.ev({ type: 'fizzle', x: e.x, y: e.y }); }
        if (e.traveled >= ar.range) e.dead = true;
        break;
      }
      case 'cone': {
        if (!this.ownerAlive(e)) { e.dead = true; break; }
        const pl = this.players[e.owner], a = pl.actor;
        const want = this.aimDir(pl);
        const maxTurn = ar.turnRate * DEG * this.cfg.tickMs / 1000;
        e.dir += clamp(angDiff(want, e.dir), -maxTurn, maxTurn);
        a.facing = e.dir;
        e.x = a.x; e.y = a.y;
        for (const h of e.hits) {
          if (h.at !== T) continue;
          const dx = ta.x - a.x, dy = ta.y - a.y, dist = Math.hypot(dx, dy);
          const ang = Math.abs(angDiff(Math.atan2(dy, dx), e.dir));
          const okAng = dist < r || ang <= (ar.angle / 2) * DEG + Math.atan2(r, Math.max(dist, 0.01));
          if (!tmon.fainted && dist <= ar.range + r && okAng && (!ar.blocked || losClear(a.x, a.y, ta.x, ta.y))) this.pushHit(hits, e, h.power);
        }
        if (T >= e.until) e.dead = true;
        break;
      }
      case 'beam': {
        if (!this.ownerAlive(e)) { e.dead = true; break; }
        const a = this.players[e.owner].actor;
        e.x = a.x; e.y = a.y;
        const fx = Math.cos(e.dir), fy = Math.sin(e.dir);
        const clip = ar.blocked ? rayClip(a.x, a.y, a.x + fx * ar.range, a.y + fy * ar.range) : 1;
        e.len = ar.range * clip;
        for (const h of e.hits) {
          if (h.at !== T) continue;
          const d = distPointSeg(ta.x, ta.y, a.x, a.y, a.x + fx * e.len, a.y + fy * e.len);
          if (!tmon.fainted && d <= ar.width / 2 + r) this.pushHit(hits, e, h.power, { drain: ar.drain || 0 });
        }
        if (T >= e.until) e.dead = true;
        break;
      }
      case 'ring': {
        const frac = clamp((T - e.born) / (e.until - e.born), 0, 1);
        e.r = ar.radius * frac;
        const dist = Math.hypot(ta.x - e.x, ta.y - e.y);
        if (!tmon.fainted && !e.hitSet.has(tmon) && dist - r <= e.r && (!ar.blocked || losClear(e.x, e.y, ta.x, ta.y))) {
          e.hitSet.add(tmon);
          this.pushHit(hits, e, ar.power);
        }
        if (T >= e.until) e.dead = true;
        break;
      }
      case 'zone': {
        if (T === e.at) {
          const dist = Math.hypot(ta.x - e.x, ta.y - e.y);
          if (!tmon.fainted && dist <= e.r + r) this.pushHit(hits, e, ar.power, { effect: ar.effect || null });
          this.ev({ type: 'burst', x: e.x, y: e.y, r: e.r, moveId: e.moveId });
          e.dead = true;
        }
        break;
      }
      case 'swing':
        if (T >= e.until) e.dead = true;
        break;
      default: e.dead = true;
    }
  }

  flushMelee(hits) {
    if (!this.pendingMelee || !this.pendingMelee.length) return;
    for (const m of this.pendingMelee) {
      const mm = MOVES[m.moveId];
      hits.push({ atk: m.atk, atkMon: m.atkMon, moveId: m.moveId, power: m.power, contact: !!mm.flags.contact });
    }
    this.pendingMelee = [];
  }

  dashContact(pl, T, hits) {
    const a = pl.actor, d = a.dash;
    if (!d) return;
    const tgt = this.targetOf(pl.idx), ta = tgt.actor, tmon = tgt.team[tgt.active];
    if (!d.hit && !tmon.fainted && Math.hypot(ta.x - a.x, ta.y - a.y) <= this.cfg.hurtboxRadiusM * 2) {
      d.hit = true;
      const mv = MOVES[d.moveId];
      hits.push({ atk: pl.idx, atkMon: this.mon(pl.idx), moveId: d.moveId, power: mv.arena.power, contact: !!mv.flags.contact, recoil: mv.arena.recoil || 0 });
      a.dash = null; // 첫 접촉 시 정지
      return;
    }
    if (T + this.cfg.tickMs >= d.until) a.dash = null;
  }

  moveActor(pl, T) {
    const a = pl.actor, mon = this.mon(pl.idx), cfg = this.cfg, dt = cfg.tickMs / 1000;
    if (mon.fainted) return;
    const r = cfg.hurtboxRadiusM;
    if (a.dodge) {
      if (T < a.dodge.until) {
        const sp = cfg.dodgeDistanceM / (cfg.dodgeTravelMs / 1000);
        a.x += a.dodge.dx * sp * dt; a.y += a.dodge.dy * sp * dt;
        resolveCircle(a, r);
      }
      if (T + cfg.tickMs >= a.dodge.until) a.dodge = null;
      return;
    }
    if (a.dash) {
      const before = { x: a.x, y: a.y };
      a.x += a.dash.dx * a.dash.speed * dt; a.y += a.dash.dy * a.dash.speed * dt;
      resolveCircle(a, r);
      const moved = Math.hypot(a.x - before.x, a.y - before.y);
      if (moved < a.dash.speed * dt * 0.5) a.dash = null; // 장애물·경계에서 정지
      return;
    }
    if (a.megaUntil > T) return;
    let mul = 1;
    const lk = a.lock;
    if (lk && T < lk.until) {
      const mv = MOVES[lk.moveId];
      const ar = mv.arena;
      const inChannel = ar.channel && T >= lk.activeAt && T < lk.activeAt + (ar.active || 0);
      mul = inChannel ? (ar.rooted ? 0 : cfg.channelMoveMul) : cfg.castMoveMul;
    }
    if (mon.status?.kind === 'par') mul *= cfg.paralysisMoveMul;
    const sp = moveSpeedOf(mon.stats) * mul;
    a.x += pl.input.mx * sp * dt; a.y += pl.input.my * sp * dt;
    resolveCircle(a, r);
    // 채널 중이 아니면 조준 방향을 바라본다
    const chan = this.effects.find(e => (e.kind === 'cone' || e.kind === 'beam') && e.owner === pl.idx);
    if (!chan) a.facing = this.aimDir(pl);
    if (lk && T >= lk.until) a.lock = null;
  }

  statusTick(pl, T, hits) {
    const m = this.mon(pl.idx);
    if (m.fainted) return;
    const dt = this.cfg.tickMs;
    // 주요 상태이상: 활동 중일 때만 타이머가 흐른다(벤치에서 정지)
    if (m.status) {
      m.status.remain -= dt;
      if (m.status.kind === 'psn') {
        m.status.next -= dt;
        if (m.status.next <= 0) {
          m.status.next += STATUS_INFO.psn.intervalMs;
          hits.push({ residual: true, defP: pl.idx, amount: Math.max(1, Math.floor(m.maxHp / STATUS_INFO.psn.fraction)), kind: 'psn' });
        }
      }
      if (m.status.remain <= 0) { this.ev({ type: 'statusEnd', p: pl.idx, kind: m.status.kind }); m.status = null; }
    }
    if (m.seed) {
      m.seed.remain -= dt; m.seed.next -= dt;
      if (m.seed.next <= 0) {
        m.seed.next += STATUS_INFO.seed.intervalMs;
        hits.push({ residual: true, defP: pl.idx, amount: Math.max(1, Math.floor(m.maxHp / STATUS_INFO.seed.fraction)), kind: 'seed', healP: m.seed.byP });
      }
      if (m.seed.remain <= 0) m.seed = null;
    }
  }

  applyStatus(mon, p, kind, srcMon, srcP, allowMirror = true) {
    if (mon.fainted || mon.hp <= 0) return false;
    if (kind === 'seed') {
      if (mon.types.includes('Grass')) { this.ev({ type: 'immune', p, reason: 'status' }); return false; }
      mon.seed = { remain: STATUS_INFO.seed.durationMs, next: STATUS_INFO.seed.intervalMs, byP: srcP };
      this.ev({ type: 'status', p, kind });
      return true;
    }
    const immune = (kind === 'par' && mon.types.includes('Electric')) || (kind === 'psn' && (mon.types.includes('Poison') || mon.types.includes('Steel')));
    if (immune) { this.ev({ type: 'immune', p, reason: 'status' }); return false; }
    if (mon.status) return false;
    mon.status = kind === 'par' ? { kind, remain: STATUS_INFO.par.durationMs } : { kind, remain: STATUS_INFO.psn.durationMs, next: STATUS_INFO.psn.intervalMs };
    this.ev({ type: 'status', p, kind });
    // onStatusReceived: 거울 결속
    if (allowMirror && mon.ability === 'mirror_bond' && srcMon && (kind === 'par' || kind === 'psn')) {
      this.ev({ type: 'ability', p, ability: 'mirror_bond' });
      this.applyStatus(srcMon, srcP, kind, null, null, false);
    }
    return true;
  }

  resolveHits(hits, T) {
    if (!hits.length) return;
    const dmg = [0, 0];
    const after = []; // 확인된 피격(트리거·흡수·반동·상태)
    for (const h of hits) {
      if (h.residual) {
        dmg[h.defP] += h.amount;
        this.ev({ type: 'residual', p: h.defP, amount: h.amount, kind: h.kind });
        if (h.healP != null) after.push({ kind: 'heal', p: h.healP, amount: h.amount });
        continue;
      }
      const defP = 1 - h.atk, dpl = this.players[defP], da = dpl.actor, dmon = dpl.team[dpl.active];
      const mv = MOVES[h.moveId];
      if (T < da.protectUntil) { this.ev({ type: 'blocked', p: defP, reason: 'protect', moveId: h.moveId, x: da.x, y: da.y }); continue; }
      if (T < da.invulnUntil) { this.ev({ type: 'blocked', p: defP, reason: 'dodge', moveId: h.moveId, x: da.x, y: da.y }); continue; }
      if (mv.cat === 'status') {
        after.push({ kind: 'status', p: defP, mon: dmon, status: h.effect, srcMon: h.atkMon, srcP: h.atk });
        continue;
      }
      const boost = h.atkMon.atkBoostUntil > T ? MOVES.whet_blades.arena.boost : 1;
      const res = damageFor(h.atkMon, mv, h.power, dmon, { atkBoost: boost });
      if (res.eff === 0) { this.ev({ type: 'immune', p: defP, moveId: h.moveId, x: da.x, y: da.y }); continue; }
      dmg[defP] += res.damage;
      this.ev({ type: 'hit', p: defP, moveId: h.moveId, damage: res.damage, eff: res.eff, mods: res.mods, x: da.x, y: da.y });
      for (const ab of res.mods) this.ev({ type: 'ability', p: h.atk, ability: ab, quiet: true });
      if (h.drain) after.push({ kind: 'healMon', mon: h.atkMon, p: h.atk, amount: Math.floor(res.damage * h.drain) });
      if (h.recoil) after.push({ kind: 'recoil', mon: h.atkMon, p: h.atk, amount: Math.max(1, Math.floor(res.damage * h.recoil)) });
      if (h.effect) after.push({ kind: 'status', p: defP, mon: dmon, status: h.effect, srcMon: h.atkMon, srcP: h.atk });
      if (h.contact) after.push({ kind: 'contact', defP, defMon: dmon, atkMon: h.atkMon, atkP: h.atk });
    }
    // 피해 일괄 적용
    for (const p of [0, 1]) {
      if (!dmg[p]) continue;
      const m = this.mon(p);
      const wasHigh = m.hp > Math.floor(m.maxHp / 3);
      m.hp = Math.max(0, m.hp - dmg[p]);
      if (wasHigh && m.hp > 0 && m.hp <= Math.floor(m.maxHp / 3) && ['last_ember', 'undertow', 'last_bloom'].includes(m.ability)) {
        this.ev({ type: 'ability', p, ability: m.ability }); // onHpThreshold
      }
    }
    for (const x of after) if (x.kind === 'recoil') { x.mon.hp = Math.max(0, x.mon.hp - x.amount); this.ev({ type: 'recoil', p: x.p, amount: x.amount }); }
    for (const x of after) {
      if (x.kind === 'heal') { const m = this.mon(x.p); if (m.hp > 0) m.hp = Math.min(m.maxHp, m.hp + x.amount); }
      if (x.kind === 'healMon' && x.mon.hp > 0 && x.amount > 0) x.mon.hp = Math.min(x.mon.maxHp, x.mon.hp + x.amount);
    }
    // onHitConfirmed: 대전 외피(접촉 30%, 접촉 1회당 1번 굴림)
    for (const x of after) {
      if (x.kind !== 'contact' || x.defMon.ability !== 'charged_hide') continue;
      const roll = this.rng();
      if (roll < 0.3 && x.atkMon.hp > 0 && !x.atkMon.status && !x.atkMon.types.includes('Electric')) {
        this.ev({ type: 'ability', p: x.defP, ability: 'charged_hide' });
        this.applyStatus(x.atkMon, x.atkP, 'par', x.defMon, x.defP);
      }
    }
    for (const x of after) if (x.kind === 'status') this.applyStatus(x.mon, x.p, x.status, x.srcMon, x.srcP);
  }

  checkKnockouts(T) {
    const faintedNow = [false, false];
    for (const pl of this.players) {
      const m = pl.team[pl.active];
      if (!m.fainted && m.hp <= 0) {
        m.fainted = true; m.status = null; m.seed = null;
        faintedNow[pl.idx] = true;
        this.ev({ type: 'ko', p: pl.idx, species: m.species });
      }
    }
    if (!faintedNow[0] && !faintedNow[1]) return false;
    const alive = this.players.map(pl => pl.team.filter(m => !m.fainted).length);
    if (alive[0] === 0 && alive[1] === 0) return this.end({ winner: null, reason: '동시 전멸' });
    if (alive[0] === 0) return this.end({ winner: 1, reason: '전멸' });
    if (alive[1] === 0) return this.end({ winner: 0, reason: '전멸' });
    for (const pl of this.players) {
      if (!faintedNow[pl.idx]) continue;
      pl.needsReplace = true; pl.replaceChoice = null;
      const a = pl.actor; a.lock = null; a.dash = null; a.dodge = null;
      this.effects = this.effects.filter(e => !((e.kind === 'cone' || e.kind === 'beam') && e.owner === pl.idx));
    }
    this.phase = 'replace';
    this.phaseT = 0;
    this.ev({ type: 'replace', needs: faintedNow });
    return false;
  }

  finishReplace() {
    const t = this.t;
    for (const pl of this.players) {
      if (!pl.needsReplace) continue;
      let slot = pl.replaceChoice;
      if (slot === null || pl.team[slot].fainted) slot = pl.team.findIndex(m => !m.fainted);
      pl.active = slot;
      pl.revealed[slot] = true;
      const s = ARENA.spawns[pl.idx];
      pl.actor = this.newActor(s.x, s.y, s.facing);
      pl.actor.protectUntil = t + this.cfg.entryProtectionMs;
      pl.switchReadyAt = t + this.cfg.switchCooldownMs; // 강제 투입은 항상 성공, 교체 쿨 재시작
      pl.needsReplace = false; pl.replaceChoice = null;
      this.ev({ type: 'switch', p: pl.idx, slot, species: pl.team[slot].species, form: pl.team[slot].form, forced: true, protectUntil: pl.actor.protectUntil });
    }
    this.phase = 'battle';
    this.phaseT = 0;
  }

  adjudicate() {
    const alive = this.players.map(pl => pl.team.filter(m => !m.fainted).length);
    if (alive[0] !== alive[1]) return this.end({ winner: alive[0] > alive[1] ? 0 : 1, reason: '시간 만료 · 생존 수' });
    // 정확한 비교: 분수 합을 공통 분모로
    const frac = this.players.map(pl => pl.team.map(m => [m.fainted ? 0 : m.hp, m.maxHp]));
    const cmp = (() => {
      const all = [...frac[0], ...frac[1]].map(f => f[1]);
      const L = all.reduce((x, y) => x * y / gcd(x, y), 1);
      const sum = f => f.reduce((s, [h, mx]) => s + h * (L / mx), 0);
      return sum(frac[0]) - sum(frac[1]);
    })();
    if (cmp === 0) return this.end({ winner: null, reason: '시간 만료 · 완전 동률' });
    return this.end({ winner: cmp > 0 ? 0 : 1, reason: '시간 만료 · HP 비율' });
  }

  end(result) {
    this.phase = 'ended';
    this.result = result;
    this.ev({ type: 'end', ...result });
    return true;
  }

  forfeit(p, reason = '연결 끊김') {
    if (this.phase === 'ended') return;
    this.end({ winner: 1 - p, reason });
  }

  // ---------- 스냅샷 ----------
  snapshot(p) {
    const evs = [];
    for (let i = this.eventCursor[p]; i < this.eventLog.length; i++) {
      const e = this.eventLog[i];
      if (e.only == null || e.only === p) evs.push(e);
    }
    this.eventCursor[p] = this.eventLog.length;
    if (this.eventCursor[0] === this.eventLog.length && this.eventCursor[1] === this.eventLog.length && this.eventLog.length > 500) {
      this.eventLog = []; this.eventCursor = [0, 0];
    }
    const showTeams = this.phase !== 'pick';
    const players = this.players.map(pl => {
      const own = pl.idx === p;
      const base = {
        name: pl.name, roster: pl.roster, picked: !!pl.picks, active: pl.active,
        switchReadyAt: pl.switchReadyAt, megaUsed: pl.megaUsed, needsReplace: pl.needsReplace,
      };
      if (own && this.phase === 'pick') base.picks = pl.picks;
      if (!showTeams) return base;
      base.team = pl.team.map((m, i) => {
        if (!own && !pl.revealed[i]) return null; // 공개되지 않은 리저브는 숨김
        const o = {
          species: m.species, form: m.form, hp: m.hp, maxHp: m.maxHp, fainted: m.fainted, types: m.types, ability: m.ability,
          status: m.status ? { kind: m.status.kind, remain: m.status.remain } : null,
          seed: m.seed ? m.seed.remain : 0, atkBoostUntil: m.atkBoostUntil,
        };
        if (own) { o.cd = { ...m.cd }; o.dodgeReadyAt = m.dodgeReadyAt; o.stats = m.stats; }
        return o;
      });
      const a = pl.actor;
      if (a) {
        base.actor = {
          x: a.x, y: a.y, facing: a.facing, protectUntil: a.protectUntil, invulnUntil: a.invulnUntil,
          dodging: !!a.dodge, megaUntil: a.megaUntil, dashing: !!a.dash,
          lock: a.lock ? { moveId: a.lock.moveId, start: a.lock.start, activeAt: a.lock.activeAt, until: a.lock.until } : null,
        };
        if (own) base.actor.lastSeq = pl.lastSeq;
      }
      return base;
    });
    const effects = this.effects.map(e => {
      const o = { id: e.id, kind: e.kind, owner: e.owner, moveId: e.moveId, x: e.x, y: e.y };
      if (e.kind === 'proj') { o.dir = e.dir; o.radius = e.radius; }
      if (e.kind === 'cone' || e.kind === 'beam' || e.kind === 'swing') { o.dir = e.dir; o.len = e.len; o.until = e.until; o.born = e.born; }
      if (e.kind === 'ring') o.r = e.r;
      if (e.kind === 'zone') { o.r = e.r; o.at = e.at; o.sx = e.sx; o.sy = e.sy; }
      return o;
    });
    return {
      phase: this.phase, t: this.t, phaseT: this.phaseT, you: p, paused: this.paused,
      phaseRemain: this.phase === 'pick' ? this.cfg.pickMs - this.phaseT
        : this.phase === 'countdown' ? this.cfg.countdownMs - this.phaseT
          : this.phase === 'replace' ? this.cfg.replacementPickMs - this.phaseT
            : this.cfg.matchDurationMs - this.t,
      result: this.result, rematch: this.rematch.slice(), players, effects, events: evs, ack: this.players[p].lastSeq,
    };
  }
}

function gcd(a, b) { while (b) [a, b] = [b, a % b]; return a; }

export { ABILITIES, TYPES };
