// 권위 서버: 정적 파일 제공 + WebSocket 방(룸 코드) + 100 Hz 시뮬레이션, 30 Hz 스냅샷.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { WebSocketServer } from 'ws';
import { Game } from '../public/shared/game.js';
import { CONFIG } from '../public/shared/data.js';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'public');
const PORT = Number(process.env.PORT || 8080);
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css', '.png': 'image/png' };

const server = http.createServer((req, res) => {
  let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (p === '/') p = '/index.html';
  const file = path.normalize(path.join(ROOT, p));
  if (!file.startsWith(ROOT)) { res.writeHead(403); res.end(); return; }
  fs.readFile(file, (err, data) => {
    if (err) { res.writeHead(404); res.end('not found'); return; }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
    res.end(data);
  });
});

const wss = new WebSocketServer({ server });
const rooms = new Map(); // code -> room

function newCode() {
  const A = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let c;
  do { c = Array.from({ length: 6 }, () => A[crypto.randomInt(A.length)]).join(''); } while (rooms.has(c));
  return c;
}

function createRoom() {
  const code = newCode();
  const room = {
    code, game: null, seats: [null, null], tokens: [crypto.randomUUID(), crypto.randomUUID()], names: ['', ''],
    disconnectAt: [null, null], timer: null, lastSnap: 0, simClock: 0, startWall: 0, log: [],
  };
  rooms.set(code, room);
  return room;
}

function send(ws, msg) { if (ws && ws.readyState === 1) ws.send(JSON.stringify(msg)); }

function startLoop(room) {
  room.game = new Game({ seed: crypto.randomInt(1 << 30), names: room.names.map((n, i) => n || `플레이어 ${i + 1}`) });
  room.startWall = performance.now();
  room.simClock = 0;
  const tick = CONFIG.tickMs;
  room.timer = setInterval(() => {
    const now = performance.now();
    const target = now - room.startWall;
    let n = 0;
    while (room.simClock + tick <= target && n < 50) {
      room.simClock += tick; n++;
      const before = room.game.eventLog.length;
      room.game.step();
      // 분쟁 히트 재현용 이벤트 기록(틱 시각 포함)
      for (let i = before; i < room.game.eventLog.length; i++) {
        const e = room.game.eventLog[i];
        if (['hit', 'blocked', 'immune', 'switch', 'ko', 'cast', 'end'].includes(e.type)) room.log.push(e);
      }
      if (room.log.length > 5000) room.log.splice(0, 1000);
    }
    if (n >= 50) room.simClock = target; // 큰 정지 후 따라잡기 포기
    // 재접속 대기: 15 s 넘으면 몰수패
    for (const p of [0, 1]) {
      const d = room.disconnectAt[p];
      if (d !== null && now - d > CONFIG.reconnectWindowMs) {
        room.disconnectAt[p] = null;
        room.game.paused = false;
        room.game.forfeit(p, '재접속 시간 초과');
      }
    }
    if (now - room.lastSnap >= 1000 / CONFIG.snapshotHz) {
      room.lastSnap = now;
      for (const p of [0, 1]) send(room.seats[p], { type: 'snap', s: room.game.snapshot(p) });
    }
  }, 5);
}

function closeRoomLater(room) {
  setTimeout(() => {
    if (!room.seats[0] && !room.seats[1]) {
      clearInterval(room.timer);
      rooms.delete(room.code);
    }
  }, 60000);
}

wss.on('connection', ws => {
  let room = null, seat = -1;
  ws.on('message', raw => {
    let msg;
    try { msg = JSON.parse(raw); } catch { return; }
    if (msg.type === 'create') {
      room = createRoom(); seat = 0;
      room.seats[0] = ws; room.names[0] = String(msg.name || '').slice(0, 16);
      send(ws, { type: 'joined', code: room.code, seat, token: room.tokens[0] });
      return;
    }
    if (msg.type === 'join') {
      const r = rooms.get(String(msg.code || '').toUpperCase());
      if (!r) { send(ws, { type: 'error', msg: '방을 찾을 수 없습니다' }); return; }
      // 재접속
      const tokSeat = r.tokens.indexOf(msg.token);
      if (tokSeat >= 0 && !r.seats[tokSeat]) {
        room = r; seat = tokSeat; r.seats[seat] = ws;
        const g = r.game;
        if (r.disconnectAt[seat] !== null) {
          r.disconnectAt[seat] = null;
          if (g && r.disconnectAt[1 - seat] === null) g.paused = false;
        }
        if (g) g.eventCursor[seat] = g.eventLog.length;
        send(ws, { type: 'joined', code: r.code, seat, token: r.tokens[seat], reconnected: true });
        return;
      }
      if (r.seats[1] || r.game) { send(ws, { type: 'error', msg: '방이 가득 찼습니다' }); return; }
      room = r; seat = 1; r.seats[1] = ws; r.names[1] = String(msg.name || '').slice(0, 16);
      send(ws, { type: 'joined', code: r.code, seat, token: r.tokens[1] });
      startLoop(r);
      return;
    }
    if (!room || !room.game) return;
    const g = room.game;
    if (msg.type === 'input') {
      g.setInput(seat, msg.i || {});
      for (const c of msg.cmds || []) g.submit(seat, c);
      return;
    }
    if (msg.type === 'ping') send(ws, { type: 'pong', c: msg.c, t: g.t });
  });
  ws.on('close', () => {
    if (!room) return;
    room.seats[seat] = null;
    const g = room.game;
    if (g && g.phase !== 'ended') {
      const pl = g.players[seat];
      if (pl.reconnectsLeft > 0) {
        pl.reconnectsLeft--;
        room.disconnectAt[seat] = performance.now();
        g.paused = true; // 재접속 창 동안 매치 정지
        send(room.seats[1 - seat], { type: 'notice', msg: '상대 연결이 끊겼습니다. 최대 15초 기다립니다.' });
      } else {
        g.forfeit(seat, '연결 끊김');
      }
    }
    closeRoomLater(room);
  });
});

server.listen(PORT, () => console.log(`아레나 서버: http://localhost:${PORT}`));
