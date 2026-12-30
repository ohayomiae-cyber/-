// 키 배치. 동작마다 키를 두 개까지 두고, 설정에서 바꾼 것을 저장한다. 화면 안내에 적는 키 이름도 여기서 만든다.
export const ACTIONS = [['left', '왼쪽'], ['right', '오른쪽'], ['up', '위'], ['down', '아래'], ['jump', '점프'], ['attack', '공격'], ['hook', '케우스'], ['dash', '돌진'], ['use', '조사'], ['pause', '멈춤']];
export const PADS = { left: '스틱 ←', right: '스틱 →', up: '스틱 ↑', down: '스틱 ↓', jump: 'A', attack: 'X', hook: 'RB', dash: 'B', use: 'Y', pause: 'Start' };
const BASIC = { left: ['KeyA', 'ArrowLeft'], right: ['KeyD', 'ArrowRight'], up: ['KeyW', 'ArrowUp'], down: ['KeyS', 'ArrowDown'], jump: ['Space', 'KeyC'], attack: ['Mouse0', 'KeyX'], hook: ['Mouse2', 'KeyV'], dash: ['ShiftLeft', 'KeyZ'], use: ['KeyE', 'KeyF'], pause: ['Tab', 'KeyP'] };
const SPARE = { KeyJ: 'attack', KeyK: 'hook', KeyL: 'dash', ShiftRight: 'dash' };                    // 다른 데 쓰지 않는 동안에만 듣는 키
const FIXED = { Escape: 'pause', Enter: 'confirm', Backquote: 'debug' };                             // 바꿀 수 없는 키. 무엇을 바꾸어도 메뉴에서 빠져나올 수 있다
const MENU = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down', Space: 'confirm', Tab: 'pause', Backspace: 'erase', Delete: 'erase' };          // 메뉴에서는 배치와 상관없이 듣는 키
const NAMES = { Space: 'Space', Tab: 'Tab', ShiftLeft: 'Shift', ShiftRight: '오른쪽 Shift', CapsLock: 'Caps', ArrowLeft: '←', ArrowRight: '→', ArrowUp: '↑', ArrowDown: '↓', Mouse0: '좌클릭', Mouse1: '휠클릭', Mouse2: '우클릭', Mouse3: '마우스 4', Mouse4: '마우스 5', Comma: ',', Period: '.', Slash: '/', Semicolon: ';', Quote: "'", BracketLeft: '[', BracketRight: ']', Backslash: '\\', Minus: '-', Equal: '=', Insert: 'Ins', Home: 'Home', End: 'End', PageUp: 'PgUp', PageDown: 'PgDn', NumpadAdd: '숫자판 +', NumpadSubtract: '숫자판 -', NumpadMultiply: '숫자판 *', NumpadDivide: '숫자판 /', NumpadDecimal: '숫자판 .' };

export const label = c => !c ? '없음' : NAMES[c] || (/^Key([A-Z])$/.exec(c) || /^Digit(\d)$/.exec(c))?.[1] || (/^Numpad(\d)$/.test(c) ? '숫자판 ' + c[6] : '');
/** 배치에 쓸 수 있는 키인가. 이름을 붙일 수 있는 것만 받는다(Ctrl, Alt, F1 따위는 브라우저의 몫이다) */
export const usable = c => !!label(c) && !FIXED[c];

class Keys {
  map = {}; codes = {};
  constructor() { this.load(); }
  load(o) { for (const [a] of ACTIONS) { const q = o?.[a]; this.codes[a] = Array.isArray(q) && q.length === 2 && q.some(Boolean) && q.every(c => !c || usable(c)) ? [...q] : [...BASIC[a]]; } const all = Object.values(this.codes).flat().filter(Boolean); if (new Set(all).size < all.length) for (const [a] of ACTIONS) this.codes[a] = [...BASIC[a]]; this.index(); }
  index() { this.map = {}; for (const [a, q] of Object.entries(this.codes)) for (const c of q) if (c) this.map[c] = a; }
  /** 저장할 값. 처음 그대로면 남기지 않는다 */
  get data() { return JSON.stringify(this.codes) === JSON.stringify(BASIC) ? null : this.codes; }
  /** 이 키가 하는 일 */
  act(code, menu = false) { return FIXED[code] || menu && MENU[code] || this.map[code] || SPARE[code]; }
  /** 새 키를 넣는다. 이미 다른 동작이 쓰던 키면 서로 바꾼다. 바뀐 동작을 돌려준다 */
  set(a, i, code) {
    const old = this.codes[a][i], from = this.map[code]; if (!usable(code) || old === code) return null; if (from) { const j = this.codes[from].indexOf(code); this.codes[from][j] = old; if (!this.codes[from].some(Boolean)) { this.codes[from][j] = code; return false; } }
    this.codes[a][i] = code; this.index(); return from && from !== a ? from : null;
  }
  /** 하나를 비운다. 남은 하나는 비울 수 없다 */
  clear(a, i) { if (!this.codes[a][i] || !this.codes[a][1 - i]) return false; this.codes[a][i] = null; this.index(); return true; }
  /** 화면에 적는 이름. kind: 'mouse' 마우스 단추 먼저, 'key' 자판 먼저, 'all' 둘 다 */
  name(a, kind = 'all') { const q = this.codes[a].filter(Boolean); return kind === 'all' ? q.map(label).join(' / ') : label(q.find(c => c.startsWith('Mouse') === (kind === 'mouse')) || q[0]); }
  /** 안내글의 {hook} 은 두 키 모두, {hook1} 은 첫 키로 바꾼다 */
  fill(s) { return s.replace(/\{([a-z]+)(1?)\}/g, (m, a, one) => this.codes[a] ? one ? label(this.codes[a].find(Boolean)) : this.name(a) : m); }
}
export const keys = new Keys();
