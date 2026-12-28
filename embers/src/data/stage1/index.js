// 제1스테이지 〈이번 역은 종점입니다〉
import platform from './platform.js';
import passage from './passage.js';
import track from './track.js';
import depot from './depot.js';
import stairs from './stairs.js';
import record from './record.js';
import gates from './gates.js';
import { hall, hallBack } from './hall.js';
import * as back from './back.js';
export default { zone: '제1스테이지', name: '이번 역은 종점입니다', first: 'platform', dead: '같은 밤이 반복됩니다', clear: ['이번 역은 종점입니다', '제1스테이지 완료'], rooms: { platform, hall, passage, track, depot, stairs, record, gates, ...back, hallBack } };
