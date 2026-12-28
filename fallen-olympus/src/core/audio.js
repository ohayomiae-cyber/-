// 효과음은 파일 없이 전부 합성한다.
let ac = null, master = null, noiseBuf = null, rain = null;
export const audio = { on: true };

export function unlockAudio() {
  if (ac) { ac.resume?.(); return; }
  try {
    ac = new (window.AudioContext || window.webkitAudioContext)();
    master = ac.createGain(); master.gain.value = audio.on ? .5 : 0;
    const comp = ac.createDynamicsCompressor(); master.connect(comp).connect(ac.destination);
    noiseBuf = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    rain = ac.createBufferSource(); rain.buffer = noiseBuf; rain.loop = true;
    const f = ac.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 1900; f.Q.value = .4; const g = ac.createGain(); g.gain.value = .05; rain.connect(f).connect(g).connect(master); rain.start();
  } catch { ac = null; }
}
export function setSound(on) { audio.on = on; if (master) master.gain.setTargetAtTime(on ? .5 : 0, ac.currentTime, .02); }

function tone(type, f0, f1, dur, vol, delay = 0) {
  const t = ac.currentTime + delay, o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0008, t + dur); o.connect(g).connect(master); o.start(t); o.stop(t + dur + .02);
}
function noise(type, f0, f1, q, dur, vol, delay = 0) {
  const t = ac.currentTime + delay, s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noiseBuf; f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t + dur);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0008, t + dur); s.connect(f).connect(g).connect(master); s.start(t, Math.random()); s.stop(t + dur + .02);
}
const SFX = {
  jump: () => { tone('triangle', 210, 420, .12, .16); noise('highpass', 900, 2400, .5, .08, .05); },
  jump2: () => { tone('triangle', 320, 640, .14, .16); noise('bandpass', 1200, 3000, .7, .14, .1); },
  land: () => { noise('lowpass', 420, 90, .6, .1, .28); },
  dash: () => { noise('bandpass', 700, 3200, .8, .18, .32); tone('sawtooth', 130, 60, .14, .06); },
  slash: () => { noise('bandpass', 2600, 700, 1.2, .13, .34); tone('triangle', 900, 260, .08, .05); },
  heavy: () => { noise('bandpass', 1900, 300, .8, .24, .5); tone('sawtooth', 220, 50, .2, .12); },
  hit: () => { noise('lowpass', 2600, 260, .7, .12, .6); tone('square', 190, 60, .1, .16); },
  crack: () => { noise('highpass', 1600, 3800, 1, .2, .34); for (let i = 0; i < 4; i++) tone('triangle', 900 + Math.random() * 1500, 300, .09, .09, i * .035); noise('lowpass', 700, 80, .6, .3, .5); },
  chain: () => { for (let i = 0; i < 4; i++) tone('square', 1700 + i * 260, 900, .03, .05, i * .022); noise('highpass', 2500, 5200, 1, .1, .12); },
  clink: () => { tone('triangle', 2300, 1500, .13, .2); tone('sine', 3400, 3100, .18, .08); },
  deny: () => { tone('square', 700, 420, .08, .07); tone('triangle', 1400, 900, .07, .08); },
  hurt: () => { tone('sawtooth', 260, 70, .24, .22); noise('lowpass', 1500, 180, .7, .2, .4); },
  charge: () => { tone('sawtooth', 240, 980, .55, .05); },
  bolt: () => { tone('square', 1200, 240, .16, .1); noise('highpass', 3000, 1200, 1, .12, .12); },
  ichor: () => { tone('sine', 1150 + Math.random() * 300, 1900, .08, .07); },
  fire: () => { noise('lowpass', 300, 1500, .5, .5, .5); tone('triangle', 260, 520, .4, .12); tone('triangle', 390, 780, .5, .1, .1); },
  seal: () => { tone('sawtooth', 90, 180, .4, .16); tone('square', 440, 220, .3, .05); },
  open: () => { tone('triangle', 330, 660, .3, .14); tone('triangle', 495, 990, .4, .12, .12); },
  thunder: () => { noise('lowpass', 900, 40, .4, 1.9, .55, .25); noise('lowpass', 240, 50, .5, 2.4, .5, .5); },
  ui: () => { tone('triangle', 620, 760, .05, .12); },
  start: () => { noise('lowpass', 1600, 60, .5, 1, .7); tone('sawtooth', 110, 55, .8, .16); tone('triangle', 660, 220, .5, .1); },
};
export function sfx(name) { if (ac && audio.on && ac.state === 'running') SFX[name]?.(); }
