// 보스 음악을 만드는 악기들. 소리 파일 없이 악보(data/tunes.js)를 읽어 한 바퀴를 통째로 계산하고, 끝과 처음이 이어지게 접는다.
// 브라우저 소리 기능을 쓰지 않으므로 일꾼(worker)에서도, 검사할 때 node 에서도 똑같이 돈다.
export const RATE = 32000;
const PI = Math.PI, TAU = PI * 2, S = RATE, DT = 1 / S;
let seed = 1; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, noise = () => rnd() * 2 - 1;
const STEP = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 };
/** 'f#4' → 음 번호 */
export const pitch = s => { const m = /^([a-g])(#|b)?(-?\d)$/.exec(s); return m ? STEP[m[1]] + (m[2] === '#' ? 1 : m[2] ? -1 : 0) + (+m[3] + 1) * 12 : null; };
const hz = n => 440 * 2 ** ((n - 69) / 12);
const KIND = { '': [0, 4, 7], m: [0, 3, 7], 7: [0, 4, 7, 10], m7: [0, 3, 7, 10], maj7: [0, 4, 7, 11], sus: [0, 5, 7], 5: [0, 7], dim: [0, 3, 6], aug: [0, 4, 8] };
/** 'F#m/C#' → { root, tones, bass } */
export function chord(s) { const m = /^([A-G])(#|b)?(maj7|m7|m|7|sus|dim|aug|5)?(?:\/([A-G][#b]?))?$/.exec(s); if (!m) throw Error('화음을 읽을 수 없다: ' + s); const pc = q => (STEP[q[0].toLowerCase()] + (q[1] === '#' ? 1 : q[1] === 'b' ? -1 : 0) + 12) % 12, root = pc(m[1] + (m[2] || '')); return { root, tones: KIND[m[3] || ''], bass: m[4] ? pc(m[4]) : root }; }

// ── 소리의 재료 ──
const blep = (p, d) => p < d ? (p /= d, p + p - p * p - 1) : p > 1 - d ? (p = (p - 1) / d, p * p + p + p + 1) : 0;
const saw = (p, d) => 2 * p - 1 - blep(p, d), pulse = (p, d, w) => { let q = p + 1 - w; if (q >= 1) q -= 1; return (p < w ? 1 : -1) + blep(p, d) - blep(q, d); };
class Filter {
  a = 0; b = 0; set(f, q) { const g = Math.tan(PI * Math.min(f, S * .45) / S); this.k = 1 / q; this.a1 = 1 / (1 + g * (g + this.k)); this.a2 = g * this.a1; this.a3 = g * this.a2; return this; }
  run(x) { const v3 = x - this.b, v1 = this.a1 * this.a + this.a2 * v3, v2 = this.b + this.a2 * this.a + this.a3 * v3; this.a = 2 * v1 - this.a; this.b = 2 * v2 - this.b; this.band = v1; this.low = v2; this.high = x - this.k * v1 - v2; return v2; }
}
/** 빼기 합성 목소리 하나. osc: [[종류, 어긋남(센트), 크기, 옥타브]], cut: [기본, 더함, 줄어드는 시간, 열리는 시간], env: [들어옴, 줄어듦, 유지, 빠짐], vib: [빠르기, 깊이(센트), 늦게 걸림] */
function voice(f, d, o, side = 0) {
  const [A, D, U, L] = o.env, n = Math.ceil((d + L) * S), out = new Float32Array(n), F = new Filter(), [c0, c1, cd, ca = 0] = o.cut, V = o.vib, drive = o.drive || 0, forms = o.form?.map(([q, w, g]) => [new Filter().set(q * (side ? 1.03 : 1), w), g]);
  const os = o.osc.map(([k, c, g, oc = 0], i) => ({ k, g, f: f * 2 ** ((c * (side ? -1.17 : 1)) / 1200 + oc), p: rnd() })); let gv = 0; for (const q of os) gv += q.g; gv = 1 / Math.sqrt(gv * 1.3); let vb = 1;
  for (let i = 0; i < n; i++) {
    const t = i * DT; if (!(i & 15)) { if (V) vb = 2 ** (Math.sin(TAU * V[0] * t + side) * V[1] * Math.min(1, Math.max(0, t - V[2]) * 5) / 1200); F.set(Math.max(60, c0 + c1 * (ca ? Math.min(1, t / ca) : 1) * Math.exp(-Math.max(0, t - ca) / cd) + (o.track || 0) * f), o.q || .8); }
    let x = 0; for (const q of os) { const st = q.f * vb * DT; q.p += st; if (q.p >= 1) q.p -= 1; x += q.g * (q.k === 0 ? saw(q.p, st) : q.k === 1 ? pulse(q.p, st, o.width || .5) : Math.sin(TAU * q.p)); } if (o.air) x += noise() * o.air;
    x = F.run(x * gv); if (forms) { let y = 0; for (const [q, g] of forms) { q.run(x); y += q.band * g; } x = y; } if (drive) x = Math.tanh(x * drive) / Math.tanh(drive);
    const e = t < A ? t / A : t < d ? U + (1 - U) * Math.exp(-(t - A) / D) : (U + (1 - U) * Math.exp(-Math.max(0, d - A) / D)) * (1 - (t - d) / L) ** 2; out[i] = x * e;
  } return out;
}
/** 저마다 다른 빠르기로 사그라드는 배음들(종, 피아노). parts: [[배수, 크기, 사그라드는 시간]] */
function ring(f, parts, len, click = 0, damp = 0) {
  const n = Math.ceil(len * S), out = new Float32Array(n); for (const [m, g, T] of parts) { const w = TAU * f * m * DT; if (w > PI * .92) continue; const r = Math.exp(-DT / T), c = 2 * Math.cos(w) * r, r2 = r * r; let y1 = 0, y2 = -Math.sin(w) * g / r; for (let i = 0; i < n; i++) { const y = c * y1 - r2 * y2; y2 = y1; y1 = y; out[i] += y; } }
  if (click) { const F = new Filter().set(Math.min(6000, f * 6), .7); for (let i = 0; i < 400; i++) out[i] += F.run(noise()) * click * (1 - i / 400); } for (let i = 0; i < 24; i++) out[i] *= i / 24; const e = Math.min(n, Math.ceil((damp || .02) * S)); for (let i = 0; i < e; i++) out[n - 1 - i] *= i / e; return out;
}
/** 뜯는 줄: 잡음 한 토막을 줄 길이만큼 돌리며 깎는다 */
function pluck(f, len, o) {
  const n = Math.ceil(len * S), out = new Float32Array(n), P = S / f - o.dull / (1 - o.dull), N = Math.floor(P), fr = P - N, line = new Float32Array(N + 1), F = new Filter().set(o.pick, .7); let mean = 0; for (let i = 0; i <= N; i++) { line[i] = F.run(noise()) * (1 - .3 * Math.cos(TAU * i / N)); mean += line[i]; } mean /= N + 1; for (let i = 0; i <= N; i++) line[i] -= mean;
  const g = .001 ** (1 / (o.ring * f)), b = o.dull; let k = 0, last = 0; for (let i = 0; i < n; i++) { const a = line[k], c = line[(k + 1) % (N + 1)], x = a + (c - a) * (1 - fr); last = (x * (1 - b) + last * b); line[k] = last * g; k = (k + 1) % (N + 1); out[i] = x; }
  for (let i = 0, e = Math.min(n, 900); i < e; i++) out[n - 1 - i] *= i / e; return out;
}
const hit = (len, f) => { const n = Math.ceil(len * S), out = new Float32Array(n); for (let i = 0; i < n; i++) out[i] = f(i * DT, i); for (let i = 0; i < 64 && i < n; i++) out[n - 1 - i] *= i / 64; return out; };
const sweep = (len, a, b, k, T, click = 0, dirt = 0) => { let p = 0; return hit(len, t => { p += (b + (a - b) * Math.exp(-t / k)) * DT; const x = Math.sin(TAU * p) * Math.exp(-t / T) + (t < .006 ? noise() * click * (1 - t / .006) : 0); return dirt ? Math.tanh(x * dirt) / Math.tanh(dirt) : x; }); };
const hiss = (len, type, f, q, T, o = {}) => { const F = new Filter().set(f, q), G = o.f2 && new Filter().set(o.f2, q); return hit(len, t => { const x = noise(); F.run(x); let y = F[type]; if (G) { G.run(x); y += G[type]; } return y * Math.exp(-t / T) * (o.a ? Math.min(1, t / o.a) : 1); }); };
const metal = (len, f, T, k = 1) => { const R = [1, 1.342, 1.681, 2.137, 2.543, 3.17], ph = R.map(() => rnd()), F = new Filter().set(f * 3.2, .8); return hit(len, t => { let x = 0; R.forEach((r, i) => { ph[i] += f * r * DT; if (ph[i] >= 1) ph[i] -= 1; x += ph[i] < .5 ? 1 : -1; }); F.run(x / 6); return (F.high * k + F.band * (1 - k)) * Math.exp(-t / T); }); };
const mix = (...L) => { const n = Math.max(...L.map(([a]) => a.length)), out = new Float32Array(n); for (const [a, g] of L) for (let i = 0; i < a.length; i++) out[i] += a[i] * g; return out; };

// ── 악기 ── (f: 높이, d: 누르고 있는 시간) → 소리
const AH = [[720, 7, 1], [1130, 8, .62], [2600, 9, .3], [3400, 9, .14]], OH = [[430, 7, 1], [820, 8, .55], [2500, 10, .1]];
const TONE = {
  bass: (f, d) => voice(f, d, { osc: [[0, 0, 1], [0, 9, .5], [2, 0, .9, -1]], cut: [260, 1500, .11], q: 1.1, env: [.004, .16, .62, .06], drive: 1.7 }),
  grind: (f, d) => voice(f, d, { osc: [[0, 0, 1], [1, 6, .7], [0, -8, .6], [2, 0, .9, -1]], cut: [420, 2300, .14], q: 1.5, env: [.003, .14, .66, .05], drive: 2.8 }),
  deep: (f, d) => voice(f, d, { osc: [[0, 0, .6], [2, 0, 1], [2, 0, .5, -1]], cut: [180, 420, .3], env: [.02, .4, .8, .16], drive: 1.3 }),
  lead: (f, d, s) => voice(f, d, { osc: [[0, 5, 1], [0, -6, 1], [1, 0, .5]], cut: [1500, 2400, .35], track: 1.6, env: [.012, .25, .74, .11], vib: [5.4, 13, .16] }, s),
  chip: (f, d) => voice(f, d, { osc: [[1, 0, 1]], width: .25, cut: [5200, 0, 1], env: [.003, .09, .42, .05] }),
  reed: (f, d, s) => voice(f, d, { osc: [[1, 7, 1], [1, -7, 1], [0, 0, .45, 1]], width: .3, cut: [2500, 700, .2], track: 1.1, q: 1, env: [.026, .2, .84, .07], vib: [5.8, 9, .1] }, s),
  strings: (f, d, s) => voice(f, d, { osc: [[0, -12, 1], [0, -5, 1], [0, 1, 1], [0, 7, 1], [0, 13, .8]], cut: [900, 900, .5, .12], track: 1.2, env: [.1, .4, .86, .3], vib: [5.1, 9, .2] }, s),
  bow: (f, d, s) => voice(f, Math.min(d, .16), { osc: [[0, -8, 1], [0, 0, 1], [0, 8, 1]], cut: [800, 3000, .07], track: 1, env: [.006, .08, .2, .1] }, s),
  brass: (f, d, s) => voice(f, d, { osc: [[0, -6, 1], [0, 0, 1], [0, 6, 1]], cut: [420, 2500, .5, .07], track: .9, q: .9, env: [.035, .3, .78, .13], vib: [5, 7, .3], drive: 1.2 }, s),
  choir: (f, d, s) => voice(f, d, { osc: [[0, -14, 1], [0, -4, 1], [0, 5, 1], [0, 15, 1]], cut: [4200, 0, 1], form: AH, air: .05, env: [.16, .5, .9, .36], vib: [5.2, 15, .1] }, s),
  hum: (f, d, s) => voice(f, d, { osc: [[0, -12, 1], [0, -3, 1], [0, 6, 1], [0, 14, 1]], cut: [2600, 0, 1], form: OH, air: .03, env: [.2, .5, .92, .4], vib: [4.6, 13, .1] }, s),
  organ: (f, d) => ring2(f, d),
  bell: f => ring(f, [[.5, .3, 1.5], [1, 1, 1.15], [1.19, .35, .8], [1.5, .22, .7], [2, .6, .75], [2.74, .28, .4], [3.76, .14, .26], [5.4, .08, .15]], 2.6, .1),
  chime: f => ring(f, [[1, 1, .75], [2.01, .32, .5], [3.02, .16, .3], [4.2, .1, .16]], 1.7, .06),
  piano: (f, d) => ring(f, Array.from({ length: 10 }, (_, i) => { const n = i + 1; return [n * Math.sqrt(1 + .0004 * n * n), n ** -1.15 * (n === 7 ? .4 : 1), (f > 500 ? .7 : 1.2) / (1 + .34 * i)]; }), Math.min(2.2, d + .35), .28, .3),
  harp: (f, d) => pluck(f, Math.min(1.9, d + 1.1), { pick: 3600, ring: 1.7, dull: .28 }),
  lyre: (f, d) => pluck(f, Math.min(1.6, d + .9), { pick: 6500, ring: 1.5, dull: .1 }),
  pizz: f => pluck(f, .5, { pick: 2400, ring: .42, dull: .42 }),
  sonar: f => ring(f, [[1, 1, .7], [2, .08, .3]], 2.6),
  beep: f => hit(.11, t => Math.sin(TAU * f * t) * Math.min(1, t * 400) * Math.min(1, (.11 - t) * 300)),
};
const DRAW = [[1, 1], [2, .7], [3, .5], [4, .45], [6, .22], [8, .2]];
function ring2(f, d) { const n = Math.ceil((d + .06) * S), out = new Float32Array(n); for (const [m, g] of DRAW) for (const c of [.9985, 1.0015]) { const w = TAU * f * m * c * DT; if (w > PI * .9) continue; let p = rnd() * TAU; for (let i = 0; i < n; i++) { out[i] += Math.sin(p) * g * .5; p += w; } } for (let i = 0; i < n; i++) { const t = i * DT; out[i] *= Math.min(1, t / .008) * Math.min(1, (n - i) * DT / .06); } return out; }
const DRUM = {
  kick: () => sweep(.34, 170, 46, .028, .12, .5, 1.6), boom: () => sweep(.7, 120, 38, .05, .26, .3, 1.5), thud: () => sweep(.26, 96, 52, .03, .075, .1),
  taiko: () => mix([sweep(.8, 150, 62, .045, .24, .3, 1.4), 1], [hiss(.12, 'band', 420, 1, .03), .8]), tom: () => mix([sweep(.45, 260, 118, .05, .15, .2), 1], [hiss(.08, 'band', 900, 1, .02), .5]), low: () => mix([sweep(.6, 170, 76, .06, .2, .2), 1], [hiss(.1, 'band', 500, 1, .03), .6]),
  snare: () => mix([hiss(.26, 'high', 1500, .7, .075), .62], [sweep(.14, 330, 185, .02, .055), .8]), crack: () => mix([hiss(.3, 'band', 1900, .7, .09), 1.1], [hiss(.2, 'high', 4200, .7, .05), .4], [sweep(.16, 290, 170, .02, .07), .9]), clap: () => hit(.3, (() => { const F = new Filter().set(1500, 1.4); return t => { F.run(noise()); const k = t < .03 ? Math.exp(-(t % .01) / .004) : Math.exp(-(t - .03) / .07); return F.band * k * 1.7; }; })()),
  hat: () => mix([hiss(.07, 'high', 7600, .8, .016), .7], [metal(.07, 540, .014), .5]), open: () => mix([hiss(.34, 'high', 7000, .8, .1), .6], [metal(.34, 540, .09), .5]), ride: () => mix([metal(.7, 620, .24), .7], [hiss(.06, 'high', 6000, .8, .012), .5]), crash: () => mix([hiss(1.9, 'high', 4200, .7, .52), .75], [metal(1.6, 480, .42), .6]), shake: () => hiss(.09, 'band', 5600, 1.1, .03, { a: .02 }), swish: () => hiss(.34, 'band', 3000, .8, .12, { a: .1 }),
  rail: () => { const c = () => mix([hiss(.05, 'band', 2300, 2.4, .012), 1.3], [sweep(.09, 210, 120, .02, .03), .7]), a = c(), b = c(), out = new Float32Array(S * .2 | 0); out.set(a); for (let i = 0; i < b.length; i++) out[i + S * .075 | 0] += b[i] * .7; return out; },
  clank: () => ring(310, [[1, .8, .12], [2.32, 1, .16], [3.87, .8, .11], [5.13, .6, .08], [7.6, .5, .05], [9.4, .3, .04]], .7, 1.1), anvil: () => ring(820, [[1, .7, .3], [1.61, .7, .22], [2.76, .9, .26], [4.07, .5, .12], [5.9, .4, .07]], 1.1, .8), tick: () => ring(2400, [[1, .6, .012], [1.7, .5, .01]], .06, .5), wood: () => ring(620, [[1, 1, .03], [2.6, .5, .016]], .14, .7),
  heart: () => { const a = sweep(.22, 90, 44, .03, .07), out = new Float32Array(S * .46 | 0); out.set(a); for (let i = 0; i < a.length; i++) out[i + S * .2 | 0] += a[i] * .72; return out; }, steam: () => hiss(.5, 'high', 3200, .7, .14, { a: .05 }), wave: () => hiss(1.7, 'band', 620, .5, .55, { a: .5, f2: 1700 }), caw: () => { let p = 0; const F = new Filter().set(1500, 2.6); return hit(.28, t => { p += (640 - t * 900) * DT; p %= 1; F.run((p * 2 - 1) * .8 + noise() * .5); return F.band * Math.min(1, t * 40) * Math.exp(-t / .1) * 1.6; }); },
};
const LEVEL = { bass: .5, grind: .46, deep: .55, lead: .3, chip: .17, reed: .27, strings: .3, bow: .36, brass: .36, choir: .095, hum: .11, organ: .13, bell: .2, chime: .26, piano: .21, harp: .62, lyre: .5, pizz: .8, sonar: .2, beep: .13, kick: .95, boom: 1, thud: .8, taiko: .85, tom: .62, low: .75, snare: .62, crack: .66, clap: .5, hat: .5, open: .36, ride: .4, crash: .52, shake: .42, swish: .3, rail: .5, clank: .32, anvil: .22, tick: .4, wood: .4, heart: .95, steam: .22, wave: .32, caw: .34 };
const WIDE = new Set(['strings', 'choir', 'hum', 'brass', 'lead', 'reed', 'bow']), KICKS = new Set(['kick', 'boom', 'taiko', 'heart']);

// ── 악보 읽기 ──
/** 악보 한 벌의 음표들: [{ inst, at, d, n, v, pan, wet, duck }], 단위는 초 */
export function notes(T) {
  const beat = 60 / T.bpm, bar = beat * T.beats, L = []; let t0 = 0; seed = 77;
  for (const P of T.parts) {
    const CH = P.ch.trim().split(/\s+/).map(q => q.split('+').map(chord)), bars = CH.length * (P.times || 1), chordAt = t => { const b = Math.floor(t / bar + 1e-6) % CH.length, q = CH[b]; return q[Math.min(q.length - 1, Math.floor((t / bar + 1e-6) % 1 * q.length))]; };
    for (const [inst, o, pat] of P.play) {
      const drum = inst in DRUM, tok = drum ? [...pat.replace(/[\s|]/g, '')] : pat.replace(/\|/g, ' ').trim().split(/\s+/), step = beat / o.s, total = Math.round(bars * T.beats * o.s), up = (T.up || 0) + (o.up || 0);
      for (let i = o.from ? Math.round(o.from * T.beats * o.s) : 0; i < total; i++) {
        const c = tok[i % tok.length]; if (c === '.' || c === '_') continue; let len = 1; if (!drum) while (len < 64 && tok[(i + len) % tok.length] === '_' && i + len < total) len++;
        const at = i * step, on = Math.abs((at / beat) % 1) < .01, v = (drum ? { x: 1, o: .62, '-': .34 }[c] : 1) * (o.v ?? 1) * (.94 + rnd() * .1) * (drum || on ? 1 : .92), base = { inst, at: t0 + at + (rnd() - .5) * .006, d: step * len * (o.gate || .94), v, pan: o.pan || 0, wet: o.wet ?? .2, duck: o.duck || 0 }; if (drum) { L.push({ ...base, n: 0 }); continue; }
        const add = n => L.push({ ...base, n: n + up }), C = chordAt(at); if (c === '*') { const m = o.c || 60; for (const q of C.tones) { let n = (C.root + q) % 12; n += Math.round((m - n) / 12) * 12; add(n); } continue; }
        const abs = pitch(c); if (abs !== null) { add(abs); continue; } const k = c === 'b' ? null : parseInt(c), lo = o.o ?? 48; if (c === 'r') { add(lo + ((C.bass - lo) % 12 + 12) % 12); continue; } if (Number.isNaN(k)) throw Error('음을 읽을 수 없다: ' + c); const N = C.tones.length, q = ((k % N) + N) % N; add(lo + ((C.root - lo) % 12 + 12) % 12 + C.tones[q] + 12 * Math.floor(k / N));
      }
    } t0 += bars * bar;
  } return { list: L.sort((a, b) => a.at - b.at), len: t0 };
}

// ── 한 바퀴 만들기 ──
/** 조금씩 나누어 일한다. 끝나면 [왼쪽, 오른쪽] 을 돌려준다 */
export function* render(T) {
  const { list, len } = notes(T), N = Math.round(len * S), L = new Float32Array(N), R = new Float32Array(N), W = new Float32Array(N), bank = new Map(), duck = new Float32Array(N); seed = 4242;
  for (const q of list) if (KICKS.has(q.inst) && q.v > .5) { const a = Math.round(q.at * S), m = Math.round(.2 * S); for (let i = 0; i < m; i++) { const k = (1 - i / m) ** 1.6 * Math.min(1, q.v), j = (a + i + N) % N; if (k > duck[j]) duck[j] = k; } }
  for (const q of list) {
    const drum = q.inst in DRUM, wide = WIDE.has(q.inst), g = LEVEL[q.inst] * q.v, d = Math.round(q.d * 200) / 200, at = (Math.round(q.at * S) + N) % N; for (const side of wide ? [0, 1] : [0]) {
      const key = q.inst + '|' + q.n + '|' + d + '|' + side; let b = bank.get(key); if (!b) { b = drum ? DRUM[q.inst]() : TONE[q.inst](hz(q.n), d, side); bank.set(key, b); yield; }
      const pan = Math.max(-1, Math.min(1, q.pan + (wide ? side ? .62 : -.62 : 0))), a = Math.cos((pan + 1) * PI / 4) * g * (wide ? .8 : 1), c = Math.sin((pan + 1) * PI / 4) * g * (wide ? .8 : 1), w = q.wet * g * (wide ? .6 : 1), dk = q.duck; let j = at; for (let i = 0; i < b.length; i++) { const x = dk ? b[i] * (1 - dk * duck[j]) : b[i]; L[j] += x * a; R[j] += x * c; W[j] += x * w; if (++j === N) j = 0; }
    }
  } yield; yield* hall(W, L, R, T.room || {}); return yield* master(L, R, T.loud || 1);
}
/** 울림. 끝부분을 먼저 한 번 돌려 두어 처음과 끝이 끊기지 않는다 */
function* hall(W, L, R, { size = 1, damp = .35, tail = 1.6, wet = 1 }) {
  const N = W.length, D = [1123, 1301, 1499, 1637, 1811, 1987, 2141, 2311].map(v => Math.round(v * size)), B = D.map(n => new Float32Array(n)), P = new Int32Array(8), lp = new Float32Array(8), g = D.map(n => .001 ** (n / (tail * S))), x = new Float32Array(8), pre = Math.round(.018 * S), warm = Math.min(N, Math.round(tail * 1.2 * S)), G = .3 * wet; let hp = 0;
  for (let k = -warm; k < N; k++) {
    if (!(k & 8191)) yield; const j = (k + N) % N, s = W[(j - pre + N) % N]; hp += (s - hp) * .03; const u = s - hp; let sum = 0; for (let i = 0; i < 8; i++) { const v = B[i][P[i]]; lp[i] += (v - lp[i]) * (1 - damp); x[i] = lp[i]; sum += x[i]; } sum *= .25;
    for (let i = 0; i < 8; i++) { B[i][P[i]] = u + (x[i] - sum) * g[i]; if (++P[i] === D[i]) P[i] = 0; } if (k >= 0) { L[j] += (x[0] - x[2] + x[4] - x[6]) * G; R[j] += (x[1] - x[3] + x[5] - x[7]) * G; }
  }
}
/** 마무리: 아주 낮은 울림을 걷고, 귀에 들리는 크기를 곡마다 똑같이 맞추고(낮은 소리는 작게, 높은 소리는 크게 친다), 튀는 곳을 부드럽게 누른다 */
function* master(L, R, loud) {
  const N = L.length; let a = 0, b = 0, sum = 0; const k = 1 - Math.exp(-TAU * 26 / S), ear = [[L, 0, 0], [R, 0, 0]], e1 = 1 - Math.exp(-TAU * 90 / S), e2 = 1 - Math.exp(-TAU * 1500 / S); for (let i = -S; i < N; i++) { const j = (i + N) % N; a += (L[j] - a) * k; b += (R[j] - b) * k; if (i >= 0) { L[j] -= a; R[j] -= b; for (const q of ear) { const x = q[0][j]; q[1] += (x - q[1]) * e1; const y = x - q[1]; q[2] += (y - q[2]) * e2; const z = y + (y - q[2]) * .58; sum += z * z; } } if (!(i & 65535)) yield; }
  const g = .155 * loud / Math.sqrt(sum / N / 2), soft = x => { const y = Math.abs(x); return y < .6 ? x : Math.sign(x) * (.6 + .37 * Math.tanh((y - .6) / .37)); }; for (let i = 0; i < N; i++) { L[i] = soft(L[i] * g); R[i] = soft(R[i] * g); if (!(i & 65535)) yield; } return [L, R];
}
