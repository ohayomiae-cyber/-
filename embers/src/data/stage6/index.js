// 제6스테이지 〈감기지 않는 눈〉
import { barn } from './barn.js';
import { office } from './office.js';
import { spur } from './spur.js';
import { wharf } from './wharf.js';
import { yard } from './yard.js';
export default { zone: '제6스테이지', name: '감기지 않는 눈', first: 'wharf', clear: ['감기지 않는 눈', '제6스테이지 완료'], rooms: { wharf, spur, office, barn, yard } };
