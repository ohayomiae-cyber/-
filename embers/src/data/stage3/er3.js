// ① 같은 응급실, 동트기 전. 자동문이 열리고 한 남자가 아들을 찾아온다. 조작이 돌아오면 활 끝이 주인공을 따라 움직인다
import { BED, SEAT, bedOf, fore as bedside, lamps, props, room } from '../stage2/er.js';
import { inBed, patients } from '../stage2/common.js';
import { F, H, T, aside, flyTo, footfall, road, steps } from './common.js';
import { addHeart } from '../../game/hospital.js';
import { aimed, sight, tipOf } from '../../game/bow.js';
import { ambience, sfx } from '../../core/audio.js';

const SON = 57, WRIST = SON * T - 15.5, STAND = 45 * T, DOOR = 4.7, son = s => s.actors.find(a => a.son), man = s => s.actors.find(a => a.sheet === 'apollo');
const base = {
  ...room, start: [66.6, F], lamps, props: [...props(true).filter(q => q[1] !== 57 && q[1] !== 60.8 && q[1] !== 47 && q[1] !== 52.9), ['bay300', 47, F, { id: 'b300', glow: [90, 44, 74, '#6f8f78', .8] }], ['monitor', 52.9, F, { id: 'm300' }], ['curtain0', 55.4, F - .4], ['curtain1', 27.4, F - .4], ['curtain1', 21.4, F - .4]],
  fore: bedside,
};
function setup(s) {
  const a = s.addActor('sickbed', BED, F, { fixed: true, mate: 1 }), b = s.addActor('sickbed', SON, F, { fixed: true, son: 1 }); a.pose('m', -1, 1); b.pose('shroud', 0); s.stool = 1; addHeart(s, 'mMate', { bpm: 63, base: 63, vary: 5, vol: .7 }); patients(s, [['300', 47, 'p1', { bpm: 77, base: 77, vary: 6, vol: .35, gold: 0, pitch: .9 }]]);
  for (const [x, who, face] of [[24, 'p3', 1], [30, 'p2', 1]]) { const q = s.addActor('sickbed', x, F, { fixed: true }); q.pose(who, -1, 1.1); q.face = face; }            // 아직 움직일 수 없는 환자들
}
/** 의자에 앉아 용접면을 무릎에 얹은 채 */
const sit = s => { const h = s.player; h.place(SEAT, F * T); h.x = SEAT - h.w / 2; h.face = 1; s.lap = 1; h.pose = ['lap', 0]; };
const doze = s => { const h = s.player; if (s.lap && h.pose?.[0] === 'lap') h.pose = ['lap', Math.floor(s.t * 1.6) % 4]; };

export const er3 = {
  ...base, id: 'er3', next: 'er3b', nextFlags: { aim: 1 },
  setup(s) { setup(s); sit(s); s.focus = { x: BED * T, foot: F * T }; },
  *enter(s) {
    const h = s.player, a = bedOf(s), who = inBed(a); s.fadeTo = 0; yield 2.4; a.pose('mOpen', 0); yield .9; a.pose('mTalk', -1, 8); yield* s.say(who, '저기 천 덮어 둔 사람은 누구야?', 1.5); a.pose('mUp', -1, 1.4); s.focus = { x: (SON - 5) * T, foot: F * T }; yield 1.9;                   // 이불 밖으로 손 하나가 늘어져 있다
    yield* s.say(h, '여기 의사. 지하에서 환자 하나를 오래 붙들고 있었어.', 1.8); s.focus = { x: BED * T, foot: F * T }; yield .6; a.pose('mTalk', -1, 8); yield* s.say(who, '…숨은.', 1.1); a.pose('mUp', -1, 1.4); yield .7; yield* s.say(h, '데리고 올라오는 길에 심장이 멎었어.', 1.7); yield .8;
    a.pose('mTalk', -1, 8); yield* s.say(who, '가족은 있대?', 1.2); a.pose('mUp', -1, 1.4); yield .5; yield* s.say(h, '모르겠어. 물어볼 틈이 없었어.', 1.5); yield .8; sfx('caw', .4); yield 1.1; a.pose('mTalk', -1, 8); yield* s.say(who, '이 시간에 웬 까마귀야.', 1); a.pose('mUp', -1, 1.4); s.leave('dawn3'); yield 9;
  },
  tick(s) { doze(s); },
};

// 병원 밖. 누군가 막 들어간 자동문이 닫히고, 정문 위에 까마귀 한 마리가 내려앉는다
const FRONT = 6, SIGN = F * T - 178 / 1.5;
export const dawn3 = {
  id: 'dawn3', theme: 'dawn', skin: 'street', amb: 'dawn', floor: F, rows: road(34).rows, start: [30, F], air: { sky: 0, layers: ['far', 'mid', 'row'] }, next: 'er3b', nextFlags: { aim: 1 },
  props: [['hFront', FRONT, F, { far: true }], ['hDoor0', FRONT + 6, F, { id: 'door', far: true }], ['slamp', 25, F, { far: true }], ['ambul', 25.5, F], ['planter0', 3, F]],
  setup(s) { s.player.hide = true; s.focus = { x: (FRONT + 8.5) * T, foot: F * T }; s.crow = s.addActor('crow', 32, 4, { fixed: true }); s.crow.pose('fly', -1, 14); s.crow.face = -1; },
  *enter(s) {
    const d = s.prop('door'); s.fadeTo = 0; for (let i = 0; i < 4; i++) { sfx('step', .35 + i * .15); yield .5; } d.n = 'hDoor1'; sfx('doors'); yield .6; sfx('step', .7); yield .5; sfx('step', .5); yield .9;
    yield* flyTo(s.crow, (FRONT + 10.4) * T, SIGN, 1.7, -14); d.n = 'hDoor0'; sfx('doors', .6); yield .8; s.crow.pose('look', 0); yield .5; s.crow.pose('caw', -1, 5); sfx('caw', .8); yield .6; s.crow.pose('back', 0); yield 1; s.leave('er3b'); yield 9;
  },
};

/** 남자가 주인공을 지나쳐 천 덮인 침상으로 간다. 맥을 짚은 채 한동안 기다리고, 늘어진 손을 침상 위에 올려 준다 */
function* visit(s) {
  const h = s.player, a = man(s), b = son(s), d = s.prop('door'); yield .7; d.n = 'erDoor1'; sfx('doors'); yield .5; a.x = DOOR * T; a.alphaTo = 1; yield .5; a.walk(12.5 * T, 62); yield 1.5; d.n = 'erDoor0'; sfx('doors', .5); yield .5;
  s.focus = { x: BED * T, foot: F * T }; yield 1.1; a.x = 24 * T; a.walk(WRIST, 66); yield () => a.x > 37 * T; yield () => a.x > 43.4 * T; s.focus = { get x() { return Math.min(a.x, (SON - 3) * T); }, foot: F * T };          // 동료도 주인공도 쳐다보지 않는다
  yield .8; s.lap = 0; h.pose = ['sitdown', 1]; yield .16; h.pose = ['sitdown', 0]; yield .2; h.pose = ['hold', 0]; yield .5; sfx('clink', .5); h.pose = null; h.auto = { x: STAND, v: 74 }; yield () => a.to === null; a.pose('stand', -1, 3); yield 1.3;
  a.pose('ease', 0); yield .1; a.pose('turn', 1); yield .12; a.pose('tired', 0); yield .16; a.pose('kneel', -1, 2); yield .7; a.pose('touch', -1, 2); s.hush = 1; yield 1.2; s.focus = { x: SON * T, foot: F * T + 4 }; yield 3.4;                                              // 맥을 기다리는 동안 다른 소리는 들리지 않는다
  a.pose('lift', 0); yield .3; b.pose('shroud', 2); a.pose('lift', 1); yield .4; a.pose('lift', 2); b.pose('shroud', 1); sfx('cloth', .5); yield 1.5; a.pose('kneel', -1, 2); yield 1; s.hush = 0;
  a.pose('tired', 0); yield .16; a.pose('turn', 1); yield .12; a.pose('ease', 0); yield .1; a.pose('stand', -1, 3); yield 1.1; s.focus = { x: (SON - 6) * T, foot: F * T }; yield .7; a.pose('turn', 0); yield .1; a.face = -1; a.pose('turn', 1); yield .1; a.pose('stand', -1, 3); yield 1; yield* s.say(a, '내 아들이 마지막에 무슨 말을 했지?', 2.4); yield .6; h.auto = null; h.face = 1; yield* s.say(h, '당신 아들은—', .25);
  sfx('bow'); for (let i = 0; i < 5; i++) { a.pose('draw' + aim(s, a), i); yield .11; } s.aimed = 1; yield .7; s.focus = { x: 31 * T, foot: F * T }; yield 2.3; s.focus = null; yield .9; begin(s);                                                   // 화살이 향한 쪽에 동료와 환자들이 누워 있다
}
const aim = (s, a) => { const p = s.player, t = s.target ??= [p.cx, p.foot - 26]; return aimed(Math.abs(t[0] - a.x), t[1] - (a.y - 74)); };
function begin(s) { s.flags.aim = 1; s.aimed = 1; s.from = s.player.cx; s.moved3 = 0; s.saved = true; ambience('chase'); }
export const er3b = {
  ...base, id: 'er3b', amb: 'dawn', next: 'er3b', nextFlags: { aim: 1 },
  setup(s) {
    setup(s); const a = s.addActor('apollo', SON, F, { fixed: true, alpha: 0, alphaTo: 0 }); a.x = WRIST; if (s.flags.aim) { s.player.place(STAND, F * T); s.player.face = 1; a.alpha = a.alphaTo = 1; a.face = -1; son(s).pose('shroud', 1); a.pose('draw5', 4); } else { sit(s); s.focus = { x: 9 * T, foot: F * T }; } bedOf(s).pose('mUp', -1, 1.4);
  },
  *enter(s) { s.fadeTo = 0; if (s.flags.aim) { begin(s); return; } yield* visit(s); },
  mark: s => s.flags._sees ? [DOOR, 9] : null,
  tick(s, dt) {
    const h = s.player, a = man(s), p = s.target; doze(s); footfall(s, a); for (const m of s.hearts) { m.v0 ??= m.vol; m.vol = s.hush ? 0 : m.v0; } if (!s.aimed) return;
    const k = Math.min(1, dt * 7), t = s.target ??= [h.cx, h.foot - 26]; t[0] += (h.cx - t[0]) * k; t[1] += (h.foot - 26 - t[1]) * k; a.pose('draw' + aim(s, a), 4); if (s.cutscene) return;                 // 한 걸음 움직이면 활 끝도 따라온다
    if (Math.abs(h.cx - s.from) > 20 && (s.moved3 += dt) > .55) s.once('sees', () => { s.mutter('나를 겨누고 있어. …여기서 떨어뜨려야 해.', 2.6); s.saved = 'used'; }); if (h.cx > 50.5 * T) { h.x -= 2; h.vx = 0; s.once('no', () => s.mutter('저쪽은 병동이야. 사람들이 있어.', 2)); }
    if (h.cx < 42 * T && s.flags._sees) s.once('run', () => { const b = bedOf(s); b.pose('mTalk', -1, 8); s.radio([inBed(b), '…뛰어, 멍청아!', 1.4]); }); if (h.cx < 9.5 * T && !s.out) { s.out = 1; s.prop('door').n = 'erDoor1'; sfx('doors'); } if (h.cx < DOOR * T + 8) s.leave('shops');
  },
  fore(ctx, cam, s) { bedside(ctx, cam, s); if (!s.aimed) return; const a = man(s), i = aim(s, a), k = Math.min(1, (s.pull = (s.pull || 0) + .01)); sight(ctx, cam, tipOf('apollo', 'draw' + i, 4, a.x, a.y, a.face), s.target, k, false, s.t); },
};
