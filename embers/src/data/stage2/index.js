// 제2스테이지 〈사망 시각 미상〉
import { er, erBack } from './er.js';
import ward, { wardBack } from './ward.js';
import station from './station.js';
import prep from './prep.js';
import archive from './archive.js';
import plant from './plant.js';
import icu from './icu.js';
export default { zone: '제2스테이지', name: '사망 시각 미상', first: 'er', dead: '심전도 소리가 다시 이어집니다', clear: ['사망 시각 미상', '제2스테이지 완료'], rooms: { er, ward, station, prep, archive, plant, icu, wardBack, erBack, plantBack: wardBack } };                    // plantBack: 0.1 때 저장한 자리
