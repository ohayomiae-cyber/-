// 키보드 · 마우스 · 게임패드 · 터치를 같은 '동작' 이름으로 묶는다.
import { toView } from './view.js';
import { keys } from './keys.js';

const PAD = { 0: 'jump', 1: 'dash', 2: 'attack', 3: 'use', 5: 'hook', 7: 'hook', 4: 'dash', 6: 'dash', 9: 'pause', 12: 'up', 13: 'down', 14: 'left', 15: 'right' };

class Input {
  held = {};                 // 동작 → 누르고 있는 입력원 수
  pressed = {}; released = {};
  queue = [];
  aim = { x: 0, y: 0 };      // 마우스 위치(게임 화면 좌표)
  aimMode = 'dir';           // 'mouse' 면 커서로, 'dir' 이면 방향키/스틱으로 조준
  device = 'keyboard';       // 힌트에 보여 줄 조작 장치: keyboard | pad | touch
  stick = { x: 0, y: 0 };
  sources = {};
  onFirst = null;            // 첫 조작 때 한 번 (소리 켜기 용)
  tap = null;                // 메뉴용 클릭 위치
  typed = null;              // 배열이면 글자 키를 동작 대신 글자로 받는다 (지움 '\b', 확인 '\n')
  menu = () => false;        // 메뉴가 떠 있는가. 그동안은 방향키와 확인 키가 배치와 상관없이 듣는다
  grab = null;               // 함수면 다음에 누르는 키나 마우스 단추를 동작 대신 그대로 받는다 (키 바꾸기)
  any = false; used = false; // 이번 스텝에 무엇이든 새로 눌렀는가, 한 번이라도 눌렀는가

  init(canvas) {
    const down = (src, act) => { if (!this.sources[src]) { this.sources[src] = act; this.queue.push([act, 1]); this.first(); } };
    const up = src => { const act = this.sources[src]; if (act) { delete this.sources[src]; this.queue.push([act, 0]); } };
    this.down = down; this.up = up;

    addEventListener('keydown', e => {
      if (this.grab) { e.preventDefault(); if (!e.repeat) { const f = this.grab; this.device = 'keyboard'; f(e.code); } return; }
      const act = keys.act(e.code, this.menu()); if (e.ctrlKey || e.metaKey || e.altKey) return; if (!e.repeat) this.touch();
      const c = this.typed && (/^Key[A-Z]$/.test(e.code) ? /^[a-z]$/i.test(e.key) ? e.key.toUpperCase() : e.code[3] : { Backspace: '\b', Enter: '\n' }[e.code]); if (c) { e.preventDefault(); this.device = 'keyboard'; if (!e.repeat || c === '\b') this.typed.push(c); return; } if (!act) return;
      e.preventDefault(); if (e.repeat) return;
      this.device = 'keyboard';
      if (act === 'hook' || act === 'attack') this.aimMode = 'dir';
      down('k' + e.code, act);
    });
    addEventListener('keyup', e => up('k' + e.code));
    addEventListener('blur', () => { for (const s in this.sources) up(s); });

    canvas.addEventListener('mousemove', e => { this.aim = toView(e.clientX, e.clientY); if (this.device !== 'touch') this.aimMode = 'mouse'; });
    canvas.addEventListener('mousedown', e => {
      e.preventDefault(); focus();
      this.aim = toView(e.clientX, e.clientY); this.aimMode = 'mouse'; this.device = 'keyboard';
      if (this.grab) { const f = this.grab; f('Mouse' + e.button); return; }
      this.tap = { ...this.aim }; this.touch(); const act = keys.act('Mouse' + e.button); if (act) down('m' + e.button, act);
    });
    addEventListener('mouseup', e => { if (e.button > 2) e.preventDefault(); up('m' + e.button); });
    addEventListener('contextmenu', e => e.preventDefault());
    canvas.addEventListener('touchstart', e => { e.preventDefault(); this.device = 'touch'; this.aimMode = 'dir'; const t = e.changedTouches[0]; this.tap = toView(t.clientX, t.clientY); this.first(); this.touch(); }, { passive: false });
  }

  touch() { this.hit = this.used = true; }
  first() { if (this.onFirst) { const f = this.onFirst; this.onFirst = null; f(); } }

  pollPad() {
    let p; try { p = [...(navigator.getGamepads?.() || [])].find(Boolean); } catch { this.pollPad = () => { }; } if (!p) return;      // 게임패드가 막힌 곳(끼워 넣은 창)에서도 멈추지 않게
    let any = false;
    const on_ = p.buttons.some(b => b.pressed); if (on_ && !this.padOn) this.touch(); this.padOn = on_;
    p.buttons.forEach((b, i) => { const act = PAD[i]; if (!act) return; if (b.pressed) { any = true; this.down('p' + i, act); } else this.up('p' + i); });
    const x = p.axes[0] ?? 0, y = p.axes[1] ?? 0, on = Math.hypot(x, y) > .3;
    if (on || any) { this.device = 'pad'; this.aimMode = 'dir'; }
    if (this.device === 'pad') this.setStick(on ? x : 0, on ? y : 0);
  }

  setStick(x, y) {
    this.stick.x = x; this.stick.y = y;
    for (const [act, v, at] of [['left', -x, .35], ['right', x, .35], ['up', -y, .5], ['down', y, .5]]) v > (this.sources['s' + act] ? at - .12 : at) ? this.down('s' + act, act) : this.up('s' + act);          // 경계에서 떨려도 새로 누른 것으로 치지 않는다
  }

  /** 물리 한 스텝마다 호출. 쌓인 입력을 이번 스텝의 pressed/released 로 바꾼다. */
  tick() {
    this.pressed = {}; this.released = {}; this.any = !!this.hit; this.hit = false;
    const later = [];
    for (const [act, on] of this.queue) {
      if (!on && this.pressed[act]) { later.push([act, on]); continue; }     // 한 스텝 안에 눌렀다 뗀 입력도 놓치지 않게
      if (on) { this.pressed[act] = true; this.held[act] = (this.held[act] || 0) + 1; }
      else { this.held[act] = Math.max(0, (this.held[act] || 0) - 1); if (!this.held[act]) this.released[act] = true; }
    }
    this.queue = later;
  }

  get x() { return (this.held.right ? 1 : 0) - (this.held.left ? 1 : 0); }
  get y() { return (this.held.down ? 1 : 0) - (this.held.up ? 1 : 0); }
  /** 방향 조준 벡터 (스틱이 있으면 스틱 각도 그대로) */
  get dir() { return Math.hypot(this.stick.x, this.stick.y) > .3 ? { ...this.stick } : { x: this.x, y: this.y }; }
}
export const input = new Input();
