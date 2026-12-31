// 한 스테이지 안에서는 방의 깃발(s.flags)과 once 의 이름이 다음 방으로 그대로 넘어간다. 서로 다른 방이 같은 이름을 다른 뜻으로 쓰면 뒤쪽 방의 장면이 건너뛰어진다.
// 방의 id 도 모든 스테이지를 통틀어 하나뿐이어야 한다. 겹치면 나중 스테이지의 방이 앞 스테이지의 방을 덮어쓴다.
// 그런 이름이 있는지 찾는다: node tools/flags.mjs
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const DATA = path.join(path.dirname(fileURLToPath(import.meta.url)), '../src/data'), SHARED = new Set(['intro', 'carded', 'pulse', 'boot', 'tape', 'home']);          // SHARED: 일부러 이어받는 것
const all = (t, re) => [...t.matchAll(re)].map(m => m[1]); let bad = 0;
for (const st of fs.readdirSync(DATA).filter(d => /^stage\d+$/.test(d)).sort()) {
  const W = {}, R = {};
  for (const f of fs.readdirSync(path.join(DATA, st))) {
    const t = fs.readFileSync(path.join(DATA, st, f), 'utf8').replace(/\/\/.*$/gm, ''), once = all(t, /once\('(\w+)'/g).map(k => '_' + k), own = /\bf = s\.flags|f = s\.flags/.test(t) ? /(?:\.flags|\bf)\.(\w+)/g : /\.flags\.(\w+)/g;
    R[f] = new Set([...all(t, own), ...once]); W[f] = new Set([...all(t, new RegExp(own.source + String.raw`(?=(?:\s*=\s*(?:\w\.flags|f)\.\w+)*\s*=(?![=>]))`, 'g')), ...once]);
  }
  for (const a in W) for (const b in R) if (a !== b) for (const k of W[a]) if (R[b].has(k) && !SHARED.has(k)) { bad++; console.log(`${st}: '${k}' — ${a} 에서 세우고 ${b} 에서도 읽는다`); }
}
const rooms = {}; for (const st of fs.readdirSync(DATA).filter(d => fs.statSync(path.join(DATA, d)).isDirectory())) for (const f of fs.readdirSync(path.join(DATA, st))) for (const id of new Set(all(fs.readFileSync(path.join(DATA, st, f), 'utf8').replace(/\/\/.*$/gm, ''), /\bid: '(\w+)'(?=, (?:theme|parts|\.\.\.|amb|calm|skin))/g))) (rooms[id] ??= []).push(st + '/' + f);
for (const id in rooms) if (rooms[id].length > 1) { bad++; console.log(`방 '${id}' 이름이 겹친다: ${rooms[id].join(', ')}`); }
console.log(bad ? `겹치는 이름 ${bad}개` : '겹치는 이름 없음'); process.exit(bad ? 1 : 0);
