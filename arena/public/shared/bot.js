// 혼자 시험할 때 쓰는 간단한 봇. 자기 스냅샷만 보고 입력·명령을 만든다.
import { SPECIES, MOVES, movesOf, cdKey } from './data.js';

export class Bot {
  constructor(p, seed = 7) {
    this.p = p;
    this.s = seed;
    this.nextThink = 0;
    this.strafe = 1;
    this.seq = 1;
    this.picked = false;
  }
  rand() { this.s = (this.s * 1103515245 + 12345) & 0x7fffffff; return this.s / 0x7fffffff; }

  // 반환: { input, cmds }
  update(snap) {
    const cmds = [];
    const me = snap.players[this.p], op = snap.players[1 - this.p];
    if (snap.phase === 'pick' && !me.picked && !this.picked) {
      const idx = [0, 1, 2, 3, 4, 5].sort(() => this.rand() - 0.5).slice(0, 3);
      cmds.push({ seq: this.seq++, type: 'pick', order: idx });
      this.picked = true;
    }
    if (snap.phase === 'ended') this.picked = false;
    if (snap.phase === 'replace' && me.needsReplace) {
      const slot = me.team.findIndex(m => m && !m.fainted);
      cmds.push({ seq: this.seq++, type: 'replace', slot });
    }
    if (snap.phase !== 'battle' || !me.actor || !op.actor) return { input: { mx: 0, my: 0, ax: 0, ay: 0 }, cmds };

    const a = me.actor, o = op.actor, T = snap.t;
    const mon = me.team[me.active];
    const dx = o.x - a.x, dy = o.y - a.y, dist = Math.hypot(dx, dy) || 1;
    const sp = SPECIES[mon.species];
    const melee = ['ironmantis', 'voltkit'].includes(mon.species);
    const want = melee ? 1.6 : 5.5;
    if (T >= this.nextThink) {
      this.nextThink = T + 400 + Math.floor(this.rand() * 400);
      if (this.rand() < 0.3) this.strafe *= -1;
    }
    // 거리 유지 + 옆걸음
    let mx = (dist - want) * dx / dist * 0.6 + -dy / dist * this.strafe;
    let my = (dist - want) * dy / dist * 0.6 + dx / dist * this.strafe;
    const ml = Math.hypot(mx, my) || 1;
    mx /= ml; my /= ml;

    const busy = a.lock && T < a.lock.until;
    // 상대의 큰 기술 선딜이 보이면 가끔 회피
    if (o.lock && T < o.lock.activeAt && !busy && mon.dodgeReadyAt <= T && T >= a.protectUntil) {
      const mv = MOVES[o.lock.moveId];
      if (mv.arena.startup >= 250 && this.rand() < 0.04) cmds.push({ seq: this.seq++, type: 'dodge' });
    }
    // HP가 낮고 교체 가능하면 교체
    if (!busy && T >= me.switchReadyAt && mon.hp / mon.maxHp < 0.3 && this.rand() < 0.01) {
      const slot = me.team.findIndex((m, i) => m && !m.fainted && i !== me.active && m.hp / m.maxHp > 0.5);
      if (slot >= 0) cmds.push({ seq: this.seq++, type: 'switch', slot });
    }
    // 오버드라이브
    if (!me.megaUsed && sp.forms.od && mon.form === 'base' && T > 15000 && !busy && T >= a.protectUntil && this.rand() < 0.01) {
      cmds.push({ seq: this.seq++, type: 'mega' });
    }
    // 기술
    if (!busy && T >= a.protectUntil && this.rand() < 0.08) {
      const order = [3, 2, 1, 0].filter(() => true);
      for (const slot of order) {
        const id = movesOf(mon.species, mon.form)[slot], mv = MOVES[id], ar = mv.arena;
        if ((mon.cd[cdKey(id)] ?? 0) > T) continue;
        const range = ar.range ?? ar.distance ?? ar.radius ?? 3;
        if (ar.delivery !== 'self' && ar.delivery !== 'blink' && dist > range + 0.5) continue;
        if (ar.delivery === 'blink' && dist > 3) continue;
        cmds.push({ seq: this.seq++, type: 'move', slot });
        break;
      }
    }
    // 약간의 예측 조준
    const jitter = (this.rand() - 0.5) * 0.8;
    return { input: { mx, my, ax: o.x + jitter, ay: o.y + jitter }, cmds };
  }
}
