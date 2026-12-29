// 비밀 코드를 바꿀 때 쓴다: node tools/lock.mjs 새코드 (영어 글자 1~8개). 나온 값을 src/core/lock.js 의 SEAL 에 붙여 넣는다. 코드 자체는 어디에도 적지 않는다.
import { readFileSync } from 'fs';
const { forge, seal } = await import('data:text/javascript;base64,' + readFileSync(new URL('../src/core/lock.js', import.meta.url)).toString('base64'));
const code = (process.argv[2] || '').toUpperCase(); if (!/^[A-Z]{1,8}$/.test(code)) { console.error('영어 글자 1~8개를 적어 주십시오.'); process.exit(1); }
const g = forge(code); let r; do r = g.next(); while (!r.done); console.log(seal(r.value));
