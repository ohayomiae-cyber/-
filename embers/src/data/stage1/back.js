// 야누스가 쓰러진 뒤 대합실로 돌아가는 길. 지나온 방을 거꾸로 걷는다. 싸움은 없고, 불이 켜진 역에서 승객들이 집으로 간다
import { TILE as T } from '../../game/tuning.js';
import { sfx } from '../../core/audio.js';
import platform from './platform.js';
import passage from './passage.js';
import track from './track.js';
import depot from './depot.js';
import stairs from './stairs.js';

/** 지도에서 전류를 끊고(^ → ~), cut 의 칸을 통로로 연다 [x, y0, y1, 글자] */
const calm = (rows, cut = []) => rows.map((r, y) => [...r].map((c, x) => { const q = cut.find(([a, y0, y1]) => a === x && y >= y0 && y <= y1); return q ? q[3] : c === '^' ? '~' : c; }).join(''));
/**
 * d: 지나온 방, o.start: 들어오는 자리, o.face: 들어올 때 보는 쪽, o.out(h): 다음 방으로 나갔는가, o.to: 다음 방, o.mark: 나가는 곳
 * o.souls: 집에 가는 승객 [x, 줄, 가는 곳, 겉모습], o.lines: 무전기에 대고 하는 말 [[x 를 지나면, 글]], o.cut: 새로 열린 문, o.down: 내려가기만 하는 방, o.ready(s): 방의 겉모습
 */
const back = (d, o) => ({
  ...d, id: d.id + 'Back', rows: calm(d.rows, o.cut), start: o.start, foes: [], squads: [], arenas: [], trains: [], shutters: [], rings: [], cps: [], hints: [], uses: o.uses || [], enter: undefined,
  lamps: d.lamps.map(([x, y]) => [x, y, 1]), mark: s => o.near && !o.near(s.player) ? null : o.mark,
  setup(s) { s.player.face = o.face ?? -1; s.fadeTo = 0; s.ct = 2.4; for (const [i, [x, row, to, k]] of o.souls.entries()) { const a = s.addActor('soul', x, row, { walkAnim: 'walk' + k, anim: 'stand' + k, alpha: .9, steps: i * 3 }); a.walk(to * T, 38 + i % 3 * 5); a.soul = 1; } o.ready?.(s); },
  tick(s, dt) {
    const h = s.player; for (const a of s.actors) if (a.soul && a.to === null) a.alphaTo = 0; if (s.cutscene) return;
    if (o.down && h.ground && !h.onRamp) s.map.ramps = s.map.ramps.filter(r => h.foot < Math.max(r.y0, r.y1) - 2);                        // 다 내려온 계단은 돌아서도 다시 오르지 않고 앞으로 지나간다
    if ((s.ct -= dt) < 0) { s.ct = 5.5; sfx('call', .5); } for (const [i, [at, line]] of (o.lines || []).entries()) if (at(h)) s.once(d.id + 'B' + i, () => s.radio(['h', line, 2.2]));            // 가는 내내 호출한다. 대답은 없다
    if (o.out(h)) s.leave(o.to);
  },
});
const left = x => h => h.cx < x * T;

export const stairsBack = back(stairs, {
  down: true, start: [3, 15], face: 1, to: 'depotBack', out: h => h.cx < 2 * T && h.foot > 44 * T, mark: [2.4, 40.4], near: h => h.foot > 43 * T,
  souls: [[24, 15, 2, 1], [33, 15, 2, 3], [50, 25, 22, 0], [30, 35, 40, 2], [36, 45, 20, 4], [48, 45, 30, 1]], lines: [[h => h.foot > 24 * T, '레버 하나로 다 올라갔다니까. 네 말이 맞았어.']],
  ready(s) { for (const k of ['A', 'B']) s.prop('t' + k).n = 'term1'; s.flags.boot = 1; },
});
export const depotBack = back(depot, {
  start: [145.6, 17], to: 'trackBack', out: left(1.6), mark: [2.4, 12.6], cut: [[113, 13, 16, 'k'], [100, 13, 16, 'k'], [59, 13, 16, 'k'], [44, 13, 16, 'k']],
  souls: [[126, 17, 114, 0], [84, 17, 98, 3], [70, 17, 62, 2], [24, 17, 11, 4]], lines: [[left(108), '…듣고 있다며.']], ready(s) { s.prop('door').n = 'cardoor1'; },
});
export const trackBack = back(track, {
  start: [149.6, 17], to: 'passageBack', out: left(1.6), mark: [2.4, 12.6], souls: [[118, 17, 72, 1], [96, 17, 72, 4], [54, 17, 10, 0], [40, 17, 10, 2], [32, 17, 10, 3]], lines: [[left(116), '선로까지 왔어. 조금만 기다려.']],
});
export const passageBack = back(passage, {
  start: [149.6, 17], to: 'platformBack', out: left(3), mark: [2.8, 12.4], souls: [[140, 17, 119, 2], [98, 17, 72, 0], [92, 17, 72, 3], [60, 17, 50, 1], [44, 17, 6, 4], [36, 17, 6, 0]], lines: [[left(104), '환승 통로야. 표시등 바뀌는 거 보이지.']],
  ready(s) { s.glassK = 1; for (const k of ['A', 'B']) s.prop('t' + k).n = 'term1'; for (const q of s.props) if (q.n === 'turn0') q.n = 'turn1'; for (let i = 0; i < 4; i++) { const a = s.addActor('soul', 126 + i * 4.4, 15.3, { behind: true, walkAnim: 'walk' + i, anim: 'stand' + i, alpha: .85 }); a.walk((i % 2 ? 145 : 123) * T, 26); } },
});
/** 승강장. 이번에는 왼쪽 계단이 정말로 대합실에 닿는다. 위에서 무전기 소리가 들린다 */
const pf = back(platform, {
  start: [46.8, 17], to: 'hallBack', out: h => h.cx < 1.3 * T && h.foot < 12 * T, mark: [2.4, 4.8], souls: [[30, 17, 26.9, 0], [36, 17, 26.9, 2], [22, 17, 26.9, 3]], lines: [[left(40), '승강장이야. 이제 이 계단만 올라가면 돼.']],
  ready(s) { s.prop('stick').hide = false; s.prop('door').n = 'door1'; },
});
export const platformBack = { ...pf, tick(s, dt) { const h = s.player; s.ct = 9; if (h.cx > 58.6 * T) { h.x = 58.6 * T - h.w / 2; h.vx = 0; } if (!s.cutscene) { s.rt = (s.rt ?? 1) - dt; if (s.rt < 0) { s.rt = 1.6; const d = Math.hypot(h.cx - 2 * T, h.foot - 8 * T); if (d < 620) sfx('call', Math.max(.05, .5 - d / 1300)); } } pf.tick(s, dt); } };
