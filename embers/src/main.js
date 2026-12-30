import { STEP } from './game/tuning.js';
import { view, initView, present } from './core/view.js';
import { input } from './core/input.js';
import { initTouch } from './core/touch.js';
import { loadAssets, text } from './core/assets.js';
import { hush, unlockAudio, setVolume, ambience, sfx } from './core/audio.js';
import { Stage } from './game/stage.js';
import { Title } from './game/title.js';
import { Menu, panel } from './game/menu.js';
import { Arcade } from './game/arcade.js';
import { fits } from './core/lock.js';
import { drawHud, drawCard, clock } from './game/hud.js';
import { drawFall } from './game/fall.js';
import stage1 from './data/stage1/index.js';
import stage2 from './data/stage2/index.js';
import stage3 from './data/stage3/index.js';
import stage4 from './data/stage4/index.js';
import stage5 from './data/stage5/index.js';
import story from './data/story/index.js';

const KEY = 'embers', DEFAULTS = { sfx: 8, amb: 7, shake: true };
const STAGES = [stage1, stage2, stage3, stage4, stage5], ROOMS = Object.assign({}, story, ...STAGES.map(s => s.rooms)), BEST = ['best', 'best2', 'best3', 'best4', 'best5'];
/** 이 방이 몇 번째 스테이지의 것인가 (0부터. 스테이지 바깥은 -1) */
STAGES.forEach((s, i) => { for (const d of Object.values(s.rooms)) d.no = i + 1; });          // 방마다 몇 번째 스테이지인지 적어 둔다
const stageOf = room => STAGES.findIndex(s => room in s.rooms);
/** 이 방의 연출을 건너뛸 수 있는가. 건너뛴 자리가 지금 이 자리면 건너뛸 것이 없다 */
const skips = ({ def: d, flags }) => d.next && !(d.next === d.id && Object.keys(d.nextFlags || {}).every(k => flags[k]));
const KEEP = ['sfx', 'amb', 'shake', 'best', 'best2', 'best3', 'best4', 'best5', 'run', 'seen', 'cleared', 'heard', 'slip', 'unplug', 'call', 'used', 'key', 'mods'];         // 저장하는 값
const PLAIN = { god: 0, skip: 0, power: 1 }, POWER = [1, 3, 10];                       // 치트를 끈 상태, 고를 수 있는 공격력 배수
/** 치트로 바로 갈 수 있는 곳. met 류의 진행 표시를 켜 두면 보스와 마주 선 자리에서 시작한다 */
const JUMPS = [['1스테이지 처음부터', { room: 'start1' }], ['보스전 · 야누스', { room: 'gates', flags: { met: 1 } }], ['2스테이지 처음부터', { room: 'start2' }], ['보스전 · 아스클레피오스', { room: 'icu', flags: { met: 1 } }], ['3스테이지 처음부터', { room: 'start3' }], ['보스전 · 뤼키오스', { room: 'loft', flags: { lmet: 1 } }], ['보스전 · 아폴론', { room: 'theater', flags: { met: 1, saw: 1 } }], ['4스테이지 처음부터', { room: 'start4' }], ['보스전 · 제1선별기', { room: 'sift', flags: { smet: 1 } }], ['보스전 · 데메테르', { room: 'vault', flags: { met: 1 } }], ['5스테이지 처음부터', { room: 'start5' }], ['보스전 · 계류장의 잠수부', { room: 'diver', flags: { dmet: 1 } }], ['보스전 · 카론', { room: 'ferry', flags: { cmet: 1 } }]];
const save = {
  // run: 하던 스테이지, seen: 오프닝을 봤는가, cleared: 마친 스테이지, heard: 반장에게 떨어진 밤을 물었는가, slip: 빈 지시서에 행선지를 적었는가, unplug: 죽은 동료의 충전기를 뽑았는가, call: 다친 동료를 병원에 데려가라는 말을 들었는가, used: 한 번 해 본 조작, key: 오락기에서 얻은 열쇠(맞는 코드로만 만들어진다), mods: 켜 둔 치트
  ...DEFAULTS, best: 0, best2: 0, best3: 0, best4: 0, best5: 0, run: null, seen: 0, cleared: 0, heard: 0, slip: 0, unplug: 0, call: 0, used: {}, key: '', mods: { ...PLAIN }, open: false,
  /** 지금 듣는 치트. 열쇠가 맞지 않으면 아무것도 켜지지 않는다 */
  get cheats() { return this.open ? this.mods : PLAIN; },
  load() { try { const o = JSON.parse(localStorage.getItem(KEY) || localStorage.getItem('fallen-olympus') || '{}'); if (o.sound === false) o.sfx = o.amb = 0; for (const k of KEEP) if (k in o) this[k] = o[k]; if (this.run && !ROOMS[this.run.room]) this.run = null; if (this.best || this.run) this.seen = 1; if (this.best) this.cleared ||= 1; this.mods = { ...PLAIN, ...this.mods }; this.open = fits(this.key); } catch { } },
  store() { try { localStorage.setItem(KEY, JSON.stringify(Object.fromEntries(KEEP.map(k => [k, this[k]])))); } catch { } },
};
const CONTROLS = [['', '키보드 · 마우스', '게임패드'], ['이동', '방향키 또는 A D', '왼쪽 스틱'], ['점프 / 공중 점프', 'Space 또는 C', 'A'], ['공격', '왼쪽 클릭 또는 X', 'X'], ['케우스 던지기', '오른쪽 클릭 또는 V', 'RB'], ['매달렸을 때', 'V 놓기 · W S 길이', 'RB 놓기 · 스틱'], ['적을 물었을 때', 'V 돌진 · ↑ ↓ 용접', 'RB 돌진 · ↑ ↓ 용접'], ['돌진', 'Shift 또는 Z', 'B'], ['발판 내려가기', 'S + Space', '스틱 아래 + A'], ['조사', 'E', 'Y'], ['멈춤', 'Esc', 'Start']];

const game = {
  scene: 'title', stage: null, menu: null, paused: false, t: 0, cardT: 9, next: null,

  title() {
    this.scene = 'title'; this.paused = false; this.watch = false; this.stage = new Title(); ambience('metro'); this.t = 0; input.tap = null;
    const to = (label, room) => ({ label, act: () => this.go(() => this.play({ room })) }); this.menu = new Menu([to('시작', save.seen ? 'lobby' : 'opening'), ...(save.seen ? [{ label: '오프닝 다시 보기', act: () => this.go(() => { this.watch = true; this.play({ room: 'opening' }); }) }] : []), { label: '설정', act: () => this.settings() }], { gap: 22 });
  },
  /** keep.room 으로 들어간다. 'title' 타이틀, 'start' 1스테이지 처음부터, 'start2' ~ 'start5' 그 스테이지 처음부터, 'resume' 하던 곳부터 */
  play(keep) {
    if (keep.room === 'title') return this.title(); if (keep.room === 'resume' && save.run) keep = save.run; const name = k => { const n = /^start(\d?)$/.exec(k.room); return n || !ROOMS[k.room] ? { room: STAGES[(n?.[1] || 1) - 1].first, ...(k.cheated && { cheated: 1 }) } : k; }; keep = name(keep);
    if (keep.room === 'lobby' || stageOf(keep.room) >= 0) this.watch = false; if (save.cheats.skip && !this.watch) for (let i = 0; i < 6 && skips({ def: ROOMS[keep.room], flags: keep.flags || {} }); i++) { const d = ROOMS[keep.room]; keep = name({ ...keep, room: d.next, flags: { ...keep.flags, ...d.nextFlags } }); }      // 이야기만 있는 방은 들르지 않는다
    this.scene = 'play'; this.paused = false; this.fast = this.skim = this.veil = 0; this.cardT = 9; const def = ROOMS[keep.room]; this.no = Math.max(0, stageOf(keep.room)); this.stage = new Stage(def, keep, save); this.stage.shakeOn = save.shake; ambience(def.amb || 'metro'); this.menu = null; if (!def.calm) this.record();
  },
  /** 진행 저장: 비상등을 켜거나 방을 옮길 때 */
  record() { save.run = this.stage.keep; save.store(); },
  /** 설정: 타이틀과 멈춤 화면이 같은 것을 연다. 바꾸는 즉시 적용되고 저장된다 */
  settings() {
    const prev = this.menu, back = () => { this.menu = prev; }, apply = () => { setVolume(save.sfx / 10, save.amb / 10); if (this.stage) this.stage.shakeOn = save.shake; save.store(); };
    const level = (label, k) => ({ label, value: () => save[k] ? String(save[k]) : '끔', set: d => { save[k] = (save[k] + d + 11) % 11; apply(); } }), flip = (label, get, set) => ({ label, value: () => get() ? '켬' : '끔', set });
    this.menu = new Menu([level('효과음', 'sfx'), level('환경음', 'amb'), flip('화면 흔들림', () => save.shake, () => { save.shake = !save.shake; apply(); }),
      ...(document.fullscreenEnabled ? [flip('전체 화면', () => !!document.fullscreenElement, () => { document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen().catch(() => { }); })] : []),
      { label: '조작 방법', act: () => { const s = this.menu; this.menu = new Menu([{ label: '뒤로', act: () => { this.menu = s; } }], { back: () => { this.menu = s; }, title: '조작 방법' }); this.menu.keys = true; } },
      { label: '기본값으로', act: () => { Object.assign(save, DEFAULTS); apply(); } }, { label: '뒤로', act: back }], { back, title: '설정', width: 210 });
  },
  /** 치트: 이 스테이지에서 다음에 만날 보스 앞으로 건너뛴다. 이미 이긴 보스나 싸우고 있는 보스는 빼고 고른다 */
  ahead() {
    const s = this.stage, order = Object.keys(STAGES[this.no].rooms), at = order.indexOf(s.def.id); if (at < 0) return [];
    const q = JUMPS.find(([, k]) => k.flags && order.includes(k.room) && (order.indexOf(k.room) > at || k.room === s.def.id && !s.boss && !['clear', 'over', 'lover', 'sifted', 'dived', 'cwon'].some(f => s.flags[f]))); if (!q) return [];
    return [{ label: q[0].split(' · ')[1] + ' 앞까지 건너뛰기', act: () => this.go(() => this.play({ ...s.keep, cp: -1, cleared: [], room: q[1].room, flags: { ...s.flags, ...q[1].flags }, cheated: 1 })) }];
  },
  /** 치트 메뉴. 오락기와 멈춤 화면이 같은 것을 연다 */
  cheats(back) {
    const m = save.mods, flip = (label, k) => ({ label, value: () => m[k] ? '켬' : '끔', set: () => { m[k] = m[k] ? 0 : 1; save.store(); } }), here = () => this.cheats(back);
    this.menu = new Menu([flip('무적', 'god'), flip('스토리 건너뛰기', 'skip'), { label: '공격력', value: () => m.power + '배', set: d => { m.power = POWER[(POWER.indexOf(m.power) + d + POWER.length) % POWER.length]; save.store(); } },
      ...this.ahead(), { label: '바로 가기', act: () => { this.menu = new Menu([...JUMPS.map(([label, keep]) => ({ label, act: () => this.go(() => this.play({ ...keep, cheated: 1 })) })), { label: '뒤로', act: here }], { back: here, title: '바로 가기', gap: 19 }); } },
      { label: '치트 모드 끄기', act: () => { save.key = ''; save.open = false; save.mods = { ...PLAIN }; save.store(); back(); } }, { label: '뒤로', act: back }], { back, title: '치트', width: 210 });
  },
  /** 대기실의 오락기: 코드를 넣으면 치트 모드가 켜지고, 이미 켜져 있으면 바로 치트 메뉴가 나온다 */
  arcade() { this.paused = true; const back = () => this.pause(false); save.open ? this.cheats(back) : this.menu = new Arcade({ back, open: key => { save.key = key; save.open = true; save.store(); this.cheats(back); } }); },
  pause(on) {
    this.paused = on; input.typed = null; if (!on) { this.menu = null; return; } const d = this.stage.def, to = (label, keep) => ({ label, act: () => this.go(() => this.play(keep)) });
    this.menu = new Menu([...(skips(this.stage) ? [to('장면 건너뛰기', { ...this.stage.keep, room: d.next, flags: { ...this.stage.flags, ...d.nextFlags } })] : []), { label: '계속하기', act: () => this.pause(false) }, { label: '설정', act: () => this.settings() }, ...(save.open ? [{ label: '치트', act: () => this.cheats(() => this.pause(true)) }] : []), ...(d.calm ? [] : [to('처음부터', { room: 'start' + (this.no + 1) }), to('대기실로', { room: 'lobby' })]), to('타이틀로', { room: 'title' })], { title: '멈춤' });
  },
  /** 방에서 띄우는 물음: { title, items: [[글, 할 일]] } */
  asking(q) { if (q.arcade) return this.arcade(); this.paused = true; const close = () => this.pause(false); this.menu = new Menu([...q.items.map(([label, act]) => ({ label, act: () => { close(); act?.(); } })), { label: '그만두기', act: close }], { title: q.title, back: close }); },
  /** 화면을 덮은 다음 장면을 바꾼다 */
  go(f, loud = true) { if (this.next) return; if (loud) sfx('start'); this.next = { f, t: .38 }; this.stage.fadeTo = 1; },

  step(dt) {
    input.tick(); this.t += dt; const s = this.stage;
    if (this.next) { s.fade += (1 - s.fade) * Math.min(1, dt * 14); if ((this.next.t -= dt) <= 0) { const f = this.next.f; this.next = null; this.paused = false; input.tap = null; f(); } return; }
    if (this.scene === 'title') { const on = s.open; s.update(dt); if (on) this.menu.update(); else input.tap = null; return; }
    if (this.scene === 'clear') { s.update(dt); if (this.t > .8) this.menu.update(); else input.tap = null; return; }
    if (input.pressed.pause && !this.menu?.back) { this.pause(!this.paused); input.pressed.pause = false; } if (input.pressed.debug) s.debug = !s.debug;
    if (this.paused) { this.menu.update(dt); return; } input.tap = null;
    this.cardT += dt; const cut = s.cutscene; s.update(dt);
    this.fast = s.cutscene && !s.done && (input.held.jump || input.held.confirm || input.held.attack) ? this.fast + dt : 0; if (this.fast > .45) for (let i = 0; i < 4 && s.cutscene && !s.exit && !s.done; i++) { input.pressed = {}; s.update(dt); }      // 연출 중에 꾹 누르면 빨리 감기
    const C = save.cheats; if (!s.def.calm && (C.god || C.skip || C.power > 1)) s.cheated = true; const skim = C.skip && !this.watch && s.cutscene && !s.done;       // 치트를 쓴 판은 최고 기록에 남기지 않는다
    if (skim) { hush(true); const t0 = performance.now(); while (s.cutscene && !s.exit && !s.done && !s.ask && performance.now() - t0 < 5) { input.pressed = { confirm: true }; s.update(dt); } input.pressed = {}; hush(false); } this.skim = skim ? this.skim + dt : 0; this.veil = this.skim > .04 ? 1 : Math.max(0, this.veil - dt * 4);
    if (cut && !s.cutscene && s.flags.intro && !s.flags.carded) { s.flags.carded = 1; this.cardT = 0; } if (s.ask) { const q = s.ask; s.ask = null; this.asking(q); return; }
    s.card = !s.cutscene && this.cardT < 3.4; if (s.saved) { s.saved === true && !s.def.calm ? this.record() : save.store(); s.saved = false; } if (s.exit && !this.next) this.go(() => this.play(s.exit), false);
    if (s.player.dead && s.dead <= 0) this.go(() => this.play({ ...s.keep, again: 1 }));
    if (s.done) { this.scene = 'clear'; this.t = 0; this.dark = s.fadeTo; s.fade = s.fadeTo = 0; save.run = null; save.cleared = Math.max(save.cleared, this.no + 1); const k = BEST[this.no]; this.best = !s.cheated && (!save[k] || s.time < save[k]); if (this.best) save[k] = s.time; save.store(); this.menu = new Menu([...(this.no < STAGES.length - 1 ? [this.no === 3 ? ['다음 야간 근무로', 'lobby'] : [['중앙재생병원으로', '이어지는 이야기로', '아침이 된 상가로'][this.no], 'start' + (this.no + 2)]] : []), ...(this.no === 3 ? [] : [['대기실로', 'lobby']]), ['다시 하기', 'start' + (this.no + 1)], ['타이틀로', 'title']].map(([label, room]) => ({ label, act: () => this.go(() => this.play({ room })) }))); }
  },

  draw() {
    const { ctx, w, h } = view, s = this.stage; if (this.scene === 'title') s.draw(ctx, this.menu, BEST.map(k => save[k])); else s.draw(ctx);
    if (this.scene === 'title');
    else if (this.scene === 'play') { if (!(s.player.deadT > .3)) drawHud(ctx, s); if (!s.cutscene && !s.player.dead) drawCard(ctx, STAGES[this.no], this.cardT); if (this.fast > .45) text(ctx, '빨리 감기 >>', w - (input.device === 'touch' ? 70 : 14), 7, { font: 'Galmuri9', color: '#8fd8b8', align: 'right' }); else if (s.cutscene && s.bars > .9 && s.t % 60 < 6) text(ctx, skips(s) && input.device !== 'touch' ? '꾹 누르면 빨리 감는다 · Esc 로 건너뛴다' : '꾹 누르면 빨리 감는다', w - (input.device === 'touch' ? 70 : 14), 7, { font: 'Galmuri9', color: '#5f7f78', align: 'right' }); if (s.player.dead) drawFall(ctx, s); }
    else this.drawClear(ctx, w, h);
    if (this.scene === 'play' && this.veil) { ctx.globalAlpha = this.veil; ctx.fillStyle = '#05090f'; ctx.fillRect(0, 0, w, h); ctx.globalAlpha = 1; if (this.skim) text(ctx, '스토리 건너뛰는 중 >>', w - 14, 7, { font: 'Galmuri9', color: '#ffb84a', align: 'right' }); }
    if (this.menu instanceof Arcade) this.menu.draw(ctx, w, h); else if (this.menu?.title) this.drawPanel(ctx, w, h);
    s.drawFade(ctx); present();
  },
  /** 제목이 있는 메뉴(멈춤, 설정, 조작 방법)는 화면 가운데 판 위에 */
  drawPanel(ctx, w, h) {
    ctx.globalAlpha = .6; ctx.fillStyle = '#05070b'; ctx.fillRect(0, 0, w, h); ctx.globalAlpha = 1; const m = this.menu, extra = m.keys ? CONTROLS.length * 19 + 10 : 0, pw = m.keys ? 420 : 270, ph = m.height + 74 + extra, x = Math.round((w - pw) / 2), y = Math.round((h - ph) / 2);
    panel(ctx, x, y, pw, ph); text(ctx, m.title, w / 2, y + 12, { font: 'Galmuri11B', align: 'center', color: '#ffb84a', scale: 2 });
    if (m.keys) CONTROLS.forEach((r, i) => r.forEach((c, k) => text(ctx, c, x + [24, 140, 282][k], y + 52 + i * 19, { font: i && k ? 'Galmuri11' : 'Galmuri11B', color: !i ? '#8fa9a6' : k ? '#e4e7df' : '#ffb84a' })));
    m.draw(ctx, w / 2, y + 54 + extra, this.t, 'center');
  },
  drawClear(ctx, w, h) {
    const s = this.stage, a = Math.min(1, this.t * 1.6), [head, sub] = STAGES[this.no].clear; ctx.globalAlpha = this.dark || a * .78; ctx.fillStyle = '#05090f'; ctx.fillRect(0, 0, w, h); ctx.globalAlpha = 1; if (this.t < .5) return; const y = Math.round(h / 2 - 104), cx = w >> 1;             // 어두워진 채로 끝난 방은 어둠 위에 적는다
    text(ctx, head, cx, y, { font: 'Galmuri11B', color: '#efe9cf', align: 'center', scale: 2 }); text(ctx, sub, cx, y + 34, { color: '#e6c559', align: 'center' });
    [['시간', clock(s.time) + (this.best ? '  최고 기록' : s.cheated ? '  치트 사용' : '')], ['처치', s.kills], ['쓰러진 횟수', s.deaths]].forEach(([k, v], i) => { text(ctx, k, cx - 12, y + 66 + i * 19, { color: '#8fa9a6', align: 'right' }); text(ctx, v, cx + 8, y + 66 + i * 19, { font: 'Galmuri11B', color: '#7fe8d6' }); });
    this.menu.draw(ctx, cx, y + 136, this.t, 'center');
  },
};

const boot = document.getElementById('boot'), touch = document.getElementById('touch');
async function main() {
  save.load(); initView(document.getElementById('screen')); input.init(view.canvas); initTouch(touch); setVolume(save.sfx / 10, save.amb / 10); input.onFirst = unlockAudio;
  await loadAssets(p => { boot.querySelector('b').style.width = p * 100 + '%'; }); boot.remove(); game.title();
  addEventListener('visibilitychange', () => { if (document.hidden && game.scene === 'play' && !game.paused) game.pause(true); });
  let last = performance.now(), acc = 0;
  const frame = now => {
    requestAnimationFrame(frame); acc += Math.min(.05, (now - last) / 1000); last = now; if (game.manual) return; input.pollPad();
    while (acc >= STEP) { acc -= STEP; game.step(STEP); }
    game.draw(); touch.hidden = !(input.device === 'touch' && game.scene === 'play' && !game.paused); touch.classList.toggle('near', !!game.stage.near); view.canvas.style.cursor = game.scene === 'play' && !game.paused ? 'crosshair' : 'default';
  };
  requestAnimationFrame(frame);
}
main().catch(e => { boot.textContent = '불러오지 못했습니다: ' + e.message + ' (웹 서버로 열어야 합니다)'; });
window.game = game; game.input = input; game.view = view;       // 콘솔에서 살펴보기용
