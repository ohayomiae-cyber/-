import { STEP } from './game/tuning.js';
import { view, initView, present } from './core/view.js';
import { input } from './core/input.js';
import { initTouch } from './core/touch.js';
import { loadAssets, drawProp, text, atlas } from './core/assets.js';
import { unlockAudio, setVolume, ambience, sfx } from './core/audio.js';
import { Stage } from './game/stage.js';
import { Menu, panel } from './game/menu.js';
import { drawHud, drawCard, clock } from './game/hud.js';
import stage1 from './data/stage1/index.js';
import story from './data/story/index.js';
import titleDef from './data/title.js';

const KEY = 'embers', DEFAULTS = { sfx: 8, amb: 7, shake: true };
const ROOMS = { ...story, ...stage1.rooms };
const KEEP = ['sfx', 'amb', 'shake', 'best', 'run', 'seen', 'cleared', 'unplug', 'used'];         // 저장하는 값
const save = {
  // run: 하던 스테이지, seen: 오프닝을 봤는가, cleared: 1스테이지를 마쳤는가, unplug: 동료의 충전기를 뽑았는가, used: 한 번 해 본 조작
  ...DEFAULTS, best: 0, run: null, seen: 0, cleared: 0, unplug: 0, used: {},
  load() { try { const o = JSON.parse(localStorage.getItem(KEY) || localStorage.getItem('fallen-olympus') || '{}'); if (o.sound === false) o.sfx = o.amb = 0; for (const k of KEEP) if (k in o) this[k] = o[k]; if (this.run && !ROOMS[this.run.room]) this.run = null; if (this.best || this.run) this.seen = 1; if (this.best) this.cleared = 1; } catch { } },
  store() { try { localStorage.setItem(KEY, JSON.stringify(Object.fromEntries(KEEP.map(k => [k, this[k]])))); } catch { } },
};
const CONTROLS = [['', '키보드 · 마우스', '게임패드'], ['이동', '방향키 또는 A D', '왼쪽 스틱'], ['점프 / 공중 점프', 'Space 또는 C', 'A'], ['공격', '왼쪽 클릭 또는 X', 'X'], ['쇠뱀 걸기', '오른쪽 클릭 또는 V', 'RB'], ['쇠뱀 길이', '매달려서 W S', '스틱 위아래'], ['돌진', 'Shift 또는 Z', 'B'], ['발판 내려가기', 'S + Space', '스틱 아래 + A'], ['조사', 'E', 'Y'], ['멈춤', 'Esc', 'Start']];

const game = {
  scene: 'title', stage: null, menu: null, paused: false, t: 0, cardT: 9, next: null,

  title() {
    this.scene = 'title'; this.paused = false; this.stage = new Stage(titleDef); this.stage.cutscene = this.stage.manual = true; this.stage.fadeTo = 0; ambience('rain'); this.t = 0;
    const to = (label, room) => ({ label, act: () => this.go(() => this.play({ room })) }); this.menu = new Menu([to('시작', save.seen ? 'lobby' : 'opening'), ...(save.seen ? [to('오프닝 다시 보기', 'opening')] : []), { label: '설정', act: () => this.settings() }]);
  },
  /** keep.room 으로 들어간다. 'title' 타이틀, 'start' 1스테이지 처음부터, 'resume' 하던 곳부터 */
  play(keep) {
    if (keep.room === 'title') return this.title(); if (keep.room === 'resume' && save.run) keep = save.run; if (keep.room === 'start' || !ROOMS[keep.room]) keep = { room: stage1.first };
    this.scene = 'play'; this.paused = false; this.fast = 0; this.cardT = 9; const def = ROOMS[keep.room]; this.stage = new Stage(def, keep, save); this.stage.shakeOn = save.shake; ambience(def.amb || 'metro'); this.menu = null; if (!def.calm) this.record();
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
  pause(on) {
    this.paused = on; if (!on) { this.menu = null; return; } const d = this.stage.def, to = (label, keep) => ({ label, act: () => this.go(() => this.play(keep)) });
    this.menu = new Menu([...(d.next ? [to('장면 건너뛰기', { ...this.stage.keep, room: d.next, flags: { ...this.stage.flags, ...d.nextFlags } })] : []), { label: '계속하기', act: () => this.pause(false) }, { label: '설정', act: () => this.settings() }, ...(d.calm ? [] : [to('처음부터', { room: 'start' }), to('대기실로', { room: 'lobby' })]), to('타이틀로', { room: 'title' })], { title: '멈춤' });
  },
  /** 방에서 띄우는 물음: { title, items: [[글, 할 일]] } */
  asking(q) { this.paused = true; const close = () => this.pause(false); this.menu = new Menu([...q.items.map(([label, act]) => ({ label, act: () => { close(); act?.(); } })), { label: '그만두기', act: close }], { title: q.title, back: close }); },
  /** 화면을 덮은 다음 장면을 바꾼다 */
  go(f, loud = true) { if (this.next) return; if (loud) sfx('start'); this.next = { f, t: .38 }; this.stage.fadeTo = 1; },

  step(dt) {
    input.tick(); this.t += dt; const s = this.stage;
    if (this.next) { s.fade += (1 - s.fade) * Math.min(1, dt * 14); if ((this.next.t -= dt) <= 0) { const f = this.next.f; this.next = null; this.paused = false; input.tap = null; f(); } return; }
    if (this.scene === 'title') { s.update(dt); s.cx = 0; s.cy = s.map.ph - view.wh; s.setCam(); s.back.t += dt; this.menu.update(); return; }
    if (this.scene === 'clear') { s.update(dt); if (this.t > .8) this.menu.update(); else input.tap = null; return; }
    if (input.pressed.pause && !this.menu?.back) { this.pause(!this.paused); input.pressed.pause = false; } if (input.pressed.debug) s.debug = !s.debug;
    if (this.paused) { this.menu.update(); return; } input.tap = null;
    this.cardT += dt; const cut = s.cutscene; s.update(dt);
    this.fast = s.cutscene && !s.done && (input.held.jump || input.held.confirm || input.held.attack) ? this.fast + dt : 0; if (this.fast > .45) for (let i = 0; i < 4 && s.cutscene && !s.exit && !s.done; i++) { input.pressed = {}; s.update(dt); }      // 연출 중에 꾹 누르면 빨리 감기
    if (cut && !s.cutscene && s.flags.intro && !s.flags.carded) { s.flags.carded = 1; this.cardT = 0; } if (s.ask) { const q = s.ask; s.ask = null; this.asking(q); return; }
    s.card = !s.cutscene && this.cardT < 3.4; if (s.saved) { s.saved === true && !s.def.calm ? this.record() : save.store(); s.saved = false; } if (s.exit && !this.next) this.go(() => this.play(s.exit), false);
    if (s.player.dead && s.dead <= 0) this.go(() => this.play(s.keep));
    if (s.done) { this.scene = 'clear'; this.t = 0; save.run = null; save.cleared = 1; save.store(); this.best = !save.best || s.time < save.best; if (this.best) { save.best = s.time; save.store(); } this.menu = new Menu([['대기실로', 'lobby'], ['다시 하기', 'start'], ['타이틀로', 'title']].map(([label, room]) => ({ label, act: () => this.go(() => this.play({ room })) }))); }
  },

  draw() {
    const { ctx, w, h } = view, s = this.stage; s.draw(ctx);
    if (this.scene === 'title') this.drawTitle(ctx, w, h);
    else if (this.scene === 'play') { drawHud(ctx, s); if (!s.cutscene) drawCard(ctx, stage1, this.cardT); if (this.fast > .45) text(ctx, '빨리 감기 >>', w - (input.device === 'touch' ? 70 : 14), 7, { font: 'Galmuri9', color: '#8fd8b8', align: 'right' }); else if (s.cutscene && s.bars > .9 && s.t % 60 < 6) text(ctx, s.def.next && input.device !== 'touch' ? '꾹 누르면 빨리 감습니다 · Esc 로 건너뜁니다' : '꾹 누르면 빨리 감습니다', w - (input.device === 'touch' ? 70 : 14), 7, { font: 'Galmuri9', color: '#5f7f78', align: 'right' }); if (s.player.dead) text(ctx, '같은 밤이 반복됩니다', w / 2, h * .34, { font: 'Galmuri11B', color: '#ff8a6a', align: 'center', scale: 2, alpha: Math.min(1, s.player.deadT * 1.5) }); }
    else this.drawClear(ctx, w, h);
    if (this.menu?.title) this.drawPanel(ctx, w, h);
    s.drawFade(ctx); present();
  },
  /** 제목이 있는 메뉴(멈춤, 설정, 조작 방법)는 화면 가운데 판 위에 */
  drawPanel(ctx, w, h) {
    ctx.globalAlpha = .6; ctx.fillStyle = '#05070b'; ctx.fillRect(0, 0, w, h); ctx.globalAlpha = 1; const m = this.menu, extra = m.keys ? CONTROLS.length * 19 + 10 : 0, pw = m.keys ? 420 : 270, ph = m.height + 74 + extra, x = Math.round((w - pw) / 2), y = Math.round((h - ph) / 2);
    panel(ctx, x, y, pw, ph); text(ctx, m.title, w / 2, y + 12, { font: 'Galmuri11B', align: 'center', color: '#ffb84a', scale: 2 });
    if (m.keys) CONTROLS.forEach((r, i) => r.forEach((c, k) => text(ctx, c, x + [24, 150, 316][k], y + 52 + i * 19, { font: i && k ? 'Galmuri11' : 'Galmuri11B', color: !i ? '#8fa9a6' : k ? '#e4e7df' : '#ffb84a' })));
    m.draw(ctx, w / 2, y + 54 + extra, this.t, 'center');
  },
  drawTitle(ctx, w, h) {
    const [, , lw, lh] = atlas.props.logo, a = Math.min(1, this.t * 1.2), x = Math.round(w * .06), y = Math.round(h * .1); this.embers(ctx, x, y, lw, lh); ctx.globalAlpha = a; drawProp(ctx, 'logo', x, y + Math.round((1 - a) * 14)); ctx.globalAlpha = 1; if (this.menu.title) return;
    const m = this.menu, pw = 214, ph = m.height + 26 + (save.best ? 20 : 0), tall = w < 620 && h > 420, px = tall ? x : w - pw - Math.round(w * .04), py = tall ? y + lh + 10 : Math.round(Math.min(h * .5, h - ph - 16)); panel(ctx, px, py, pw, ph, .72 * a);
    m.draw(ctx, px + 42, py + 17, this.t); if (save.best) text(ctx, '제1스테이지 최고 기록 ' + clock(save.best), px + 18, py + ph - 20, { font: 'Galmuri9', color: '#8fa9a6' });
  },
  /** 로고에서 피어오르는 불씨 */
  embers(ctx, x, y, w, h) {
    for (let i = 0; i < 34; i++) { const s = i * 97 % 61 / 61, k = (this.t * (.1 + s * .16) + i * .137) % 1, X = x + (i * 53 % 101) / 101 * w + Math.sin(this.t * (1 + s) + i) * 9 + k * 26, Y = y + h * .85 - k * (h + 40), z = k < .35 ? 3 : k < .7 ? 2 : 1; ctx.fillStyle = k < .25 ? '#ffe19a' : k < .5 ? '#ffa14a' : k < .78 ? '#f2622a' : '#7c1a1e'; ctx.fillRect(Math.round(X), Math.round(Y), z, z); }
  },
  drawClear(ctx, w, h) {
    const s = this.stage, a = Math.min(1, this.t * 1.6); ctx.globalAlpha = a * .78; ctx.fillStyle = '#05090f'; ctx.fillRect(0, 0, w, h); ctx.globalAlpha = 1; if (this.t < .5) return; const y = Math.round(h / 2 - 104), cx = w >> 1;
    text(ctx, '이번 역은 종점입니다', cx, y, { font: 'Galmuri11B', color: '#efe9cf', align: 'center', scale: 2 }); text(ctx, '제1스테이지 완료', cx, y + 34, { color: '#e6c559', align: 'center' });
    [['시간', clock(s.time) + (this.best ? '  최고 기록' : '')], ['처치', s.kills], ['쓰러진 횟수', s.deaths]].forEach(([k, v], i) => { text(ctx, k, cx - 12, y + 66 + i * 19, { color: '#8fa9a6', align: 'right' }); text(ctx, v, cx + 8, y + 66 + i * 19, { font: 'Galmuri11B', color: '#7fe8d6' }); });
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
