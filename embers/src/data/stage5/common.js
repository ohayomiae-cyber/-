// 5스테이지의 방들이 함께 쓰는 것
import { TILE as T } from '../../game/tuning.js';
import { drawProp, propSize } from '../../core/assets.js';
import { Plan } from '../plan.js';
export { F, aside, folk, steps } from '../stage3/common.js';
export { CAVE, clamp, dash, dots, ease, far, put, stand, stroll, tall, wide } from '../stage4/common.js';
export { T, Plan };

/** 점검로와 갑판의 행은 17, 물낯은 18행이다. 방의 높이는 22행이라 화면 아래로 물속이 조금 보인다 */
export const H5 = 22, WL = 18;
export const TUNNEL = { layers: ['arch', 'near'] }, WET = { aura: '#2c4a5a', pool: '#3a6a72' };
/** 벽돌 부두: 바닥이 물속까지 내려간다 */
export const quay = (p, x0, x1, row = 17) => p.box(x0, row, x1, p.h - 1, '#');
export const LAMPLIGHT = ['#c98a3a', 74, .95];
/** 가로등 / 벽등. 물에 비친 빛은 방의 water.lamps 에 따로 적는다 */
export const post = (x, row = 17, o = {}) => ['qLamp', x, row, { glow: [11, 8, 78, '#b87c34', .95], ...o }];
export const bulk = (x, row, o = {}) => ['qBulk', x, row, { far: true, glow: [7, 8, 66, '#a8702c', .9], ...o }];
