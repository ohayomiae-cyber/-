// 엔진과 build-guide.mjs 가 같은 방식으로 계산하는 플레이 지표.
// play: '어떤 플레이를 해야 하는지' 후보 (결과에 가까운 골드는 제외), model: 예상 승률 모델 입력, fam: 같은 계열은 하나만 추천
export const METRICS = {
  kp:        { name: '킬 관여율',            fmt: 'pct', fam: 'kp',    play: 1, model: 1 },
  killShare: { name: '팀 킬 중 내 킬',        fmt: 'pct', fam: 'kill',  play: 1, model: 1 },
  dmgShare:  { name: '팀 내 피해 비중',       fmt: 'pct', fam: 'dmg',   play: 1, model: 1 },
  dpm:       { name: '분당 챔피언 피해',      fmt: 'n',   fam: 'dmg',   play: 1, model: 0 },
  takenShare:{ name: '팀 내 받은 피해 비중',  fmt: 'pct', fam: 'taken', play: 1, model: 1 },
  deathsPm:  { name: '분당 데스',            fmt: 'f2',  fam: 'death', play: 1, model: 1 },
  cspm:      { name: '분당 CS',              fmt: 'f1',  fam: 'cs',    play: 1, model: 1 },
  csDiff:    { name: '맞라인 대비 분당 CS 차이', fmt: 'sf1', fam: 'cs', play: 1, model: 1 },
  dmgDiff:   { name: '맞라인 대비 분당 피해 차이', fmt: 'sn', fam: 'dmg', play: 1, model: 1 },
  wpm:       { name: '분당 와드 설치',        fmt: 'f2',  fam: 'ward',  play: 1, model: 1 },
  cwpm:      { name: '분당 제어 와드 구매',   fmt: 'f2',  fam: 'ctrl',  play: 1, model: 1 },
  ccpm:      { name: '분당 CC 시간(초)',      fmt: 'f2',  fam: 'cc',    play: 1, model: 1 },
  healpm:    { name: '분당 회복량(자가 회복 포함)', fmt: 'n', fam: 'heal', play: 0, healer: 1, model: 1 },
  gpm:       { name: '분당 골드',            fmt: 'n',   fam: 'gold',  play: 0, model: 0 },
};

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
