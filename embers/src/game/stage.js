// 방 하나의 모든 것: 지도 · 사물 · 몹 · 카메라 · 판정 · 대본
import { LEVELS, SIGN, TILE as T } from './tuning.js';
import { TileMap } from '../core/tilemap.js';
import { TileArt } from './tiles.js';
import { Backdrop, Metro } from './backdrop.js';
import { Dawn } from './dawn.js';
import { Effects } from './effects.js';
import { Player } from './player.js';
import { FOES, Squad, drawPoint, drawRune, drawStrap } from './foes.js';
import { Actor } from './actor.js';
import { Train } from './train.js';
import { drawEyes } from './janus.js';
import { drawHusks, runWrecks } from './instruments.js';
import './strings.js';
import './harvest.js';
import './river.js';
import { Wheat } from './wheat.js';
import { drawFence } from './thread.js';
import { drawCue, drawSeam } from './weld.js';
import { beatHearts, drawHearts, drawPipe } from './hospital.js';
import { view, U } from '../core/view.js';
import { Pen } from '../core/pen.js';
import { frames, propSize, drawChar, drawProp, glow, text, textWidth } from '../core/assets.js';
import { input } from '../core/input.js';
import { keys, label } from '../core/keys.js';
import { ambience, sfx } from '../core/audio.js';
import { wipe } from './hud.js';
import { FALL } from './fall.js';
import { usable } from './boons.js';
import { Deck, Water } from './water.js';
import { Canal } from './canal.js';
import { Freight } from './freight.js';
import './dockers.js';
import { Find } from './find.js';
import { tuned } from './gear.js';

const abs = Math.abs, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), LIT = '#a9d8c0', mum = s => /^\.+$/.test(s), pace = s => mum(s) ? .28 : .06;          // pace: 한 글자가 나오는 시간. 점뿐인 말(대답하지 못함)은 하나씩 천천히 찍힌다

export class Stage {
  kills = 0; time = 0; deaths = 0;
  finds = []; owe = 0; foes = []; relics = []; shots = []; hooks = []; squads = []; actors = []; lights = []; props = []; shutters = {}; boss = null; doors = null;
  hold = 0; quake = 0; hurtFx = 0; fade = 1; fadeTo = 0; cutscene = false; bars = 0; manual = false; t = 0; done = false; exit = null; dead = 0; arena = null; bounds = null; frame = null; debug = false; shakeOn = true; split = null; focus = null; talk = null; cast = null; photo = null; orders = null; near = null; script = null; aside = null; ask = null; trains = []; wrecks = []; husks = []; hearts = []; pace = null; wire = [];          // wire: 아직 하지 않은 무전 [[누가, 글, 머무는 시간]], wrecks: 다시 일어날 수 있는 기구, hearts: 심전도, pace: 침대를 미는 동안의 속도

  /** keep: 부활하거나 방을 옮길 때 이어받는 값(again: 쓰러졌다가 다시 일어나는 참), env: 저장된 값 { used: 한 번 해 본 조작, … } */
  constructor(def, keep = {}, env = {}) {
    this.def = def; this.env = env; this.used = env.used ??= {}; this.usedAt = {}; this.map = new TileMap(def.rows, def.ramps); this.flags = { ...keep.flags }; this.cleared = new Set(keep.cleared || []); this.cp = keep.cp ?? -1; this.slain = new Set(keep.slain?.[0] === def.id ? keep.slain.slice(1) : []); for (const k of ['kills', 'time', 'deaths']) this[k] = keep[k] || 0; this.fed = this.kills; this.cheated = !!keep.cheated; this.low = keep.low ?? env.level ?? 1;          // low: 이 스테이지를 하는 동안 가장 낮았던 난이도
    this.art = new TileArt(this.map, def); this.back = def.theme === 'city' ? new Backdrop() : def.theme === 'dawn' ? new Dawn(def, this) : def.theme === 'canal' ? new Canal(def, this) : def.theme === 'freight' ? new Freight(def, this) : new Metro(def.theme, def.floor * T); this.fx = new Effects(this);
    this.water = def.water ? new Water(this, def.water) : null; this.decks = this.map.decks; for (const [k, x, o] of def.boats || []) this.addDeck(k, x * T, o);
    this.cps = (def.cps || []).map(([x, y], i) => ({ x: x * T, y: y * T, lit: i <= this.cp, t: 9 }));
    const c = this.cps[this.cp], s = c ? { x: c.x + 18, y: c.y } : { x: def.start[0] * T, y: def.start[1] * T }; this.player = new Player(s.x, s.y); this.player.ground = true; this.wear(); if (this.again = !!keep.again) this.player.riseT = 1.05;
    for (const [n, x, row, o] of def.props || []) this.addProp(n, x, row, o); for (const [n, x, row, o] of def.signs || []) this.props.push({ n, x: Math.round(x * T), y: Math.round(row * T), ...o });
    for (const [x, row, on = 1, g = ''] of def.lamps || []) this.lights.push({ x: x * T, y: row * T, on, g, ph: Math.random() * 9, k: on ? 1 : 0 });
    for (const [x, y] of def.rings || []) this.hooks.push({ kind: 'ring', x: x * T + 8, y: y * T + 16, hit: 0, on: () => true });
    for (const [id, x, y0, y1, open] of def.shutters || []) { this.shutters[id] = { x, y0, y1, open: true, k: 0, min: open === 'half' ? .5 : .16 }; if (!open) this.shut(id, true); if (open === 'half') for (let y = y0; y < (y0 + y1) >> 1; y++) this.map.set(x, y, 'S'); }
    this.finds = (def.parts || []).filter(q => !env.parts?.includes(q[0])).map(([id, x, y, o]) => new Find(this, id, x * T, y * T, o)); this.hooks.push(...this.finds.map(q => q.hook));
    this.wheat = def.wheat ? new Wheat(this, def.wheat) : null;
    for (const [k, x, row, face] of def.foes || []) { const f = new FOES[k](x * T, row * T, this); if (face) f.face = face; f.id = 'f' + this.foes.length; this.foes.push(f); }
    (def.squads || []).forEach((q, i) => { const g = new Squad(this, q); g.m.forEach((m, j) => { m.id = `s${i}.${j}`; }); this.squads.push(g); });
    for (const d of def.trains || []) this.trains.push(new Train(this, d));
    this.pipes = (def.pipes || []).map(q => ({ pts: q.pts.map(a => a.map(v => v * T)), joints: q.joints.map(([a, b, ...d]) => [a * T, b * T, ...d]) })); this.uses = def.uses || []; def.setup?.(this);
    for (const f of this.foes) if (this.slain.has(f.id)) f.alive = false; else if (!def.calm && !f.asleep) f.hide(); this.foes = this.foes.filter(f => f.alive); (def.arenas || []).forEach((d, i) => { if (d.waves.every((w, n) => w.every((_, j) => this.slain.has(`a${i}.${n}.${j}`)))) this.cleared.add(i); });          // 한 번 잡은 몹은 다시 나오지 않는다
    this.cam = { x: 0, y: 0, y0: 0 }; this.cx = this.cy = 0; this.look = 0; this.snap(); if (def.enter) this.run(def.enter(this));
  }
  get keep() { return { room: this.def.id, cp: this.cp, cleared: [...this.cleared], slain: [this.def.id, ...this.slain], flags: { ...this.flags }, kills: this.kills, time: this.time, deaths: this.deaths, low: this.low, ...(this.cheated && { cheated: 1 }) }; }
  /** 케우스가 걸고 있는 적 */
  get caught() { const c = this.player.snake; return c.state === 'grip' ? c.target.foe : null; }
  /** 태양 용접, 거두기를 쓸 수 있는가. 쓸 수 있는 스테이지이고, 특수 모루에서 케우스에 더해 두었을 때(boons.js) */
  get sun() { return usable(this.env, 'sun', this.def.no); } get reaps() { return usable(this.env, 'reap', this.def.no); }
  /** 지금 나와야 할 음악 [곡, 크기]. 보스의 이름이 뜰 때 시작해 쓰러질 때 끝난다. 모습이 바뀌는 동안은 잦아들었다가 2페이즈의 곡으로 넘어간다 */
  get score() {
    const b = this.boss; if (!this.def.tune || !b?.alive || b.hp <= 0 || this.player.dead || this.done) { this.tuned = false; return null; } if (this.title || !this.cutscene) this.tuned = true; if (!this.tuned) return null;
    if (b.phase === 2 && b.st !== 'shift') this.turn = 2; else if (b.st === 'shift' && !this.title) this.turn ||= 1; return [this.def.tune + (this.turn === 2 ? '.b' : '.a'), this.turn === 1 ? .25 : 1];
  }
  /** 지금 난이도. 설정에서 바꾸면 그 자리에서 달라진다 */
  get level() { return LEVELS[this.env.level ?? 1]; }
  /** 주는 피해에 난이도와 치트를 셈한다 */
  might(n) { return Math.max(1, Math.round(n * this.level.might * (this.env.cheats?.power || 1))); }

  /** 개조한 장비를 몸에 맞춘다. 방에 들어올 때와 모루에서 고친 다음에 부른다 */
  wear() { const p = this.player; this.gear = tuned(this.env); p.max = this.gear.max; p.hp = p.hpLag = p.max; }
  /** 기본 공격 한 번의 피해. 한 자리 아래는 다음 공격으로 넘겨서, 조금씩 오른 것도 빠짐없이 들어간다 */
  blow(a, foe) { const g = this.gear, n = this.might(a.d.dmg) * g.power * (a.d.heavy ? g.last : 1) * (a.air ? g.air : 1) * (foe && foe === this.boss ? g.boss : 1) + this.owe, k = Math.floor(n + 1e-6); this.owe = Math.max(0, n - k); return k; }

  // ── 물에 뜬 것 ──
  addDeck(kind, x, o) { const d = new Deck(this, kind, x, o); this.decks.push(d); return d; }
  /** 그 배를 딛고 선 이들 */
  boarders(d) { const l = []; if (this.player.deck === d && this.player.ground) l.push(this.player); for (const f of this.foes) if (f.deck === d && f.alive && !f.spawning) l.push(f); if (this.boss?.deck === d && this.boss.alive) l.push(this.boss); return l; }
  /** 물결과 배를 움직이고, 딛고 선 이들을 싣고 간다 */
  sail(dt) { if (!this.water) return; this.water.update(dt); for (const d of this.decks) { d.update(dt); if (d.dx) for (const b of [this.player, ...this.foes]) if (b.deck === d && b.ground !== false && !(b.spawning > 1e8)) this.map.move(b, d.dx, 0); for (const b of [this.player, ...this.foes]) if (b.deck === d && b.ground !== false && !(b.vy < 0)) b.y = d.top(b.x + b.w / 2) - b.h; } }
  /** x 에서 가장 가까운, 디딜 수 있는 자리 */
  shore(x) { let best = null; for (const d of this.decks) if (!d.hide) { const q = clamp(x, d.x0 + 14, d.x1 - 14); if (!best || abs(q - x) < abs(best.x - x)) best = { x: q, y: d.top(q) }; } for (let i = 0; i < this.map.w; i++) for (let j = 1; j < this.map.h; j++) if (this.map.solid(i, j) && !this.map.solid(i, j - 1) && j * T < this.water.y && abs(j - this.def.floor) < 3) { const q = i * T + 8; if (!best || abs(q - x) < abs(best.x - x)) best = { x: q, y: j * T }; break; } return best || { x: this.player.safe.x, y: this.player.safe.y }; }

  // ── 사물 ──
  addProp(n, x, row, o = {}) { const p = { n, x: Math.round(x * T), y: row * T - propSize(n)[1] + 1 / U, ...o }; this.props.push(p); return p; }
  prop(id) { return this.props.find(p => p.id === id); }
  addActor(sheet, x, row, o) { const a = new Actor(this, sheet, x * T, row * T, o); this.actors.push(a); return a; }
  frames(sheet, a) { return frames(sheet, a); }
  light(g, on) { for (const l of this.lights) if (l.g === g) l.on = on; }
  shut(id, now = false) { const s = this.shutters[id]; if (!s || !s.open) return; s.open = false; if (now) s.k = 1; else sfx(this.def.fence ? 'pluck' : 'shutter'); for (let y = s.y0; y <= s.y1; y++) { s.was ??= []; s.was[y] = this.map.at(s.x, y); this.map.set(s.x, y, 'S'); } }
  open(id) { const s = this.shutters[id]; if (!s || s.open) return; s.open = true; sfx(this.def.fence ? 'slack' : 'shutter'); for (let y = s.y0; y <= s.y1; y++) this.map.set(s.x, y, s.was[y]); }
  leave(room, flags = {}) { Object.assign(this.flags, flags); this.exit ??= { ...this.keep, room, cp: -1, cleared: [] }; }
  gateLamp(side, on) { for (const p of this.props) if (p.gate) p.n = side && p.gate === side ? 'turn1' : 'turn0'; }
  /** 보스전의 두 출입문: 한쪽으로 들어간 것이 다른 쪽에서 나온다 */
  setDoors(a, b) { const mk = (p, dir) => ({ kind: 'door', p, x: p.x + 26, y: p.y + 48, dir, on: () => !!this.boss?.alive && this.boss.doorsOpen, onHook: () => { sfx('spark'); return 'door'; } }); const l = mk(a, 1), r = mk(b, -1); l.other = r; r.other = l; this.doors = [l, r]; this.hooks.push(l, r); }
  openDoors(on) { for (const d of this.doors) d.p.n = on ? 'exit1' : 'exit0'; }
  onBossDown() { this.run(this.def.down(this)); }

  // ── 대본 ──  yield 숫자 = 초만큼 기다림, yield 함수 = 참이 될 때까지 기다림
  run(g, cut = true) { this.script = { g, wait: 0, until: null, cut }; if (cut) { this.cutscene = true; const p = this.player; if (p.snake.state !== 'idle') p.snake.release(); p.dashT = 0; p.atk = null; } }
  runScript(dt) {
    const c = this.script; if (!c) return; if (c.wait > 0 && (c.wait -= dt) > 0) return; if (c.until && !c.until()) return; c.until = null; const r = c.g.next();
    if (r.done) { if (this.script === c) { this.script = null; this.cutscene = false; this.focus = null; this.player.pose = null; this.player.auto = null; } } else if (typeof r.value === 'number') c.wait = r.value; else c.until = r.value;
  }
  /** 말풍선. 누르면 넘어간다. who 가 없으면 화면 아래 자막 */
  *say(who, s, hold = 1.5) { const k = this.talk = { who, s, t: 0, end: s.length * pace(s) }; yield () => { if (this.skip()) { if (k.t < k.end) k.t = k.end; else return true; } return k.t > k.end + hold; }; this.talk = null; }
  /** 대본에서 확인이나 공격, 점프를 눌렀는가 */
  skip() { return input.pressed.jump || input.pressed.attack || input.pressed.confirm || input.pressed.use; }
  /** 역 안내방송 전광판 */
  *announce(s, hold = 3) { this.cast = { s, t: 0 }; yield hold; if (this.cast?.s === s) this.cast = null; }
  /** 주인공의 혼잣말. 조작을 멈추지 않는다 */
  mutter(s, hold = 2.2) { this.aside = { who: this.player, s, t: 0, end: s.length * .06, hold }; }
  /** 대합실에 남은 동료와의 무전. 조작을 멈추지 않고 한 마디씩 이어진다. 'r' 무전기 너머, 'h' 주인공, 그 밖에는 말하는 사람 */
  radio(...lines) { this.wire.push(...lines); }
  /** 무전 말풍선이 나오는 자리: 주인공의 어깨에 달린 무전기 */
  get ear() { const p = this.player; return this._ear ??= { get cx() { return p.cx + 14; }, get foot() { return p.foot; }, get top() { return p.foot - 62; }, radio: true }; }
  runWire() { if (!this.wire.length || this.aside || this.cutscene || this.player.dead || this.done) return; const [w, s, hold = 1.5] = this.wire.shift(); if (w === 'r') sfx('radio'); this.aside = { who: w === 'r' ? this.ear : w === 'h' ? this.player : w, s, t: 0, end: s.length * .06, hold }; }
  /** 잠깐 뜨는 알림 */
  say2(s, t = 3.2) { this.msg = { s, t }; }
  once(k, f) { if (!this.flags['_' + k]) { this.flags['_' + k] = 1; f(); } }

  // ── 연출 ──
  freeze(s) { this.hold = Math.max(this.hold, s); }
  shake(n) { if (this.shakeOn) this.quake = Math.max(this.quake, n); }
  flashHurt() { this.hurtFx = .25; }
  onDeath() { this.deaths++; this.dead = FALL.time; this.msg = this.title = this.aside = this.cast = null; this.wire = []; sfx('fall'); ambience('none'); }
  /** 쓰러진 뒤에는 세상이 멈추고 주인공만 움직인다. 그려지는 것은 fall.js */
  fallen(dt) { this.dead -= dt; this.sail(dt); this.player.update(dt, this); this.fx.update(dt); if (!this.manual) this.camera(dt); }
  warp(x, y) { this.fade = 1; const p = this.player; p.place(x, y); p.hurtT = 0; p.lock = 0; p.inv = 1.2; this.snap(); }

  // ── 판정 ──
  overlap(a, b) { return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y; }
  onPlatform(p) { if (p.deck) return false; if (p.onRamp) return p.foot < this.def.floor * T - 8; const j = Math.floor((p.foot + 2) / T); let any = false; for (let i = Math.floor(p.x / T); i <= Math.floor((p.x + p.w - .01) / T); i++) { if (this.map.solid(i, j)) return false; any ||= this.map.at(i, j) === '='; } return any; }
  touchSpike(p) { for (let j = Math.floor(p.y / T); j <= Math.floor((p.foot - .01) / T); j++) for (let i = Math.floor(p.x / T); i <= Math.floor((p.x + p.w - .01) / T); i++) if (this.map.at(i, j) === '^' && p.foot > j * T + 7) return true; return false; }
  strike(box, a, pl) {
    let hit = '', all = this.boss?.alive && !this.boss.hidden ? [...this.foes, this.boss] : this.foes;
    for (const f of all) if (f.alive && !f.spawning && !a.hit.has(f) && this.overlap(box, f)) { a.hit.add(f); const r = f.hurt(this.blow(a, f), pl.face * a.d.kb, a.d.heavy ? -150 : -50, { heavy: a.d.heavy, stage: this, from: pl.cx }); if (r === 'hit') { hit = 'hit'; this.fx.spark((f.cx + pl.cx + pl.face * 24) / 2, clamp(pl.cy, f.y + 8, f.foot - 8)); this.fx.sparks(f.cx, clamp(pl.cy, f.y + 8, f.foot - 8), '#7fe8d6', 7); } else if (r) hit ||= 'block'; else a.hit.delete(f); }
    for (const q of this.shots) if (!a.hit.has(q) && this.overlap(box, q) && q.parry(this, pl)) { a.hit.add(q); hit ||= 'hit'; }
    return hit;
  }

  update(dt) {
    this.t += dt; if (this.kills !== this.fed) { const n = this.kills - this.fed, p = this.player; this.fed = this.kills; if (n > 0 && this.gear.feed && !p.dead) p.hp = Math.min(p.max, p.hp + n * this.gear.feed * this.level.heal); } this.fade += (this.fadeTo - this.fade) * Math.min(1, dt * 7); this.quake = Math.max(0, this.quake - dt * 16); this.hurtFx = Math.max(0, this.hurtFx - dt); this.back.update(dt); this.bars += ((this.cutscene && !this.manual ? 1 : 0) - this.bars) * Math.min(1, dt * 7);
    if (this.hold > 0) { this.hold -= dt; Object.assign(this.kept ??= {}, input.pressed); return; } if (this.kept) { input.pressed = { ...this.kept, ...input.pressed }; this.kept = null; }          // 타격으로 멈춘 사이에 누른 것도 버리지 않는다
    const p = this.player; if (!this.done && !this.cutscene && !this.def.calm) this.time += dt; if (p.dead) return this.fallen(dt); if (this.aside && ((this.aside.t += dt) > this.aside.end + this.aside.hold || this.cutscene)) this.aside = null; this.runWire(); this.learn(dt, p); if (this.talk) this.talk.t += dt; if (this.cast) this.cast.t += dt; if (this.photo) this.photo.t += dt; if (this.orders) this.orders.t += dt;
    this.runScript(dt); this.sail(dt); p.update(dt, this); p.snake.preview = p.snake.state === 'idle' && !this.cutscene ? p.snake.find(this) : null;
    this.summon(); for (const q of this.squads) q.update(dt, this); const held = this.caught; for (const f of this.foes) { if (f.st === 'wake' && !this.cutscene && !this.sees(f)) continue; f.rune += dt; if (f.sear > 0) f.sear -= dt; if (f.alive && abs(f.cx - p.cx) < 620) f.welded > 0 ? f.fixed(dt, this) : f === held ? f.strain(dt, this) : f.update(dt, this); } this.foes = this.foes.filter(f => f.alive || this.slay(f)); if (this.relics.length) this.relic(dt); for (const q of this.shots) q.update(dt, this); this.shots = this.shots.filter(q => q.alive);
    const B = this.boss, cd = B?.cd; B?.update(dt, this);          // 난이도에 따라 보스가 공격 사이에 쉬는 시간이 달라진다
    if (B?.alive && B === this.boss) { if (B.patient) { if (B.st === 'idle' && B.stT > dt) B.stT += dt * this.level.rest; } else if (cd > 0 && B.cd > 0 && B.cd < cd && cd - B.cd < dt * 1.5) B.cd -= dt * this.level.rest; }          // patient: 남은 시간을 세지 않고 서 있던 시간을 재는 보스
    for (const r of this.trains) r.update(dt, this); if (this.wrecks.length) runWrecks(this, dt); if (this.hearts.length) beatHearts(this, dt); if (this.flags.pulse) this.pulseV = (this.pulseV ?? this.flags.pulse) + clamp(this.flags.pulse - (this.pulseV ?? this.flags.pulse), -dt * 5, dt * 5);
    this.wheat?.update(dt); for (const a of this.actors) a.update(dt); this.actors = this.actors.filter(a => !a.gone);
    this.fx.update(dt); for (const r of this.hooks) if (r.hit) r.hit = Math.max(0, r.hit - dt * 2); for (const s of Object.values(this.shutters)) s.k += clamp((s.open ? 0 : 1) - s.k, -dt * 2.2, dt * 5);
    for (const l of this.lights) { l.k += (l.on - l.k) * Math.min(1, dt * 14); if (l.on && l.on < 1 && Math.random() < dt * 3) l.k = .1; }
    this.cps.forEach((c, i) => { c.t += dt; if (!c.lit && !p.dead && abs(p.cx - c.x) < 18 && abs(p.foot - c.y) < 34) { c.lit = true; c.t = 0; this.cp = Math.max(this.cp, i); p.hp = p.max; sfx('lamp'); this.fx.sparks(c.x, c.y - 28, '#fff3c4', 22, 170); const first = !this.env.lamp; this.env.lamp = 1; this.say2(first ? '비상등을 켰다\n체력이 모두 회복됩니다. 쓰러지면 여기서 다시 시작합니다.' : '비상등을 켰다', first ? 6 : 2); this.saved = true; } });
    for (const q of this.finds) q.update(dt); if (this.finds.some(q => q.got)) this.finds = this.finds.filter(q => !q.got);
    this.near = null; if (!this.cutscene && !p.dead) for (const u of this.uses) if (abs(p.cx - u.x * T) < (u.r || 1.6) * T && abs(p.foot - u.y * T) < 40 && (!u.when || u.when(this)) && (!this.near || abs(p.cx - u.x * T) < abs(p.cx - this.near.x * T))) this.near = u;
    if (this.near && input.pressed.use && p.ground) { p.vx = 0; this.near.act(this); this.near = null; }
    if (this.title && (this.title.t += dt) > 3.4) this.title = null; if (this.msg && !this.title && !this.card && (this.msg.t -= dt) <= 0) this.msg = null; if (this.bounds) for (const [a, b] of [this.bounds]) { if (p.x < a) { p.x = a; p.vx = Math.max(0, p.vx); } if (p.x + p.w > b) { p.x = b - p.w; p.vx = Math.min(0, p.vx); } }
    this.runArena(dt); this.def.tick?.(this, dt); if (!this.manual) this.camera(dt);
  }

  /** 한 번 해 본 조작은 다시 안내하지 않는다 */
  learn(dt, p) {
    if (this.cutscene || p.dead) return; const on = (k, v) => { if (v && !this.used[k]) { this.used[k] = 1; this.usedAt[k] = this.t; this.saved ||= 'used'; } }, i = input.pressed;
    this.moved = (this.moved || 0) + (Math.abs(p.vx) > 90 && p.ground ? dt : 0); on('move', this.moved > .5); on('jump', p.airJumps < 1); on('attack', p.atk?.name === 'atk3'); on('dash', p.dashT > 0); on('hook', p.snake.state === 'hold' && p.snake.t > .25); on('zip', p.snake.state === 'zip'); on('weld', this.welds > 0); on('melt', this.melts > 0); on('sun', this.foes.some(f => f.hung)); on('drop', p.drop > 0);
  }
  /** 되살아난 자리에서 아직 움직이지 않고 숨을 고르는 중인가(breath: 일어난 자리). 그동안에는 둘레의 몹이 나오거나 깨어나지 않는다 */
  get resting() { if (!this.again || this.breath === 0) return false; const p = this.player; this.breath ??= p.cx; if (this.t < 3.4 && abs(p.cx - this.breath) < 22 && !p.atk && p.snake.state === 'idle') return true; this.breath = 0; return false; }
  /** 몹은 자리가 화면에 들어왔을 때 소환진에서 나온다. 연출이 도는 동안에는 기다린다. lead: 대본이 직접 부르는 몹 */
  summon() { if (this.cutscene || this.player.dead || this.fade > .4) return; if (this.resting) return; let n = 0; for (const f of this.foes) if (f.due && !f.lead && this.sees(f)) f.arrive(this, n++ * .14); }
  /** 그 자리의 소환진이 플레이어에게 보이는가 */
  sees(f) { const p = this.player, c = this.cam; return f.cx > c.x + 16 && f.cx < c.x + view.ww - 16 && (f.foot > c.y + 24 && f.foot < c.y + view.wh + 8 || abs(f.cx - p.cx) < 130 && abs(f.foot - p.foot) < 200); }
  /** 몹이 쓰러진 자리에 남는 것(빈 기둥, 주저앉은 우의). life 가 있으면 그만큼 있다가 옅어진다 */
  relic(dt) { for (const q of this.relics) { q.t = (q.t || 0) + dt; if (q.ride) { q.x = q.ride.x + q.off; q.y = q.ride.top(q.x); } else if (q.drop) q.y = Math.min(q.y + 160 * dt, this.map.floor(q.x, q.y - 6)); } this.relics = this.relics.filter(q => !q.life || q.t < q.life); }
  /** 쓰러진 몹을 적어 둔다 */
  slay(f) { if (f.id) { this.slain.add(f.id); if (!this.cutscene) this.saved ||= true; } return false; }
  /** 셔터가 내려오는 전투 구간. 쓰러졌다가 다시 들어와도 남은 몹만 나온다 */
  runArena(dt) {
    const p = this.player, a = this.arena;
    if (!a) { for (const [i, d] of (this.def.arenas || []).entries()) if (!this.cleared.has(i) && abs(p.foot - d.floor * T) < 70 && p.cx > (d.x0 + 2.2) * T && p.cx < (d.x1 - 1) * T && !p.dead) { this.arena = { i, d, wave: -1, wait: .3 }; this.shut(d.L); this.shut(d.R); this.shake(3); } return; }
    if (a.live?.some(f => f.alive)) return; if ((a.wait -= dt) > 0) return;
    let live = []; while (!live.length && ++a.wave < a.d.waves.length) live = a.d.waves[a.wave].map((q, i) => [q, `a${a.i}.${a.wave}.${i}`]).filter(q => !this.slain.has(q[1]));
    if (!live.length) { this.cleared.add(a.i); this.arena = null; this.open(a.d.L); this.open(a.d.R); return; }
    a.live = live.map(([[k, x, row, face], id], i) => { const f = new FOES[k](x * T, (row ?? a.d.floor) * T, this); f.id = id; f.set('guard'); f.face = face || Math.sign(p.cx - f.cx) || -1; return f.hide(); }); this.foes.push(...a.live); a.wait = .35;
  }

  // ── 카메라 ──
  aimCam() {
    const p = this.player, f = this.focus, bx = !f && this.boss?.alive ? this.boss.camX?.(p) ?? null : null, x = (f ? f.x ?? f.cx : bx !== null ? clamp(bx, p.cx + 30 - view.ww / 2, p.cx - 30 + view.ww / 2) : p.cx + this.look) - view.ww / 2, y = (f ? (f.foot ?? f.y) - 22 : this.boss ? this.boss.a.y - 22 + (this.boss.sink || 0) : p.cy) - view.wh * .64; let x0 = 0, x1 = this.map.pw; if (this.arena) { x0 = this.arena.d.x0 * T - 8; x1 = (this.arena.d.x1 + 1) * T + 8; } else if (this.frame || this.bounds) [x0, x1] = [(this.frame || this.bounds)[0] - 30, (this.frame || this.bounds)[1] + 30];          // frame: 주인공이 없는 곳을 비출 때 카메라만 가두는 범위
    if (x1 - x0 < view.ww) { const m = clamp((x0 + x1 - view.ww) / 2, 0, Math.max(0, this.map.pw - view.ww)); x0 = m; x1 = m + view.ww; } return [clamp(x, x0, x1 - view.ww), clamp(y, 0, this.map.ph - view.wh)];
  }
  snap() { this.look = this.player.face * 24; [this.cx, this.cy] = this.aimCam(); this.setCam(); }
  setCam() { const q = this.quake, s = q > .2 ? [Math.round((Math.random() - .5) * q * 3), Math.round((Math.random() - .5) * q * 3)] : [0, 0]; this.cam.y0 = this.map.ph - view.wh - (this.def.deep || 0); this.cam.x = clamp((Math.round(this.cx * U) + s[0]) / U, 0, Math.max(0, this.map.pw - view.ww)); this.cam.y = clamp((Math.round(this.cy * U) + s[1]) / U, 0, this.map.ph - view.wh); }
  camera(dt) {
    const p = this.player; this.look += ((this.cutscene ? 0 : p.face * 24 + p.vx * .16) - this.look) * Math.min(1, dt * 2.6); const [x, y] = this.aimCam(), k = this.cutscene ? 3.4 : 9;
    this.cx += (x - this.cx) * Math.min(1, dt * k); this.cy += (y - this.cy) * Math.min(1, dt * (p.ground || p.vy > 250 ? 7 : 4)); this.setCam();
  }

  // ── 그리기 ──
  /** 두 화면으로 나눴을 때 i 번째 화면의 왼쪽 끝 */
  splitX(i) { const w = (view.w >> 1) / U; return Math.round(clamp(this.split[i] - w / 2, 0, this.map.pw - w) * U) / U; }
  /** 세계의 x 가 화면의 어디인지, 그리고 그 화면의 폭 [x, 왼쪽 끝, 오른쪽 끝] */
  screenX(x) { if (!this.split) return [(x - this.cam.x) * U, 0, view.w]; const w = view.w >> 1, i = abs(x - this.split[0]) < abs(x - this.split[1]) ? 0 : 1; return [i * w + (x - this.splitX(i)) * U, i * w, i * w + w]; }
  draw(ctx) {
    this.caps = []; this.bubble = null; if (this.hold > 0) this.setCam(); const W = view.w, H = view.h, pen = this.pen ??= new Pen(ctx); pen.g = ctx;
    if (this.split) {                                              // 양쪽 계단을 한 화면에
      this.split.forEach((cx, i) => { const w = W >> 1; ctx.save(); ctx.beginPath(); ctx.rect(i * w, 0, w, H); ctx.clip(); ctx.translate(i * w, 0); this.world(pen, { x: this.splitX(i), y: this.cam.y, y0: this.cam.y0 }); ctx.restore(); }); ctx.fillStyle = '#04070c'; ctx.fillRect((W >> 1) - 3, 0, 6, H);
    } else this.world(pen, this.cam);
    if (this.hurtFx > 0) { ctx.globalAlpha = this.hurtFx * 1.4; ctx.fillStyle = '#7c1a1e'; for (const [x, y, w, h] of [[0, 0, W, 12], [0, H - 12, W, 12], [0, 0, 12, H], [W - 12, 0, 12, H]]) ctx.fillRect(x, y, w, h); ctx.globalAlpha = 1; }
    if (this.bars > .02) { const h = Math.round(28 * this.bars); ctx.fillStyle = '#04070c'; ctx.fillRect(0, 0, W, h); ctx.fillRect(0, H - h, W, h); }
    if (this.photo) { const p = propSize(this.photo.n).map(v => v * U), a = Math.min(1, this.photo.t * 4); ctx.globalAlpha = a * .7; ctx.fillStyle = '#04070c'; ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 1; drawProp(ctx, this.photo.n, (W - p[0]) / 2, (H - p[1]) / 2 - 20 + (1 - a) * 24); }
    this.def.over?.(ctx, this, W, H); if (this.cast) this.drawCast(ctx); if (this.talk || this.aside && !this.cutscene) this.drawTalk(ctx); if (this.orders) this.drawOrders(ctx);
  }
  world(ctx, cam) {
    const W = view.ww, on = (x, w) => x + w > cam.x && x < cam.x + W, hint = !this.cutscene && !this.player.dead; this.back.draw(ctx, cam); for (const a of this.actors) if (a.behind) a.draw(ctx, cam); if (this.def.glass) this.drawGlass(ctx, cam, this.def.glass);
    if (this.water) this.water.drawBack(ctx, cam); const put = far => { for (const p of this.props) if (!p.hide && !p.far === !far && on(p.x, propSize(p.n)[0])) drawProp(ctx, p.n, p.x - cam.x, p.y - cam.y, p.flip); };
    put(true); this.art.draw(ctx, cam, W, this.t); for (const q of this.pipes) drawPipe(ctx, cam, q.pts, q.joints); this.def.under?.(ctx, cam, this); put(false); if (this.hearts.length) drawHearts(ctx, cam, this); for (const d of this.decks) d.draw(ctx, cam); this.def.mid?.(ctx, cam, this); this.wheat?.draw(ctx, cam, true);
    for (const [x, row, n, gap] of this.def.straps || []) for (let i = 0; i < n; i++) { const X = (x + i * gap) * T; if (on(X - 10, 20)) drawStrap(ctx, X - cam.x, row * T - cam.y, 26, Math.sin(this.t * 1.4 + X) * 1.5); }
    for (const l of this.lights) if (on(l.x - 26, 52)) drawProp(ctx, l.k > .5 ? 'fluor1' : 'fluor0', l.x - 26 - cam.x, l.y - cam.y);
    for (const c of this.cps) if (on(c.x - 12, 24)) drawProp(ctx, c.lit ? 'em1' : 'em0', c.x - 12 - cam.x, c.y - 35 - cam.y);
    for (const r of this.hooks) if (r.kind === 'ring' && !r.bare && on(r.x - 12, 24)) { const x = r.x - cam.x, y = r.y - cam.y; ctx.fillStyle = '#28313b'; let j = Math.floor(r.y / T) - 1; while (j > 0 && !this.map.solid(Math.floor(r.x / T), j)) j--; ctx.fillRect(x - 1, (j + 1) * T - cam.y, 2, y - 14 - ((j + 1) * T - cam.y)); drawProp(ctx, 'ring', x - 11, y - 16 + Math.sin(this.t * 2 + r.x)); }
    for (const s of Object.values(this.shutters)) if (on(s.x * T - 10, 36)) this.drawShutter(ctx, cam, s);
    for (const q of this.finds) if (on(q.x - 40, 80)) q.draw(ctx, cam);
    if (hint) { this.drawHints(ctx.g, cam); this.drawNext(ctx.g, cam); } for (const a of this.actors) if (!a.behind && !a.front) { a.draw(ctx, cam); if (a.sheet === 'janus' && a.alpha > .9 && a.to === null) drawEyes(ctx, cam, a.x, a.y, a.face, a.anim, Math.max(0, a.frame), a.eye || 0); }
    this.def.fore?.(ctx, cam, this); if (this.husks.length) drawHusks(ctx, cam, this); for (const w of this.wrecks) if (on(w.x - 50, 100)) w.draw(ctx, cam);
    for (const q of this.relics) if (on(q.x - 60, 120)) drawChar(ctx, q.sheet, q.anim, typeof q.f === 'function' ? q.f(q.t || 0) : q.f, q.x - cam.x, q.y - cam.y, q.face, { alpha: q.life ? clamp((q.life - (q.t || 0)) * 2.4, 0, 1) : 1 });
    const held = this.caught; for (const f of this.foes) if (on(f.cx - (f.line ? 500 : 90), f.line ? 1000 : 180)) { if (f.spawning > 0) f.drawSign(ctx, cam); else { if (f.rune < SIGN) drawRune(ctx, cam, f.cx, f.foot, f.rune / SIGN, f.t, f.hue); if (f === held) { f.draw(ctx, { ...cam, x: cam.x + Math.floor(this.t * 30) % 2 / U }, this); drawCue(ctx, cam, this, f, this.player.snake.t); } else f.draw(ctx, cam, this); if (f.welded > 0) drawSeam(ctx, cam, f); } } for (const q of this.shots) if (on(q.cx - 60, 120)) q.draw(ctx, cam); this.boss?.draw(ctx, cam);
    this.player.snake.draw(ctx, cam, this.t); if (!this.player.hide) this.player.draw(ctx, cam); this.wheat?.draw(ctx, cam, false); this.def.last?.(ctx, cam, this); for (const a of this.actors) if (a.front) a.draw(ctx, cam); for (const r of this.trains) r.draw(ctx, cam); this.water?.drawFront(ctx, cam); this.def.top?.(ctx, cam, this); this.fx.draw(ctx, cam);

    ctx.globalCompositeOperation = 'lighter';                      // 빛
    for (const l of this.lights) if (l.k > .06 && on(l.x - 110, 220)) { glow(ctx, l.x - cam.x, l.y + 10 - cam.y, 40, LIT, l.k * .55); glow(ctx, l.x - cam.x, l.y + 78 - cam.y, 96, this.def.pool || '#41685c', l.k * .75); }
    for (const c of this.cps) if (c.lit && on(c.x - 60, 120)) glow(ctx, c.x - cam.x, c.y - 28 - cam.y, 46, '#e6c559', .75);
    for (const p of this.props) if (p.glow && !p.hide && on(p.x - 80, propSize(p.n)[0] + 160)) { const [dx, dy, r, c, a = .8] = p.glow; glow(ctx, p.x + dx - cam.x, p.y + dy - cam.y, r, c, a); }
    for (const p of this.props) if (p.gate) glow(ctx, p.x + (p.flip ? 15.5 : 28.5) - cam.x, p.y + 4 - cam.y, p.n === 'turn1' ? 42 : 16, p.n === 'turn1' ? '#27b37f' : '#c4432f', p.n === 'turn1' ? 1 : .5);
    if (this.doors) this.doors.forEach((d, i) => { if (d.p.n === 'exit1') glow(ctx, d.x - cam.x, d.y - 6 - cam.y, 60, '#1f7f80', .7 + Math.sin(this.t * 4 + i) * .15 + (this.boss?.doorGlow[i] || 0) * .5); });
    for (const r of this.hooks) if (r.kind === 'ring' && !r.bare && on(r.x - 40, 80)) glow(ctx, r.x - cam.x, r.y - cam.y, 24, '#b98f2e', .4 + r.hit * .5 + Math.sin(this.t * 3 + r.x) * .1);
    const p = this.player; if (!p.dead && !p.hide) glow(ctx, p.cx - cam.x, p.cy - 6 - cam.y, 44, this.def.aura || '#1c4a4a', .6); ctx.globalCompositeOperation = 'source-over';

    if (hint) { for (const f of this.arena?.live || []) if (f.alive && f.spawning > 0 && !this.sees(f)) { const d = f.cx < cam.x + view.ww / 2 ? -1 : 1; drawPoint(ctx, d < 0 ? 12 : view.ww - 12, Math.max(70, Math.min(view.wh - 60, f.foot - 24 - cam.y)), d, this.t, f.hue); } for (const f of this.foes) f.bar(ctx, cam); const v = p.snake.preview; if (!p.dead && (!this.def.calm || v?.thing || v?.foe)) p.snake.drawAim(ctx, cam, this.t, this.boss); } this.back.drawFront(ctx, cam); this.fx.drawPops(ctx, cam); if (hint) for (const q of this.finds) if (on(q.x - 12, 24)) q.drawTip(ctx, cam); if (hint && this.near) this.drawUse(ctx.g, cam); else if (hint) this.drawMark(ctx, cam); if (this.debug) this.drawDebug(ctx.g, cam);
  }
  drawFade(ctx) { wipe(ctx, this.fade); }

  drawShutter(ctx, cam, s) {
    if (this.def.fence) { drawFence(ctx, cam, s.x * T + 8, s.y0 * T, (s.y1 + 1) * T, s.k, this.t); return; }                    // 3스테이지에서는 금빛 현이 길을 막는다
    const x = s.x * T - 4 - cam.x, y0 = s.y0 * T - cam.y, H = (s.y1 - s.y0 + 1) * T, h = Math.round(Math.max(s.min, s.k) * H), [w, ih] = propSize('shutter'); ctx.save(); ctx.beginPath(); ctx.rect(x, y0, w, h); ctx.clip(); for (let i = Math.ceil(h / (ih - 12)) - 1; i >= 0; i--) drawProp(ctx, 'shutter', x, y0 + h - i * (ih - 12) - ih); ctx.restore(); drawProp(ctx, 'shutbox', x - 5, y0 - 6);
  }
  /** 벽처럼 보이던 유리: k 가 1 이 되면 건너편이 비친다 */
  drawGlass(ctx, cam, g) {
    const x = g.x0 * T - cam.x, y = g.y0 * T - cam.y, w = (g.x1 - g.x0) * T, h = (g.y1 - g.y0) * T, k = this.glassK || 0; ctx.globalAlpha = 1 - k * .86; ctx.fillStyle = '#16211f'; ctx.fillRect(x, y, w, h); ctx.globalAlpha = 1;
    ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip(); ctx.globalAlpha = .05 + k * .1; ctx.fillStyle = '#cfe8dc'; for (let i = -1; i < w / 90; i++) for (let j = 0; j < h; j += 2) ctx.fillRect(x + i * 90 + 20 + (h - j) * .7, y + j, 26, 2); ctx.restore(); ctx.globalAlpha = 1;
    ctx.fillStyle = '#414e5a'; for (let i = 0; i <= w; i += 64) ctx.fillRect(Math.min(x + i, x + w - 3), y, 3, h); ctx.fillRect(x, y, w, 3); ctx.fillStyle = '#657682'; ctx.fillRect(x, y + h - 3, w, 3);
  }
  keyName(h) { return input.device === 'touch' ? h.touch : input.device === 'pad' ? h.pad : keys.fill(h.kb); }
  keycap(ctx, key, label, cx, Y, al = 1) {
    const kw = key ? textWidth(key, 'Galmuri11B') + 12 : 0, lines = this.wrap(label, view.w - kw - 34, 'Galmuri11'), lw = label ? Math.max(...lines.map(l => textWidth(l, 'Galmuri11'))) : -6, X = clamp(Math.round(cx - (kw + 6 + lw) / 2), 6, Math.max(6, view.w - kw - lw - 14)); ctx.globalAlpha = al * .78; ctx.fillStyle = '#05090f'; ctx.fillRect(X - 5, Y - 5, kw + lw + (kw ? 17 : 10), 11 + lines.length * 17); ctx.globalAlpha = al; if (al > .2) this.caps?.push({ x: X - 5, y: Y - 5, w: kw + lw + (kw ? 17 : 10), h: 11 + lines.length * 17 });
    if (kw) { ctx.fillStyle = '#04070c'; ctx.fillRect(X - 1, Y - 1, kw + 2, 20); ctx.fillStyle = '#e4e7df'; ctx.fillRect(X, Y, kw, 15); ctx.fillStyle = '#8a94a3'; ctx.fillRect(X, Y + 15, kw, 3); ctx.globalAlpha = 1; text(ctx, key, X + 6, Y, { font: 'Galmuri11B', color: '#17222c', outline: '', alpha: al }); } ctx.globalAlpha = 1; lines.forEach((l, i) => text(ctx, l, X + (kw ? kw + 7 : 0), Y + 1 + i * 17, { alpha: al }));
  }
  drawHints(ctx, cam) {
    // 가장 가까운 안내 하나만, 다른 글이 떠 있지 않을 때 보여 준다
    const p = this.player; let best = null, al = 0; if (p.dead || p.duo || this.title || this.msg || this.card || this.caught) return;
    for (const h of this.def.hints || []) { if (h.when && !h.when(this) || h.f && abs(p.foot - h.f * T) > 60) continue; if (h.use && this.used[h.use] && !(this.t - this.usedAt[h.use] < 1.2)) continue; const v = (h.far || 1.9) - abs(p.cx - h.x * T) / 105; if (v > al) { al = v; best = h; } } if (best) { const h = best, x = h.x * T; al = Math.min(1, al); this.keycap(ctx, h.kb ? this.keyName(h) : '', h.label, (x - cam.x) * U, Math.max(58, Math.round((h.y * T - cam.y) * U)), al); }
  }
  /** 적을 걸었을 때 다음에 누를 것. 한 번씩 해 볼 때까지만 적의 머리 위에 띄운다. 보스에게는 띄우지 않는다 */
  drawNext(ctx, cam) {
    const f = this.caught; if (!f || f === this.boss) return; const u = this.used, name = (kb, pad, touch) => this.keyName({ kb, pad, touch }), mouse = input.aimMode === 'mouse', key = name(keys.name('hook', mouse ? 'mouse' : 'key'), 'RB', '케우스'), rows = [];
    const [used, say] = f.aloft ? [u.sun, '금빛 실로 허공에 묶는다'] : f.seams ? [u.weld, '장비를 그 자리에 용접한다'] : [u.melt, '몸을 조금 녹여 바닥에 붙인다']; if (f.weldable(this) && !used) rows.push([input.device === 'keyboard' ? ['up', 'down'].map(a => label(keys.codes[a].filter(Boolean).at(mouse ? 0 : -1))).join(' / ') : '↑ / ↓', say]); if (!u.zip) rows.push([key, '당겨서 들이받는다']);
    const y = Math.round(((f.aloft ? f.y : f.foot - (f.c.tall || 66)) - cam.y) * U) - 14; rows.reverse().forEach(([k, l], i) => this.keycap(ctx, k, l, (f.cx - cam.x) * U, Math.max(58, y - (rows.length - i) * 30)));
  }
  /** 다음에 갈 곳 위에 떠 있는 불씨. def.mark(stage) 가 자리를 돌려준다 */
  drawMark(ctx, cam) {
    const m = this.def.mark?.(this); if (!m) return; const x = m[0] * T - cam.x, y = m[1] * T - cam.y + Math.round(Math.sin(this.t * 4) * 2); ctx.globalCompositeOperation = 'lighter'; glow(ctx, x, y - 5, 26, '#c8641e', .9); ctx.globalCompositeOperation = 'source-over';
    for (const [c, r] of [['#04070c', 8], ['#f2622a', 6], ['#ffb84a', 4], ['#ffe9a8', 2]]) { ctx.fillStyle = c; for (let i = -r; i <= r; i++) { const w = r - Math.abs(i); ctx.dots(x, y, -w, i - 10, w * 2 + 1, 1); } } ctx.fillStyle = '#04070c'; for (let i = 0; i < 6; i++) ctx.dots(x, y, i - 6, i + 1, 13 - i * 2, 1); ctx.fillStyle = '#ffb84a'; for (let i = 0; i < 4; i++) ctx.dots(x, y, i - 4, i + 1, 9 - i * 2, 1);
  }
  drawUse(ctx, cam) { const u = this.near; this.keycap(ctx, this.keyName({ kb: '{use1}', pad: 'Y', touch: '조사' }), u.label, (u.x * T - cam.x) * U, Math.round(((u.y - (u.h ?? 5.6)) * T - cam.y) * U + Math.sin(this.t * 4))); }

  wrap(s, w, font) { const out = []; for (const para of s.split('\n')) { let line = ''; for (const word of para.split(' ')) { const n = line ? line + ' ' + word : word; if (line && textWidth(n, font) > w) { out.push(line); line = word; } else line = n; } out.push(line); } return out; }
  /** 말풍선이 조작 안내를 덮지 않을 자리. 위로 비켜 보고, 자리가 없으면 옆으로 비킨다 */
  clear(x, y, w, h, a, b) {
    const hits = (X, Y) => this.caps.some(c => X < c.x + c.w + 3 && X + w + 3 > c.x && Y < c.y + c.h && Y + h + 9 > c.y); if (!hits(x, y)) return [x, y];
    for (const Y of this.caps.map(c => c.y - h - 10).sort((p, q) => q - p)) if (Y >= 22 && !hits(x, Y)) return [x, Y]; for (const X of this.caps.flatMap(c => [c.x - w - 6, c.x + c.w + 6]).sort((p, q) => abs(p - x) - abs(q - x))) if (X >= a + 6 && X + w <= b - 6 && !hits(X, y)) return [X, y]; return [x, y];
  }
  drawTalk(ctx) {
    const k = this.talk || this.aside, dots = mum(k.s), lines = this.wrap(k.s, Math.min(330, (this.split && k.who ? view.w >> 1 : view.w) - 44), 'Galmuri11'), w = dots ? k.s.length * 7 + 19 : Math.max(...lines.map(l => textWidth(l, 'Galmuri11'))) + 20, h = lines.length * 17 + 11; let left = Math.floor(k.t / pace(k.s)), who = k.who, x, y;
    if (who && (this.photo || this.plate)) { x = Math.round((view.w - w) / 2); y = view.h - h - 34; ctx.fillStyle = '#04070c'; ctx.fillRect(x - 1, y - 1, w + 2, h + 2); ctx.fillStyle = '#e4e7df'; ctx.fillRect(x, y, w, h); }                                     // 그림을 들여다보는 동안에는 그림 아래에서 말한다
    else if (who) { const [sx, a, b] = this.screenX(who.cx); x = clamp(Math.round(sx - w / 2), a + 8, b - w - 8); y = Math.max(26, Math.round(((who.top ?? who.foot - 66) - this.cam.y) * U) - h - 10); { const [X, Y] = this.clear(x, y, w, h, a, b), e = this.t - (k.at ?? -1); k.dx = e > .3 ? X - x : k.dx + (X - x - k.dx) * Math.min(1, e * 14); k.dy = e > .3 ? Y - y : k.dy + (Y - y - k.dy) * Math.min(1, e * 14); k.at = this.t; x = Math.round(x + k.dx); y = Math.round(y + k.dy); } this.bubble = { x, y, w, h: h + 7 }; ctx.fillStyle = '#04070c'; ctx.fillRect(x - 1, y - 1, w + 2, h + 2); const tx = clamp(Math.round(sx), x + 10, x + w - 12); for (let i = 0; i < 7; i++) ctx.fillRect(tx - 5 + i, y + h + i, 9 - i, 1); ctx.fillStyle = who.radio ? '#13302b' : '#e4e7df'; ctx.fillRect(x, y, w, h); for (let i = 0; i < 5; i++) ctx.fillRect(tx - 4 + i, y + h + i, 7 - i, 1); if (who.radio) { ctx.fillStyle = '#2f7a62'; ctx.fillRect(x, y, w, 1); ctx.fillRect(x, y + h - 1, w, 1); } }
    else { x = Math.round((view.w - w) / 2); y = view.h - h - 28; ctx.globalAlpha = .82; ctx.fillStyle = '#04070c'; ctx.fillRect(x, y, w, h); ctx.globalAlpha = 1; }
    if (dots) { ctx.fillStyle = who ? '#17222c' : '#dfe7e2'; for (let i = 0; i < Math.min(left, k.s.length); i++) ctx.fillRect(x + 12 + i * 7, y + (h >> 1) - 1, 2, 2); } else lines.forEach((l, i) => { text(ctx, l.slice(0, Math.max(0, left)), x + 10, y + 5 + i * 17, who?.radio ? { color: '#9ff5c8', outline: '#0a1c18' } : who ? { color: '#17222c', outline: '' } : {}); left -= l.length; });
  }
  drawCast(ctx) { const c = this.cast, w = textWidth(c.s, 'Galmuri11B') + 34, a = Math.min(1, c.t * 5), x = Math.round((view.w - w) / 2), y = Math.round(34 - (1 - a) * 30), n = Math.floor(c.t * 22); ctx.fillStyle = '#04070c'; ctx.fillRect(x - 2, y - 2, w + 4, 30); ctx.fillStyle = '#28313b'; ctx.fillRect(x - 1, y - 1, w + 2, 28); ctx.fillStyle = '#0c0f0c'; ctx.fillRect(x + 1, y + 1, w - 2, 24); text(ctx, c.s.slice(0, n), x + 17, y + 5, { font: 'Galmuri11B', color: '#ffb84a', outline: '#3a2410' }); }
  drawOrders(ctx) { const o = this.orders; ctx.globalAlpha = 1; ctx.fillStyle = '#04070c'; ctx.fillRect(0, 0, view.w, view.h); let left = Math.floor(o.t * 20), y = Math.round(view.h * .34); for (const [i, l] of o.lines.entries()) { const w = this.wrap(l, view.w - 60, 'Galmuri11'); for (const s of w) { text(ctx, s.slice(0, Math.max(0, left)), Math.max(24, Math.round(view.w / 2 - 130)), y, { font: i ? 'Galmuri11' : 'Galmuri11B', color: i ? '#8fd8b8' : '#39f0a0' }); left -= s.length; y += 20; } y += i ? 0 : 6; } }
  drawDebug(ctx, cam) {
    const r = (b, c) => { if (!b) return; ctx.strokeStyle = c; ctx.strokeRect(Math.round((b.x - cam.x) * U) + .5, Math.round((b.y - cam.y) * U) + .5, Math.round(b.w * U) - 1, Math.round(b.h * U) - 1); }; r(this.player, '#a3f3ea'); r(this.player.box, '#f2622a'); for (const f of [...this.foes, this.boss]) if (f) { r(f, '#ff8fb0'); r(f.box, '#f7d264'); }
    const p = this.player; text(ctx, `${this.def.id}  x ${(p.cx / T).toFixed(1)}  y ${(p.foot / T).toFixed(1)}  vx ${p.vx | 0}  vy ${p.vy | 0}  ${p.anim[0]}  ${p.snake.state}`, 6, view.h - 18, { font: 'Galmuri9' });
  }
}
