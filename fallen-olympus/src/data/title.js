// 타이틀 화면: 비 오는 거리, 폐쇄된 지하철 입구
import { Plan } from './plan.js';
const p = new Plan(44, 21).box(0, 17, 19, 20, '#').box(20, 18, 43, 20, '#');
export default { id: 'title', theme: 'city', floor: 17, rows: p.rows, start: [14.5, 17], signs: [], props: [['entrance', 2.2, 17], ['aircon', 38, 18]] };
