// 타이틀 화면의 난간
const W = 44, H = 21, rows = Array.from({ length: H }, (_, y) => Array.from({ length: W }, (_, x) => (y >= 17 && x < 13) || (y >= 18 && x < 16) || (y >= 19 && x >= 36) ? '#' : '.').join(''));
const put = (y, x, c) => { rows[y] = rows[y].slice(0, x) + c + rows[y].slice(x + 1); }; put(16, 9, 'P');
export default { rows, zone: '', name: '', signs: [], props: [['broken', 4.4, 17], ['head', 0.6, 17], ['aircon', 38, 19]] };
