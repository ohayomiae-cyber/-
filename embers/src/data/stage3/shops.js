// ② 병원 앞 상가. 첫 화살이 방금 지나친 약국 셔터에 꽂힌다. 아폴론은 건너편 옥상을 나란히 달리며 활을 겨눈다
import { F, H, T, aside, duck, flyTo, folk, road, steps } from './common.js';
import { Hunter } from '../../game/hunter.js';
import { Shaft } from '../../game/shaft.js';
import { Crow } from '../../game/strings.js';
import { glow } from '../../core/assets.js';
import { ambience, sfx } from '../../core/audio.js';

const W = 184, SHUT = 25.4, CANOPY = [10.9, F - 178 / 24], PERCH = [73.6, F - 5], p = road(W);
/** 차양: [그림, 첫 칸, 칸 수]. 위에 올라설 수 있고, 화살을 막아 준다 */
const AWN = [['awG8', 29, 8], ['awR8', 39, 8], ['awR8', 89, 8], ['awB8', 152, 8], ['awR6', 161, 6]], OVER = [120, 135, F - 7];
for (const [, x, n] of AWN) p.box(x, F - 5, x + n - 1, F - 5, '='); p.box(70, F - 5, 77, F - 5, '=').box(109, F - 5, 114, F - 5, '=').box(OVER[0], OVER[2], OVER[1], OVER[2], '=').box(100, F, 105, F + 1, '.');
const far = (n, x, o) => [n, x, F, { far: true, ...o }], lamp = x => far('slamp', x, { glow: [36, 8, 44, '#ffd9a0', .75] });
export const LEFT = [far('hFront', .5), far('hDoor0', 6.5, { id: 'door' }), far('sPharm', 19), far('sFlower', 29), far('sBake', 38.5), far('pole', 16.6), lamp(48.6), ['awG8', 28.8, F - 3.7], ['awR8', 38.8, F - 3.7]];
const props = [
  ...LEFT, ['planter1', 32, F], ['abFlow', 36.6, F], ['bins', 48, F], far('sFruit', 52), ['stall', 53.4, F], ['boxes0', 58.4, F], far('sBarber', 61.4), ['shelter', 69.8, F, { far: true }], ['rsign', 65.4, F, { far: true }],
  far('sMusic', 79.4), lamp(77.6), far('sSoup', 88.4), ['awR8', 88.8, F - 3.7], ['abSoup', 87.2, F], ['scooter', 93.4, F], ['barr', 97, F], ['cone', 98.9, F], ['cone', 106.2, F], ['barr', 107.4, F], far('pole', 95.4), ['truck', 109, F],
  ['bpier', 122, F, { far: true }], ['bpier', 131, F, { far: true }], ['brail', OVER[0], OVER[2] + 1], ['brail', OVER[0] + 8, OVER[2] + 1], far('sWash', 121.6), far('sTravel', 129), lamp(137), ['bins', 139, F], far('sSew', 141), ['planter0', 145, F], far('sBook', 152), ['awB8', 151.8, F - 3.7], far('sSnack', 160.6), ['awR6', 160.8, F - 3.7], ['postbox', 159, F], ['vend', 168.4, F], lamp(171), ['rsign', 174, F, { far: true }], ['planter1', 179, F]];
/** 화살이 늘어뜨린 금빛 현이 셔터 앞에 남는다 */
export const firstShaft = (o = {}) => Shaft.at(SHUT * T, F * T - 58, -31, 1, { stay: 1, ...o });

function* first(s) {                                                   // 첫 화살. 상인들이 몸을 숙이고, 건너편 옥상에 활을 든 그림자가 내려선다
  const h = s.player, H = s.hunter; s.flags.first = 1; s.flags.intro = 1; h.auto = { x: 32.4 * T, v: 150 }; const to = [SHUT * T, F * T - 58], dx = Math.cos(.541), dy = Math.sin(.541), q = new Shaft(to[0] - dx * 330, to[1] - dy * 330, dx, dy, { speed: 860, harmless: true, goal: to, stay: 1 }); s.shots.push(q); sfx('loose', .8); yield () => q.stuck; s.shake(5); sfx('clang', .8); s.fx.smoke(to[0], to[1], 10, ['#4a5a74', '#6c7a92', '#93a0b4']);
  s.focus = { x: (SHUT + 2) * T, foot: F * T }; for (const a of s.folk) if (a.x < 60 * T) duck(a); yield () => !h.auto; h.face = -1; yield 1.3; s.focus = { x: 30 * T, foot: 9.6 * T }; yield .55; H.leap(-60, 250); yield () => H.st === 'idle'; yield 1.1; s.focus = null; h.face = 1; yield .75; yield* s.say(h, '…따라온다. 그래, 병원에서만 떨어져라.', 1.3);
  H.on = true; H.cool = .9; H.side = 110; ambience('chase'); s.saved = true;
}
function* omen(s) {                                                    // 병원 지붕에 앉아 있던 까마귀가 앞질러 가 정류장에 내려앉는다
  const H = s.hunter, c = s.crow; H.on = false; c.gone = false; c.x = s.cam.x - 40; c.y = 7 * T; s.focus = { x: 69 * T, foot: 14.6 * T }; yield* flyTo(c, PERCH[0] * T, PERCH[1] * T, 1.25, 20); c.face = -1; c.pose('back', 0); yield .5; c.pose('look', 0); yield .35; sfx('caw'); s.bright = 1; for (const f of [0, 1, 2, 1, 2, 1]) { c.pose('spread', f); yield .13; } yield .3; s.bright = 0;         // 날개 안쪽의 금빛 깃
  c.gone = true; s.flags.omen = 1; const f = s.foes.find(f => f.lead); if (f) { f.spawning = 0; f.face = -1; f.cd = .5; } s.focus = null; H.on = true; H.cool = 1.4;
}
export const shops = {
  id: 'shops', theme: 'dawn', skin: 'street', amb: 'chase', floor: F, rows: p.rows, start: [9, F], air: { sky: 0, layers: ['far', 'mid', 'row'] }, aura: '#4a3a66', pool: '#7a5a86', bare: [[29, 38, F - 5], [39, 48, F - 5], [70, 78, F - 5], [89, 98, F - 5], [109, 115, F - 5], [OVER[0], OVER[1] + 1, OVER[2]], [152, 160, F - 5], [161, 167, F - 5]], props,
  cps: [[50.6, F], [86.4, F], [127.4, F]], foes: [['w', PERCH[0], PERCH[1], -1], ['w', 104, F - 8.4, -1], ['w', 123.4, F - 8.4, -1], ['w', 131.6, F - 8.4, -1], ['w', 144, F - 6.7, -1], ['w', 157.4, F - 6.7, -1], ['w', 164, F - 6.7, -1]],
  perches: [[PERCH[0], PERCH[1]], [64.8, F - 6.7], [83.4, F - 6.7], [92, F - 6.7], [104, F - 8.4], [112, F - 5], [123.4, F - 8.4], [131.6, F - 8.4], [144, F - 6.7], [157.4, F - 6.7], [164, F - 6.7], [172, F - 8.6], [57, F - 2.6, true], [59.8, F - 3, true], [68, F, true], [79, F, true], [85, F, true], [98.4, F - 2, true], [109, F - 2, true], [117, F, true], [126, F, true], [137, F, true], [146.6, F - 1.6, true], [150, F, true], [160, F - 3, true], [169.6, F - 4.1, true], [175, F, true]],
  setup(s) {
    s.hunter = new Hunter(s, 420); s.crow = s.addActor('crow', CANOPY[0], CANOPY[1], { fixed: true }); s.crow.pose('perch', 0); s.foes[0].lead = 1;
    folk(s, [['vendor', 1, 34.6, -1], ['vendor', 0, 44, -1], ['soul', 1, 47.2, -1], ['vendor', 2, 56, -1], ['soul', 3, 66.6, 1], ['soul', 0, 82, -1], ['soul', 4, 91, 1], ['soul', 2, 148, -1], ['vendor', 0, 163.6, -1]]);
    if (s.flags.first) { s.shots.push(firstShaft()); s.hunter.on = true; for (const a of s.folk) if (a.x < 60 * T) duck(a); } else s.hunter.gone = true; if (s.cp >= 0) { s.crow.gone = true; s.foes = s.foes.filter(f => f.cx > s.cps[s.cp].x - 60 && !(s.flags.omen && f.lead)); } if (!s.flags.omen && s.cp < 1) { const f = s.foes.find(f => f.lead); if (f) f.spawning = 1e9; }
  },
  *enter(s) {
    const h = s.player, d = s.prop('door'); s.fadeTo = 0; if (s.flags.first) { yield .2; return; } d.n = 'hDoor1'; sfx('doors'); h.auto = { x: 13.4 * T, v: 162 }; yield .5; s.crow.pose('look', 0); yield () => !h.auto; aside(s, function* () { d.n = 'hDoor0'; sfx('doors', .4); yield .3; yield* flyTo(s.crow, 40 * T, 2 * T, 1.6, 10); s.crow.gone = true; }());
  },
  tick(s, dt) {
    const h = s.player, x = h.cx / T, H = s.hunter; steps(s, dt); H.update(dt); if (s.crow && !s.crow.gone && !s.actors.includes(s.crow)) s.actors.push(s.crow); for (const a of s.folk) if (s.flags.first && !a.low && Math.abs(a.x - h.cx) < 9 * T) duck(a); if (s.cutscene || h.dead) return;
    if (!s.flags.first) { if (x > 30.4) s.run(first(s)); return; } if (!s.flags.omen && s.cp < 1 && x > 61.4) { s.run(omen(s)); return; } H.volley = x > 116 ? 2 : 1; if (x > W - 3.4) { H.on = false; s.leave('plaza'); }
  },
  mark: s => s.flags.first ? null : [40, 11.4],
  fore(ctx, cam, s) { s.hunter.drawAim(ctx, cam); if (s.bright) { ctx.globalCompositeOperation = 'lighter'; glow(ctx, s.crow.x - cam.x, s.crow.y - 16 - cam.y, 70, '#d9992b', .8); ctx.globalCompositeOperation = 'source-over'; } },
};
