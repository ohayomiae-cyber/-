// 게임 전체를 HTML 파일 하나로 묶는다. 인터넷이나 웹 서버 없이 더블클릭으로 열 수 있다. 쓰는 법: node tools/pack.mjs 나올파일.html
// 스크립트는 import map 으로, 그림과 글꼴은 data 주소로 파일 안에 넣는다. 소스는 그대로 두고, 바깥 파일을 부르는 자리만 묶으면서 바꾼다.
import { readFileSync as read, readdirSync, writeFileSync } from 'fs'; import { dirname, join, posix } from 'path'; import { fileURLToPath } from 'url';
const out = process.argv[2]; if (!out) { console.error('쓰는 법: node tools/pack.mjs 나올파일.html'); process.exit(1); }
const root = join(dirname(fileURLToPath(import.meta.url)), '..'), text = p => read(join(root, p), 'utf8'), walk = d => readdirSync(join(root, d), { withFileTypes: true }).flatMap(f => f.isDirectory() ? walk(d + '/' + f.name) : d + '/' + f.name);
const TYPE = { png: 'image/png', json: 'application/json', woff2: 'font/woff2', js: 'text/javascript' }, data = (ext, buf) => `data:${TYPE[ext]};base64,${Buffer.from(buf).toString('base64')}`;
/** 바꿀 자리가 기대한 수만큼 있는지 확인하고 바꾼다. 소스가 달라져 어긋나면 조용히 넘어가지 않고 멈춘다 */
const swap = (s, a, b, n, what) => { const k = s.split(a).length - 1; if (k !== n) throw new Error(`${what}: ${n}곳이어야 하는데 ${k}곳이다`); return s.replaceAll(a, b); };

const assets = Object.fromEntries(walk('assets').filter(p => TYPE[p.split('.').pop()]).map(p => [p.slice(7), data(p.split('.').pop(), read(join(root, p)))])), code = {};
for (const p of walk('src').filter(p => p.endsWith('.js') && p !== 'src/core/smith.js')) {
  let s = text(p);
  if (p === 'src/core/assets.js') { s = swap(s, "const base = new URL('../../assets/', import.meta.url);", '', 1, p); for (const f of ["'atlas.json'", "n + '.png'", "'fonts/' + f + '.woff2'"]) s = swap(s, `new URL(${f}, base)`, `EMBERS[${f}]`, 1, p); }
  if (p === 'src/core/music.js') s = swap(s, "new Worker(new URL('./smith.js', import.meta.url), { type: 'module' })", 'new Worker(EMBERS.smith())', 1, p);
  if (/import\.meta|\bfetch\(new URL/.test(s)) throw new Error(p + ': 바깥 파일을 부르는 자리가 남았다');
  code['embers/' + p] = data('js', s.replace(/(\bfrom\s*|^\s*import\s*)'(\.[^']+)'/gm, (_, a, q) => `${a}'embers/${posix.join(posix.dirname(p), q)}'`));
}
// 일꾼은 다른 스크립트를 불러올 수 없으므로 synth.js 를 붙여 한 덩어리로 만든다
const smith = swap(text('src/core/synth.js').replace(/^export /gm, ''), 'import ', '', 0, 'synth.js') + '\n' + swap(text('src/core/smith.js'), "import { render } from './synth.js';", '', 1, 'smith.js');
const safe = s => s.replaceAll('<', '\\u003c'), css = text('style.css').replace(/url\(assets\/([^)]+)\)/g, (_, f) => `url(${assets[f]})`);
let html = text('index.html').replace(/^<meta name="claude:search".*\n/m, ''); html = swap(html, '<link rel="stylesheet" href="style.css">', `<style>\n${css}</style>`, 1, 'index.html');
html = swap(html, '<script type="module" src="src/main.js"></script>', `<script>const EMBERS = ${safe(JSON.stringify(assets))}; EMBERS.smith = () => URL.createObjectURL(new Blob([${safe(JSON.stringify(smith))}], { type: 'text/javascript' }));</script>\n<script type="importmap">${safe(JSON.stringify({ imports: code }))}</script>\n<script type="module">import 'embers/src/main.js';</script>`, 1, 'index.html');
writeFileSync(out, html); console.log(`${out}  ${(Buffer.byteLength(html) / 1048576).toFixed(1)} MB, 스크립트 ${Object.keys(code).length}개, 그림·글꼴 ${Object.keys(assets).length}개`);
