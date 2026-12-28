import { STEP } from './game/tuning.js';
import { view, initView } from './core/view.js';
import { input } from './core/input.js';
import { initTouch } from './core/touch.js';
import { loadAssets, drawProp, text, atlas } from './core/assets.js';
import { unlockAudio, setSound, sfx } from './core/audio.js';
import { Stage } from './game/stage.js';
import { Menu } from './game/menu.js';
import { drawHud, drawCard, clock } from './game/hud.js';
import stage1 from './data/stage1.js';
import titleDef from './data/title.js';

const save = { sound: true, shake: true, best: 0, load() { try { Object.assign(this, JSON.parse(localStorage.getItem('fallen-olympus') || '{}')); } catch { } }, store() { try { localStorage.setItem('fallen-olympus', JSON.stringify({ sound: this.sound, shake: this.shake, best: this.best })); } catch { } } };

const game = {
  scene: 'title', stage: null, menu: null, paused: false, t: 0, cardT: 9, next: null,

  title() { this.scene = 'title'; this.paused = false; this.stage = new Stage(titleDef); this.stage.cutscene = true; this.t = 0; this.menu = new Menu([{ label: '사냥 시작', act: () => this.go(() => this.play()) }, ...this.options()]); },
  play(keep) { this.scene = 'play'; this.paused = false; this.stage = new Stage(stage1, keep); this.stage.shakeOn = save.shake; if (!keep) this.cardT = 0; this.menu = null; },
  options() {
    const o = [{ label: () => '소리  ' + (save.sound ? '켬' : '끔'), act: () => { save.sound = !save.sound; setSound(save.sound); save.store(); } }, { label: () => '화면 흔들림  ' + (save.shake ? '켬' : '끔'), act: () => { save.shake = !save.shake; if (this.stage) this.stage.shakeOn = save.shake; save.store(); } }];
    if (document.fullscreenEnabled) o.push({ label: '전체 화면', act: () => { document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen().catch(() => { }); } }); return o;
  },
  pause(on) { this.paused = on; this.menu = on ? new Menu([{ label: '계속하기', act: () => this.pause(false) }, ...this.options(), { label: '처음부터', act: () => this.go(() => this.play()) }, { label: '타이틀로', act: () => this.go(() => this.title()) }]) : null; },
  /** 화면을 덮은 다음 장면을 바꾼다 */
  go(f) { if (this.next) return; sfx('start'); this.next = { f, t: .38 }; this.stage.fadeTo = 1; },

  step(dt) {
    input.tick(); this.t += dt; const s = this.stage;
    if (this.next) { s.fade += (1 - s.fade) * Math.min(1, dt * 14); if ((this.next.t -= dt) <= 0) { const f = this.next.f; this.next = null; this.paused = false; input.tap = null; f(); } return; }
    if (this.scene === 'title') { s.update(dt); s.cx = 0; s.cy = s.map.ph - view.h; s.setCam(); s.back.t += dt; this.menu.update(); return; }
    if (this.scene === 'clear') { s.update(dt); if (this.t > .8) this.menu.update(); else input.tap = null; return; }
    if (input.pressed.pause) this.pause(!this.paused); if (input.pressed.debug) s.debug = !s.debug;
    if (this.paused) { this.menu.update(); return; } input.tap = null;
    this.cardT += dt; s.update(dt);
    if (s.player.dead && s.dead <= 0) this.go(() => this.play(s.keep));
    if (s.done) { this.scene = 'clear'; this.t = 0; s.cutscene = true; this.best = !save.best || s.time < save.best; if (this.best) { save.best = s.time; save.store(); } this.menu = new Menu([{ label: '다시 사냥', act: () => this.go(() => this.play()) }, { label: '타이틀로', act: () => this.go(() => this.title()) }]); }
  },

  draw() {
    const { ctx, w, h } = view, s = this.stage; s.draw(ctx);
    if (this.scene === 'title') this.drawTitle(ctx, w, h);
    else if (this.scene === 'play') { drawHud(ctx, s); drawCard(ctx, s.def, this.cardT); if (s.player.dead) text(ctx, '불씨가 꺼졌다', w / 2, h * .36, { font: 'Galmuri11B', color: '#f2622a', align: 'center', scale: 2, alpha: Math.min(1, s.player.deadT * 1.5) }); }
    else this.drawClear(ctx, w, h);
    if (this.paused) { ctx.globalAlpha = .72; ctx.fillStyle = '#05090f'; ctx.fillRect(0, 0, w, h); ctx.globalAlpha = 1; const y = Math.round(h / 2 - 74); text(ctx, '멈춤', w / 2, y, { font: 'Galmuri11B', align: 'center', scale: 2 }); this.menu.draw(ctx, w / 2, y + 42, this.t, 'center'); }
    s.drawFade(ctx);
  },
  drawTitle(ctx, w, h) {
    const lw = atlas.props.logo[2], x = Math.round(w * .06) + 8, y = Math.round(h * .09), a = Math.min(1, this.t * 1.2); ctx.globalAlpha = a; drawProp(ctx, 'logo', x, y + Math.round((1 - a) * 10)); ctx.globalAlpha = 1;
    text(ctx, '廢神 · 타락한 올림포스', x + 10, y + 103, { color: '#f7d264', alpha: a }); ctx.globalAlpha = .6 * a; ctx.fillStyle = '#05090f'; ctx.fillRect(w - 152, Math.round(h * .56) - 26, 144, this.menu.items.length * 20 + 34); ctx.globalAlpha = 1; this.menu.draw(ctx, w - 128, Math.round(h * .56), this.t);
    if (save.best) text(ctx, '최고 기록 ' + clock(save.best), w - 128, Math.round(h * .56) - 20, { font: 'Galmuri9', color: '#8fa9a6' });
  },
  drawClear(ctx, w, h) {
    const s = this.stage, a = Math.min(1, this.t * 1.6); ctx.globalAlpha = a * .78; ctx.fillStyle = '#05090f'; ctx.fillRect(0, 0, w, h); ctx.globalAlpha = 1; if (this.t < .5) return; const y = Math.round(h / 2 - 92), cx = w / 2;
    text(ctx, '제1구역 돌파', cx, y, { font: 'Galmuri11B', color: '#fff3b8', align: 'center', scale: 2 }); text(ctx, '문 너머에 제우스가 있다. 보스전은 아직 만드는 중.', cx, y + 32, { color: '#8fa9a6', align: 'center' });
    [['시간', clock(s.time) + (this.best ? '  최고 기록' : '')], ['처치', s.kills], ['이코르', s.ichor], ['쓰러진 횟수', s.deaths]].forEach(([k, v], i) => { text(ctx, k, cx - 12, y + 62 + i * 16, { color: '#8fa9a6', align: 'right' }); text(ctx, v, cx + 8, y + 62 + i * 16, { font: 'Galmuri11B', color: '#f7d264' }); });
    this.menu.draw(ctx, cx, y + 140, this.t, 'center');
  },
};

const boot = document.getElementById('boot'), touch = document.getElementById('touch');
async function main() {
  save.load(); initView(document.getElementById('screen')); input.init(view.canvas); initTouch(touch); setSound(save.sound); input.onFirst = unlockAudio;
  await loadAssets(p => { boot.querySelector('b').style.width = p * 100 + '%'; }); boot.remove(); game.title();
  addEventListener('visibilitychange', () => { if (document.hidden && game.scene === 'play' && !game.paused) game.pause(true); });
  let last = performance.now(), acc = 0;
  const frame = now => {
    requestAnimationFrame(frame); acc += Math.min(.05, (now - last) / 1000); last = now; if (game.manual) return; input.pollPad();
    while (acc >= STEP) { acc -= STEP; game.step(STEP); }
    game.draw(); touch.hidden = !(input.device === 'touch' && game.scene === 'play' && !game.paused); view.canvas.style.cursor = game.scene === 'play' && !game.paused ? 'crosshair' : 'default';
  };
  requestAnimationFrame(frame);
}
main().catch(e => { boot.textContent = '불러오지 못했습니다: ' + e.message + ' (웹 서버로 열어야 합니다)'; });
window.game = game; game.input = input; game.view = view;       // 콘솔에서 살펴보기용
