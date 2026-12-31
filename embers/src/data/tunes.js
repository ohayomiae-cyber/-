// 보스전과 중간보스전의 음악. 보스마다 두 곡(a: 1페이즈, b: 2페이즈)이고, core/synth.js 가 이 악보를 읽어 소리를 만든다.
// 곡: { bpm, beats(한 마디의 박), up(전체를 올리는 반음), room(울림), loud(크기), parts }
// 악절: { ch(마디마다의 화음, + 는 한 마디 안에서 바뀐다), times(되풀이), play: [[악기, 설정, 무늬], …] }. 무늬는 짧으면 되풀이한다.
//   설정: s(한 박을 나누는 수), o(가장 낮은 음), c(화음의 가운데 음), v(크기), pan, wet(울림), gate(길이), up(반음), from(몇째 마디부터), duck(큰북이 칠 때 비켜 주는 정도)
//   무늬: c#5 음이름, 0 1 2… 화음의 몇째 음, r 화음의 밑음, * 화음 전체, _ 이어짐, . 쉼, | 마디 구분. 북은 x 세게, o 보통, - 여리게
const beatKit = (v = 1) => [['kick', { s: 4, v }, 'x...x...x...x...'], ['snare', { s: 4, v: v * .9, wet: .16 }, '....x.......x...']];

// ── 야누스: 달리는 열차와 안내 종. 2페이즈에서는 같은 선율이 위아래로 뒤집힌다 ──
const JANUS = `d5 _ . a4 d5 _ e5 _ | f5 _ e5 d5 a4 _ _ . | bb4 _ . f4 bb4 _ d5 _ | c5 _ bb4 g4 e4 _ _ _ | d5 _ . a4 d5 _ e5 _ | f5 _ g5 a5 f5 _ d5 _ | g5 _ f5 d5 bb4 _ d5 _ |`;
const JANUS_UP = `d5 _ . g5 d5 _ c5 _ | bb4 _ c5 d5 g5 _ _ . | f5 _ . bb5 f5 _ d5 _ | c5 _ d5 f5 a5 _ _ _ | d5 _ . g5 d5 _ c5 _ | bb4 _ a4 g4 bb4 _ d5 _ | f5 _ d5 bb4 f5 _ d5 _ | d5 _ _ f#5 a5 _ _ _`;
const janus = {
  a: { bpm: 134, beats: 4, parts: [
    { ch: 'Dm Dm Bb C Dm Dm Gm A', play: [...beatKit(.9), ['rail', { s: 4, v: .8, pan: -.3 }, 'x.......x.......'], ['hat', { s: 4, pan: .3 }, '--x---x---x---x-'], ['bass', { s: 4, o: 36, gate: .8, duck: .4 }, 'r . r r r . r r r . r r r . r r'], ['bow', { s: 2, c: 62, v: .5, wet: .3 }, '. * . * . * . *'], ['lead', { s: 2, wet: .3 }, JANUS + ' c#5 _ _ e5 a4 _ _ _'],
      ['bell', { s: 1, v: .8, wet: .5 }, 'a5 f5 g5 c5 | . . . . | . . . . | . . . .']] },
    { ch: 'F C Gm Dm Bb F Gm A', play: [...beatKit(), ['rail', { s: 4, v: .9, pan: -.3 }, 'x...o...x...o...'], ['hat', { s: 4, pan: .3 }, 'x-x-x-x-x-x-x-x-'], ['crash', { s: 1, v: .8 }, 'x...|....|....|....'], ['bass', { s: 4, o: 36, gate: .8, duck: .4 }, 'r . r r r . r r 2 . r r r . 1 r'], ['strings', { s: 1, c: 64, v: .7, wet: .35 }, '* _ _ _'],
      ['lead', { s: 2, wet: .3 }, 'a5 _ _ g5 f5 _ c5 _ | e5 _ _ f5 g5 _ c5 _ | bb5 _ a5 g5 d5 _ g5 _ | a5 _ _ f5 d5 _ _ _ | d5 _ f5 bb5 a5 _ f5 _ | c5 _ f5 a5 g5 _ f5 _ | g5 _ _ d5 bb4 _ g5 _ | a5 _ e5 _ c#5 _ a4 _']] },
  ] },
  b: { bpm: 144, beats: 4, loud: 1.06, parts: [
    { ch: 'Gm Gm Bb F Gm Gm Bb D7', play: [...beatKit(), ['kick', { s: 4, v: .7 }, '......x...x....x'], ['rail', { s: 4, pan: -.3 }, 'x...x...x...x...'], ['hat', { s: 4, pan: .3 }, 'x-x-x-x-x-x-x-x-'], ['crash', { s: 1 }, 'x...|....|....|....'], ['grind', { s: 4, o: 31, gate: .8, duck: .4 }, 'r r . r r r . r r r . r r r 2 r'], ['bow', { s: 4, o: 55, v: .5, wet: .25 }, '0 1 2 1 3 2 1 2'], ['lead', { s: 2, wet: .3 }, JANUS_UP], ['bell', { s: 1, v: .8, wet: .5 }, 'c5 g5 f5 a5 | . . . . | . . . . | . . . .']] },
    { ch: 'Dm Dm Bb C Dm Dm Gm D', play: [...beatKit(), ['kick', { s: 4, v: .7 }, '..x...x...x...x.'], ['rail', { s: 4, pan: -.3 }, 'x...x...x...x...'], ['ride', { s: 4, pan: .3 }, 'x.o.x.o.x.o.x.o.'], ['crash', { s: 1 }, 'x...|....|....|....'], ['grind', { s: 4, o: 36, gate: .8, duck: .4 }, 'r r . r r r . r r r . r r r 2 r'], ['strings', { s: 1, c: 66, v: .7, wet: .35 }, '* _ _ _'], ['lead', { s: 2, wet: .3 }, JANUS + ' f#5 _ _ a5 d5 _ _ _'], ['reed', { s: 2, up: -12, v: .7, pan: -.35 }, JANUS + ' a5 _ _ f#5 d5 _ _ _']] },
  ] },
};

// ── 아스클레피오스: 심전도와 맥박, 피아노. 2페이즈에서는 맥이 빨라지고 뱀 방울 소리가 깔린다 ──
const ASK = 'g4 _ _ eb5 | c5 _ ab4 _ | f4 _ g4 ab4 | g4 _ _ _ | g4 _ _ g5 | eb5 _ c5 _ | d5 _ c5 ab4 | b4 _ d5 _', ASK2 = 'bb4 _ eb5 _ | d5 _ f5 _ | c5 _ eb5 _ | b4 _ d5 _ | c5 _ eb5 g5 | ab5 _ g5 f5 | g5 _ _ _ | f5 _ d5 b4';
const asclepius = {
  a: { bpm: 104, beats: 4, room: { size: 1.25, tail: 2.3 }, parts: [
    { ch: 'Cm Ab Fm G Cm Ab Fm G', play: [['heart', { s: 1, wet: .05 }, 'x.x.'], ['beep', { s: 2, v: .8, pan: .45, wet: .35 }, 'c6 . . . c6 . . .'], ['tick', { s: 4, v: .7, pan: -.4 }, 'x.-.x.-.'], ['deep', { s: 2, o: 36, v: .9, duck: .3 }, 'r . r r . r r .'], ['piano', { s: 4, o: 48, wet: .35 }, '0 . 2 . 1 . 2 . 3 . 2 . 1 . 2 1'], ['strings', { s: 1, wet: .5 }, ASK]] },
    { ch: 'Eb Bb Ab G Cm Fm G G', play: [['heart', { s: 1, wet: .05 }, 'x.x.'], ['snare', { s: 4, v: .55, wet: .3 }, '....x.......x..-'], ['beep', { s: 2, v: .8, pan: .45, wet: .35 }, 'c6 . . . c6 . . .'], ['shake', { s: 4, v: .8, pan: -.4 }, 'x-o-x-o-'], ['bass', { s: 2, o: 36, v: .9, duck: .3 }, 'r r 1 r r r 2 1'], ['piano', { s: 4, o: 48, wet: .35 }, '0 2 1 2 3 2 1 2 4 3 2 3 1 2 1 2'], ['hum', { s: 1, c: 58, v: .7, wet: .5 }, '* _ _ _'], ['strings', { s: 1, v: 1.1, wet: .5 }, ASK2]] },
  ] },
  b: { bpm: 126, beats: 4, loud: 1.06, room: { size: 1.2, tail: 2 }, parts: [
    { ch: 'Cm Ab Fm G Cm Ab Fm G', play: [['heart', { s: 2, wet: .05 }, 'x...x...'], ['kick', { s: 4, v: .9 }, 'x...x...x...x.x.'], ['crack', { s: 4, v: .8 }, '....x.......x...'], ['shake', { s: 4, pan: -.4 }, 'xoxoxoxo'], ['beep', { s: 2, v: .7, pan: .45, wet: .3 }, 'c6 . c6 . c6 . c6 .'], ['crash', { s: 1, v: .8 }, 'x...|....|....|....'], ['grind', { s: 4, o: 36, gate: .8, duck: .4 }, 'r . r r . r r . r . r r . r 2 1'], ['piano', { s: 4, o: 60, v: .8, wet: .35 }, '0 1 2 3 2 1 0 1 2 3 4 3 2 1 2 1'], ['strings', { s: 1, v: 1.1, wet: .45 }, ASK], ['brass', { s: 1, up: -12, v: .7, wet: .3 }, ASK]] },
    { ch: 'Eb Bb Ab G Cm Fm G G', play: [['kick', { s: 4 }, 'x...x...x...x...'], ['crack', { s: 4, v: .9 }, '....x.......x..o'], ['shake', { s: 4, pan: -.4 }, 'xoxoxoxo'], ['low', { s: 4, v: .8, pan: .2 }, '......x..x....x.'], ['crash', { s: 1, v: .8 }, 'x...|....|....|....'], ['grind', { s: 4, o: 36, gate: .8, duck: .4 }, 'r r r r 2 r 1 r r r r r 2 1 r r'], ['choir', { s: 1, c: 64, v: .75, wet: .5 }, '* _ _ _'], ['bow', { s: 4, o: 60, v: .55, wet: .25 }, '0 2 1 2 3 2 1 2'], ['lead', { s: 1, wet: .35 }, ASK2]] },
  ] },
};

// ── 뤼키오스: 뛰는 까마귀 떼. 뜯는 줄과 짧은 울음, 셋씩 나뉜 박자 ──
const LYK = 'e5 . e5 f#5 . g5 b4 _ _ . . b4 | e5 . f#5 g5 . a5 b5 _ _ . . . | c5 . c5 d5 . e5 g4 _ _ . . g4 | b4 . c#5 d#5 . f#5 b5 _ _ . . . | b5 . a5 g5 . f#5 e5 _ _ . . e5 | a5 . g5 f#5 . e5 c5 _ _ . . c5 | e5 . d5 c5 . b4 g4 _ _ . . . | d#5 _ _ f#5 _ _ b4 _ _ _ . .';
const LYK2 = 'g5 _ _ e5 _ _ b4 _ _ e5 _ _ | f#5 _ _ d5 _ _ a4 _ _ _ . . | e5 _ _ c5 _ _ g4 _ _ c5 _ _ | d#5 _ _ f#5 _ _ b5 _ _ _ . . | b5 _ _ g5 _ _ e5 _ _ b5 _ _ | a5 _ _ f#5 _ _ d5 _ _ a5 _ _ | g5 _ f#5 e5 _ d5 c5 _ _ e5 _ _ | f#5 _ _ _ _ _ d#5 _ _ b4 _ _';
const lykeios = {
  a: { bpm: 126, beats: 4, parts: [
    { ch: 'Em Em C B Em Am C B', play: [['taiko', { s: 3, v: .8 }, 'x....ox.....'], ['wood', { s: 3, pan: .35 }, '..x..x..x..x'], ['tick', { s: 3, pan: -.35 }, 'x-ox-ox-ox-o'], ['caw', { s: 3, pan: .6, wet: .5 }, '............|.........x.x|............|............'], ['bass', { s: 3, o: 40, gate: .7, duck: .3 }, 'r . r r . . r . r 1 . .'], ['pizz', { s: 3, o: 52, pan: -.25, wet: .3 }, '0 1 2 1 2 3 2 1 2 1 0 1'], ['reed', { s: 3, v: .9, gate: .8, wet: .3 }, LYK]] },
    { ch: 'Em D C B Em D C B', play: [['taiko', { s: 3 }, 'x....ox..x.o'], ['clap', { s: 3, wet: .3 }, '...x.....x..'], ['tick', { s: 3, pan: -.35 }, 'x-ox-ox-ox-o'], ['wood', { s: 3, pan: .35 }, '..x..x..x..x'], ['bass', { s: 3, o: 38, gate: .7, duck: .3 }, 'r . r r . r r . r 2 . 1'], ['pizz', { s: 3, o: 52, pan: -.25, wet: .3 }, '3 2 1 2 1 0 1 2 3 2 1 2'], ['bow', { s: 3, c: 60, v: .5, wet: .3 }, '. . * . . * . . * . . *'], ['strings', { s: 3, v: .95, wet: .4 }, LYK2]] },
  ] },
  b: { bpm: 140, beats: 4, loud: 1.06, parts: [
    { ch: 'Em Em C B Em Am C B', play: [['taiko', { s: 3 }, 'x..x..x..x.x'], ['kick', { s: 3, v: .8 }, 'x.....x.....'], ['crack', { s: 3, v: .8 }, '...x.....x..'], ['hat', { s: 3, pan: .3 }, 'x-ox-ox-ox-o'], ['caw', { s: 3, pan: .6, wet: .5 }, '............|.......x.x.x|............|.........xx.'], ['crash', { s: 1, v: .8 }, 'x...|....|....|....'], ['grind', { s: 3, o: 40, gate: .7, duck: .4 }, 'r . r r . r r . r 2 . 1'], ['pizz', { s: 3, o: 64, pan: -.25, v: .9, wet: .3 }, '0 1 2 1 2 3 2 1 2 1 0 1'], ['reed', { s: 3, gate: .8, wet: .3 }, LYK], ['brass', { s: 3, up: -12, gate: .8, v: .7, wet: .3 }, LYK]] },
    { ch: 'Em D C B Em D C B', play: [['taiko', { s: 3 }, 'x..x.ox..xoo'], ['kick', { s: 3, v: .8 }, 'x..x..x..x..'], ['crack', { s: 3, v: .85 }, '...x.....x.o'], ['ride', { s: 3, pan: .3 }, 'x.ox.ox.ox.o'], ['crash', { s: 1, v: .8 }, 'x...|....|....|....'], ['grind', { s: 3, o: 38, gate: .7, duck: .4 }, 'r r r r . r r r r 2 . 1'], ['bow', { s: 3, o: 52, v: .6, wet: .25 }, '0 1 2 3 2 1 0 1 2 3 2 1'], ['strings', { s: 3, v: 1.1, wet: .4 }, LYK2], ['choir', { s: 1, c: 62, v: .55, wet: .5 }, '* _ _ _']] },
  ] },
};

// ── 아폴론: 리라와 합창. 해가 뜨는 것처럼 밝지만 단조에서 벗어나지 않는다 ──
const SUN = 'f#5 _ e5 d5 | d5 _ b4 _ | a4 _ d5 f#5 | e5 _ _ c#5 | d5 _ f#5 b5 | b5 _ a5 g5 | g5 _ f#5 e5 | f#5 _ a#4 c#5', SUN2 = 'b4 _ d5 _ g5 _ _ f#5 | e5 _ c#5 _ a4 _ _ _ | d5 _ f#5 _ b5 _ _ a5 | f#5 _ _ _ _ _ d5 _ | g5 _ f#5 _ e5 _ d5 _ | e5 _ _ _ a5 _ g5 _ | f#5 _ c#5 _ a#4 _ c#5 _ | f#5 _ _ _ _ _ _ _';
const apollo = {
  a: { bpm: 128, beats: 4, room: { size: 1.3, tail: 2.4 }, parts: [
    { ch: 'Bm G D A Bm G Em F#', play: [['taiko', { s: 4, v: .9 }, 'x.....x...x.....'], ['clap', { s: 4, v: .7, wet: .3 }, '....x.......x...'], ['shake', { s: 4, pan: .35 }, 'x-o-x-o-x-o-x-o-'], ['deep', { s: 2, o: 35, duck: .3 }, 'r . r r . r r .'], ['lyre', { s: 4, o: 59, pan: -.25, wet: .35 }, '0 1 2 3 4 3 2 1 2 3 4 5 4 3 2 1'], ['lyre', { s: 2, o: 47, v: .8, pan: .25, wet: .3 }, '0 . 2 0 . 2 0 2'], ['choir', { s: 1, v: 1.05, wet: .5 }, SUN]] },
    { ch: 'G A Bm Bm Em A F# F#', play: [['kick', { s: 4 }, 'x.....x.x.......'], ['snare', { s: 4, v: .8, wet: .25 }, '....x.......x..-'], ['shake', { s: 4, pan: .35 }, 'xoxoxoxo'], ['crash', { s: 1, v: .7 }, 'x...|....|....|....'], ['bass', { s: 4, o: 35, gate: .8, duck: .35 }, 'r . r . r . r r r . r . 2 . 1 .'], ['lyre', { s: 4, o: 59, pan: -.25, wet: .35 }, '4 3 2 1 2 3 4 5 6 5 4 3 4 3 2 1'], ['hum', { s: 1, c: 59, v: .7, wet: .5 }, '* _ _ _'], ['strings', { s: 2, v: 1.1, wet: .45 }, SUN2]] },
  ] },
  b: { bpm: 140, beats: 4, up: 2, loud: 1.08, room: { size: 1.3, tail: 2.2 }, parts: [
    { ch: 'Bm G D A Bm G Em F#', play: [...beatKit(), ['taiko', { s: 4, v: .8 }, 'x..x..x...x.x...'], ['ride', { s: 4, pan: .35 }, 'x.o.x.o.x.o.x.o.'], ['crash', { s: 1, v: .8 }, 'x...|....|....|....'], ['grind', { s: 4, o: 35, gate: .8, duck: .4 }, 'r . r r r . r r r . r r 2 . 1 .'], ['lyre', { s: 4, o: 59, pan: -.25, v: 1.1, wet: .3 }, '0 1 2 3 4 3 2 1 2 3 4 5 4 3 2 1'], ['choir', { s: 1, v: 1.1, wet: .45 }, SUN], ['brass', { s: 1, up: -12, v: .85, wet: .3 }, SUN]] },
    { ch: 'G A Bm Bm Em A F# F#', play: [...beatKit(), ['kick', { s: 4, v: .7 }, '..x...x...x...x.'], ['low', { s: 4, v: .8, pan: -.2 }, '......x..x....xo'], ['hat', { s: 4, pan: .35 }, 'x-x-x-x-x-x-x-x-'], ['crash', { s: 1, v: .8 }, 'x...|....|....|....'], ['grind', { s: 4, o: 35, gate: .8, duck: .4 }, 'r r r r 2 r r r r r r r 2 r 1 r'], ['lyre', { s: 4, o: 71, pan: -.25, v: .9, wet: .3 }, '2 1 0 1 2 3 2 1 0 1 2 3 4 3 2 1'], ['choir', { s: 1, c: 66, v: .7, wet: .5 }, '* _ _ _'], ['strings', { s: 2, v: 1.1, wet: .4 }, SUN2], ['lead', { s: 2, v: .85, wet: .3 }, SUN2]] },
  ] },
};

// ── 제1선별기: 돌아가는 기계. 쇳소리와 낮은 톱니, 반음 위로 어긋나는 화음 ──
const SIFT = 'd4 _ . d4 f4 _ d4 . | g#4 _ g4 _ d4 _ . . | eb4 _ . eb4 g4 _ bb4 . | a4 _ f4 _ d4 _ _ . | d4 _ . d4 f4 _ a4 . | c5 _ a4 _ f4 _ . . | bb4 _ g4 _ eb4 _ g4 . | a4 _ _ _ d4 _ _ .';
const sifter = {
  a: { bpm: 122, beats: 4, room: { size: .8, tail: 1.1 }, parts: [
    { ch: 'D5 D5 Eb D5 D5 F Eb D5', play: [['kick', { s: 4 }, 'x...x...x...x...'], ['clank', { s: 4, pan: .4, wet: .3 }, '....x.......x.o.'], ['anvil', { s: 4, pan: -.5, v: .7, wet: .4 }, '..............x.|................'], ['tick', { s: 4, pan: -.2 }, 'x-x-x-x-x-x-x-x-'], ['steam', { s: 4, pan: .6 }, '................|........x.......'], ['grind', { s: 4, o: 38, gate: .7, duck: .45 }, 'r r . r . r r . r r . r . r 2 .'], ['brass', { s: 2, v: .9, wet: .25 }, SIFT]] },
    { ch: 'Gm Eb F D Gm Eb D D', play: [['kick', { s: 4 }, 'x...x...x...x.x.'], ['crack', { s: 4, v: .8 }, '....x.......x...'], ['clank', { s: 4, pan: .4, wet: .3 }, '..x...x...x...x.'], ['anvil', { s: 4, pan: -.5, v: .7, wet: .4 }, 'x...............'], ['tick', { s: 4, pan: -.2 }, 'x-x-x-x-x-x-x-x-'], ['grind', { s: 4, o: 38, gate: .7, duck: .45 }, 'r . r r . r r . r . r r . r 2 1'], ['chip', { s: 4, o: 62, pan: .25, wet: .25 }, '0 1 2 0 1 2 0 1 2 0 1 2 3 2 1 0'], ['brass', { s: 2, v: .95, wet: .25 }, 'g4 _ _ bb4 d5 _ _ _ | eb5 _ d5 _ bb4 _ g4 _ | a4 _ _ c5 f5 _ _ _ | f#5 _ _ _ d5 _ _ _ | g5 _ _ d5 bb4 _ _ _ | bb4 _ c5 _ d5 _ eb5 _ | d5 _ _ _ a4 _ _ _ | f#4 _ a4 _ c5 _ a4 _']] },
  ] },
  b: { bpm: 136, beats: 4, up: 1, loud: 1.06, room: { size: .8, tail: 1.1 }, parts: [
    { ch: 'D5 D5 Eb D5 D5 F Eb D5', play: [['kick', { s: 4 }, 'x...x..xx...x...'], ['crack', { s: 4, v: .85 }, '....x.......x..o'], ['clank', { s: 4, pan: .4, wet: .3 }, '..x...x...x...xo'], ['anvil', { s: 4, pan: -.5, v: .8, wet: .4 }, 'x.......x.......'], ['hat', { s: 4, pan: -.2 }, 'x-x-x-x-x-x-x-x-'], ['steam', { s: 4, pan: .6 }, '................|........x.......'], ['grind', { s: 4, o: 38, gate: .7, duck: .45, v: 1.1 }, 'r r r . r r r . r r r . r r 2 1'], ['brass', { s: 2, wet: .25 }, SIFT], ['lead', { s: 2, up: 12, v: .75, wet: .3 }, SIFT]] },
    { ch: 'Gm Eb F D Gm Eb D D', play: [['kick', { s: 4 }, 'x.x.x.x.x.x.x.x.'], ['crack', { s: 4, v: .9 }, '....x.......x.oo'], ['anvil', { s: 4, pan: -.5, v: .8, wet: .4 }, 'x...x...x...x...'], ['clank', { s: 4, pan: .4, wet: .3 }, '..x...x...x...x.'], ['open', { s: 4, pan: .2, v: .8 }, '..x...x...x...x.'], ['grind', { s: 4, o: 38, gate: .7, duck: .45, v: 1.1 }, 'r r r r 2 r r r r r r r 2 1 2 1'], ['chip', { s: 4, o: 62, pan: .25, wet: .25 }, '3 2 1 0 3 2 1 0 4 3 2 1 4 3 2 1'], ['brass', { s: 2, wet: .25 }, 'g4 _ _ bb4 d5 _ _ _ | eb5 _ d5 _ bb4 _ g4 _ | a4 _ _ c5 f5 _ _ _ | f#5 _ _ _ d5 _ _ _ | g5 _ _ d5 bb4 _ _ _ | bb4 _ c5 _ d5 _ eb5 _ | d5 _ _ _ a4 _ _ _ | f#4 _ a4 _ c5 _ a4 _']] },
  ] },
};

// ── 데메테르: 풍년을 축하하는 왈츠. 2페이즈에서는 같은 춤이 훨씬 빠르고 거칠어진다 ──
const REAP = 'd5 _ _ c5 bb4 _ | a4 _ g4 _ bb4 _ | c5 _ _ d5 eb5 _ | d5 _ _ _ . . | g5 _ _ f5 d5 _ | eb5 _ d5 _ bb4 _ | c5 _ eb5 _ d5 c5 | d5 _ f#4 _ a4 _', REAP_ = 'd5 _ _ c5 bb4 _ | a4 _ g4 _ bb4 _ | c5 _ _ d5 eb5 _ | d5 _ _ _ g5 a5 | bb5 _ a5 g5 d5 _ | eb5 _ g5 _ bb5 _ | a5 _ f#5 _ c5 _ | bb4 _ a4 _ g4 _';
const REAP2 = 'f5 _ _ d5 bb4 _ | a4 _ c5 _ f5 _ | g5 _ _ a5 bb5 _ | a5 _ f#5 _ d5 _ | g5 _ eb5 _ bb4 _ | f5 _ d5 _ bb4 _ | eb5 _ d5 _ c5 _ | d5 _ _ _ a4 _';
const demeter = {
  a: { bpm: 156, beats: 3, parts: [
    { ch: 'Gm Gm Cm D Gm Eb Cm D Gm Gm Cm D Gm Eb D Gm', play: [['boom', { s: 1, v: .7 }, 'x..'], ['wood', { s: 1, pan: .3, v: .8 }, '.oo'], ['shake', { s: 2, pan: -.35 }, 'x-o-o-'], ['bass', { s: 1, o: 38, gate: .7 }, 'r . .'], ['harp', { s: 2, o: 55, pan: .3, wet: .35 }, '0 1 2 3 2 1'], ['reed', { s: 1, c: 60, v: .38, gate: .55, pan: -.2 }, '. * *'], ['reed', { s: 2, wet: .3 }, REAP + ' | ' + REAP_]] },
    { ch: 'Bb F Gm D Eb Bb Cm D', times: 2, play: [['boom', { s: 1, v: .8 }, 'x..'], ['snare', { s: 2, v: .5, wet: .2 }, '..x.x.|..x.xo'], ['shake', { s: 2, pan: -.35 }, 'x-o-o-'], ['crash', { s: 1, v: .6 }, 'x..|...|...|...|...|...|...|...'], ['bass', { s: 1, o: 38, gate: .7 }, 'r 1 1'], ['harp', { s: 2, o: 55, pan: .3, wet: .35 }, '3 2 1 0 1 2'], ['reed', { s: 1, c: 60, v: .38, gate: .55, pan: -.2 }, '. * *'], ['strings', { s: 2, wet: .4 }, REAP2], ['bell', { s: 1, v: .5, wet: .5, from: 8, pan: .4 }, '4 . .']] },
  ] },
  b: { bpm: 192, beats: 3, loud: 1.08, parts: [
    { ch: 'Gm Gm Cm D Gm Eb Cm D Gm Gm Cm D Gm Eb D Gm', play: [['kick', { s: 1 }, 'x..'], ['taiko', { s: 2, v: .8 }, 'x....o|x...oo'], ['crack', { s: 1, v: .7 }, '..x|.x.'], ['swish', { s: 1, pan: .5, wet: .3 }, '...|...|...|.x.'], ['hat', { s: 2, pan: -.35 }, 'x-x-x-'], ['crash', { s: 1, v: .8 }, 'x..|...|...|...|...|...|...|...'], ['grind', { s: 2, o: 38, gate: .75, duck: .4 }, 'r . r r 2 r'], ['bow', { s: 2, c: 62, v: .6 }, '. . * . * .'], ['reed', { s: 2, v: 1.1, wet: .3 }, REAP + ' | ' + REAP_], ['brass', { s: 2, up: -12, v: .8, wet: .3 }, REAP + ' | ' + REAP_]] },
    { ch: 'Bb F Gm D Eb Bb Cm D', times: 2, play: [['kick', { s: 1 }, 'x.o'], ['taiko', { s: 2 }, 'x..x.o'], ['crack', { s: 1, v: .8 }, '.x.|..x'], ['ride', { s: 1, pan: -.35 }, 'xoo'], ['crash', { s: 1, v: .8 }, 'x..|...|...|...|...|...|...|...'], ['grind', { s: 2, o: 38, gate: .75, duck: .4 }, 'r r r r 2 1'], ['choir', { s: 1, c: 64, v: .7, wet: .45 }, '* _ _'], ['harp', { s: 2, o: 67, pan: .3, v: .9, wet: .3 }, '0 1 2 3 2 1'], ['strings', { s: 2, v: 1.1, wet: .4 }, REAP2], ['lead', { s: 2, v: .9, wet: .3, from: 8 }, REAP2]] },
  ] },
};

// ── 계류장의 잠수부: 물 밑에서 울리는 음파와 무거운 발걸음 ──
const DIVE = 'e4 _ _ b3 | g4 _ f#4 e4 | c4 _ _ g3 | e4 _ d4 c4 | a3 _ c4 e4 | a4 _ _ g4 | f#4 _ _ b3 | d#4 _ _ _', DIVE2 = 'b4 _ _ g4 | a4 _ g4 f#4 | g4 _ _ e4 | f#4 _ e4 d#4 | e4 _ g4 c5 | b4 _ a4 g4 | a4 _ f#4 _ | b4 _ _ _';
const diver = {
  a: { bpm: 96, beats: 4, room: { size: 1.4, tail: 2.8, damp: .5 }, parts: [
    { ch: 'Em Em C C Am Am B B', play: [['boom', { s: 4 }, 'x.........x.....'], ['anvil', { s: 4, v: .5, pan: -.5, wet: .6 }, '................|............x...'], ['clank', { s: 4, v: .8, pan: .3, wet: .4 }, '........x.......'], ['tick', { s: 4, v: .7, pan: -.3 }, '--x---x-'], ['sonar', { s: 1, v: 1, pan: .5, wet: .8 }, 'b5 . . . | . . . .'], ['deep', { s: 4, o: 28, v: 1.1, duck: .3 }, 'r . . r . . r . r . . r . . 1 .'], ['bow', { s: 4, o: 52, v: .4, pan: -.2, wet: .3 }, '0 . 0 1 . 0 . 1 0 . 0 1 . 2 1 0'], ['brass', { s: 1, v: 1.05, wet: .4 }, DIVE]] },
    { ch: 'Em D C B C Em D B', play: [['boom', { s: 4 }, 'x.....x...x.....'], ['crack', { s: 4, v: .6, wet: .4 }, '....x.......x...'], ['tick', { s: 4, v: .8, pan: -.3 }, '--x---x-'], ['sonar', { s: 1, v: .9, pan: .5, wet: .8 }, 'b5 . . . | . . . .'], ['wave', { s: 1, v: .7, wet: .3 }, '....|x...'], ['bass', { s: 4, o: 35, gate: .8, duck: .35 }, 'r . r r . r r . r . r r . r 2 1'], ['hum', { s: 1, c: 55, v: .8, wet: .5 }, '* _ _ _'], ['brass', { s: 1, v: 1.05, wet: .4 }, DIVE2]] },
  ] },
  b: { bpm: 112, beats: 4, loud: 1.06, room: { size: 1.3, tail: 2.2, damp: .45 }, parts: [
    { ch: 'Em Em C C Am Am B B', play: [['boom', { s: 4 }, 'x.......x.x.....'], ['kick', { s: 4, v: .8 }, 'x...x...x...x...'], ['crack', { s: 4, v: .8, wet: .3 }, '....x.......x...'], ['clank', { s: 4, pan: .3, wet: .35 }, '..x..x....x..x..'], ['hat', { s: 4, pan: -.3 }, 'x-x-x-x-'], ['crash', { s: 1, v: .7 }, 'x...|....|....|....'], ['sonar', { s: 1, v: .6, pan: .5, wet: .7 }, 'b5 . b5 .'], ['grind', { s: 4, o: 28, gate: .8, duck: .4 }, 'r r . r . r r . r r . r . r 2 1'], ['bow', { s: 4, o: 52, v: .5, pan: -.2, wet: .3 }, '0 1 0 2 0 1 0 2 0 1 0 2 3 2 1 0'], ['brass', { s: 1, v: 1.1, wet: .35 }, DIVE], ['strings', { s: 1, up: 12, v: .8, wet: .45 }, DIVE]] },
    { ch: 'Em D C B C Em D B', play: [['kick', { s: 4 }, 'x...x...x...x.x.'], ['low', { s: 4, pan: .2 }, '......x..x....xo'], ['crack', { s: 4, v: .85, wet: .3 }, '....x.......x..o'], ['clank', { s: 4, pan: .3, wet: .35 }, '..x...x...x...x.'], ['hat', { s: 4, pan: -.3 }, 'x-x-x-x-'], ['crash', { s: 1, v: .8 }, 'x...|....|....|....'], ['grind', { s: 4, o: 35, gate: .8, duck: .4 }, 'r r r r . r r . r r r r . r 2 1'], ['choir', { s: 1, c: 62, v: .75, wet: .5 }, '* _ _ _'], ['brass', { s: 1, v: 1.1, wet: .35 }, DIVE2], ['lead', { s: 1, up: 12, v: .7, wet: .35 }, DIVE2]] },
  ] },
};

// ── 카론: 노 젓는 뱃노래. 2페이즈에서는 같은 노래가 용이 이는 급류가 된다 ──
const ROW = 'd4 _ _ _ _ e4 f4 _ _ e4 _ d4 | a4 _ _ _ _ _ f4 _ _ d4 _ _ | bb4 _ _ _ _ a4 g4 _ _ d4 _ _ | f4 _ _ e4 _ _ d4 _ _ _ _ . | d4 _ _ f4 _ _ bb4 _ _ a4 _ g4 | a4 _ _ _ _ g4 f4 _ _ c4 _ _ | d4 _ _ g4 _ a4 bb4 _ _ g4 _ _ | a4 _ _ _ _ _ c#4 _ _ e4 _ _';
const ROW2 = 'd5 _ _ a4 _ _ f4 _ _ a4 _ _ | c5 _ _ g4 _ _ e4 _ _ _ _ _ | d5 _ _ bb4 _ _ g4 _ _ bb4 _ c5 | d5 _ _ _ _ _ a4 _ _ _ _ _ | f5 _ _ d5 _ _ bb4 _ _ d5 _ _ | e5 _ _ c5 _ _ g4 _ _ c5 _ _ | d5 _ _ c5 _ bb4 a4 _ _ g4 _ _ | a4 _ _ c#5 _ _ e5 _ _ _ _ _';
const charon = {
  a: { bpm: 92, beats: 4, room: { size: 1.45, tail: 2.9, damp: .45 }, parts: [
    { ch: 'Dm F Gm Dm Bb F Gm A', play: [['taiko', { s: 3, v: .9 }, 'x.....o.....'], ['wood', { s: 3, v: .8, pan: .4, wet: .4 }, '...x.....x..'], ['wave', { s: 1, wet: .3, pan: -.2 }, 'x...'], ['bell', { s: 1, v: .9, wet: .7, pan: .3 }, 'd4 . . . | . . . . | . . . . | . . . .'], ['deep', { s: 3, o: 33, duck: .2 }, 'r _ . . . r r _ . 1 _ .'], ['harp', { s: 3, o: 50, v: .9, pan: -.25, wet: .4 }, '0 1 2 3 2 1 0 1 2 3 2 1'], ['hum', { s: 3, v: 1.25, wet: .5 }, ROW], ['strings', { s: 1, c: 57, v: .35, wet: .5 }, '* _ _ _']] },
    { ch: 'Dm C Gm Dm Bb C Gm A', play: [['taiko', { s: 3 }, 'x....ox..o..'], ['clap', { s: 3, v: .6, wet: .5 }, '...x.....x..'], ['shake', { s: 3, pan: .35 }, 'x-ox-ox-ox-o'], ['wave', { s: 1, wet: .3, pan: -.2 }, 'x...'], ['bass', { s: 3, o: 34, gate: .8, duck: .3 }, 'r . r r . r r . r 1 . r'], ['harp', { s: 3, o: 50, pan: -.25, wet: .4 }, '3 2 1 2 1 0 1 2 3 4 3 2'], ['hum', { s: 1, c: 55, v: .9, wet: .5 }, '* _ _ _'], ['strings', { s: 3, wet: .45 }, ROW2], ['bell', { s: 1, v: .8, wet: .7, pan: .3 }, 'd4 . . . | . . . . | . . . . | . . . .']] },
  ] },
  b: { bpm: 124, beats: 4, loud: 1.1, room: { size: 1.4, tail: 2.4, damp: .4 }, parts: [
    { ch: 'Dm F Gm Dm Bb F Gm A', play: [['taiko', { s: 3 }, 'x..x.ox..x.o'], ['kick', { s: 3, v: .8 }, 'x.....x.....'], ['crack', { s: 3, v: .75, wet: .3 }, '...x.....x..'], ['tick', { s: 3, pan: .35 }, 'x-ox-ox-ox-o'], ['crash', { s: 1, v: .8 }, 'x...|....|....|....'], ['wave', { s: 1, wet: .3, pan: -.2 }, 'x...'], ['bell', { s: 1, v: .9, wet: .6, pan: .3 }, 'd4 . . . | . . . .'], ['grind', { s: 3, o: 33, gate: .75, duck: .4 }, 'r . r r . r r . r 2 . 1'], ['bow', { s: 3, o: 50, v: .5, pan: -.2, wet: .3 }, '0 1 2 3 2 1 0 1 2 3 2 1'], ['hum', { s: 3, v: 1.2, wet: .45 }, ROW], ['choir', { s: 3, up: 12, v: 1, wet: .5 }, ROW], ['brass', { s: 3, v: .75, wet: .3 }, ROW]] },
    { ch: 'Dm C Gm Dm Bb C Gm A', play: [['taiko', { s: 3 }, 'x..xoox..xoo'], ['kick', { s: 3, v: .9 }, 'x..x..x..x..'], ['crack', { s: 3, v: .85, wet: .3 }, '...x.....x.o'], ['ride', { s: 3, pan: .35 }, 'x.ox.ox.ox.o'], ['crash', { s: 1, v: .8 }, 'x...|....|....|....'], ['bell', { s: 1, v: .9, wet: .6, pan: .3 }, 'd4 . . . | . . . .'], ['grind', { s: 3, o: 34, gate: .75, duck: .4 }, 'r r r r . r r r r 2 1 r'], ['choir', { s: 1, c: 64, v: .8, wet: .5 }, '* _ _ _'], ['strings', { s: 3, v: 1.1, wet: .4 }, ROW2], ['brass', { s: 3, v: .85, wet: .3 }, ROW2]] },
  ] },
};

// ── 아르고스: 야경꾼의 딱따기와 시계, 멀리서 구르는 화차. 2페이즈에서는 같은 순찰 노래가 쉬지 않는 발차로 바뀐다 ──
const WATCH = 'c#5 _ _ f#5 _ _ e5 _ | d5 _ _ a4 _ _ _ . | b4 _ _ d5 _ _ f#5 _ | f5 _ _ c#5 _ _ _ . | c#5 _ _ f#5 _ _ a5 _ | g#5 _ _ e5 _ _ _ . | f#5 _ d5 _ b4 _ d5 _ | c#5 _ _ f5 _ _ g#5 _';
const WATCH2 = 'a5 _ g#5 _ f#5 _ c#5 _ | f#5 _ _ _ d5 _ a4 _ | b4 _ c#5 d5 _ f#5 _ b5 | a5 _ g#5 _ f5 _ c#5 _ | a5 _ _ b5 _ a5 g#5 _ | e5 _ _ a5 _ _ c#6 _ | b5 _ a5 _ f#5 _ d5 _ | f5 _ g#5 _ c#6 _ _ _';
const argus = {
  a: { bpm: 114, beats: 4, room: { size: 1.4, tail: 2.6, damp: .45 }, parts: [
    { ch: 'F#m D Bm C# F#m A Bm C#', play: [['wood', { s: 4, v: 1.1, pan: .35, wet: .5 }, 'x..x............|........x..x....'], ['tick', { s: 4, v: .8, pan: -.4 }, 'x...o...x...o...'], ['rail', { s: 4, v: .8, pan: -.2 }, 'x.......o.......'], ['kick', { s: 4, v: .75 }, 'x.........x.....'], ['deep', { s: 4, o: 30, v: 1, duck: .3 }, 'r _ . . . . r . . . r _ . . 1 .'], ['pizz', { s: 4, o: 54, v: .8, pan: -.25, wet: .35 }, '0 . 2 . 1 . 2 . 3 . 2 . 1 . 2 .'], ['reed', { s: 2, up: -12, v: .9, wet: .4 }, WATCH], ['strings', { s: 1, c: 57, v: .35, wet: .5 }, '* _ _ _']] },
    { ch: 'F#m D Bm C# A E Bm C#', play: [...beatKit(.85), ['wood', { s: 4, v: 1.1, pan: .35, wet: .4 }, 'x..x....x..x....'], ['rail', { s: 4, v: .9, pan: -.3 }, 'x...o...x...o...'], ['hat', { s: 4, pan: .3 }, '--x---x---x---x-'], ['crash', { s: 1, v: .7 }, 'x...|....|....|....'], ['bass', { s: 4, o: 30, gate: .8, duck: .35 }, 'r . r r . r r . r . r r . r 2 1'], ['pizz', { s: 4, o: 54, v: .8, pan: -.25, wet: .35 }, '0 2 1 2 3 2 1 2 4 3 2 3 1 2 1 2'], ['hum', { s: 1, c: 57, v: .8, wet: .5 }, '* _ _ _'], ['strings', { s: 2, v: 1, wet: .4 }, WATCH2]] },
  ] },
  b: { bpm: 140, beats: 4, loud: 1.08, room: { size: 1.35, tail: 2.2, damp: .4 }, parts: [
    { ch: 'F#m D Bm C# F#m A Bm C#', play: [...beatKit(), ['kick', { s: 4, v: .7 }, '......x...x....x'], ['wood', { s: 4, v: 1.1, pan: .35, wet: .35 }, 'x..x....x..x..x.'], ['clank', { s: 4, v: .8, pan: -.35, wet: .35 }, '....x..x....x...'], ['rail', { s: 4, pan: -.3 }, 'x...x...x...x...'], ['hat', { s: 4, pan: .3 }, 'x-x-x-x-x-x-x-x-'], ['crash', { s: 1, v: .9 }, 'x...|....|....|....'], ['grind', { s: 4, o: 30, gate: .78, duck: .4 }, 'r r . r r . r r . r r . r r 2 1'], ['bow', { s: 4, o: 54, v: .5, pan: -.2, wet: .25 }, '0 1 2 1 3 2 1 2'], ['brass', { s: 2, v: .85, wet: .35 }, WATCH], ['choir', { s: 1, c: 62, v: .7, wet: .5 }, '* _ _ _']] },
    { ch: 'F#m D Bm C# A E Bm C#', play: [...beatKit(), ['kick', { s: 4, v: .8 }, '..x...x...x...x.'], ['low', { s: 4, pan: .2 }, '............x.xo'], ['wood', { s: 4, v: 1, pan: .35, wet: .35 }, 'x..x..x.x..x..x.'], ['rail', { s: 4, pan: -.3 }, 'x...x...x...x...'], ['ride', { s: 4, pan: .3 }, 'x.o.x.o.x.o.x.o.'], ['crash', { s: 1 }, 'x...|....|....|....'], ['grind', { s: 4, o: 30, gate: .78, duck: .4 }, 'r r r r . r r . r r r r . r 2 1'], ['strings', { s: 1, c: 64, v: .6, wet: .35 }, '* _ _ _'], ['lead', { s: 2, wet: .3 }, WATCH2], ['reed', { s: 2, up: -12, v: .8, pan: -.35 }, WATCH2], ['choir', { s: 2, v: .7, wet: .45 }, WATCH]] },
  ] },
};

export const TUNES = { janus, asclepius, lykeios, apollo, sifter, demeter, diver, charon, argus };
