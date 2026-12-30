// 음악을 만드는 일꾼. 게임 화면이 멈칫하지 않게 따로 떨어진 곳에서 곡을 계산해 돌려준다.
import { render } from './synth.js';
onmessage = ({ data: { key, T } }) => { const g = render(T); let r; do r = g.next(); while (!r.done); const [L, R] = r.value; postMessage({ key, L, R }, [L.buffer, R.buffer]); };
