// ③ 매표소 광장. 사람들 머리 위로 겨누던 활이, 텅 빈 매표소로 방향을 튼 주인공을 따라 돌아간다
import { F, T, duck, folk, rise, road, steps } from './common.js';
import { cool, drawWeld } from '../stage2/common.js';
import { Hunter } from '../../game/hunter.js';
import { Shaft } from '../../game/shaft.js';
import { cord, drawCord, peg } from '../../game/thread.js';
import { ambience, sfx } from '../../core/audio.js';

const W = 112, LT = 35.25, RT = 51.25, DK = 93, DX = DK * T + 84 / 1.5, HIT = [43 * T, F * T], p = road(W);
const far = (n, x, o) => [n, x, F, { far: true, ...o }];
const props = [far('tree0', .6), ['planter0', 7, F], far('pLamp', 9.5, { glow: [24, 12, 50, '#ffe0b0', .7] }), far('tree1', 12), ['kiosk', 23.6, F], ['tkPlinth', 33, F + .4, { far: true }], far('tkBooth', 38.8), ['tkPlinth', 49, F + .4, { far: true }], far('pLamp', 54.8, { glow: [24, 12, 50, '#ffe0b0', .7] }), far('tree0', 57.4), far('thWall0', 63.4), far('thGate', 71.4), far('thWall1', 84.4), far('dkDoor0', DK, { id: 'dock' }), far('thWall2', 100.6), ['planter1', 87.4, F], ['bench', 65.8, F]];
const horn = (s, x) => s.foes.find(f => f.c.near && Math.abs(f.home - x * T) < 9);

function* arrive(s) {                                                  // 사람들이 활과 주인공 사이에 서 있다. 휴관 현수막이 보인다
  const h = s.player, H = s.hunter; h.auto = { x: 7.6 * T, v: 162 }; yield 1; H.leap(430, 512, 230, .8); yield () => !h.auto; h.face = 1; yield () => H.st === 'land'; H.goal = H.X; yield .5; H.hold = true; H.cool = 0; H.draws(1.02); yield .8; for (const a of s.folk) { duck(a); yield .16; } yield 1; yield* s.say(h, '사람들 머리 위로 겨누고 있어. 여기선 안 돼.', 1.5);
  s.focus = { x: 50 * T, foot: 11.4 * T }; yield 2.8; yield* s.say(h, '야외공연장…. 휴관이라고 했지.', 1.4); yield .4; yield* s.say(h, '저 안이라면 아무도 없어.', 1.4); s.focus = null; yield .9; s.flags.plan = 1; s.saved = true;
}
/** 매표소 앞 바닥에 화살이 박히고, 늘어졌던 현이 악사의 발치까지 팽팽해진다 */
function* strike(s) {
  const h = s.player, H = s.hunter; s.flags.shot = 1; h.auto = { x: 38.4 * T, v: 120 }; s.focus = { x: 41 * T, foot: F * T }; H.hold = false; H.set('idle'); H.goal = 104; const t0 = s.t; yield .4; yield () => H.st === 'idle' && (Math.abs(H.goal - H.X) <= 46 || s.t > t0 + 4); H.eye = () => HIT; H.draws(1.02); H.wait = 1e9; yield .8; H.fixed = true; sfx('lock'); yield .4; const q = H.shoot({ goal: HIT, harmless: true, stay: 1, bare: true }); H.eye = null; H.goal = undefined; yield () => q.stuck; s.shake(3); s.string = { a: q.tail, k: 0 };
  yield .5; s.focus = { x: 47 * T, foot: F * T }; sfx('slack', .5); while (s.string.k < 1) { s.string.k = Math.min(1, s.string.k + .035); yield .02; } sfx('pluck'); s.string.hum = 1; s.fx.sparks(RT * T, F * T - 4, '#ffd66b', 14, 130); yield 1.3; s.focus = null; H.on = true; H.cool = 1.6; s.saved = true;                    // 황동 악사는 아직 움직이지 않는다
}
/** 하역문을 막은 용접 자국을 위에서 아래로 끊는다. 문이 열리는 순간 마지막 화살이 안으로 날아든다 */
function* cut(s) {
  const h = s.player, H = s.hunter, d = s.prop('dock'); s.flags.cut = 1; H.on = false; h.auto = { x: DX - 20, v: 90 }; yield () => !h.auto; h.face = 1; s.focus = { x: DX, foot: F * T }; yield .4; for (let i = 0; i < 40; i++) { h.pose = ['use', Math.floor(i / 3) % 2]; if (i % 4 === 0) sfx('weld'); s.arc = [DX, F * T - 66 + i * 1.35]; s.fx.sparks(DX, s.arc[1], i % 2 ? '#fff3b8' : '#ffb84a', 6, 150); yield .07; } s.arc = null; h.pose = null; d.n = 'dkDoor1'; s.hot = [DX, F * T - 36, 1]; sfx('clang', .7); yield .6;
  sfx('heavydoor'); s.shake(4); d.n = 'dkDoor2'; for (let i = 0; i < 9; i++) s.fx.dust(DX + (i - 4) * 11, F * T); H.away = [-30, 30]; H.eye = () => [DX, F * T - 56]; H.draws(1.02); H.wait = 1e9; yield .7; H.fixed = true; sfx('lock'); yield .3; H.shoot({ goal: [DX + 6, F * T - 58], harmless: true, bare: true, stay: 1, on: q => { q.alive = false; } }); yield .2; h.pose = ['land', 0]; yield .5; h.pose = null; yield .4; h.auto = { x: DX + 4, v: 120 }; yield () => !h.auto; h.hide = true; s.leave('dock'); yield 9;
}
export const plaza = {
  id: 'plaza', theme: 'dawn', skin: 'plaza', amb: 'chase', floor: F, rows: p.rows, start: [1.6, F], air: { sky: 1, layers: ['far', 'mid', 'hall'], hall: [57, 40] }, aura: '#4a3a66', fence: true, props, signs: [['thBanner', 71.6, F - 9.6, { far: true }]],
  cps: [[60.8, F], [83.6, F]], shutters: [['L', 85, 4, F - 1, true], ['R', 108, 4, F - 1, true]], arenas: [{ x0: 85, x1: 108, floor: F, L: 'L', R: 'R', waves: [[['w', 91.4, F - 9.8, 1], ['w', 104.4, F - 9.8, -1]], [['y', 103.4, F, -1], ['w', 94.4, F - 8, 1]]] }],
  foes: [['y', LT, F, 1], ['y', RT, F, -1], ['w', 77.8, F - 11.6, -1]],
  perches: [[65.8, F - 9.8], [77.8, F - 11.6], [87.4, F - 9.8], [91.4, F - 9.8], [96.5, F - 8], [104.4, F - 9.8], [25.4, F - 6.2], [43.2, F - 8.2], [67.8, F - 1.6, true], [71, F, true], [81.4, F, true], [89, F - 1.6, true], [94.4, F, true], [100.4, F, true], [105.4, F, true]],
  uses: [{ x: DX / T - .6, y: F, r: 2.2, h: 6.6, label: '용접 자국을 끊는다', when: s => s.cleared.has(0) && !s.flags.cut, act: s => s.run(cut(s)) }],
  mark: s => s.cleared.has(0) && !s.flags.cut ? [DX / T, 8.4] : null,
  setup(s) {
    s.hunter = new Hunter(s, 512, 'hall'); s.hunter.gone = true; folk(s, [['soul', 1, 11.2, -1], ['soul', 3, 13.8, -1], ['soul', 0, 15.4, 1], ['soul', 4, 18, -1]]); for (const f of s.foes) if (f.sleep) f.sleep(); const f = s.flags;
    if (s.cp >= 0) f.plan = f.shot = f.rang = 1; if (f.plan) { s.hunter.gone = false; s.hunter.on = !!f.shot; s.hunter.hold = !f.shot; for (const a of s.folk) duck(a); if (!f.shot) s.player.place(8 * T, F * T); }
    if (f.shot) { const q = Shaft.at(HIT[0], HIT[1], -22, 1, { bare: true, stay: 1 }); s.shots.push(q); s.string = { a: q.tail, k: 1 }; if (s.cp < 0) s.player.place(39 * T, F * T); } if (s.cp >= 0) s.foes = s.foes.filter(q => s.cp < 1 && q.home > 64 * T || Math.abs(q.home - LT * T) < 9); if (s.cleared.has(0)) s.foes = [];
  },
  *enter(s) { s.fadeTo = 0; if (s.flags.plan) { yield .2; return; } yield* arrive(s); },
  tick(s, dt) {
    const h = s.player, x = h.cx / T, f = s.flags, H = s.hunter; steps(s, dt); cool(s, dt); H.update(dt); if (s.string?.hum) s.string.hum = Math.max(0, s.string.hum - dt * .6); if (s.cutscene || h.dead) return; if (x > 24) for (const a of s.folk) rise(a);                    // 활이 돌아가자 사람들이 고개를 든다
    if (!f.shot && x > 29.4) { s.run(strike(s)); return; } const b = horn(s, RT); if (f.shot && !f.rang && x > RT + 2.7) { f.rang = 1; if (b) { b.face = 1; b.set('lock'); b.stir(); b.stT = b.c.lock - .9; b.ring = 0; sfx('cymbals'); s.shake(4); s.fx.sparks(b.cx + 26, F * T - 34, '#ffe6a0', 18, 220); } if (s.string) s.string.k = 0; }                    // 등 뒤에서 심벌즈가 울린다
    if (b?.st === 'off' && x > RT + 5) b.wake(s); if (f.shot && !H.away && x > 61) { H.away = [-30, 30]; H.set('idle'); }                    // 공연장 담이 높아 그가 보이지 않는다. 화살은 계속 날아온다
    if (x > 75) s.once('gate', () => s.mutter('정문은 사슬로 감아 놨네. …옆에 하역문이 있다.', 2.4)); if (s.arena?.wave === 1) { const a = horn(s, LT); if (a?.st === 'off') a.alive = false; }
  },
  under(ctx, cam, s) { const q = s.string; if (!q?.k) return; const b = [RT * T - 8, F * T - 3], k = q.k; drawCord(ctx, cam, cord(q.a, b, (1 - k) * 26, (q.hum || 0) * 3, s.t * 60), k > .98 ? .5 + (q.hum || 0) * .5 : .1); peg(ctx, cam, b, .3 + (q.hum || 0) * .6); },
  mid(ctx, cam, s) { drawWeld(ctx, cam, s); }, fore(ctx, cam, s) { s.hunter.drawAim(ctx, cam); },
};
