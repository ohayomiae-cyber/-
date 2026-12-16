// 챔피언 운영 성향 (일반적인 공략·프로 경기 운영에서 통하는 분류, Claude가 정리)
// SPLIT: 1대1·사이드 압박으로 상대를 끌어들이는 챔피언 / TEAM: 한타·이니시·광역 피해가 핵심인 챔피언
// 목록에 없으면 유형으로 정함: 전사·암살자 → FLEX(상황 따라), 그 외 → TEAM
// 이 분류는 '출발점'일 뿐이고, 실제 판정은 같은 상황에서 이 성향 챔피언들이 각 선택을 했을 때의 결과 데이터로 합니다.
export const STYLE = {
  SPLIT: ['Tryndamere', 'Fiora', 'Jax', 'Yorick', 'Nasus', 'Camille', 'Gwen', 'Quinn', 'Trundle', 'Udyr', 'Kayle', 'Riven', 'Irelia', 'Shen', 'Illaoi',
    'Sion', 'TwistedFate', 'Akshan', 'Yone', 'Olaf', 'Garen', 'Darius', 'Volibear', 'Warwick', 'MasterYi', 'Kassadin', 'Aatrox', 'Mordekaiser', 'Ambessa', 'KSante', 'Briar', 'Naafiri', 'Teemo', 'Singed', 'Urgot', 'Renekton', 'Kled', 'Vayne', 'Gangplank'],
  TEAM: ['Malphite', 'Amumu', 'Orianna', 'Rell', 'Leona', 'JarvanIV', 'Seraphine', 'Kennen', 'Sejuani', 'Galio', 'Rakan', 'MissFortune', 'Ornn', 'MonkeyKing', 'Nautilus',
    'Alistar', 'Zac', 'Maokai', 'Lissandra', 'Azir', 'Viktor', 'Syndra', 'Ziggs', 'Xerath', 'Jinx', 'Aphelios', 'Zeri', 'Kalista', 'Xayah', 'Ashe', 'Varus', 'Sivir', 'Jhin', 'Lulu',
    'Janna', 'Milio', 'Nami', 'Soraka', 'Yuumi', 'Karma', 'Braum', 'Taric', 'Thresh', 'Gragas', 'Vi', 'Wukong', 'Hecarim', 'Nocturne', 'Skarner', 'Poppy', 'Chogath', 'Mundo', 'DrMundo',
    'Sett', 'Yasuo', 'Diana', 'Kaisa', 'Ezreal', 'Lux', 'Neeko', 'Annie', 'Veigar', 'Brand', 'Zyra', 'Morgana', 'Swain', 'Vladimir', 'Cassiopeia', 'Ryze', 'Anivia', 'Aurora', 'Hwei', 'Smolder', 'Mel'],
};
export const STYLE_KO = { SPLIT: '사이드·스플릿형', TEAM: '한타형', FLEX: '상황형' };
const MAP = Object.fromEntries(Object.entries(STYLE).flatMap(([s, l]) => l.map((k) => [k, s])));
export const styleOf = (key, arch) => MAP[key] || (['FIGHTER', 'SLAYER'].includes(arch) ? 'FLEX' : 'TEAM');
