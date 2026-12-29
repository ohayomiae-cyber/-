// 제3스테이지 〈첫 화살〉
import { dawn3, er3, er3b } from './er3.js';
import { shops } from './shops.js';
import { plaza } from './plaza.js';
import { dock } from './dock.js';
import { loft } from './loft.js';
import { wing } from './wing.js';
import { theater } from './theater.js';
import { shopsBack } from './back.js';
export default { zone: '제3스테이지', name: '첫 화살', first: 'er3', dead: '금빛 현이 느슨해졌다가, 다시 팽팽해집니다', clear: ['첫 화살', '제3스테이지 완료'], rooms: { er3, dawn3, er3b, shops, plaza, dock, loft, wing, theater, shopsBack } };
