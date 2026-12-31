// 제6스테이지 〈감기지 않는 눈〉
import { depot } from './depot.js';
import { office } from './office.js';
import { track } from './track.js';
import { wharf } from './wharf.js';
import { yard } from './yard.js';
export default { zone: '제6스테이지', name: '감기지 않는 눈', first: 'wharf', clear: ['감기지 않는 눈', '제6스테이지 완료'], rooms: { wharf, track, office, depot, yard } };
