// 첫 보스: 마지막 역장, 야누스
import { JANUS as J } from './tuning.js';
import { drawSign } from './foes.js';
import { anchor, drawChar, drawProp, glow } from '../core/assets.js';
import { U } from '../core/view.js';
import { sfx } from '../core/audio.js';

const sign = Math.sign, abs = Math.abs, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), ease = k => 1 - (1 - k) ** 2, toward = (v, to, d) => v < to ? Math.min(to, v + d) : Math.max(to, v - d);
const STEP = { walk: 8, run: 14 }, TURN = .21, RISE = .24;       // 한 장에 나아가는 거리(그림의 디딘 발과 같다), 돌아서기와 일어서기에 걸리는 시간
/** 시간표: at(t, [끝나는 시각, 장면], …) */
const at = (t, ...rows) => { for (const [end, f] of rows) if (t < end) return f; return rows.at(-1)[1]; };
export class Janus {
  name = '마지막 역장, 야누스'; patient = true; vx = 0; face = 1; t = 0; st = 'idle'; stT = 0; flash = 0; hp = J.hp; hpLag = J.hp; max = J.hp; phase = 1; alive = true; hidden = 0; cd = .8; crowd = null; fists = []; side = 0; ghosts = []; n = 0; doorsOpen = false; doorGlow = [0, 0]; dist = 0; tw = 0; prev = 'idle';
  look = 'janus'; broke = 0; deadT = 0;                    // look: 지금 입은 모습(janus2 = 2페이즈), broke: 첫 체력 줄이 깨진 뒤 흐른 시간
  sore = 0; burst = 0;                                        // sore: 이어서 맞은 정도. 빈틈에서는 쌓이기만 하고, 몸을 일으킨 뒤에도 곁에 붙어 있으면 떨쳐 낸다, burst: 떨쳐 낸 뒤 퍼지는 고리
  bit = 0; alert = 0; jolt = 0; lost = null; lostIn = .6; prey = null;        // bit: 다시 물 수 있을 때까지, alert: 막아 낸 눈빛, jolt: 등을 받혀 움찔, lost: 문으로 뛰어든 승객, prey: 공중에서 노리는 주인공
  z = 0; vz = 0; up = 0; leapCd = 1.5; sign = null;        // z: 바닥에서 뜬 높이, up: 주인공이 떠 있던 시간, sign: 승객이 나올 자리의 표시
  /** arena: {x0, x1, y} px */
  constructor(x, arena) { this.w = J.w; this.h = J.h; this.a = arena; this.x = x - J.w / 2; this.mid = (arena.x0 + arena.x1) / 2; }
  get cx() { return this.x + this.w / 2; } get cy() { return this.y + this.h / 2; } get foot() { return this.a.y - this.z; } get y() { return this.foot - this.h; }
  set(s) { this.prev = this.st; this.st = s; this.stT = 0; }
  /** 돌아서기: 뒤 얼굴이 먼저 보고 몸이 따라 돈다 */
  turn(dir) { if (dir && dir !== this.face && this.tw <= 0) { this.face = dir; this.tw = TURN; this.vx = 0; } }
  get side_() { return this.tw > TURN * .64 ? -this.face : this.face; }
  /** 두 얼굴이 양쪽을 모두 보는 동안은 무엇이든 막아 낸다 */
  get guarded() { return this.st === 'arms' || this.st === 'shift'; }
  canHook() { return this.alive && !this.hidden && this.bit <= 0; }
  hookAt() { return { x: this.cx, y: this.cy - 6 }; }
  /** 케우스에 물렸다: 막지 못하면 주인공이 끌려가 강타한다. 뛰어오른 동안 물리면 바닥으로 끌려 내려와 집게가 박힌다 */
  onHook(stage) {
    if (this.guarded) { this.parry(stage, stage.player.cx); return 'back'; } this.bit = J.bite;
    if (this.st === 'leap' && this.z > 6) { this.set('fall'); this.vz = -520; this.vx = 0; this.box = null; this.leapCd = 4; stage.shake(4); stage.freeze(.06); sfx('strap'); } return 'zip';
  }
  /** 막아 내면 두 눈과 두 문이 함께 번쩍인다 */
  parry(stage, from) { const s = sign(from - this.cx) || 1; sfx('deny'); this.alert = .5; if (this.st === 'arms') this.doorGlow = [2, 2]; stage.fx.sparks(this.cx + s * 14, this.cy, '#ffd9a0', 10); }

  hurt(n, kx, ky, { heavy = false, stage, from = 0 }) {
    if (this.hidden || !this.alive) return 'block'; if (this.guarded) { this.parry(stage, from); return 'block'; }
    const back = this.st === 'stuck' && sign(from - this.cx) !== this.face; n = Math.round(n * (this.st === 'daze' ? 1.4 : back ? 1.5 : 1)); this.hit(n, stage, heavy || back); this.sore += n; if (this.alive && !this.z && this.sore >= J.poise && ['idle', 'wind', 'land', 'ticket', 'center'].includes(this.st)) this.scorn(); return 'hit';
  }
  /** 붙어서 계속 때리면 두 얼굴이 함께 눈을 뜨고, 팔을 벌려 떨쳐 낸다 */
  scorn() { this.sore = 0; this.set('scorn'); this.done = false; this.vx = 0; this.tw = 0; this.box = null; this.alert = .5; sfx('strap'); sfx('lock', .7, .7); }
  hit(n, stage, big) {
    const half = this.max / 2, over = this.phase === 1 && this.hp - n <= half; this.hp = Math.max(over ? half : 0, this.hp - n); this.flash = .08; stage.fx.pop(this.cx, this.y - 6, n, big ? '#7fe8d6' : '#eafff6'); sfx('hit');
    if (!this.hp) { this.alive = false; this.crowd = null; this.fists = []; stage.freeze(.28); stage.shake(7); sfx('crack'); stage.onBossDown(); }
    if (over) this.awaken(stage);
  }
  /** 첫 체력 줄이 깨졌다: 하던 일을 모두 멈추고 뒤쪽 얼굴을 움켜쥔다 */
  awaken(stage) {
    this.phase = 2; this.set('shift'); this.tw = this.vx = 0; this.sign = this.box = this.pull = null; this.fists = []; this.lost = null; if (this.crowd) { for (let i = 0; i < this.crowd.n; i++) stage.fx.smoke(this.crowd.x - this.crowd.dir * i * 20, this.a.y - 30, 6); this.crowd = null; } stage.gateLamp(0, 0);
    stage.freeze(.16); stage.shake(6); sfx('crack'); stage.msg = null;
  }
  /** 케우스 머리가 반대편 문에서 나와 뻗는 중. 닿으면 true */
  snaked(f, dir, stage) {
    if (!this.alive || this.hidden || this.st === 'shift' || abs(f.x - this.cx) > 20) return false; const open = this.st === 'arms'; stage.fx.spark(f.x, f.y); stage.fx.sparks(f.x, f.y, '#7fe8d6', 16); stage.freeze(.1); stage.shake(5);
    if (open) { stage.flags.turned = 1; this.lost = null; this.set('daze'); this.face = -dir; this.vx = dir * 40; sfx('wrong'); this.hit(30, stage, true); } else this.hit(12, stage, false); return true;
  }

  update(dt, stage) {
    const p = stage.player; this.t += dt; this.stT += dt; this.flash = Math.max(0, this.flash - dt); this.tw = Math.max(0, this.tw - dt); for (const k of ['bit', 'alert', 'jolt']) this[k] = Math.max(0, this[k] - dt); this.hpLag += (this.hp - this.hpLag) * Math.min(1, dt * 3); this.doorGlow = this.doorGlow.map(g => Math.max(0, g - dt * 1.6)); this.sore = Math.max(0, this.sore - dt * 14); this.burst = Math.max(0, this.burst - dt);
    if (this.z > 0 && (this.st !== 'leap' || !this.alive)) { this.vz -= 1500 * dt; this.z = Math.max(0, this.z + this.vz * dt); if (!this.z && this.st === 'fall') { this.vz = 0; this.set('stuck'); this.hung = .5; sfx('heavy'); sfx('punch'); stage.shake(7); for (const o of [-26, 0, 26]) stage.fx.dust(this.cx + o, this.a.y); stage.fx.tickets(this.cx + this.face * 40, this.a.y - 10, 12); } }
    if (this.sign && (this.sign.t += dt) > this.sign.T) this.sign = null; this.leapCd -= dt; this.up = !p.ground && this.a.y - p.foot > 36 ? this.up + dt : Math.max(0, this.up - dt * 2);
    this.ghosts = this.ghosts.filter(g => (g.l -= dt) > 0);
    if (!this.alive) { this.deadT += dt; return; } if (this.phase === 2) this.broke += dt; if (this.look === 'janus2' && !this.hidden && Math.random() < dt * 18) stage.fx.ember(this.cx + (Math.random() - .5) * 40, this.foot - 8 - Math.random() * 60); if (p.dead) { this.sign = null; this.vx = 0; if (this.st !== 'arms' && this.st !== 'idle') this.set('idle'); this.crowd = null; this.fists = []; return; }
    this.prey = this.st === 'hop' || this.st === 'leap' && this.stT < this.rise ? { x: p.cx, y: p.cy, on: !p.ground, k: this.st === 'leap' ? 1 : Math.min(1, this.stT / .4) } : null; this.think(dt, stage, p); this.runLost(dt, stage); const x = this.x; this.x = Math.max(this.a.x0 + 4, Math.min(this.a.x1 - this.w - 4, x + this.vx * dt)); this.dist += abs(this.x - x); this.runCrowd(dt, stage, p); this.runFists(dt, stage, p);
    if ((abs(this.vx) > 200 || abs(this.vz) > 200 && this.st === 'leap') && (this.gt = (this.gt || 0) + dt) > .055) { this.gt = 0; this.ghosts.push({ x: this.cx, y: this.foot, a: this.pose(), f: this.side_, l: .2, look: this.look }); }
  }
  think(dt, stage, p) {
    const dx = p.cx - this.cx, d = abs(dx), low = this.hp < this.max * (this.phase === 1 ? .75 : .25);
    switch (this.st) {
      case 'idle': {
        if (d > 14) this.turn(sign(dx)); this.vx = this.tw > 0 ? 0 : toward(this.vx, d > (abs(this.vx) > 20 ? 128 : 162) ? this.face * 60 : 0, 420 * dt);
        if (this.tw > 0) return;
        if (this.up > .28 && this.leapCd <= 0 && d < 190) { this.set('hop'); this.vx = 0; sfx('strap'); return; }          // 주인공이 오래 떠 있으면 낚아채러 뛴다
        if (this.stT > this.cd) { this.n++; if (this.phase === 2 && this.n % 3 === 1) this.set('center'); else if (this.n % 2 || d > 230) { this.set('ticket'); this.done = false; } else this.wind(low ? 2 : 1); } return;
      }
      case 'shift':                                                     // 움켜쥔 채 떨다가 터져 나온다. 그동안은 맞지 않는다
        this.vx = 0; if (this.z > 0) { this.stT = 0; return; }
        if (this.look === 'janus' && this.stT > .8) {
          this.look = 'janus2'; stage.freeze(.12); stage.shake(9); sfx('crack'); sfx('seal'); stage.fx.wave(this.cx, this.cy); stage.fx.smoke(this.cx, this.cy, 16, ['#160c16', '#702030', '#c63628']); 
          if (d < 130 && !p.dead) { const s = sign(dx) || 1; p.snake.release(); p.dashT = 0; p.atk = null; p.vx = s * 250; p.vy = -180; p.cut = false; p.ground = false; p.lock = .28; }
        }
        if (this.stT > 1.9) this.set('center'); return;
      case 'hop': {                                                     // 웅크렸다가, 그 순간 주인공이 있는 높이까지 뛴다
        this.vx = 0; if (this.stT > .06 && this.stT < .24 && d > 14) this.turn(sign(dx)); if (this.tw > 0) { this.stT = Math.min(this.stT, .06); return; } if (this.stT < (low ? .4 : .48)) return;
        const Z = clamp(this.a.y - p.cy - 80, 26, 112), T = this.rise = .2 + Z * .0011; this.vz = 2 * Z / T; this.gz = this.vz / T; this.vx = clamp((p.cx + clamp(p.vx * .14, -34, 34) - this.face * 24 - this.cx) / (T + .03), -420, 420); this.done = this.snap = false; this.leapCd = low ? 3 : 4.4; this.set('leap'); sfx('dash'); stage.fx.dust(this.cx, this.a.y); return;
      }
      case 'leap': {
        const T = this.rise, hang = this.stT > T && this.stT < T + .1; this.vz -= this.gz * (hang ? .15 : 1.1) * dt * (this.stT < T ? 1 / 1.1 : 1); this.z += this.vz * dt; if (this.stT > T) this.vx *= 1 - 7 * dt;
        const q = anchor('janus', ...this.pose(), 'tip'), tx = this.cx + q[0] * this.face, ty = this.foot + q[1]; if (!this.snap && this.stT > T) { this.snap = true; sfx('punch'); stage.fx.spark(tx, ty + 8); stage.fx.tickets(tx, ty, 6); stage.shake(2.5); }
        const y0 = ty - 12, y1 = Math.min(ty + 40, this.a.y - 50), b = this.box = { x: tx - 16, y: y0, w: 32, h: y1 - y0 };                 // 바닥에 서 있으면 닿지 않는 높이까지만
        if (!this.done && this.stT > T * .3 && this.stT < T + .1 && b.h > 0 && stage.overlap(b, p) && p.damage(J.leap, this.face, stage)) { this.done = true; if (this.stT < T) { this.stT = T; this.vz *= .25; } }
        if (this.stT > T + .1 && this.z <= 0) { this.z = this.vz = this.vx = 0; this.box = null; this.set('land'); sfx('heavy'); stage.shake(4); for (const o of [-22, 22]) stage.fx.dust(this.cx + o, this.a.y); } return;
      }
      case 'land': this.vx = 0; if (this.stT > J.land) { this.set('idle'); this.cd = low ? .15 : .3; if (d > 14) this.turn(sign(dx)); } return;             // 집게로 바닥을 짚은 채 숨을 고른다
      case 'ticket':                                                    // 표를 끊으면 그쪽 개찰구에 초록불
        this.vx = 0; if (!this.done && this.stT > .42) { this.done = true; this.side = Math.random() < .5 ? -1 : 1; sfx('punch'); stage.fx.tickets(this.cx + this.face * 30, this.y - 10); stage.gateLamp(this.side, 1); setGreen(); this.sign = { x: this.side < 0 ? this.a.x0 + 26 : this.a.x1 - 26, dir: -this.side, t: 0, T: .9 }; sfx('arrive'); }
        if (this.stT > .85) { this.set('gone'); stage.fx.tickets(this.cx, this.cy, 26); stage.fx.smoke(this.cx, this.cy, 20, ['#1f1b38', '#4a4478', '#cfc9ac']); this.hidden = 1; this.crowdIn = .38; } return;
      case 'gone':
        this.vx = 0; if (this.crowdIn > 0 && (this.crowdIn -= dt) <= 0) { const x = this.side < 0 ? this.a.x0 : this.a.x1; this.crowd = { dir: -this.side, x, n: 5, t: 0 }; sfx('crowd'); stage.shake(2); this.x = x - this.w / 2 + this.side * 160; }
        if (this.crowd) { this.face = -this.side; this.x = this.crowd.x - this.w / 2 + this.side * (5 * 20 + 52); if ((this.cx - (this.side < 0 ? this.a.x0 : this.a.x1)) * -this.side > 14) { this.hidden = 0; this.set('chase'); } } return;
      case 'chase':                                                     // 무리 맨 뒤에 따라온다
        this.vx = this.face * 262; if ((this.cx - p.cx) * this.face > -96 || (this.face > 0 ? this.a.x1 - this.cx : this.cx - this.a.x0) < 60) { this.wind(low ? 2 : 1); } return;
      case 'wind': this.vx *= 1 - 12 * dt; if (this.stT > .46) { this.set('snip'); this.done = false; this.vx = this.face * 440; sfx('heavy'); } return;
      case 'snip': {
        if (this.stT > .12) this.vx *= 1 - 16 * dt; const b = this.box = { x: this.face > 0 ? this.cx : this.cx - 92, y: this.foot - 78, w: 92, h: 70 }; if (this.stT < .16 && !this.done && stage.overlap(b, p) && p.damage(J.dmg, this.face, stage)) this.done = true;
        if (this.stT > .24) { this.box = null; if (--this.combo > 0) { this.set('wind'); this.stT = .12; if (abs(p.cx - this.cx) > 14) this.turn(sign(p.cx - this.cx)); } else { this.set('stuck'); sfx('punch'); stage.shake(3); stage.fx.dust(this.cx + this.face * 50, this.foot); } } return;
      }
      case 'scorn':                                                     // 웅크린 채 두 눈이 타오르면 물러설 때다
        this.vx = 0; if (this.stT < .5) { this.alert = Math.max(this.alert, .3 + this.stT * .5); return; }
        if (!this.done) { this.done = true; this.burst = .3; sfx('heavy'); sfx('seal', .7, 1.3); stage.shake(6); stage.freeze(.04); stage.fx.tickets(this.cx, this.cy, 14); for (const s of [-1, 1]) for (let i = 0; i < 3; i++) stage.fx.dust(this.cx + s * (20 + i * 22), this.a.y); const b = { x: this.cx - 88, y: this.foot - 86, w: 176, h: 86 }, s = sign(dx) || 1; if (stage.overlap(b, p) && p.damage(J.scorn, s, stage)) { p.vx = s * 330; p.vy = -190; } }
        if (this.stT > .92) { this.set('idle'); this.cd = low ? .1 : .3; } return;
      case 'fall': this.vx = 0; return;                                  // 케우스에 끌려 떨어지는 중
      case 'stuck': this.vx *= 1 - 12 * dt; if (this.stT > J.stuck + (this.hung || 0)) { this.hung = 0; this.set('rise'); } return;
      case 'rise': this.vx = this.face * 20 / RISE; if (this.stT > RISE) { this.vx = 0; if (this.sore > 26 && d < 80 && p.foot > this.y) { this.scorn(); return; } this.set('idle'); this.cd = low ? .12 : .36; if (d > 14) this.turn(sign(dx)); } return;        // 앞발은 제자리에 두고 몸이 그 위로 온다
      case 'center': {                                                  // 두 문 사이로 걸어가 팔을 벌린다
        const m = this.mid - this.cx; if (abs(m) > 6) { this.turn(sign(m)); this.vx = this.tw > 0 ? 0 : toward(this.vx, this.face * Math.min(210, 40 + abs(m) * 3), 900 * dt); return; }
        this.vx = 0; this.turn(1); if (this.tw <= 0) { this.set('arms'); this.k = 0; this.next = 1.1; this.doorsOpen = true; this.doorGlow = [1, 1]; stage.openDoors(true); sfx('seal'); stage.shake(4); this.lostIn = .55; } return;
      }
      case 'arms':                                                      // 문 너머로 주먹을 보낸다
        this.vx = 0; this.next -= dt; if (this.pull) { this.pull.t += dt; if (!this.pull.out && this.pull.t > .5) { this.pull.out = true; const s = this.pull.s, x = s < 0 ? this.a.x1 : this.a.x0; this.doorGlow[s < 0 ? 0 : 1] = 1; this.doorGlow[s < 0 ? 1 : 0] = 1; this.fists.push({ x, dir: s, y: this.a.y - (this.pull.high ? 66 : 20), t: 0 }); sfx('dash'); } if (this.pull.t > .8) this.pull = null; }
        else if (this.next <= 0) { if (this.k >= (low ? 7 : 5)) { this.set('idle'); this.cd = .2; this.n = 1; return; } this.k++; this.pull = { s: this.k % 2 ? (Math.random() < .5 ? -1 : 1) : -(this.last || 1), high: Math.random() < .32, t: 0 }; this.last = this.pull.s; this.next = low ? .28 : .5; sfx('strap'); } return;
      case 'daze': this.pull = null; this.vx *= 1 - 5 * dt; if (this.stT > J.daze) { this.set('idle'); this.cd = .3; this.n = 1; } return;
    }
    function setGreen() { sfx('green'); }
  }
  wind(n) { this.combo = n; this.set('wind'); this.vx *= .3; sfx('strap'); }
  /** 길을 잃은 승객 하나가 문으로 뛰어들어 반대편 문에서 나오고, 비어 있는 등을 들이받는다. 케우스를 같은 길로 보내 볼 때까지 되풀이된다 */
  runLost(dt, stage) {
    if (this.st !== 'arms') { if (this.lost) { stage.fx.smoke(this.lost.x, this.a.y - 26, 10); this.lost = null; } return; } if (this.jolt > 0 && !this.lost) return;
    const c = this.lost, V = 236; if (!c) { if (!stage.flags.turned && (this.lostIn -= dt) <= 0) { const s = stage.player.cx < this.cx ? -1 : 1; this.lost = { s, x: s < 0 ? this.a.x0 + 118 : this.a.x1 - 118, t: 0, k: this.t * 7 & 3, through: false, d: 0 }; this.lostIn = 3.2; sfx('crowd'); } return; }
    c.t += dt; if (c.t < .3) return; c.x += c.s * V * dt; c.d += V * dt; if (Math.random() < dt * 14) stage.fx.puff(c.x - c.s * 6, this.a.y - 4); const edge = c.s < 0 ? this.a.x0 + 12 : this.a.x1 - 12;
    if (!c.through && (c.x - edge) * c.s > 0) { c.through = true; c.x = c.s < 0 ? this.a.x1 - 12 : this.a.x0 + 12; this.doorGlow = [2, 2]; sfx('dash'); for (const x of [edge, c.x]) stage.fx.sparks(x, this.a.y - 30, '#7fe8d6', 12, 170); }
    if (c.through && (this.cx - c.x) * c.s < 26) { this.jolt = .5; this.lost = null; this.pull = null; this.next = Math.max(this.next, .5); stage.shake(4); stage.freeze(.05); sfx('tap'); sfx('wrong'); stage.fx.spark(this.cx - c.s * 14, this.cy + 6); stage.fx.sparks(this.cx - c.s * 14, this.cy, '#7fe8d6', 16, 200); stage.fx.smoke(c.x, this.a.y - 26, 16, ['#cfe8dc', '#7fa39a', '#31565a']); }
  }
  runCrowd(dt, stage, p) {
    const c = this.crowd; if (!c) return; c.t += dt; c.x += c.dir * 262 * dt; if (Math.random() < dt * 20) sfx('step');
    for (let i = 0; i < c.n; i++) { const x = c.x - c.dir * i * 20; if (x < this.a.x0 - 4 || x > this.a.x1 + 4) continue; if (stage.overlap({ x: x - 7, y: this.a.y - 40, w: 14, h: 40 }, p)) p.damage(J.crowd, c.dir, stage); }
    if ((c.dir > 0 ? c.x - c.n * 20 > this.a.x1 : c.x + c.n * 20 < this.a.x0)) { this.crowd = null; stage.gateLamp(0, 0); }
  }
  runFists(dt, stage, p) { for (const f of this.fists) { f.t += dt; f.x += f.dir * 350 * dt; if (!f.done && stage.overlap({ x: f.x - 18, y: f.y - 11, w: 36, h: 22 }, p) && p.damage(J.fist, f.dir, stage)) f.done = true; if (f.x < this.a.x0 || f.x > this.a.x1) { if (f.t > .3) { f.gone = 1; stage.fx.sparks(f.x, f.y, '#5fd8c4', 8); this.doorGlow[f.x < this.mid ? 0 : 1] = .8; } } } this.fists = this.fists.filter(f => !f.gone); }

  /** 지금 그릴 [동작, 장면]. 상태가 바뀌는 순간마다 이어 주는 장면을 거친다 */
  pose() {
    const t = this.stT, loop = (list, fps) => list[Math.floor(this.t * fps) % list.length];
    if (this.tw > 0 && ['idle', 'center', 'wind', 'hop'].includes(this.st)) return ['turn', at(TURN - this.tw, [TURN * .36, 0], [TURN * .7, 1], [9, 2])];
    if (!this.alive) return this.z > 0 ? ['leap', 5] : ['hurt', this.t * 3 % 3];
    switch (this.st) {
      case 'shift': if (this.z > 0) return ['leap', 5]; return t < .8 ? ['clutch', at(t, [.1, 0], [9, loop([1, 2, 1, 3], 15)])] : ['awake', at(t, [.86, 0], [1, 1], [9, loop([2, 3], 8)])];
      case 'scorn': return t < .5 ? ['clutch', at(t, [.1, 0], [9, loop([1, 2, 1, 3], 15)])] : ['awake', at(t, [.56, 0], [.68, 1], [9, loop([2, 3], 8)])];
      case 'hop': return ['hop', at(t, [.06, 0], [.2, 1], [9, loop([2, 3], 14)])];
      case 'leap': { const T = this.rise; return ['leap', at(t, [T * .3, 0], [T, 1], [T + .06, 2], [T + .13, 3], [T + .19, 4], [9, 5])]; }
      case 'land': return ['land', at(t, [.09, 0], [J.land - .12, loop([1, 2], 5)], [9, 3])];
      case 'ticket': return ['ticket', at(t, [.06, 0], [.12, 1], [.18, 2], [.42, 3], [.47, 4], [.62, 5], [.74, 6], [9, 7])];
      case 'wind': if (this.prev === 'snip' && t < .22) return ['rise', t < .17 ? 0 : 1]; return ['wind', at(t, [.07, 0], [.14, 1], [.22, 2], [9, loop([3, 4], 14)])];
      case 'snip': return ['snip', at(t, [.03, 0], [.08, 1], [.19, 2], [9, 3])];
      case 'stuck': return ['stuck', at(t, [.06, 0], [.26, 1], [9, loop([2, 3, 2, 4, 1], 8)])];
      case 'rise': return ['rise', Math.min(3, Math.floor(t / RISE * 4))];
      case 'fall': return ['leap', 5];
      case 'arms': if (this.jolt > 0) return this.jolt > .12 ? ['daze', this.jolt > .4 ? 0 : 1] : ['arms', 1]; if (this.pull) { const q = this.pull; return [q.s * this.face > 0 ? 'punchF' : 'punchB', q.out ? (q.t < .62 ? 3 : 4) : q.t < .07 ? 0 : loop([1, 2], 12)]; } return ['arms', at(t, [.06, 0], [.14, 1], [.19, 2], [.32, 3], [9, loop([4, 5, 6, 7], 5)])];
      case 'daze': return ['daze', at(t, [.12, 0], [.24, 1], [9, loop([2, 3, 4, 5], 4)])];
    }
    if (this.st === 'idle' && t < .03 && (this.prev === 'rise' || this.prev === 'land')) return [this.prev, 3];
    if (this.st === 'center' && this.prev === 'shift' && t < .08) return ['awake', 0];
    const v = abs(this.vx); if (v > 1) { const a = v > 110 ? 'run' : 'walk'; return [a, this.dist / STEP[a]]; }
    if (this.st === 'idle' && t < .09) { if (this.prev === 'arms') return ['arms', 1]; if (this.prev === 'daze') return ['rise', 3]; } return ['idle', this.t * 5];
  }
  /** 노리는 자리에 죄어드는 집게 표시. 땅에 내려서면 벌어지며 놓친다 */
  drawPrey(ctx, cam) {
    const q = this.prey, x = q.x - cam.x, y = q.y - cam.y, r = q.on ? 34 - q.k * 14 : 30 + Math.sin(this.t * 30) * 2; ctx.fillStyle = q.on ? '#ff5a3c' : '#5f6d74'; ctx.globalAlpha = q.on ? 1 : .55;
    for (const s of [-1, 1]) for (let i = -5; i <= 5; i++) { const k = Math.abs(i), X = s * (r * U - (k > 3 ? (k - 3) * 5 : 0)); ctx.dots(x, y, Math.round(X) - (s > 0 ? 0 : 3), i * 4, 3, 4); }
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) ctx.dots(x, y, Math.round(s * (r * U - 6 - i * 2)) - 1, -1 - (3 - i), 2, 2 + (3 - i) * 2); ctx.globalAlpha = 1;
  }
  draw(ctx, cam) {
    const y = this.foot - cam.y, Y = this.a.y - cam.y, c = this.crowd, q = this.sign; if (q) drawSign(ctx, cam, q.x, this.a.y, q.t / q.T, this.t, ['shade', 'run0', this.t * 15, q.dir], 'V');
    if (this.z > 4 && !this.hidden) { const w = 26 - this.z * .11; ctx.globalAlpha = .45; ctx.fillStyle = '#05070c'; ctx.fillRect(this.cx - cam.x - w, Y - 1, w * 2, 2); ctx.fillRect(this.cx - cam.x - w * .7, Y + 1, w * 1.4, 1.4); ctx.globalAlpha = 1; }          // 내려설 자리의 그림자
    for (const g of this.ghosts) drawChar(ctx, g.look, g.a[0], g.a[1], g.x - cam.x, g.y - cam.y, g.f, { sheet: '_ghost', alpha: g.l * 2 });
    if (!this.hidden) {
      const [a, f] = this.pose(), blink = this.st === 'shift' && this.stT > .4 && this.look === 'janus' && Math.floor(this.stT * 18) % 2, put = (look, o) => drawChar(ctx, look, a, f, this.cx - cam.x, y, this.side_, o), white = this.flash > 0 || this.st === 'shift' && this.stT > .8 && this.stT < .87;
      if (!this.alive && this.look === 'janus2') { put('janus'); if (this.deadT < 1) put('janus2', { alpha: 1 - this.deadT }); } else put(blink ? 'janus2' : this.look, { sheet: white ? '_white' : '' });          // 쓰러지면 붉은 기운이 빠져나간다
      if (!white) drawEyes(ctx, cam, this.cx, this.foot, this.side_, a, f, 1, blink || this.look === 'janus2' && this.alive); if (this.st === 'daze') for (let i = 0; i < 4; i++) { const q = this.t * 5 + i * 1.57; ctx.fillStyle = i % 2 ? '#e6c559' : '#7fe8d6'; ctx.dots(this.cx - cam.x + Math.cos(q) * 18, this.y - cam.y - 10 + Math.sin(q) * 4, -2, -2, 4, 4); }
    }
    if (this.burst > 0) { const k = 1 - this.burst / .3, r = (26 + 70 * ease(k)) * U, X = this.cx - cam.x, C = this.cy - cam.y; ctx.globalAlpha = 1 - k; for (let i = 0; i < 84; i++) { const q = i / 84 * 6.283, y0 = Math.sin(q) * r * .72; if (C * U + y0 > Y * U) continue; ctx.fillStyle = i % 3 ? '#ffb060' : '#ffe9b0'; ctx.dots(X, C, Math.round(Math.cos(q) * r) - 1, Math.round(y0) - 1, 3, 3); } ctx.globalAlpha = 1; }
    if (this.lost) { const l = this.lost, al = Math.min(1, l.t * 4, Math.max(0, (l.x - this.a.x0) / 14), Math.max(0, (this.a.x1 - l.x) / 14)); if (al > .02) drawChar(ctx, 'soul', 'walk' + l.k, l.d / 9, l.x - cam.x, Y, l.s, { alpha: al }); }
    if (this.prey) this.drawPrey(ctx, cam); if (this.alert > 0) { const [a, f] = this.pose(); ctx.globalCompositeOperation = 'lighter'; for (const k of ['eyeF', 'eyeB']) { const p = anchor('janus', a, f, k); if (!p) continue; const x = this.cx + p[0] * this.side_ - cam.x, yy = this.foot + p[1] - cam.y, s = (k === 'eyeF' ? 1 : -1) * this.side_, n = Math.round(this.alert * 90); glow(ctx, x, yy, 26, '#ffb060', this.alert * 2); ctx.globalAlpha = Math.min(1, this.alert * 2); ctx.fillStyle = '#ffe9b0'; for (let i = 0; i < n; i += 3) ctx.dots(x + s * (4 + i), yy, -1, 0, 3, 1); ctx.globalAlpha = 1; } ctx.globalCompositeOperation = 'source-over'; }
    if (c) for (let i = c.n - 1; i >= 0; i--) { const x = c.x - c.dir * i * 20, al = Math.min(1, Math.max(0, (x - this.a.x0) / 22), Math.max(0, (this.a.x1 - x) / 22)); if (al > .02) drawChar(ctx, 'shade', 'run' + i % 3, c.t * 15 + i * 3, x - cam.x, Y, c.dir, { alpha: al }); }
    for (const f of this.fists) { drawProp(ctx, 'fist', f.x - (f.dir > 0 ? 34 : 20) - cam.x, f.y - 9 - cam.y, f.dir < 0); }
    if (this.pull && !this.pull.out) { const s = this.pull.s, x = (s < 0 ? this.a.x1 : this.a.x0) + s * 14, yy = this.a.y - (this.pull.high ? 66 : 20); ctx.globalCompositeOperation = 'lighter'; glow(ctx, x - cam.x, yy - cam.y, 26, '#ff5a3c', Math.min(1, this.pull.t * 3)); ctx.globalCompositeOperation = 'source-over'; }       // 나올 자리
  }
}
/** 앞뒤 얼굴의 눈빛 */
export function drawEyes(ctx, cam, x, foot, face, anim, frame, back, hot = false) {
  ctx.globalCompositeOperation = 'lighter'; for (const [k, on, c] of [['eyeF', 1, hot ? '#ff5a3c' : '#3fbf7a'], ['eyeB', back, hot ? '#ff5a3c' : '#c4432f']]) { const p = anchor('janus', anim, frame, k); if (on > 0 && p) glow(ctx, x + p[0] * face - cam.x, foot + p[1] - cam.y, hot ? 11 : 7, c, on * (hot ? 1 : .7)); } ctx.globalCompositeOperation = 'source-over';
}
