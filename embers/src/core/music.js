// 보스전과 중간보스전에서만 나오는 음악의 재생기. 곡은 core/synth.js 가 만든다.
// 곡 하나를 만드는 데 1초쯤 걸리므로 보스방 앞에서 미리 일꾼(worker)에게 맡긴다. 일꾼을 쓸 수 없으면 화면을 그리는 틈틈이 조금씩 만든다.
import { audio, sound } from './audio.js';
import { RATE, render } from './synth.js';
import { TUNES } from '../data/tunes.js';

const ready = new Map(), wait = new Set(); let job = null, worker, cur = null;
const LOUD = .4;

const keep = (key, L, R) => { wait.delete(key); ready.set(key, [L, R]); while (ready.size > 3) { const old = [...ready.keys()].find(k => k !== cur?.key && k !== key); if (!old) break; ready.delete(old); } };
function crew() {
  if (worker !== undefined) return worker; try { worker = new Worker(new URL('./smith.js', import.meta.url), { type: 'module' }); worker.onmessage = e => keep(e.data.key, e.data.L, e.data.R); worker.onerror = e => { e.preventDefault?.(); worker?.terminate(); worker = null; }; } catch { worker = null; } return worker;
}
/** 곧 쓸 곡을 만들어 둔다. key: '보스.페이즈' */
export function prepare(...keys) {
  for (const key of keys) { if (ready.has(key) || wait.has(key)) continue; wait.add(key); const [n, k] = key.split('.'); crew()?.postMessage({ key, T: TUNES[n][k] }); }
}
function toil() {
  if (worker) return; if (!job) { const key = [...wait][0]; if (!key) return; const [n, k] = key.split('.'); job = { key, g: render(TUNES[n][k]) }; }
  const t = performance.now(); do { const r = job.g.next(); if (r.done) { keep(job.key, ...r.value); job = null; return; } } while (performance.now() - t < 5);
}
/** 화면을 그릴 때마다 부른다. want: 지금 나와야 할 곡(없으면 null), quiet: 잠시 줄일 크기 0~1 */
export function music(want, quiet = 1) {
  if (wait.size) toil(); const { ac, out } = sound(); if (!ac) return; const t = ac.currentTime, vol = audio.bgm;
  if (cur && cur.key !== want) { const c = cur; cur = null; c.g.gain.cancelScheduledValues(t); c.g.gain.setTargetAtTime(0, t, want ? .12 : .45); c.src.stop(t + (want ? .8 : 2.6)); c.src.onended = () => { c.src.disconnect(); c.g.disconnect(); }; }
  if (!want || vol <= 0 && !cur) return;
  if (!cur) {
    prepare(want); const q = ready.get(want); if (!q) return; const b = ac.createBuffer(2, q[0].length, RATE); b.copyToChannel(q[0], 0); b.copyToChannel(q[1], 1);
    const src = ac.createBufferSource(), g = ac.createGain(); src.buffer = b; src.loop = true; src.connect(g).connect(out); g.gain.value = 0; src.start(t + .03); cur = { key: want, src, g, at: -1 };
  }
  const v = vol * LOUD * quiet; if (cur.at !== v) { cur.g.gain.setTargetAtTime(v, t, cur.at < 0 ? .02 : .18); cur.at = v; }
}
/** 검사용: 지금 나오는 곡과 만들어 둔 곡 */
export const playing = () => ({ key: cur?.key || null, at: cur?.at ?? 0, ready: [...ready.keys()], waiting: [...wait], worker: !!worker });
