// 제4스테이지 〈두 번째 아침〉
import { morning } from './morning.js';
import { field1, field2 } from './field.js';
import { sift } from './sift.js';
import { train } from './train.js';
import { vault } from './vault.js';
export default { zone: '제4스테이지', name: '두 번째 아침', first: 'morning', dead: '밀 이삭이 발자국을 덮습니다', clear: ['두 번째 아침', '제4스테이지 완료'], rooms: { morning, field1, field2, sift, train, vault } };
