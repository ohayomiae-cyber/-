import { LEVELS, STEP } from './game/tuning.js';
import { view, initView, present } from './core/view.js';
import { input } from './core/input.js';
import { keys } from './core/keys.js';
import { initTouch } from './core/touch.js';
import { loadAssets, shelf, text, textWidth } from './core/assets.js';
import { hush, unlockAudio, setVolume, ambience, sfx, sleep } from './core/audio.js';
import { Stage } from './game/stage.js';
import { Title } from './game/title.js';
import { Menu, panel } from './game/menu.js';
import { Arcade } from './game/arcade.js';
import { Keymap } from './game/keymap.js';
import { Forge } from './game/forge.js';
import { PARTS, TOTAL, has, mended, partsOf } from './game/gear.js';
import { BOONS, carry, fresh, neat } from './game/boons.js';
import { music, prepare } from './core/music.js';
import { fits } from './core/lock.js';
import { drawHud, drawCard, clock } from './game/hud.js';
import { drawFall } from './game/fall.js';
import stage1 from './data/stage1/index.js';
import stage2 from './data/stage2/index.js';
import stage3 from './data/stage3/index.js';
import stage4 from './data/stage4/index.js';
import stage5 from './data/stage5/index.js';
import stage6 from './data/stage6/index.js';
import story from './data/story/index.js';
import { ALL, TITLE, artOf } from './data/packs.js';

const KEY = 'embers', DEFAULTS = { sfx: 8, amb: 7, bgm: 7, shake: true };
const STAGES = [stage1, stage2, stage3, stage4, stage5, stage6], ROOMS = Object.assign({}, story, ...STAGES.map(s => s.rooms)), BEST = ['best', 'best2', 'best3', 'best4', 'best5', 'best6'];
/** 이 방이 몇 번째 스테이지의 것인가 (0부터. 스테이지 바깥은 -1) */
STAGES.forEach((s, i) => { for (const d of Object.values(s.rooms)) d.no = i + 1; });          // 방마다 몇 번째 스테이지인지 적어 둔다
const stageOf = room => STAGES.findIndex(s => room in s.rooms);
/** 이 방 다음에 갈 만한 방. 그 방의 그림을 미리 펼쳐 둔다 */
const after = def => { const row = Object.values(STAGES[def.no - 1]?.rooms || {}); return row[row.indexOf(def) + 1] || null; }, entrance = no => ROOMS[STAGES[no]?.first] || null;
/** 이 방의 연출을 건너뛸 수 있는가. 건너뛴 자리가 지금 이 자리면 건너뛸 것이 없다 */
const skips = ({ def: d, flags }) => d.next && !(d.next === d.id && Object.keys(d.nextFlags || {}).every(k => flags[k]));
const KEEP = ['sfx', 'amb', 'bgm', 'shake', 'level', 'keys', 'other', 'best', 'best2', 'best3', 'best4', 'best5', 'best6', 'run', 'seen', 'cleared', 'heard', 'slip', 'unplug', 'call', 'used', 'parts', 'gear', 'forged', 'lamp', 'boons', 'toy', 'key', 'mods'];         // 저장하는 값
const PLAIN = { god: 0, skip: 0, power: 1, parts: 0, boons: 0 }, POWER = [1, 3, 10];   // 치트를 끈 상태(parts 는 gear.js, boons 는 boons.js 가 읽는다), 고를 수 있는 공격력 배수
/** 치트로 바로 갈 수 있는 곳. met 류의 진행 표시를 켜 두면 보스와 마주 선 자리에서 시작한다 */
const JUMPS = [['1스테이지 처음부터', { room: 'start1' }], ['보스전 · 야누스', { room: 'gates', flags: { met: 1 } }], ['2스테이지 처음부터', { room: 'start2' }], ['보스전 · 아스클레피오스', { room: 'icu', flags: { met: 1 } }], ['3스테이지 처음부터', { room: 'start3' }], ['보스전 · 뤼키오스', { room: 'loft', flags: { lmet: 1 } }], ['보스전 · 아폴론', { room: 'theater', flags: { met: 1, saw: 1 } }], ['4스테이지 처음부터', { room: 'start4' }], ['보스전 · 제1선별기', { room: 'sift', flags: { smet: 1 } }], ['보스전 · 데메테르', { room: 'vault', flags: { met: 1 } }], ['5스테이지 처음부터', { room: 'start5' }], ['보스전 · 계류장의 잠수부', { room: 'diver', flags: { dmet: 1 } }], ['보스전 · 카론', { room: 'ferry', flags: { cmet: 1 } }], ['6스테이지 처음부터', { room: 'start6' }], ['보스전 · 아르고스', { room: 'yard', flags: { amet: 1 } }]];
const save = {
  // run: 하던 스테이지, seen: 오프닝을 봤는가, cleared: 마친 스테이지, heard: 반장에게 떨어진 밤을 물었는가, slip: 빈 지시서에 행선지를 적었는가, unplug: 죽은 동료의 충전기를 뽑았는가, call: 다친 동료를 병원에 데려가라는 말을 들었는가, used: 한 번 해 본 조작, parts: 주운 부품, gear: 모루에서 찍은 칸 { 칸: 횟수 }, forged: 모루를 써 봤는가, lamp: 비상등 설명을 봤는가, boons: 특수 모루에서 케우스에 더한 강화 { 이름: 1 더함 | 0 뗌 }, key: 오락기에서 얻은 열쇠(맞는 코드로만 만들어진다), mods: 켜 둔 치트, toy: 부품·강화 치트를 켠 동안 찍고 더한 것(끄면 버린다)
  // level: 난이도, keys: 바꾼 키 배치, other: 보통이 아닌 난이도의 최고 기록 { '난이도-스테이지': 초 }
  ...DEFAULTS, level: 1, keys: null, other: {}, best: 0, best2: 0, best3: 0, best4: 0, best5: 0, best6: 0, run: null, seen: 0, cleared: 0, heard: 0, slip: 0, unplug: 0, call: 0, used: {}, parts: [], gear: {}, forged: 0, lamp: 0, boons: {}, toy: {}, key: '', mods: { ...PLAIN }, open: false,
  /** 지금 듣는 치트. 열쇠가 맞지 않으면 아무것도 켜지지 않는다 */
  get cheats() { return this.open ? this.mods : PLAIN; },
  load() { try { const o = JSON.parse(localStorage.getItem(KEY) || localStorage.getItem('fallen-olympus') || '{}'); if (o.sound === false) o.sfx = o.amb = 0; for (const k of KEEP) if (k in o) this[k] = o[k]; if (this.run && !ROOMS[this.run.room]) this.run = null; if (this.best || this.run) this.seen = 1; if (this.best) this.cleared ||= 1; this.mods = { ...PLAIN, ...this.mods }; this.toy ||= {}; this.open = fits(this.key); mended(this); if (!('boons' in o)) this.boons = carry(this); neat(this); if (!LEVELS[this.level]) this.level = 1; this.other ||= {}; keys.load(this.keys); } catch { } },
  record(no, level) { return level === 1 ? this[BEST[no]] : this.other[level + '-' + no] || 0; },
  keep(no, level, t) { if (level === 1) this[BEST[no]] = t; else this.other[level + '-' + no] = t; },
  /** 새로 시작한다. 이야기의 진행과 모은 부품을 지우고 설정, 키 배치, 최고 기록, 치트는 남긴다 */
  fresh() { Object.assign(this, { run: null, seen: 0, cleared: 0, heard: 0, slip: 0, unplug: 0, call: 0, used: {}, parts: [], gear: {}, forged: 0, lamp: 0, boons: {}, toy: {} }); this.store(); },
  store() { try { localStorage.setItem(KEY, JSON.stringify(Object.fromEntries(KEEP.map(k => [k, this[k]])))); } catch { } },
};

const game = {
  scene: 'title', stage: null, menu: null, paused: false, t: 0, cardT: 9, next: null,

  title() {
    const soon = artOf(ROOMS[save.run?.room] || ROOMS[save.seen ? 'lobby' : 'opening']); shelf.keep([...TITLE, ...soon]); shelf.take(soon);
    this.scene = 'title'; this.paused = false; this.watch = false; this.stage = new Title(); ambience('metro'); this.t = 0; input.tap = null;
    const fresh = { label: save.seen ? '새로하기' : '시작', act: () => this.begin() };
    this.menu = new Menu([...(save.seen ? [{ label: '이어하기', act: () => this.go(() => this.play({ room: save.run ? 'resume' : 'lobby' })) }] : []), fresh, ...(save.seen ? [{ label: '오프닝 다시 보기', act: () => this.go(() => { this.watch = true; this.play({ room: 'opening' }); }) }] : []), { label: '설정', act: () => this.settings() }], { gap: 21 });
  },
  /** 난이도를 고르고 처음부터 시작한다. 하던 것이 있으면 지워진다고 먼저 알린다 */
  begin() {
    const prev = this.menu, back = () => { this.menu = prev; }; let level = save.level;
    this.menu = new Menu([this.grade(() => level, v => { level = v; }), { label: '처음부터 시작하기', act: () => this.go(() => { save.level = level; save.fresh(); this.play({ room: 'opening' }); }) }, { label: '그만두기', act: back }],
      { back, title: save.seen ? '새로하기' : '난이도', width: 210, note: () => [...LEVELS[level].about, ...(save.seen ? ['', '지금까지의 이야기 진행과 모은 부품이 지워집니다.', '설정과 최고 기록은 남습니다.'] : [])], notes: save.seen ? 5 : 2 }); this.menu.i = 1;
  },
  /** 난이도 한 줄 */
  grade: (get, set) => ({ label: '난이도', value: () => LEVELS[get()].name, set: d => set((get() + d + LEVELS.length) % LEVELS.length) }),
  /** keep.room 으로 들어간다. 'title' 타이틀, 'start' 1스테이지 처음부터, 'start2' ~ 'start6' 그 스테이지 처음부터, 'resume' 하던 곳부터 */
  play(keep) {
    if (keep.room === 'title') return this.hold(TITLE, keep) || this.title(); if (keep.room === 'resume' && save.run) keep = save.run; const name = k => { const n = /^start(\d?)$/.exec(k.room); return n || !ROOMS[k.room] ? { room: STAGES[(n?.[1] || 1) - 1].first, ...(k.cheated && { cheated: 1 }) } : k; }; keep = name(keep);
    if (keep.room === 'lobby' || stageOf(keep.room) >= 0) this.watch = false; if (save.cheats.skip && !this.watch) for (let i = 0; i < 6 && skips({ def: ROOMS[keep.room], flags: keep.flags || {} }); i++) { const d = ROOMS[keep.room]; keep = name({ ...keep, room: d.next, flags: { ...keep.flags, ...d.nextFlags } }); }      // 이야기만 있는 방은 들르지 않는다
    const def = ROOMS[keep.room], art = artOf(def); if (this.hold(art, keep)) return;
    this.scene = 'play'; this.paused = false; this.fast = this.skim = this.veil = 0; this.cardT = 9; this.no = Math.max(0, stageOf(keep.room)); this.stage = new Stage(def, keep, save); this.stage.shakeOn = save.shake; ambience(def.amb || 'metro'); this.menu = null; if (!def.calm) this.record();
    const row = Object.values(STAGES[this.no].rooms), n = row.indexOf(def), T = n < 0 ? null : def.tune || row[n + 1]?.tune; if (T) prepare(T + '.a', T + '.b');          // 보스방에 들어가기 전에 음악을 만들어 둔다
    const soon = artOf(def.no ? after(def) : ROOMS[save.run?.room] || entrance(Math.min(save.cleared, STAGES.length - 1))); shelf.keep([...art, ...soon]); shelf.take(art, true); shelf.take(soon);          // 앞 스테이지의 그림은 내리고, 다음에 갈 곳의 그림을 천천히 펼친다
  },
  /** 들어갈 방의 그림이 펼쳐질 때까지 어두운 채로 기다린다. 기다려야 하면 true. 8초가 지나도 안 되는 기기에서는 그 뒤로 기다리지 않는다(그림은 그때그때 펼쳐진다) */
  hold(art, keep) {
    const now = performance.now(); shelf.take(art, true); if (this.held && now - this.held > 8000) this.rough = true; if (!this.live || this.rough || shelf.ready(art)) { this.held = 0; return false; }
    this.held ||= now; this.next = { f: () => this.play(keep), t: 0 }; return true;
  },
  /** 진행 저장: 비상등을 켜거나 방을 옮길 때 */
  record() { save.run = this.stage.keep; save.store(); },
  /** 설정: 타이틀과 멈춤 화면이 같은 것을 연다. 바꾸는 즉시 적용되고 저장된다 */
  settings() {
    const prev = this.menu, back = () => { this.menu = prev; }, apply = () => { setVolume(save.sfx / 10, save.amb / 10, save.bgm / 10); if (this.stage) this.stage.shakeOn = save.shake; save.store(); };
    const level = (label, k) => ({ label, value: () => save[k] ? String(save[k]) : '끔', set: d => { save[k] = (save[k] + d + 11) % 11; apply(); } }), flip = (label, get, set) => ({ label, value: () => get() ? '켬' : '끔', set });
    this.menu = new Menu([this.grade(() => save.level, v => { save.level = v; save.store(); }), level('효과음', 'sfx'), level('환경음', 'amb'), level('보스 음악', 'bgm'), flip('화면 흔들림', () => save.shake, () => { save.shake = !save.shake; apply(); }),
      ...(document.fullscreenEnabled ? [flip('전체 화면', () => !!document.fullscreenElement, () => { document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen().catch(() => { }); })] : []),
      { label: '조작 · 키 바꾸기', act: () => { const m = this.menu; this.menu = new Keymap({ back: () => { this.menu = m; }, save: () => { save.keys = keys.data; save.store(); } }); } },
      { label: '기본값으로', act: () => { Object.assign(save, DEFAULTS, { level: 1 }); apply(); } }, { label: '뒤로', act: back }], { back, title: '설정', width: 210, gap: 21 });
  },
  /** 치트: 이 스테이지에서 다음에 만날 보스 앞으로 건너뛴다. 이미 이긴 보스나 싸우고 있는 보스는 빼고 고른다 */
  ahead() {
    const s = this.stage, order = Object.keys(STAGES[this.no].rooms), at = order.indexOf(s.def.id); if (at < 0) return [];
    const q = JUMPS.find(([, k]) => k.flags && order.includes(k.room) && (order.indexOf(k.room) > at || k.room === s.def.id && !s.boss && !['clear', 'over', 'lover', 'sifted', 'dived', 'cwon', 'awon'].some(f => s.flags[f]))); if (!q) return [];
    return [{ label: q[0].split(' · ')[1] + ' 앞까지 건너뛰기', act: () => this.go(() => this.play({ ...s.keep, cp: -1, cleared: [], room: q[1].room, flags: { ...s.flags, ...q[1].flags }, cheated: 1 })) }];
  },
  /** 치트 메뉴. 오락기와 멈춤 화면이 같은 것을 연다 */
  cheats(back, at = 0) {
    const m = save.mods, flip = (label, k) => ({ label, value: () => m[k] ? '켬' : '끔', set: () => { m[k] = m[k] ? 0 : 1; save.store(); } }), here = () => this.cheats(back, now), n = Object.keys(PARTS).length; let now = 0;
    const refit = () => { mended(save); neat(save); this.stage.wear(); if (!this.stage.def.calm) this.stage.cheated = true; save.store(); }, open = act => () => { now = this.menu.i; act(); };          // 부품과 강화가 바뀌었으니 다시 걸친다
    const gear = { label: '부품 모두 얻기', value: () => ['끔', n + '개', '끝까지'][m.parts], set: d => { m.parts = (m.parts + d + 3) % 3; refit(); } }, boon = { label: '12신 강화 모두 얻기', value: () => m.boons ? '켬' : '끔', set: () => { m.boons = m.boons ? 0 : 1; refit(); } };
    const about = { [gear.label]: () => ['지금은 직접 모은 부품만 씁니다.', `부품 ${n}개를 가집니다. 스테이지에는 나오지 않습니다.`, `모루의 칸을 끝까지(${TOTAL}번) 찍을 수 있습니다.`][m.parts], [boon.label]: () => m.boons ? '모든 스테이지에서 강화를 쓸 수 있습니다.' : '지금은 직접 얻은 강화만 씁니다.', '모루 열기': () => '대기실에 가지 않고 여기서 찍습니다.' };
    this.menu = new Menu([flip('무적', 'god'), flip('스토리 건너뛰기', 'skip'), { label: '공격력', value: () => m.power + '배', set: d => { m.power = POWER[(POWER.indexOf(m.power) + d + POWER.length) % POWER.length]; save.store(); } }, gear, boon,
      { label: '모루 열기', act: open(() => { if (!this.stage.def.calm) this.stage.cheated = true; this.bench(0, here); }) }, ...this.ahead(), { label: '바로 가기', act: open(() => { this.menu = new Menu([...JUMPS.map(([label, keep]) => ({ label, act: () => this.go(() => this.play({ ...keep, cheated: 1 })) })), { label: '뒤로', act: here }], { back: here, title: '바로 가기', gap: 19 }); }) },
      { label: '치트 모드 끄기', act: () => { const on = m.parts || m.boons; save.key = ''; save.open = false; save.mods = { ...PLAIN }; if (on) refit(); else save.store(); back(); } }, { label: '뒤로', act: back }], { back, title: '치트', width: 230, gap: 20, notes: 1, note: () => [about[this.menu.items[this.menu.i]?.label]?.() || ''] }); this.menu.i = at;
  },
  /** 대기실의 오락기: 코드를 넣으면 치트 모드가 켜지고, 이미 켜져 있으면 바로 치트 메뉴가 나온다 */
  arcade() { this.paused = true; const back = () => this.pause(false); save.open ? this.cheats(back) : this.menu = new Arcade({ back, open: key => { save.key = key; save.open = true; save.store(); this.cheats(back); } }); },
  /** 대기실의 모루: 주운 부품을 찍는다 */
  forge(page) { this.paused = true; this.bench(page, () => this.pause(false)); },
  bench(page, back) { this.menu = new Forge({ env: save, page, back, change: () => { this.stage.wear(); save.store(); } }); },
  /** 이 스테이지에서 찾은 부품 */
  finds() { const all = partsOf(this.no + 1); return all.filter(k => has(save, k)).length + ' / ' + all.length; },
  pause(on) {
    this.paused = on; input.typed = null; if (!on) { this.menu = null; return; } const d = this.stage.def, to = (label, keep) => ({ label, act: () => this.go(() => this.play(keep)) });
    this.menu = new Menu([...(skips(this.stage) ? [to('장면 건너뛰기', { ...this.stage.keep, room: d.next, flags: { ...this.stage.flags, ...d.nextFlags } })] : []), { label: '이어하기', act: () => this.pause(false) }, { label: '설정', act: () => this.settings() }, ...(save.open ? [{ label: '치트', act: () => this.cheats(() => this.pause(true)) }] : []), ...(d.calm ? [] : [to('이 스테이지 처음부터', { room: 'start' + (this.no + 1) }), to('대기실로', { room: 'lobby' })]), { label: '새로하기', act: () => this.begin() }, to('타이틀로', { room: 'title' })], { title: '멈춤', gap: 22, note: d.calm ? null : () => ['이 스테이지에서 찾은 부품  ' + this.finds()], notes: d.calm ? 0 : 1 });
  },
  /** 방에서 띄우는 물음: { title, items: [[글, 할 일]] } */
  asking(q) { if (q.arcade) return this.arcade(); if (q.forge) return this.forge(q.page); this.paused = true; const close = () => this.pause(false); this.menu = new Menu([...q.items.map(([label, act]) => ({ label, act: () => { close(); act?.(); } })), { label: '그만두기', act: close }], { title: q.title, back: close }); },
  /** 보스전의 음악. 멈춰 있는 동안은 소리를 줄인다 */
  sound() { const q = this.scene === 'play' ? this.stage.score : null; music(q?.[0], (q?.[1] || 0) * (this.paused ? .35 : 1)); },
  /** 화면을 덮은 다음 장면을 바꾼다 */
  go(f, loud = true) { if (this.next) return; if (loud) sfx('start'); this.next = { f, t: .38 }; this.stage.fadeTo = 1; },

  step(dt) {
    input.tick(); this.t += dt; const s = this.stage;
    if (this.next) { s.fade += (1 - s.fade) * Math.min(1, dt * 14); if ((this.next.t -= dt) <= 0) { const f = this.next.f; this.next = null; this.paused = false; input.tap = null; this.live = !this.manual; f(); this.live = false; } return; }
    if (this.scene === 'title') { const on = s.open; s.update(dt); if (on) this.menu.update(); else input.tap = null; return; }
    if (this.scene === 'clear') { s.update(dt); if (this.t > .8) this.menu.update(); else input.tap = null; return; }
    if (input.pressed.pause && !this.menu?.back) { this.pause(!this.paused); input.pressed.pause = false; } if (input.pressed.debug) s.debug = !s.debug;
    if (this.paused) { this.menu.update(dt); return; } input.tap = null;
    this.cardT += dt; const cut = s.cutscene; s.update(dt);
    this.fast = s.cutscene && !s.done && (input.held.jump || input.held.confirm || input.held.attack) ? this.fast + dt : 0; if (this.fast > .45) for (let i = 0; i < 4 && s.cutscene && !s.exit && !s.done; i++) { input.pressed = {}; s.update(dt); }      // 연출 중에 꾹 누르면 빨리 감기
    if (!s.def.calm) s.low = Math.min(s.low, save.level); const C = save.cheats; if (!s.def.calm && (C.god || C.skip || C.power > 1 || C.parts || C.boons)) s.cheated = true; const skim = C.skip && !this.watch && s.cutscene && !s.done;       // 치트를 쓴 판은 최고 기록에 남기지 않는다
    if (skim) { hush(true); const t0 = performance.now(); while (s.cutscene && !s.exit && !s.done && !s.ask && performance.now() - t0 < 5) { input.pressed = { confirm: true }; s.update(dt); } input.pressed = {}; hush(false); } this.skim = skim ? this.skim + dt : 0; this.veil = this.skim > .04 ? 1 : Math.max(0, this.veil - dt * 4);
    if (cut && !s.cutscene && s.flags.intro && !s.flags.carded) { s.flags.carded = 1; this.cardT = 0; } if (s.ask) { const q = s.ask; s.ask = null; this.asking(q); return; }
    s.card = !s.cutscene && this.cardT < 3.4; if (s.saved) { s.saved === true && !s.def.calm ? this.record() : save.store(); s.saved = false; } if (s.exit && !this.next) this.go(() => this.play(s.exit), false);
    if (s.player.dead && s.dead <= 0) this.go(() => this.play({ ...s.keep, again: 1 }));
    if (s.done) { this.scene = 'clear'; this.t = 0; this.dark = s.fadeTo; s.fade = s.fadeTo = 0; save.run = null; save.cleared = Math.max(save.cleared, this.no + 1); const old = save.record(this.no, s.low); this.best = !s.cheated && (!old || s.time < old); if (this.best) save.keep(this.no, s.low, s.time); save.store(); const next = this.no < STAGES.length - 1 && this.no !== 3 ? [[['중앙재생병원으로', '이어지는 이야기로', '아침이 된 상가로', '', '폐화물 부두로'][this.no], 'start' + (this.no + 2)]] : [], home = [[this.no === 3 ? '다음 야간 근무로' : '대기실로', 'lobby']]; this.gift = fresh(save).find(k => BOONS[k].won === this.no + 1); shelf.take(artOf(next.length && !this.gift ? entrance(this.no + 1) : ROOMS.lobby));
      this.menu = new Menu([...(this.gift ? [...home, ...next] : [...next, ...home]), ['다시 하기', 'start' + (this.no + 1)], ['타이틀로', 'title']].map(([label, room]) => ({ label, act: () => this.go(() => this.play({ room })) }))); }
  },

  draw() {
    const { ctx, w, h } = view, s = this.stage; if (this.next || this.scene === 'title') shelf.warm(ctx); if (this.held) return this.drawHold(ctx, w, h); if (this.scene === 'title') s.draw(ctx, this.menu, STAGES.map((_, i) => save.record(i, save.level)), save.level === 1 ? '' : LEVELS[save.level].name); else s.draw(ctx);
    if (this.scene === 'title');
    else if (this.scene === 'play') { if (!(s.player.deadT > .3)) drawHud(ctx, s); if (!s.cutscene && !s.player.dead) drawCard(ctx, STAGES[this.no], this.cardT); if (this.fast > .45) text(ctx, '빨리 감기 >>', w - (input.device === 'touch' ? 70 : 14), 7, { font: 'Galmuri9', color: '#8fd8b8', align: 'right' }); else if (s.cutscene && s.bars > .9 && s.t % 60 < 6) text(ctx, skips(s) && input.device !== 'touch' ? `꾹 누르면 빨리 감는다 · ${input.device === 'pad' ? 'Start' : keys.name('pause', 'key')} 건너뛰기` : '꾹 누르면 빨리 감는다', w - (input.device === 'touch' ? 70 : 14), 7, { font: 'Galmuri9', color: '#5f7f78', align: 'right' }); if (s.player.dead) drawFall(ctx, s); }
    else this.drawClear(ctx, w, h);
    if (this.scene === 'play' && this.veil) { ctx.globalAlpha = this.veil; ctx.fillStyle = '#05090f'; ctx.fillRect(0, 0, w, h); ctx.globalAlpha = 1; if (this.skim) text(ctx, '스토리 건너뛰는 중 >>', w - 14, 7, { font: 'Galmuri9', color: '#ffb84a', align: 'right' }); }
    if (this.menu instanceof Arcade || this.menu instanceof Keymap || this.menu instanceof Forge) this.menu.draw(ctx, w, h); else if (this.menu?.title) this.drawPanel(ctx, w, h);
    s.drawFade(ctx); present();
  },
  /** 그림이 펼쳐지기를 기다리는 동안. 금방 끝나면 어둡기만 하고, 길어지면 알린다 */
  drawHold(ctx, w, h) { ctx.fillStyle = '#05090f'; ctx.fillRect(0, 0, w, h); const t = (performance.now() - this.held) / 1000; if (t > .7) text(ctx, '불러오는 중입니다' + '.'.repeat(Math.floor(t * 2.5) % 4), w - 110, h - 24, { font: 'Galmuri9', color: '#8fa9a6' }); present(); },
  /** 제목이 있는 메뉴는 화면 가운데 판 위에. note 가 있으면 그 아래에 작은 설명을 적는다 */
  drawPanel(ctx, w, h) {
    ctx.globalAlpha = .6; ctx.fillStyle = '#05070b'; ctx.fillRect(0, 0, w, h); ctx.globalAlpha = 1; const m = this.menu, note = m.note?.() || [], pw = 270, ph = m.height + 74 + (m.notes ? m.notes * 14 + 4 : 0), x = Math.round((w - pw) / 2), y = Math.max(1, Math.round((h - ph) / 2));
    panel(ctx, x, y, pw, ph); text(ctx, m.title, w / 2, y + 12, { font: 'Galmuri11B', align: 'center', color: '#ffb84a', scale: 2 });
    m.draw(ctx, w / 2, y + 54, this.t, 'center'); note.forEach((l, i) => text(ctx, l, w / 2, y + 54 + m.height + 6 + i * 14, { font: 'Galmuri9', align: 'center', color: '#8fa9a6' }));
  },
  drawClear(ctx, w, h) {
    const s = this.stage, a = Math.min(1, this.t * 1.6), [head, sub] = STAGES[this.no].clear; ctx.globalAlpha = this.dark || a * .78; ctx.fillStyle = '#05090f'; ctx.fillRect(0, 0, w, h); ctx.globalAlpha = 1; if (this.t < .5) return; const y = Math.round(h / 2 - 124), cx = w >> 1;             // 어두워진 채로 끝난 방은 어둠 위에 적는다
    text(ctx, head, cx, y, { font: 'Galmuri11B', color: '#efe9cf', align: 'center', scale: 2 }); text(ctx, sub, cx, y + 34, { color: '#e6c559', align: 'center' });
    [['난이도', LEVELS[s.low].name], ['시간', clock(s.time) + (this.best ? '  최고 기록' : s.cheated ? '  치트 사용' : '')], ['처치', s.kills], ['쓰러진 횟수', s.deaths], ['부품', this.finds()], ...(this.gift ? [['새 강화', BOONS[this.gift].name, '대기실의 특수 모루에서 더합니다']] : [])].forEach(([k, v, more], i) => { const Y = y + 64 + i * (this.gift ? 17 : 19); text(ctx, k, cx - 12, Y, { color: '#8fa9a6', align: 'right' }); text(ctx, v, cx + 8, Y, { font: 'Galmuri11B', color: more ? '#ffd66b' : '#7fe8d6' }); if (more) text(ctx, more, cx + 16 + textWidth(v, 'Galmuri11B'), Y + 1, { font: 'Galmuri9', color: '#e6c559' }); });
    this.menu.draw(ctx, cx, y + 173, this.t, 'center');
  },
};

const boot = document.getElementById('boot'), touch = document.getElementById('touch');
/** 휴대폰인가: 손가락으로 쓰는 작은 화면. 태블릿의 짧은 변은 600 이 넘고, 마우스를 쓰는 컴퓨터는 창이 작아도 해당하지 않는다 */
const phone = () => navigator.maxTouchPoints > 0 && matchMedia('(pointer: coarse)').matches && Math.min(screen.width, screen.height) < 600;
async function main() {
  if (phone()) { boot.className = 'phone'; boot.querySelector('span').innerHTML = 'Embers는 휴대폰에서는<br>실행되지 않습니다.<br><br>태블릿, 노트북, 컴퓨터에서<br>열어 주십시오.'; boot.querySelector('p').remove(); return; }
  save.load(); initView(document.getElementById('screen')); input.init(view.canvas); initTouch(touch); input.menu = () => game.scene !== 'play' || game.paused; setVolume(save.sfx / 10, save.amb / 10, save.bgm / 10); input.onFirst = unlockAudio;
  await loadAssets(ALL, TITLE, p => { boot.querySelector('b').style.width = p * 100 + '%'; }); boot.remove(); game.title();
  addEventListener('visibilitychange', () => { sleep(document.hidden); if (document.hidden && game.scene === 'play' && !game.paused) game.pause(true); });
  let last = performance.now(), acc = 0;
  const frame = now => {
    requestAnimationFrame(frame); acc += Math.min(.05, (now - last) / 1000); last = now; if (game.manual) return; input.pollPad();
    while (acc >= STEP) { acc -= STEP; game.step(STEP); }
    game.draw(); game.sound(); touch.hidden = !(input.device === 'touch' && game.scene === 'play' && !game.paused); touch.classList.toggle('near', !!game.stage.near); view.canvas.style.cursor = game.scene === 'play' && !game.paused ? 'crosshair' : 'default';
  };
  requestAnimationFrame(frame);
}
main().catch(e => { boot.textContent = '불러오지 못했습니다: ' + e.message + ' (웹 서버로 열어야 합니다)'; });
window.game = game; game.input = input; game.view = view;       // 콘솔에서 살펴보기용
