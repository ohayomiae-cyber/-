// 제5스테이지 〈건너간 사람들〉
import { diver } from './diver.js';
import { moor } from './moor.js';
import { pier } from './pier.js';
import { wait } from './wait.js';
export default { zone: '제5스테이지', name: '건너간 사람들', first: 'moor', clear: ['건너간 사람들', '제5스테이지 완료'], rooms: { pier, wait, moor, diver } };
