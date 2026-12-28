// 점검 승강기를 타고 내려가는 동안, 관제실과의 무전으로 스테이지 직전의 상황을 듣는다. 같은 조의 동료도 함께 탄다
import { TILE as T } from '../../game/tuning.js';
import { Plan } from '../plan.js';
import { sfx } from '../../core/audio.js';
import { glow, text } from '../../core/assets.js';
import { view, U } from '../../core/view.js';

const F = 17, W = 40, CX = 20 * T, p = new Plan(W, 21).box(0, F, W - 1, 20, '#');
export default {
  id: 'lift', theme: 'tunnel', calm: true, amb: 'metro', floor: F, rows: p.rows, start: [18.7, F], band: 99, next: 'start', aura: '#5a3a1c',
  *enter(s) {
    const h = s.player, r = { get cx() { return h.cx + 14; }, get foot() { return h.foot; }, get top() { return h.foot - 62; }, radio: true }; h.face = 1; const m = s.addActor('pal', 21.6, F, { face: -1 }); s.depth = 0; s.v = 120; s.focus = { x: CX, foot: F * T }; s.bars = 1; s.snap(); s.fade = 1; s.fadeTo = 0; sfx('lift'); yield 1; sfx('static'); yield .4;
    yield* s.say(r, '관제실입니다. 종점역 4번 승강장, 문 열림 표시가 방금 또 켜졌습니다.', 1.6); yield* s.say(h, '거기 전원은?', .9); yield* s.say(r, '차단되어 있습니다. 사고로 폐쇄된 뒤로 열차도 사람도 들어간 기록이 없습니다.', 1.9);
    yield .3; sfx('train'); s.shake(2); yield .9; m.face = 1; m.pose('look', 0); yield* s.say(h, '…방금 열차 소리 났는데.', 1.2); m.face = -1; m.pose('idle'); yield* s.say(m, '나도 들었어.', 1); sfx('static'); yield .5; yield* s.say(r, '그럴 리가 없습니다. 오늘 운행은… 끝…', .8); sfx('static'); s.dim = 1; yield .7; s.dim = 0; yield .3; s.dim = 1; yield .25; s.dim = 0; yield .5;
    yield* s.say(h, '관제실?', .9); m.pose('up', 0); yield .5; s.v = 26; sfx('lift'); yield .9; s.v = 0; s.shake(3); sfx('shutter'); yield .6; s.fadeTo = 1; yield .7; s.leave('start'); yield 9;
  },
  tick(s, dt) { s.sp = (s.sp ?? 0) + (s.v - (s.sp ?? 0)) * Math.min(1, dt * 2); s.depth = (s.depth || 0) + s.sp * dt; if (Math.random() < dt * s.sp / 60) s.fx.sparks(CX + (Math.random() < .5 ? -62 : 62), 8 * T, '#ffd9a0', 2, 80); },
  under(ctx, cam, s) {
    const d = s.depth || 0, x0 = CX - cam.x, y0 = F * T - cam.y, W_ = view.ww, H = view.wh, f = (c, x, y, w, h) => { ctx.fillStyle = c; ctx.fillRect(x, y, w, h); }; f('#131b1e', 0, 0, W_, H + 2);
    for (let i = -1; i < H / 40 + 2; i++) { const y = i * 40 - d % 40, k = Math.floor(d / 40) + i; f('#0b1113', 0, y, W_, 2); f('#1b2528', 0, y + 2, W_, 1); for (let x = -40 + (k & 1) * 40; x < W_; x += 80) f('#0b1113', x + 20, y, 2, 40); if (((k % 7) + 7) % 7 === 3) { f('#2a2016', x0 - 124, y + 10, 34, 14); f('#c99e38', x0 - 122, y + 12, 30, 10); text(ctx, 'B' + Math.max(1, Math.floor(k / 7) + 2), x0 - 107, y + 11, { font: 'Galmuri9', color: '#17120a', outline: '', align: 'center' }); } if (((k % 5) + 5) % 5 === 1) { f('#e8d9a0', x0 + 100, y + 8, 5, 18); ctx.globalCompositeOperation = 'lighter'; glow(ctx, x0 + 102, y + 17, 46, '#6f6a48', .8); ctx.globalCompositeOperation = 'source-over'; } }
    for (const s_ of [-1, 1]) { f('#05080a', x0 + s_ * 74 - 6, 0, 12, H); f('#414e5a', x0 + s_ * 74 - 4, 0, 8, H); f('#657682', x0 + s_ * 74 - 4, 0, 2, H); f('#0a1013', x0 + s_ * 22, 0, 3, y0 - 118); }                 // 레일과 쇠줄
    const L = x0 - 62, T_ = y0 - 118; f('#05080a', L - 3, T_ - 10, 130, 131); f(s.dim ? '#2a2622' : '#5a4c3a', L, T_, 124, 118); for (let x = 0; x < 124; x += 21) f(s.dim ? '#1f1c1a' : '#463a2d', L + x, T_, 2, 118); f('#657682', L, T_ + 62, 124, 3); f('#28313b', L, T_ + 65, 124, 1); f('#28313b', L - 3, T_ - 10, 130, 9); f('#c99e38', L - 3, T_ - 3, 130, 3); for (let x = 0; x < 130; x += 14) f('#12151a', L - 3 + x, T_ - 3, 7, 3); f(s.dim ? '#4a4538' : '#fff0b0', L + 40, T_ + 2, 44, 4);
    f('#28313b', L - 3, y0, 130, 8); f('#8fa3aa', L - 3, y0, 130, 2); f('#05080a', L - 3, y0 + 8, 130, 3); f('#05080a', 0, y0 + 11, 0, 0); f('#1b2329', L + 100, T_ + 34, 14, 24); f('#0c0f0c', L + 102, T_ + 36, 10, 9); text(ctx, '▼', L + 107, T_ + 35, { font: 'Galmuri7', color: '#ff9a3a', outline: '', align: 'center' }); f(s.dim ? '#c4432f' : '#27b37f', L + 105, T_ + 50, 4, 4);
    if (!s.dim) { ctx.globalCompositeOperation = 'lighter'; glow(ctx, x0, T_ + 30, 96, '#7a5a28', .9); ctx.globalCompositeOperation = 'source-over'; }
  },
  props: [], lamps: [],
};
