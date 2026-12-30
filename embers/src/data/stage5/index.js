// 제5스테이지 〈건너간 사람들〉
import { diver } from './diver.js';
import { ferry } from './ferry.js';
import { lane } from './lane.js';
import { moor } from './moor.js';
import { pier } from './pier.js';
import { voyage } from './voyage.js';
import { wait } from './wait.js';
export default { zone: '제5스테이지', name: '건너간 사람들', first: 'pier', clear: ['건너간 사람들', '제5스테이지 완료'], rooms: { pier, wait, moor, diver, lane, ferry, voyage } };
