// ① 지상 응급실. 다친 동료를 업고 들어와 침대에 눕히고, 처치실까지 직접 민다. 싸움은 없다
import { F, T, BAND, bay, corridor, dark, inBed, patients } from './common.js';
import { GOLD, addHeart, along, cutPath, goldBody, goldHead, goldTube, lengthOf, smooth } from '../../game/hospital.js';
import { drawChar, drawProp, propSize } from '../../core/assets.js';
import { sfx } from '../../core/audio.js';

export const BED = 39, SEAT = BED * T - 14;
const W = 74, HAND = BED * T, STOOL = SEAT - 12.7, p = corridor(W);
export const props = back => [
  ['erDoor0', 1.2, F, { id: 'door', glow: [56, 10, 60, '#c4432f', .6] }], ['hseats', 9.2, F], ['posterH0', 10, 12.4], ['clockW', 14, 11], ['recep', 17.4, F, { glow: [96, 10, 40, '#2f8f6a', .5] }], ['posterH1', 27, 12.4], ['signTreat', 32, 9.9], ['cabinet', 33.4, F],
  ['curtain1', 44, F - .4], ['monitor', 41.6, F, { id: 'mMate' }], ...bay('300', 47), ['cabinet', 57, F], ['tray', 60.8, F], ['signWard', 62.6, 9.9], [back ? 'swing1' : 'swing0', 65.2, F, { id: 'exit' }]];
export const lamps = [[6, 8, 1], [15, 8, 1], [25, 8, 1], [36, 8, 1], [43, 8, 1], [59, 8, 1], [67, 8, 1]];
export const bedOf = s => s.actors.find(a => a.mate), room = { theme: 'ward', skin: 'x', amb: 'ward', floor: F, rows: p.rows, band: BAND, aura: '#2a4a48', pool: '#4f7a6a' };
/** 동료의 침대 위에 겹쳐 그리는 것: 발치에 올려 온 용접면, 손목을 감은 금빛 뱀, 침대 앞의 보조 의자 */
export function fore(ctx, cam, s) {
  const b = bedOf(s); if (!b) return; if (s.mask === 'bed') drawProp(ctx, 'maskHang', b.x - 22 - cam.x, b.y - 31 - cam.y);
  if (s.stool) drawProp(ctx, s.mask === 'stool' ? 'stoolMask' : 'stool', STOOL - cam.x, F * T - propSize('stool')[1] - cam.y);
  const g = s.gold; if (g) { if (g.k < 1) { const L = lengthOf(g.pts), d = L * g.k, body = cutPath(g.pts, d), [x, y] = along(g.pts, d), [u, v] = along(g.pts, Math.max(0, d - 8)); goldBody(ctx, cam, body, 3); goldHead(ctx, cam, x, y, [x - u, y - v], 's'); } else if (g.tail > 0) goldBody(ctx, cam, cutPath([...g.pts].reverse(), lengthOf(g.pts) * g.tail), 3); }
  if (b.anim === 'mTap') drawChar(ctx, 'sickbed', 'arm', Math.max(0, b.frame), b.x - cam.x, b.y - cam.y, 1);
  if (g?.k >= 1 && b.anim !== 'm') cuff(ctx, b.x - cam.x, b.y - cam.y, b.anim === 'mTap' || b.anim === 'mOpen');
}
/** 소매 끝에 두 바퀴 감긴 가는 금빛 뱀. 침대의 기준점에서 센 도트 자리 */
function cuff(ctx, x, y, lying) {
  const ring = (dx, dy, n, k) => { for (let i = 0; i < n; i++) { const e = i === 0 || i === n - 1, o = dx + Math.round(i * k); ctx.fillStyle = GOLD[0]; ctx.dots(x, y, o - 1, dy + i, 4, 1); if (!e) { ctx.fillStyle = GOLD[i < 3 ? 3 : i < n - 3 ? 2 : 1]; ctx.dots(x, y, o, dy + i, 2, 1); } } };
  if (lying) { ring(8, -39, 11, .3); ring(4, -37, 11, .3); } else { ring(14, -48, 11, -.2); ring(10, -47, 10, -.2); }
}
const tube = s => [[BED * T + 20, F * T - 26], [BED * T + 20, F * T - 4], [W * T, F * T - 4]], tube2 = [[51 * T, F * T - 26], [51 * T, F * T - 8], [W * T, F * T - 8]];
function mid(ctx, cam, s) { if (s.tubeK > 0) { const m = s.hearts[0]; goldTube(ctx, cam, tube(s), m.ph, s.tubeK); goldTube(ctx, cam, tube2, m.ph, s.tubeK); } }

function* flat(s) {                                                    // 처치실 문턱. 심전도 소리가 길게 이어진다
  const h = s.player, b = bedOf(s), m = s.hearts[0], who = inBed(b); s.pace = null; s.flags.parked = 1; h.vx = 0; h.pose = ['lean', 0]; b.x = BED * T; m.flat = 1; m.ft = 0; sfx('flat'); s.focus = { x: BED * T, foot: F * T }; b.pose('mTap', 2); yield 1.5; yield* s.say(h, '야.', .5); yield .4; h.pose = ['use', 1]; yield* s.say(h, '…야. 눈 떠. 다 왔잖아.', .9); yield .9;
  const y = 8.7 * T; s.gold = { pts: smooth([[66 * T, y], [56 * T, y + 3], [47 * T, y], [44.4 * T, y + 14], [44 * T, y + 48], [42.4 * T, F * T - 58], [41 * T, F * T - 38], [HAND + 1, F * T - 21]]), k: 0, tail: 1 }; s.focus = { x: 45 * T, foot: F * T }; sfx('sweep', .5); h.pose = ['idle', 0]; h.face = 1;                 // 벽을 타고 온 금빛 뱀이 손목을 감는다
  while (s.gold.k < 1) { s.gold.k += .02; yield .034; } s.photo = { n: 'wrist0', t: 0 }; yield .7; s.photo.n = 'wrist1'; sfx('snake'); yield .45; s.photo.n = 'wrist2'; sfx('snake'); yield .6; s.photo.n = 'wrist3'; sfx('needle'); yield 1.1; s.photo = null; s.focus = { x: BED * T, foot: F * T }; yield .7; m.flat = 0; m.ph = .98; m.bpm = m.base = 58; m.vary = 0; m.gold = 0; s.prop('mMate').glow = [14, 10, 34, '#2f8f6a', .8]; while (s.gold.tail > 0) { s.gold.tail -= .04; yield .03; } yield 1.2;
  b.pose('mOpen', 0); yield 1.2; b.pose('mUp', -1, 1.4); sfx('squeak', .6); yield 1; b.pose('mTalk', -1, 8); yield* s.say(who, '너 그 꼴로 병원까지 왔냐? 가서 너부터 좀 꿰매.', 1.9); b.pose('mGrin', 0); yield 1.3; yield* s.say(h, '…말하는 거 보니 살았네.', 1.4); b.pose('mUp', -1, 1.4);
  h.auto = { x: SEAT - 17, v: 70 }; yield () => !h.auto; h.face = 1; h.pose = ['use', 0]; yield .35; s.stool = 1; s.mask = 'stool'; sfx('clink'); yield .7; h.pose = null; s.focus = null; s.flags.awake = 1; s.freeT = 0; s.saved = true;                    // 발치에 올려 온 용접면을 옆 의자에 내려놓는다
}
const CHAT = [
  [['m', '여기 밥은 나온다냐?'], ['h', '깨자마자 밥이야.'], ['m', '대합실 의자에서 사람이 얼마나 배고팠는데.']],
  [['h', '다리는.'], ['m', '욱신거려. 그래도 붙어는 있네.'], ['h', '무전은 왜 안 받았어.'], ['m', '받으려고 했지. 갑자기 힘이 쭉 빠지더라. 누가 전지를 빼 간 것처럼.']]];
function* chat(s) {
  const h = s.player, b = bedOf(s), who = inBed(b), n = s.flags.chat = (s.flags.chat || 0) + 1; h.auto = { x: b.x - 42, v: 90 }; yield () => !h.auto; h.face = 1; if (n > CHAT.length) { yield* stop(s); return; }
  for (const [w, line] of CHAT[n - 1]) { b.pose(w === 'm' ? 'mTalk' : 'mUp', -1, w === 'm' ? 8 : 1.4); yield* s.say(w === 'm' ? who : h, line, 1.4); } b.pose(n === 1 ? 'mGrin' : 'mUp', -1, 1.4);
}
function* stop(s) {                                                    // 농담하던 동료가 말을 멈춘다. 맥박이 건너편 환자와 똑같아진다
  const h = s.player, b = bedOf(s), who = inBed(b), [m, o] = s.hearts; s.flags.stopped = 1; b.pose('mTalk', -1, 8); s.talk = { who, s: '반장한테는 내가 말할게. 계단에서 굴렀다고 하면 그 양반, 또—', t: 0, end: 2.2 }; yield () => s.talk.t > 2.3 || s.skip(); s.talk = null; b.pose('mStop', 0); s.focus = { x: BED * T, foot: F * T };
  yield 1.2; yield* s.say(h, '…또, 뭐.', 1.2); m.bpm = o.bpm = 54; m.vary = o.vary = 0; m.ph = o.ph = .9; m.vol = o.vol = 1; m.gold = o.gold = 1; yield 2.4; s.focus = { x: 51 * T, foot: F * T }; yield 2.6; s.focus = { x: 45 * T, foot: F * T }; yield 1.4; yield* s.say(h, '박자가 똑같아.', 1.4);
  b.pose('m', -1, 1.1); sfx('breathIn'); for (let k = 0; k <= 1; k += .1) { s.tubeK = k; yield .06; } yield .8; yield* s.say(h, '이 관, 병동 쪽으로 이어져 있어.', 1.4); h.auto = { x: 42.6 * T, v: 80 }; yield () => !h.auto; h.face = -1; h.pose = ['use', 0]; yield .4; sfx('clink'); s.prop('mMate').hide = true; m.off = 1; m.mute = 1; m.id = 'mine'; s.flags.pulse = 54; s.showPulse = 1; yield .8; h.pose = null; yield* s.say(h, '왜 이러는지 알아보고 올게. 이것 좀 빌린다.', 1.6);
  s.showPulse = 0; const d = s.prop('exit'); s.focus = { x: 66 * T, foot: F * T }; yield .7; d.n = 'swing1'; sfx('doors'); yield .8; s.focus = null; s.flags.go = 1; s.saved = true;
}
export const er = {
  ...room, id: 'er', start: [5, F], props: props(false), lamps,
  hints: [{ x: 15, y: 9.8, label: '침대를 민다', kb: '{right1}', pad: '스틱 →', touch: '왼쪽 화면 →', far: 9, when: s => !!s.pace && s.player.cx < 22 * T }],
  uses: [{ x: BED - .6, y: F, r: 2.6, h: 6.4, label: '동료와 이야기한다', when: s => s.flags.awake && !s.flags.stopped, act: s => s.run(chat(s)) }],
  mark: s => s.flags.go ? [68, 9.4] : s.flags.awake && !s.flags.stopped && s.freeT > 7 ? [BED + 1, 11] : null,
  setup(s) {
    const f = s.flags, b = s.addActor('sickbed', BED, F, { fixed: true, mate: 1 }); addHeart(s, 'mMate', { bpm: 46, base: 46, vary: 16, vol: .9 }); patients(s, [['300', 47, 'p1', { bpm: 71, base: 71, vary: 4, vol: .35, gold: 0 }]]); s.stool = 1;
    if (f.go) { b.pose('m', -1, 1.1); s.mask = 'stool'; s.tubeK = 1; for (const m of s.hearts) Object.assign(m, { bpm: 54, ph: 0, vary: 0, gold: 1 }); Object.assign(s.hearts[0], { off: 1, mute: 1, id: 'mine' }); s.prop('mMate').hide = true; s.prop('exit').n = 'swing1'; s.player.place(44 * T, F * T); }
    else if (f.awake) { b.pose('mUp', -1, 1.4); s.mask = 'stool'; delete f.chat; delete f.stopped; s.hearts[0].bpm = 58; s.hearts[0].vary = 0; s.gold = { pts: [[0, 0], [1, 1]], k: 1, tail: 0 }; s.freeT = 0; s.player.place(36 * T, F * T); }
    else { b.pose('none', 0); s.prop('mMate').hide = true; b.x = 15.4 * T; s.player.duo = 'carry'; s.player.place(2.4 * T, F * T); }
  },
  *enter(s) {
    const h = s.player; s.fadeTo = 0; if (s.flags.awake) { yield .3; return; } s.flags.intro = 1; const d = s.prop('door'); d.n = 'erDoor1'; sfx('doors'); h.auto = { x: 9 * T, v: 66 }; yield () => !h.auto; d.n = 'erDoor0'; yield* s.say(h, '여기요! 누구 없어요?', 1.1); yield 1; h.auto = { x: 12.6 * T, v: 66 }; yield () => !h.auto;
    s.fadeTo = 1; yield .5; h.duo = null; const b = bedOf(s); b.pose('m', -1, .9); s.mask = 'bed'; s.flags.laid = 1; h.place(b.x - 58, F * T); h.face = 1; h.pose = ['lean', 0]; sfx('squeak', .6); yield .4; s.fadeTo = 0; yield .7; yield* s.say(h, '…조금만 참아. 처치실까지만.', 1.2); h.pose = null; s.pace = 84;
  },
  tick(s, dt) {
    const h = s.player, b = bedOf(s); if (!s.flags.laid && !s.flags.awake) return; if (!s.flags.parked && !s.flags.awake) { b.x = h.cx + 58; s.prop('mMate').hide = b.x < (BED - 1) * T; if (Math.abs(h.vx) > 10 && (s.rt = (s.rt || 0) + dt * Math.abs(h.vx) / 84) > .34) { s.rt = 0; sfx('roll'); if (Math.random() < .3) sfx('squeak', .5); } if (s.pace && b.x >= BED * T - 1) s.run(flat(s)); return; }
    if (!s.cutscene && s.flags.awake && !s.flags.stopped) { s.freeT += dt; if (h.cx > 63 * T) { h.x -= 2; h.vx = 0; s.once('wait', () => s.mutter('아직은 옆에 있어 주자.')); } }
    if (s.flags.go && !s.cutscene && h.cx > 68.4 * T) { s.fadeTo = 1; s.leave('ward'); }
  }, mid, fore,
};
// 마지막 장면. 눈을 감고 있던 동료가 발소리에 맞춰 옆 의자의 용접면을 두 번 두드린다. 주인공은 그 용접면을 들어 무릎에 얹고 앉는다
function* last(s) {
  const h = s.player, b = bedOf(s); s.flags.met2 = 1; s.focus = { x: BED * T, foot: F * T }; const w = h.auto = { x: SEAT, v: 62 }; yield () => h.cx < 44.6 * T; b.pose('mTap', 0); for (let i = 0; i < 2; i++) { yield .22; b.frame = 1; yield .12; b.frame = 0; sfx('knock'); yield .16; } b.frame = 2; yield () => h.auto !== w;           // 똑, 똑. 걸음과 같은 박자다
  h.auto = null; h.face = 1; yield 1.1; h.auto = { x: SEAT - 17, v: 50 }; yield () => !h.auto; h.face = 1; yield .4; h.pose = ['use', 0]; yield .3; s.mask = 'hand'; h.pose = ['holdLow', 0]; sfx('clink', .6); yield .5; h.pose = ['hold', 0]; yield 1.5;
  h.x = SEAT - h.w / 2; h.pose = ['sitdown', 0]; yield .22; h.pose = ['sitdown', 1]; sfx('land', .4); yield .3; h.pose = ['lap', 0]; s.sat = 1; yield 3.6; for (; s.dk < 1; s.dk += .008) yield .05; yield 2.6; s.done = true; yield 1e9;
}
export const erBack = {
  ...room, id: 'erBack', start: [66.6, F], props: props(true).map(q => q[1] === 47 ? ['bay300', 47, F, q[3]] : q), lamps,
  setup(s) {
    const b = s.addActor('sickbed', BED, F, { fixed: true, mate: 1 }); b.pose('m', -1, 1); s.mask = 'stool'; s.stool = 1; s.dk = 0; s.noPulse = 1; s.player.face = -1; addHeart(s, 'mMate', { bpm: 63, base: 63, vary: 5, vol: .8 }); patients(s, [['300', 47, 'p1', { bpm: 77, base: 77, vary: 6, vol: .5, gold: 0, pitch: .9 }]]);
    for (const [x, bpm, pitch] of [[56, 58, 1.12], [30, 69, .84], [62, 52, 1.06]]) s.hearts.push({ x: x * T, y: 0, bpm, base: bpm, vary: 5, ph: Math.random(), vol: .3, pitch });
  },
  *enter(s) { s.fadeTo = 0; yield .4; },
  tick(s) { const h = s.player; if (!s.cutscene && !s.flags.met2 && h.cx < 46 * T) s.run(last(s)); if (s.done) for (const m of s.hearts) m.vol *= .9995; if (s.sat && h.pose?.[0] === 'lap') h.pose = ['lap', Math.floor(s.t * 1.6) % 4]; },
  mark: s => s.flags.met2 ? null : [BED + 1, 11], fore, over: (ctx, s, w, h) => dark(ctx, s.dk, w, h),
};
