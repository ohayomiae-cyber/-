// 방마다 쓰는 그림의 목록. 지금 있는 방의 것만 펼쳐 둔다(core/assets.js 의 shelf).
// 목록에 빠진 그림도 제대로 그려지지만 처음 나올 때 잠깐 느려진다. 그림을 새로 쓰면 여기에도 적고 tools/art/build.py 의 PAGES 를 함께 본다.
const w = s => s.split(' ');
/** 어디서나 쓰는 것 */
const BASE = w('hero fx tiles props');
export const TITLE = [...BASE, 'title'];
/** 스테이지마다 늘 쓰는 것. 0 은 스테이지 바깥(오프닝, 대기실, 승강기) */
const STAGE = [
  w('p_home p_forge p_line chief mate pal duo sky sky_lit colossus far mid near fore m_plat m_tunnel'),
  w('p_line gateman signal shade soul mate pal duo m_plat m_tunnel m_hall'),
  w('p_ward p_record mate duo sickbed bed stitch drip viper m_ward m_plant'),
  w('p_street p_mall crow cymbal puppet hunter vendor soul shaft d_colossus d_far d_mid d_near d_row d_sky0 d_sky1 d_sky2 d_sky3'),
  w('p_street p_farm hound moth farmer wheelbot wheat crew d_hill d_ranks d_mill d_sky4'),
  w('p_river coat barnacle hawser soul c_far c_arch c_near c_dock'),
  w('p_yard docker brakeman semaphor y_sky y_far y_mid y_near y_shed'),
];
/** 그 방에서만 더 쓰는 것. 보스처럼 큰 그림은 여기에 적는다 */
const ROOM = Object.fromEntries(Object.entries({
  hallBack: 'p_ward', record: 'janus', gates: 'janus janus2', icu: 'asclepius serpent',
  plaza: 'd_hall', er3: 'p_ward m_ward sickbed asclepius apollo', dawn3: 'p_ward m_ward sickbed asclepius apollo', er3b: 'p_ward m_ward sickbed asclepius apollo', loft: 'lykeios wings', theater: 'p_ward m_ward sickbed asclepius apollo apollo2 wings sun d_hall d_seats stair',
  morning: 'vendor soul shaft d_colossus d_far d_mid d_near d_row d_sky3', train: 'demeter', vault: 'demeter demeter2',
  diver: 'diver', wait: 'charon', ferry: 'charon charon2 dragon drakemane drakeclaw', yard: 'argus argus2',
}).map(([k, v]) => [k, w(v)]));

/** 이 방을 그리는 데 필요한 그림. def.no: 몇 번째 스테이지인지 */
export const artOf = def => def ? [...new Set([...BASE, ...STAGE[def.no || 0], ...(ROOM[def.id] || [])])] : [];
/** 게임에 있는 모든 그림 */
export const ALL = [...new Set([...TITLE, ...STAGE.flat(), ...Object.values(ROOM).flat()])];
