// 엔진과 build-guide.mjs 가 같은 방식으로 계산하는 플레이 지표.
// play: '어떤 플레이를 해야 하는지' 후보 (결과에 가까운 골드는 제외), model: 예상 승률 모델 입력, fam: 같은 계열은 하나만 추천
export const METRICS = {
  kp:        { name: '킬 관여율',            fmt: 'pct', fam: 'kp',    play: 1, model: 1 },
  killShare: { name: '팀 킬 중 내 킬',        fmt: 'pct', fam: 'kill',  play: 1, model: 1 },
  dmgShare:  { name: '팀 내 피해 비중',       fmt: 'pct', fam: 'dmg',   play: 1, model: 1 },
  dpm:       { name: '분당 챔피언 피해',      fmt: 'n',   fam: 'dmg',   play: 1, model: 0 },
  takenShare:{ name: '팀 내 받은 피해 비중',  fmt: 'pct', fam: 'taken', play: 1, model: 1 },
  deathsPm:  { name: '분당 데스',            fmt: 'f2',  fam: 'death', play: 1, model: 1, lower: 1 },
  cspm:      { name: '분당 CS',              fmt: 'f1',  fam: 'cs',    play: 1, model: 1 },
  csDiff:    { name: '맞라인 대비 분당 CS 차이', fmt: 'sf1', fam: 'cs', play: 1, model: 1 },
  dmgDiff:   { name: '맞라인 대비 분당 피해 차이', fmt: 'sn', fam: 'dmg', play: 1, model: 1 },
  wpm:       { name: '분당 와드 설치',        fmt: 'f2',  fam: 'ward',  play: 1, model: 1 },
  cwpm:      { name: '분당 제어 와드 구매',   fmt: 'f2',  fam: 'ctrl',  play: 1, model: 1 },
  ccpm:      { name: '분당 CC 시간(초)',      fmt: 'f2',  fam: 'cc',    play: 1, model: 1 },
  healpm:    { name: '분당 회복량(자가 회복 포함)', fmt: 'n', fam: 'heal', play: 0, healer: 1, model: 1 },
  gpm:       { name: '분당 골드',            fmt: 'n',   fam: 'gold',  play: 0, model: 0 },
  // ↓ Riot API 기록에만 있는 지표 (OP.GG 기록이면 null)
  vspm:      { name: '분당 시야 점수',        fmt: 'f2',  fam: 'ward',  play: 1, model: 1, riot: 1 },
  wkpm:      { name: '분당 와드 제거',        fmt: 'f2',  fam: 'wardkill', play: 1, model: 1, riot: 1 },
  objPart:   { name: '용·전령·바론·유충 관여율', fmt: 'pct', fam: 'obj', play: 1, model: 1, riot: 1 },
  bldgpm:    { name: '분당 건물 피해',        fmt: 'n',   fam: 'push',  play: 1, model: 1, riot: 1 },
  utilpm:    { name: '분당 아군 회복·보호막',  fmt: 'n',   fam: 'heal',  play: 0, healer: 1, model: 1, riot: 1 },
  gd15:      { name: '15분 맞라인 골드 차이',  fmt: 'sn',  fam: 'lane15', play: 1, model: 1, riot: 1, early: 1 },
  csd15:     { name: '15분 맞라인 CS 차이',    fmt: 'sn',  fam: 'lane15', play: 1, model: 1, riot: 1, early: 1 },
  xpd15:     { name: '15분 맞라인 경험치 차이', fmt: 'sn', fam: 'lane15', play: 1, model: 1, riot: 1, early: 1 },
  // ↓ 다시보기 분석(replay.js) 지표: 타임라인의 위치·이벤트로 계산
  gd10:      { name: '10분 맞라인 골드 차이',  fmt: 'sn',  fam: 'lane15', play: 1, model: 0, riot: 1, replay: 1, early: 1 },
  isoD10:    { name: '10분당 혼자 잡힌 데스',  fmt: 'f2',  fam: 'iso',   play: 1, model: 0, riot: 1, replay: 1, lower: 1 },
  lateIsoD:  { name: '20분 이후 혼자 잡힌 데스', fmt: 'n', fam: 'iso',   play: 1, model: 0, riot: 1, replay: 1, lower: 1 },
  fightPart: { name: '한타 참여율',            fmt: 'pct', fam: 'fight', play: 1, model: 0, riot: 1, replay: 1 },
  objPresence:{ name: '오브젝트 싸움 때 근처에 있던 비율', fmt: 'pct', fam: 'obj', play: 1, model: 0, riot: 1, replay: 1 },
  roam:      { name: '14분 전 다른 라인 킬 관여(로밍·갱킹)', fmt: 'n', fam: 'roam', play: 1, model: 0, riot: 1, replay: 1 },
  enemyHalf: { name: '3~14분 상대 진영에 있던 비율', fmt: 'pct', fam: 'press', play: 1, model: 0, riot: 1, replay: 1 },
  soloKills: { name: '솔로 킬',               fmt: 'n',   fam: 'solo',  play: 1, model: 0, riot: 1, replay: 1 },
  deathGold: { name: '죽을 때 들고 있던 골드(평균)', fmt: 'n', fam: 'back', play: 0, model: 0, riot: 1, replay: 1 },
  firstCore: { name: '첫 핵심 아이템 완성(분)', fmt: 'f1', fam: 'item', play: 1, model: 0, riot: 1, replay: 1, lower: 1 },
  jg5:       { name: '5분까지 정글 몹 처치',   fmt: 'n',   fam: 'jgclear', play: 1, model: 0, riot: 1, replay: 1 },
  towerPart: { name: '상대 포탑 파괴 때 관여·근처 비율', fmt: 'pct', fam: 'tower', play: 1, model: 0, riot: 1, replay: 1 },
  plates:    { name: '포탑 방패 막타', fmt: 'n',  fam: 'plate', play: 1, model: 0, riot: 1, replay: 1 },
  sidePush:  { name: '14분 이후 혼자 사이드 압박한 비율', fmt: 'pct', fam: 'side', play: 1, model: 0, riot: 1, replay: 1 },
  groupUp:   { name: '14분 이후 아군과 뭉쳐 있던 비율', fmt: 'pct', fam: 'group', play: 1, model: 0, riot: 1, replay: 1 },
};
export const REPLAY_KEYS = Object.keys(METRICS).filter((k) => METRICS[k].replay);

const per = (v, d) => (v == null || !d ? null : v / d);
export function metricsFor(x) {
  const { min } = x;
  return {
    kp: x.teamKills ? (x.k + x.a) / Math.max(1, x.teamKills) : null,
    killShare: x.teamKills ? x.k / Math.max(1, x.teamKills) : null,
    dmgShare: x.dmg != null && x.teamDmg ? x.dmg / x.teamDmg : null,
    dpm: per(x.dmg, min),
    takenShare: x.taken != null && x.teamTaken ? x.taken / x.teamTaken : null,
    deathsPm: per(x.d, min),
    cspm: per(x.cs, min),
    csDiff: x.cs != null && x.oppCs != null ? (x.cs - x.oppCs) / min : null,
    dmgDiff: x.dmg != null && x.oppDmg != null ? (x.dmg - x.oppDmg) / min : null,
    wpm: per(x.wards, min),
    cwpm: per(x.ctrl, min),
    ccpm: per(x.cc, min),
    healpm: per(x.heal, min),
    gpm: per(x.gold, min),
    vspm: per(x.vision, min),
    wkpm: per(x.wardsKilled, min),
    objPart: x.objTake != null && x.teamObj ? Math.min(1, x.objTake / x.teamObj) : null,
    bldgpm: per(x.bldg, min),
    utilpm: per(x.util, min),
    gd15: x.gd15 ?? null,
    csd15: x.csd15 ?? null,
    xpd15: x.xpd15 ?? null,
    ...Object.fromEntries(REPLAY_KEYS.map((k) => [k, x.rp?.[k] ?? null])),
  };
}

export function fmtMetric(k, v) {
  if (v == null || !isFinite(v)) return '-';
  const f = METRICS[k]?.fmt;
  if (f === 'pct') return `${(v * 100).toFixed(1)}%`;
  if (f === 'f2') return v.toFixed(2);
  if (f === 'f1') return v.toFixed(1);
  if (f === 'sf1') return `${v >= 0 ? '+' : ''}${v.toFixed(1)}`;
  if (f === 'sn') return `${v >= 0 ? '+' : ''}${Math.round(v)}`;
  return String(Math.round(v));
}

// ───── 챔피언별 '주요 목적' 축: 같은 목적을 보는 지표 묶음 ─────
// 빌드 때 챔피언마다 축별로 '잘한 판과 못한 판의 승률 차이'를 재서, 그 챔피언에서 승패를 가장 크게 가른 축을 주요 목적으로 삼습니다.
export const THEMES = {
  fight:  { name: '한타 참여',          aim: '한타에 빠지지 않고 같이 싸운다',        keys: ['fightPart', 'kp', 'groupUp'] },
  push:   { name: '포탑·사이드 압박',    aim: '사이드를 밀고 포탑을 깬다',            keys: ['bldgpm', 'towerPart', 'sidePush', 'plates'] },
  lane:   { name: '라인전 우위',         aim: '라인전에서 골드·CS·경험치를 앞선다',    keys: ['gd10', 'csd15', 'xpd15', 'csDiff'] },
  farm:   { name: '성장(파밍)',          aim: 'CS를 챙겨 핵심템을 빨리 완성한다',      keys: ['cspm', 'firstCore'] },
  carry:  { name: '피해 담당',           aim: '팀 피해의 큰 몫을 넣는다',             keys: ['dmgShare', 'dpm', 'dmgDiff'] },
  front:  { name: '앞라인·피해 받아내기', aim: '앞에서 맞아 주며 아군 딜러를 지킨다',    keys: ['takenShare'] },
  cc:     { name: '적 묶기(CC)',         aim: 'CC로 적을 묶어 싸움을 연다',           keys: ['ccpm'] },
  obj:    { name: '오브젝트 장악',        aim: '용·전령·바론 싸움에 함께한다',         keys: ['objPart', 'objPresence', 'jg5'] },
  vision: { name: '시야 장악',           aim: '와드를 깔고 지운다',                   keys: ['vspm', 'wpm', 'wkpm', 'cwpm'] },
  safe:   { name: '안 죽기·안 잡히기',    aim: '혼자 잡히지 않고 적게 죽는다',         keys: ['deathsPm', 'isoD10', 'lateIsoD'] },
  pick:   { name: '킬 결정력',           aim: '직접 킬을 따내고 솔로킬을 만든다',      keys: ['killShare', 'soloKills'] },
  roam:   { name: '로밍·갱킹',           aim: '라인전 중 다른 라인 킬에 관여한다',     keys: ['roam'] },
  heal:   { name: '아군 회복·보호',       aim: '회복·보호막으로 아군을 살린다',         keys: ['utilpm', 'healpm'], healer: 1 },
};
