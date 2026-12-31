// 효과음은 파일 없이 전부 합성한다.
let ac = null, master = null, noiseBuf = null, air = null, hum = null, place = 'rain';
export const audio = { sfx: .8, amb: .7, bgm: .7 };        // 0..1. 설정 메뉴가 바꾼다
/** 음악(core/music.js)이 쓰는 소리 장치. 아직 켜지지 않았으면 ac 가 없다 */
export const sound = () => ({ ac, out: ac?.destination });
let bed = null, V = 1, P = 1, wind = null, drone = null, veil = null;          // V, P: 지금 내는 소리의 크기와 높이 배율

export function unlockAudio() {
  if (ac) { ac.resume?.(); return; }
  try {
    ac = new (window.AudioContext || window.webkitAudioContext)();
    master = ac.createGain(); master.gain.value = audio.sfx * .62; bed = ac.createGain(); bed.gain.value = audio.amb * .72; bed.connect(ac.destination);
    const comp = ac.createDynamicsCompressor(); master.connect(comp).connect(ac.destination);
    noiseBuf = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const rain = ac.createBufferSource(); rain.buffer = noiseBuf; rain.loop = true;
    air = ac.createBiquadFilter(); air.type = 'bandpass'; air.Q.value = .4; const g = wind = ac.createGain(); g.gain.value = .05; rain.connect(air).connect(g).connect(bed); rain.start();
    const o = ac.createOscillator(); o.type = 'sawtooth'; o.frequency.value = 60; const lf = ac.createBiquadFilter(); lf.type = 'lowpass'; lf.frequency.value = 170; hum = ac.createGain(); hum.gain.value = 0; o.connect(lf).connect(hum).connect(bed); o.start();
    drone = ac.createGain(); drone.gain.value = 0; veil = ac.createBiquadFilter(); veil.type = 'lowpass'; veil.frequency.value = 900; const q = ac.createGain(), lfo = ac.createOscillator(), dp = ac.createGain(); q.gain.value = .6; lfo.frequency.value = 5.4; dp.gain.value = .4; lfo.connect(dp).connect(q.gain); lfo.start();          // 추격하는 동안 떨리는 현
    for (const [f, k] of [[146.8, 'sawtooth'], [147.7, 'sawtooth'], [220.3, 'triangle']]) { const v = ac.createOscillator(); v.type = k; v.frequency.value = f; v.connect(veil); v.start(); } veil.connect(q).connect(drone).connect(bed); ambience(place);
  } catch { ac = null; }
}
/** 배경 소리: rain(빗소리) | metro(변압기 울림과 터널 바람) | room(난로가 있는 대기실) | ward(병원 환기구) | dawn(새벽 거리의 바람) | chase(쫓기는 동안: 바람과 떨리는 현) | dock(벽 너머로 들리는 추격) | farm(지하 밀밭의 바람) | mill(선별동의 기계 울림) | rail(달리는 열차) | vault(종자 보관고) | canal(지하 물길) | night(밤나루) | quay(비 오는 밤의 부두) | yard(차량 보관소의 안마당) | none(아무 소리도 없음) */
const PLACE = { rain: [1900, .05, 0], metro: [260, .05, .05], room: [420, .05, .018], ward: [620, .022, .014], dawn: [900, .026, 0], chase: [1300, .036, 0, .05, 1000], dock: [330, .034, .02, .042, 240], farm: [760, .03, .012], mill: [300, .04, .045], rail: [460, .085, .034], vault: [520, .02, .006], canal: [340, .045, .008], night: [300, .05, 0, .03, 260], quay: [420, .05, .022], yard: [300, .048, .034, .03, 250], none: [260, 0, 0] };
export function ambience(p) { place = p; if (!ac) return; const t = ac.currentTime, [f, w, h, d = 0, v = 900] = PLACE[p] || PLACE.metro; air.frequency.setTargetAtTime(f, t, .4); wind.gain.setTargetAtTime(w, t, p === 'none' ? .12 : .8); hum.gain.setTargetAtTime(h, t, p === 'none' ? .12 : .6); drone.gain.setTargetAtTime(d, t, p === 'none' ? .08 : .7); veil.frequency.setTargetAtTime(v, t, .3); }
export function setVolume(sfx, amb, bgm = audio.bgm) { audio.sfx = sfx; audio.amb = amb; audio.bgm = bgm; if (master) { master.gain.setTargetAtTime(sfx * .62, ac.currentTime, .02); bed.gain.setTargetAtTime(amb * .72, ac.currentTime, .05); } }

/** 다른 창을 보는 동안은 소리를 모두 멈춘다 */
export const sleep = on => { on ? ac?.suspend() : ac?.resume(); };
export const quiet = () => !ac;
function tone(type, f0, f1, dur, vol, delay = 0) {
  f0 *= P; f1 *= P; vol = Math.max(.001, vol * V);
  const t = ac.currentTime + delay, o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0008, t + dur); o.connect(g).connect(master); o.start(t); o.stop(t + dur + .02);
}
function noise(type, f0, f1, q, dur, vol, delay = 0) {
  vol = Math.max(.001, vol * V);
  const t = ac.currentTime + delay, s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noiseBuf; f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t + dur);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0008, t + dur); s.connect(f).connect(g).connect(master); s.start(t, Math.random()); s.stop(t + dur + .02);
}
const SFX = {
  jump: () => { tone('triangle', 210, 420, .12, .16); noise('highpass', 900, 2400, .5, .08, .05); },
  jump2: () => { tone('triangle', 320, 640, .14, .16); noise('bandpass', 1200, 3000, .7, .14, .1); },
  land: () => { noise('lowpass', 420, 90, .6, .1, .28); },
  dash: () => { noise('bandpass', 700, 3200, .8, .18, .32); tone('sawtooth', 130, 60, .14, .06); },
  swing: () => { noise('bandpass', 420, 1700, 1.1, .17, .4); noise('bandpass', 1700, 380, .9, .2, .26, .11); tone('sine', 150, 80, .16, .12, .05); },          // 큰 팔이나 활대를 휘두르는 낮은 바람 소리
  slash: () => { noise('bandpass', 2600, 700, 1.2, .13, .34); tone('triangle', 900, 260, .08, .05); },
  heavy: () => { noise('bandpass', 1900, 300, .8, .24, .5); tone('sawtooth', 220, 50, .2, .12); },
  hit: () => { noise('lowpass', 2600, 260, .7, .12, .6); tone('square', 190, 60, .1, .16); },
  crack: () => { noise('highpass', 1600, 3800, 1, .2, .34); for (let i = 0; i < 4; i++) tone('triangle', 900 + Math.random() * 1500, 300, .09, .09, i * .035); noise('lowpass', 700, 80, .6, .3, .5); },
  snake: () => { for (let i = 0; i < 4; i++) tone('square', 1700 + i * 260, 900, .03, .05, i * .022); noise('highpass', 2500, 5200, 1, .1, .12); },
  clink: () => { tone('triangle', 2300, 1500, .13, .2); tone('sine', 3400, 3100, .18, .08); },
  deny: () => { tone('square', 700, 420, .08, .07); tone('triangle', 1400, 900, .07, .08); },
  hurt: () => { tone('sawtooth', 260, 70, .24, .22); noise('lowpass', 1500, 180, .7, .2, .4); },
  charge: () => { tone('sawtooth', 240, 980, .55, .05); },
  bolt: () => { tone('square', 1200, 240, .16, .1); noise('highpass', 3000, 1200, 1, .12, .12); },
  charge1: () => { tone('sine', 1150 + Math.random() * 300, 1900, .08, .06); },
  lamp: () => { noise('highpass', 3000, 6000, 1, .05, .3); tone('square', 120, 120, .1, .06); tone('triangle', 390, 780, .4, .1, .1); },
  chime: () => { [784, 988, 1175].forEach((f, i) => { tone('sine', f, f, .5, .16, i * .16); tone('triangle', f * 2, f * 2, .3, .04, i * .16); }); },
  bell: () => { [659, 523, 587, 392].forEach((f, i) => { tone('sine', f, f, .9, .17, i * .42); tone('sine', f * 2, f * 2, .5, .04, i * .42); }); },
  train: () => { noise('lowpass', 120, 420, .5, 1.6, .5); tone('sawtooth', 50, 130, 1.6, .08); },
  rail: () => { for (let i = 0; i < 7; i++) tone('triangle', 2400 + i * 90, 2100, .16, .035 + i * .006, i * .24); noise('lowpass', 90, 260, .6, 1.8, .55); },
  horn: () => { tone('sawtooth', 277, 270, .8, .13); tone('sawtooth', 349, 340, .8, .11); tone('square', 415, 404, .7, .05); },
  pass: () => { noise('lowpass', 900, 160, .5, 1.5, .8); for (let i = 0; i < 8; i++) noise('lowpass', 320, 70, .8, .09, .6, i * .15 + (i % 2) * .04); },
  static: () => { noise('highpass', 1800, 3200, .5, .32, .2); noise('bandpass', 900, 600, 3, .2, .12, .08); },
  ring: () => { for (let i = 0; i < 10; i++) tone('square', i % 2 ? 1180 : 940, i % 2 ? 1180 : 940, .05, .05, i * .05); },
  lift: () => { tone('sawtooth', 58, 64, 1.4, .07); noise('lowpass', 240, 180, .6, 1.4, .3); },
  alarm: () => { [0, .5].forEach(d => { tone('square', 880, 660, .4, .05, d); }); },
  radio: () => { noise('highpass', 2200, 3000, .8, .07, .1); tone('square', 1500, 1500, .03, .025, .05); },
  call: () => { [0, .22].forEach(d => { tone('square', 880, 880, .13, .045, d); tone('triangle', 1760, 1760, .1, .03, d); }); },
  tumble: () => { for (let i = 0; i < 6; i++) { noise('lowpass', 500, 90, .7, .12, .5 - i * .03, i * .17); tone('triangle', 170, 70, .1, .16, i * .17); } },
  sip: () => { noise('bandpass', 1400, 2600, 2, .22, .07); },
  doors: () => { noise('bandpass', 500, 1400, .8, .5, .3); noise('lowpass', 300, 80, .6, .12, .5, .48); },
  shutter: () => { for (let i = 0; i < 9; i++) noise('bandpass', 900 + (i % 2) * 500, 500, 2, .05, .24, i * .04); noise('lowpass', 260, 60, .6, .25, .7, .36); },
  punch: () => { tone('square', 2600, 900, .03, .12); noise('highpass', 3500, 1800, 1, .05, .35, .03); tone('triangle', 1500, 700, .06, .12, .05); },
  green: () => { tone('square', 1320, 1320, .09, .08); tone('square', 1760, 1760, .14, .08, .1); },
  arrive: () => { tone('sine', 98, 196, .85, .2); tone('triangle', 988, 988, .09, .07); tone('triangle', 784, 784, .16, .07, .13); noise('bandpass', 300, 1500, 1.4, .8, .1); },
  appear: () => { noise('highpass', 1200, 4200, .8, .14, .26); tone('triangle', 392, 98, .22, .18); },
  signal: () => { tone('sine', 1568, 1560, .5, .15); tone('triangle', 3136, 3100, .22, .05); tone('sine', 1568, 1560, .4, .1, .2); },
  toss: () => { noise('bandpass', 500, 1700, .9, .22, .3); tone('triangle', 300, 620, .16, .08); },
  blaze: () => { noise('lowpass', 1500, 110, .6, .42, .6); noise('bandpass', 700, 260, .8, .8, .16, .1); tone('sine', 130, 46, .26, .24); },
  parry: () => { tone('triangle', 2500, 1700, .2, .22); tone('sine', 3700, 3400, .28, .09); noise('bandpass', 2600, 900, 1, .12, .3); },
  red: () => { tone('square', 330, 330, .12, .06); },
  crowd: () => { for (let i = 0; i < 12; i++) noise('lowpass', 420, 120, .8, .06, .34, i * .055); },
  chair: () => { for (let i = 0; i < 7; i++) noise('bandpass', 700 + i * 60, 420, 6, .13, .5, i * .11); tone('sawtooth', 150, 95, .8, .05); },
  step: () => { noise('lowpass', 500, 140, .8, .05, .16); },
  tap: () => { noise('lowpass', 700, 160, .7, .07, .3); },
  lever: () => { noise('lowpass', 1200, 120, .7, .16, .7); tone('square', 160, 60, .16, .16); tone('triangle', 900, 500, .1, .1, .05); },
  strap: () => { tone('sawtooth', 180, 620, .24, .05); },
  lash: () => { noise('bandpass', 2200, 260, .8, .16, .55); tone('square', 120, 50, .12, .14); },
  spark: () => { for (let i = 0; i < 5; i++) noise('highpass', 2500 + Math.random() * 3000, 5000, 1, .03, .3, i * .05); },
  tick: () => { tone('triangle', 1900, 1500, .04, .12); },
  wrong: () => { tone('sine', 220, 208, .9, .2); tone('sine', 311, 294, .9, .12); },
  seal: () => { tone('sawtooth', 70, 140, .7, .18); tone('sawtooth', 105, 210, .7, .1); noise('lowpass', 200, 900, .5, .7, .3); },
  open: () => { tone('triangle', 330, 660, .3, .14); tone('triangle', 495, 990, .4, .12, .12); },
  thunder: () => { noise('lowpass', 900, 40, .4, 1.9, .55, .25); noise('lowpass', 240, 50, .5, 2.4, .5, .5); },
  // 2스테이지
  beep: () => { tone('sine', 988, 986, .11, .13); tone('triangle', 1976, 1970, .05, .02); },
  flat: () => { tone('sine', 988, 988, 3.4, .11); tone('sine', 990, 990, 3.4, .06); },
  wheels: () => { for (let i = 0; i < 4; i++) { noise('bandpass', 1800, 900, 3, .06, .4, i * .035); tone('triangle', 520 - i * 40, 300, .06, .12, i * .035); } tone('triangle', 180, 90, .12, .24, .17); },
  squeak: () => { tone('sine', 1720, 1980, .16, .05); tone('sine', 1500, 1700, .1, .03, .2); },
  roll: () => { noise('lowpass', 420, 260, .8, .16, .14); tone('triangle', 240, 200, .05, .03); },
  bed: () => { noise('lowpass', 320, 900, .7, .7, .55); for (let i = 0; i < 9; i++) noise('bandpass', 900, 500, 3, .04, .26, i * .06); },
  crash: () => { noise('lowpass', 1800, 90, .6, .4, .8); for (let i = 0; i < 6; i++) tone('triangle', 500 + Math.random() * 1700, 260, .18, .1, i * .03); tone('square', 110, 45, .22, .2); },
  servo: () => { tone('sawtooth', 210, 420, .22, .06); tone('square', 640, 900, .16, .025); },
  drop: () => { noise('bandpass', 600, 2600, .9, .14, .35); },
  clamp: () => { tone('square', 1500, 500, .05, .14); noise('highpass', 2600, 1200, 1, .09, .4); tone('triangle', 160, 60, .16, .3, .02); },
  needle: () => { tone('triangle', 2100, 2900, .07, .14); noise('bandpass', 2400, 3200, 3, .08, .16); },
  drip: () => { tone('sine', 620, 940, .07, .1); },
  hiss2: () => { noise('highpass', 3600, 5600, .8, .36, .16); },
  snap: () => { tone('sawtooth', 900, 120, .18, .2); noise('highpass', 2000, 4600, 1, .14, .42); tone('triangle', 1900, 500, .12, .16); },
  seam: () => { tone('sine', 659, 661, .22, .14); tone('triangle', 1318, 1320, .12, .05); },
  rattle: () => { for (let i = 0; i < 9; i++) noise('highpass', 3800, 4600, 2, .025, .24, i * .034); tone('sine', 880, 990, .3, .1); },
  bite: () => { noise('bandpass', 900, 3000, .8, .14, .5); tone('sawtooth', 160, 420, .1, .1); },
  fall: () => { tone('sine', 150, 36, 1.1, .34); noise('lowpass', 900, 80, .6, .8, .36); tone('triangle', 330, 98, 1.4, .06, .1); for (let i = 0; i < 9; i++) noise('highpass', 3000, 5200, 1, .035, .09 - i * .006, .3 + i * .15 + Math.random() * .08); },          // 쓰러진다: 낮게 꺼지는 소리와 튀는 불티
  thump: () => { tone('sine', 84, 42, .26, .5); noise('lowpass', 260, 60, .7, .16, .6); tone('triangle', 168, 70, .1, .16); },
  sweep: () => { noise('lowpass', 300, 1400, .7, .55, .6); tone('sawtooth', 70, 160, .5, .1); },
  valve: () => { for (let i = 0; i < 5; i++) { noise('bandpass', 700, 420, 5, .09, .4, i * .16); tone('sawtooth', 300 + i * 20, 240, .08, .05, i * .16); } },
  weld: () => { for (let i = 0; i < 7; i++) noise('highpass', 2600 + Math.random() * 2200, 4200, .8, .06, .34, i * .045); tone('sawtooth', 120, 116, .32, .05); },
  steam: () => { noise('highpass', 2600, 2200, .5, .6, .16); },
  gauge: () => { tone('triangle', 420, 860, .6, .08); noise('lowpass', 200, 900, .6, .9, .3); },
  breathIn: () => { noise('bandpass', 520, 1250, 1.3, .8, .3); },
  breathOut: () => { noise('bandpass', 980, 360, 1.1, 1.1, .22); },
  gasp: () => { noise('bandpass', 700, 2000, 1.4, .3, .4); },
  phone: () => { for (let i = 0; i < 14; i++) tone('square', i % 2 ? 1320 : 1060, i % 2 ? 1320 : 1060, .05, .06, i * .052); },
  pick: () => { noise('lowpass', 900, 260, .8, .07, .4); tone('triangle', 700, 520, .05, .08, .05); },
  knock: () => { noise('lowpass', 1300, 240, .9, .05, .55); tone('triangle', 640, 360, .06, .2); },
  // 3스테이지
  pluck: () => { tone('triangle', 587, 585, 1.1, .24); tone('sine', 1174, 1172, .7, .1); tone('sawtooth', 588, 586, .12, .07); noise('highpass', 3200, 5200, 1, .03, .3); },
  harp: () => { [294, 440, 587, 740, 880, 1174].forEach((f, i) => { tone('triangle', f, f * .998, 1.5, .17, i * .022); tone('sine', f * 2, f * 1.996, .8, .05, i * .022); }); noise('highpass', 3000, 5600, 1, .05, .34); tone('sawtooth', 147, 146, .4, .08); },
  solar: () => { noise('lowpass', 90, 700, .5, 2.6, .55); tone('sawtooth', 55, 110, 2.6, .12); tone('sine', 110, 220, 2.6, .16); for (let i = 0; i < 4; i++) tone('triangle', 880 + i * 220, 860 + i * 220, 1.2, .03, i * .6); },
  swell: () => { noise('highpass', 500, 5600, .5, 1.25, .3); tone('sawtooth', 62, 430, 1.28, .13); tone('sine', 220, 1400, 1.28, .1); for (let i = 0; i < 7; i++) tone('square', 700 + i * 90, 700 + i * 90, .04, .05, .2 + i * .16 - i * i * .004); },
  nova: () => { noise('lowpass', 3000, 46, .4, 1.7, .95); noise('bandpass', 1500, 180, .5, .8, .5); tone('sine', 130, 26, 1, .6); tone('sawtooth', 240, 38, .55, .2); tone('triangle', 1760, 220, .5, .1); },
  cymbals: () => { noise('highpass', 5200, 3000, .5, 1.3, .5); noise('bandpass', 2600, 1700, .8, .5, .4); for (const f of [523, 811, 1187, 1733, 2411]) tone('square', f, f * .992, .7, .035); tone('triangle', 196, 90, .16, .3); },
  hush: () => { noise('highpass', 2600, 6200, .7, .5, .12); },
  wind: () => { for (let i = 0; i < 8; i++) tone('square', 1500 + i * 60, 1100, .02, .06, i * .06); tone('triangle', 240, 420, .5, .08); },
  caw: () => { for (const d of [0, .2]) { tone('sawtooth', 640, 430, .15, .13, d); tone('square', 330, 220, .14, .05, d); noise('bandpass', 1500, 900, 2, .15, .22, d); } },
  croak: () => { for (const [d, f] of [[0, 300], [.34, 262]]) { tone('sawtooth', f, f * .62, .3, .22, d); tone('square', f * .5, f * .3, .3, .12, d); noise('bandpass', 1300, 520, 1.1, .28, .3, d); } },
  flap: () => { noise('lowpass', 760, 190, .7, .13, .3); },
  swoop: () => { noise('bandpass', 700, 2400, .9, .34, .34); },
  bow: () => { for (let i = 0; i < 5; i++) noise('bandpass', 420 + i * 60, 520 + i * 60, 5, .06, .3, i * .07); tone('sawtooth', 92, 176, .42, .045); },
  lock: () => { tone('sine', 1760, 1758, .16, .13); tone('sine', 2637, 2630, .1, .05); },
  loose: () => { noise('bandpass', 1900, 480, .8, .2, .5); tone('triangle', 420, 110, .16, .2); tone('triangle', 587, 583, .3, .05); },
  thunk: () => { noise('lowpass', 1100, 110, .7, .1, .7); tone('triangle', 200, 80, .13, .3); tone('sine', 236, 228, .4, .07, .03); },
  slack: () => { tone('triangle', 392, 180, .8, .16); tone('sine', 784, 350, .5, .05); },
  wings: () => { for (const d of [0, .2]) noise('lowpass', 620, 130, .6, .26, .6, d); },
  cloth: () => { noise('bandpass', 900, 500, .8, .22, .16); noise('bandpass', 1400, 700, .9, .18, .1, .12); },
  roof: () => { noise('lowpass', 420, 80, .7, .16, .5); tone('triangle', 120, 60, .12, .2); },
  clang: () => { tone('triangle', 420, 380, .7, .2); tone('square', 1130, 1110, .25, .05); noise('bandpass', 1500, 700, 2, .2, .4); },
  chirp: () => { for (const [d, f] of [[0, 2300], [.11, 2700], [.2, 2450]]) tone('sine', f, f * 1.12, .07, .035, d); },
  heavydoor: () => { noise('lowpass', 260, 60, .6, .9, .6); tone('sawtooth', 62, 44, .8, .09); tone('triangle', 180, 90, .2, .2, .75); },
  // 4스테이지
  paper: () => { noise('highpass', 1800, 4200, .8, .15, .13); noise('bandpass', 700, 1500, .9, .1, .08, .07); },
  rustle: () => { for (let i = 0; i < 6; i++) noise('highpass', 2600 + Math.random() * 1600, 3600, .7, .12, .1 + (i % 2) * .05, i * .07); },
  scrape: () => { noise('bandpass', 1300, 480, 1.6, .16, .5); noise('lowpass', 420, 120, .7, .12, .4, .03); },
  snarl: () => { tone('sawtooth', 92, 70, .42, .16); tone('sawtooth', 138, 98, .36, .08); noise('bandpass', 620, 320, 2, .4, .24); },
  pounce: () => { noise('bandpass', 500, 2200, .8, .26, .42); tone('sawtooth', 150, 58, .22, .12); },
  scythe: () => { noise('bandpass', 1200, 3800, 1.6, .16, .42); tone('triangle', 2900, 2300, .22, .1, .03); noise('bandpass', 2600, 600, 1.1, .16, .24, .09); },
  flutter: () => { for (let i = 0; i < 9; i++) noise('bandpass', 700 + (i % 2) * 260, 380, 1.4, .045, .3, i * .055); },
  straw: () => { noise('highpass', 1500, 3200, .8, .16, .36); for (let i = 0; i < 6; i++) noise('bandpass', 1500 + Math.random() * 1500, 900, 3, .035, .36, i * .026); noise('lowpass', 520, 110, .7, .14, .4); },
  thud: () => { noise('lowpass', 380, 60, .7, .2, .8); tone('sine', 96, 44, .22, .4); },
  creak: () => { for (let i = 0; i < 7; i++) tone('sawtooth', 210 + i * 18 + Math.random() * 30, 170 + i * 16, .1, .05, i * .075); noise('bandpass', 700, 460, 6, .5, .2); },
  sieve: () => { noise('lowpass', 460, 70, .6, .26, .9); tone('triangle', 130, 56, .2, .3); for (let i = 0; i < 6; i++) noise('highpass', 2400, 3600, 1, .03, .22, .05 + i * .03); },
  latch: () => { tone('square', 1100, 520, .05, .12); noise('bandpass', 1700, 700, 1.5, .1, .4); tone('triangle', 260, 140, .12, .18, .04); },
  gust: () => { noise('bandpass', 260, 900, .6, 1.1, .5); noise('lowpass', 200, 420, .6, 1.2, .5); },
  brass: () => { tone('triangle', 330, 322, 1.1, .28); tone('sine', 661, 655, .9, .13); tone('square', 1320, 1300, .16, .05); noise('bandpass', 2200, 900, 1.6, .12, .4); },
  toll: () => { for (const d of [0, .42, .84]) { tone('triangle', 1245, 1238, .4, .2, d); tone('sine', 2490, 2470, .26, .08, d); tone('square', 1660, 1650, .05, .05, d); } },
  liftbell: () => { tone('sine', 1319, 1316, .8, .2); tone('triangle', 2637, 2630, .3, .05); tone('sine', 1047, 1044, .9, .18, .26); },
  brake: () => { noise('highpass', 2400, 3800, 1.4, 1.5, .4); for (let i = 0; i < 3; i++) tone('sawtooth', 2100 - i * 260, 1500 - i * 240, 1.4, .035); noise('lowpass', 300, 70, .6, 1.4, .5); },
  clack: () => { for (const d of [0, .1]) { noise('lowpass', 620, 130, .8, .06, .34, d); tone('triangle', 190, 90, .06, .12, d); } },
  grain: () => { for (let i = 0; i < 16; i++) noise('highpass', 2800 + Math.random() * 2600, 4400, 2.4, .018, .1 + Math.random() * .1, i * .036 + Math.random() * .02); },
  seed: () => { noise('bandpass', 2600 + Math.random() * 1500, 2000, 4, .022, .34); tone('triangle', 900 + Math.random() * 500, 620, .03, .05); },
  glass: () => { noise('highpass', 2200, 5200, .8, .5, .6); for (let i = 0; i < 14; i++) tone('triangle', 2000 + Math.random() * 3600, 1500, .16, .06, i * .035 + Math.random() * .03); noise('lowpass', 900, 60, .5, .6, .8); },
  giant: () => { tone('sawtooth', 74, 38, 1.1, .3); tone('sawtooth', 111, 58, 1, .16); noise('lowpass', 700, 90, .5, 1.1, .6); for (let i = 0; i < 9; i++) noise('bandpass', 1400, 800, 2, .05, .2, i * .08); },
  rupture: () => { noise('lowpass', 200, 1500, .6, .5, 1); noise('highpass', 2600, 5200, .8, .9, .28, .04); tone('sawtooth', 46, 150, .55, .34); tone('sine', 60, 30, .8, .5); for (let i = 0; i < 14; i++) noise('bandpass', 700 + i * 60, 420, 4, .04, .3, .08 + i * .045); },          // 거대한 뱀이 바닥을 꿰뚫고 비늘을 끌며 솟구친다
  quake: () => { noise('lowpass', 520, 40, .5, .6, 1); tone('sine', 78, 28, .5, .6); tone('triangle', 150, 50, .2, .3); },
  // 5스테이지
  splash: () => { noise('lowpass', 1500, 260, .6, .26, .6); noise('bandpass', 2600, 900, .9, .34, .26, .04); for (let i = 0; i < 6; i++) tone('sine', 520 + Math.random() * 700, 900 + Math.random() * 500, .06, .035, .1 + i * .05); },
  plunge: () => { noise('lowpass', 2100, 90, .5, .8, 1); noise('bandpass', 1500, 380, .7, .9, .4, .06); tone('sine', 96, 34, .5, .42); for (let i = 0; i < 9; i++) tone('sine', 420 + Math.random() * 600, 760 + Math.random() * 500, .07, .035, .22 + i * .06); },
  board: () => { noise('lowpass', 460, 150, .8, .12, .36); tone('triangle', 142, 92, .1, .14); },
  chain: () => { for (let i = 0; i < 6; i++) { tone('square', 1500 + Math.random() * 900, 1200, .04, .03, i * .045); noise('bandpass', 2600, 1700, 3, .05, .14, i * .045); } },
  motor: () => { tone('sawtooth', 64, 52, .13, .2); noise('lowpass', 300, 120, .8, .12, .3); },
  drops: () => { for (let i = 0; i < 5; i++) tone('sine', 640 + Math.random() * 700, 1000 + Math.random() * 700, .05, .04, i * .07 + Math.random() * .03); },
  oar: () => { noise('bandpass', 520, 980, .9, .38, .4); noise('lowpass', 420, 160, .6, .5, .36, .12); tone('sawtooth', 128, 104, .22, .04); },
  row: () => { tone('sawtooth', 176, 132, .16, .06); noise('bandpass', 760, 420, 3, .12, .22); noise('lowpass', 620, 180, .6, .42, .55, .1); },
  taut: () => { for (let i = 0; i < 8; i++) tone('sawtooth', 120 + i * 26 + Math.random() * 12, 128 + i * 30, .07, .05 + i * .006, i * .06); tone('triangle', 196, 392, .5, .1); noise('bandpass', 1100, 2100, 5, .5, .24); },
  twang: () => { tone('triangle', 147, 139, .9, .3); tone('sawtooth', 294, 262, .26, .1); noise('bandpass', 2200, 500, 1, .12, .5); },
  bump: () => { noise('lowpass', 520, 80, .7, .22, .8); tone('triangle', 118, 62, .26, .34); for (let i = 0; i < 3; i++) tone('sawtooth', 190 - i * 14, 150, .1, .035, .1 + i * .08); },
  overhead: () => { noise('lowpass', 130, 520, .5, 1.5, .7); noise('lowpass', 520, 110, .5, 3.6, .5, 1.1); for (let i = 0; i < 22; i++) noise('lowpass', 300, 80, .8, .07, .42, .5 + i * .16 + (i % 2) * .05); tone('sawtooth', 46, 52, 4, .07); },
  coin: () => { tone('triangle', 2637, 2620, .34, .14); tone('sine', 3951, 3930, .5, .1, .03); tone('triangle', 3136, 3120, .3, .06, .09); },
  shell: () => { for (let i = 0; i < 4; i++) { noise('bandpass', 2600 + i * 200, 1500, 4, .028, .4, i * .05); tone('triangle', 1300 - i * 90, 800, .03, .07, i * .05); } },
  sonar: () => { tone('sine', 587, 586, 1.4, .16); tone('sine', 1174, 1172, .5, .05); noise('bandpass', 420, 300, 4, .5, .1, .06); },
  airleak: () => { noise('highpass', 2400, 900, .6, 1.8, .4); tone('sawtooth', 300, 70, 1.5, .07); },
  anchor: () => { for (let i = 0; i < 9; i++) { tone('triangle', 520 + (i % 3) * 120, 380, .05, .1, i * .045); noise('bandpass', 1800, 900, 3, .03, .2, i * .045); } },
  breathOut2: () => { noise('bandpass', 1200, 260, .8, .7, .5); noise('highpass', 3000, 1500, .6, .4, .14, .06); },
  still: () => { tone('sine', 62, 58, 2.2, .22); noise('lowpass', 160, 60, .6, 2, .3); },
  roar: () => { tone('sawtooth', 62, 44, 2, .34); tone('sawtooth', 93, 60, 1.8, .2); tone('square', 186, 116, 1.3, .06, .1); noise('lowpass', 900, 160, .6, 2, .7); noise('bandpass', 420, 240, 1.6, 1.7, .4, .06); for (let i = 0; i < 16; i++) noise('bandpass', 700, 420, 2, .05, .22, i * .09); },
  surge: () => { noise('lowpass', 240, 1900, .5, 1, .8); noise('lowpass', 1900, 80, .5, 1.2, .9, .7); tone('sine', 44, 72, 1.4, .3); },
  trolley: () => { noise('lowpass', 420, 900, .6, .9, .5); for (let i = 0; i < 9; i++) { noise('bandpass', 1500 + (i % 2) * 400, 700, 3, .04, .3, i * .085); tone('triangle', 210, 120, .05, .1, i * .085); } },
  peep: () => { noise('bandpass', 700, 1900, 3, .09, .22); tone('sine', 420, 760, .12, .09); },
  gaze: () => { tone('sine', 1320, 1318, .36, .16); tone('triangle', 1976, 1970, .24, .07, .03); noise('bandpass', 2200, 900, 3, .06, .3); tone('square', 110, 108, .2, .06); },
  ray: () => { tone('sawtooth', 1500, 180, .2, .16); tone('sine', 760, 90, .26, .22); noise('bandpass', 3200, 500, 1.2, .2, .4); noise('lowpass', 900, 120, .7, .24, .4, .03); },
  points: () => { noise('lowpass', 1500, 120, .7, .1, .8); tone('triangle', 1250, 700, .16, .2); tone('square', 210, 80, .16, .2); noise('bandpass', 2400, 900, 2, .14, .5, .09); tone('triangle', 880, 820, .5, .16, .1); tone('sine', 1760, 1700, .4, .07, .1); },
  freight: () => { noise('lowpass', 160, 700, .5, 1.5, .9); tone('sawtooth', 46, 74, 1.4, .14); for (let i = 0; i < 12; i++) { noise('lowpass', 520, 110, .8, .07, .5, i * .11 + (i % 2) * .03); tone('triangle', 260, 120, .05, .09, i * .11); } },
  collide: () => { noise('lowpass', 2400, 40, .4, 1.6, 1.1); noise('bandpass', 1400, 260, .7, .7, .6); tone('sine', 104, 24, 1, .6); for (let i = 0; i < 10; i++) tone('triangle', 380 + Math.random() * 1500, 220, .4, .12, Math.random() * .4); },
  ui: () => { tone('triangle', 620, 760, .05, .12); },
  start: () => { noise('lowpass', 1600, 60, .5, 1, .7); tone('sawtooth', 110, 55, .8, .16); tone('triangle', 660, 220, .5, .1); },
};
let mute = false;
/** 연출을 통째로 넘기는 동안에는 소리가 한꺼번에 쏟아지지 않게 막는다 */
export const hush = on => { mute = on; };
export function sfx(name, vol = 1, pitch = 1) { if (mute || !ac || audio.sfx <= 0 || ac.state !== 'running' || vol < .02) return; V = vol; P = pitch; SFX[name]?.(); V = P = 1; }
