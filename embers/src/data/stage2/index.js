// 제2스테이지 〈사망 시각 미상〉
import { er, erBack } from './er.js';
import ward from './ward.js';
import prep from './prep.js';
import { plant, plantBack } from './plant.js';
import icu from './icu.js';
export default { zone: '제2스테이지', name: '사망 시각 미상', first: 'er', dead: '심전도 소리가 다시 이어집니다', clear: ['사망 시각 미상', '제2스테이지 완료'], rooms: { er, ward, prep, plant, icu, plantBack, erBack } };
