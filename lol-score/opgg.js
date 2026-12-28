// OP.GG 공식 MCP 서버(https://mcp-api.op.gg/mcp)에서 전적을 받아 엔진이 쓰는 match-v5 모양으로 바꿉니다.
// 브라우저 페이지(claude.ai 커넥터 경유)와 Node CLI(직접 HTTP) 양쪽에서 씁니다.

export const OPGG_ENDPOINT = 'https://mcp-api.op.gg/mcp';
export const OPGG_TOOLS = ['lol_list_summoner_matches', 'lol_get_summoner_game_detail'];
export const REGIONS = ['KR', 'JP', 'NA', 'EUW', 'EUNE', 'OCE', 'BR', 'LAN', 'LAS', 'TR', 'RU', 'SG', 'PH', 'TH', 'TW', 'VN', 'ME'];

// ── OP.GG 응답 형식 파서 ──
// "class Stats: kill,death,..." 줄들 + "Root(Data([GameHistory(\"id\",1011,[...])]))" 형태의 위치 기반 값.
export function parseOpgg(text) {
  const classes = {};
  const lines = String(text).split('\n');
  let i = 0;
  for (; i < lines.length; i++) {
    const m = /^class (\w+): ?(.*)$/.exec(lines[i]);
    if (m) classes[m[1]] = m[2] ? m[2].split(',').map((s) => s.trim()) : [];
    else if (lines[i].trim() && Object.keys(classes).length) break;
  }
  const src = lines.slice(i).join('\n').trim();
  let pos = 0;
  const ws = () => { while (/\s/.test(src[pos])) pos++; };
  const fail = (msg) => { throw new Error(`OP.GG 응답 해석 실패 (${msg}, 위치 ${pos})`); };
  function value() {
    ws();
    const c = src[pos];
    if (c === '"') {
      let j = pos + 1;
      while (j < src.length && src[j] !== '"') j += src[j] === '\\' ? 2 : 1;
      const s = JSON.parse(src.slice(pos, j + 1));
      pos = j + 1;
      return s;
    }
    if (c === '[') {
      pos++; const arr = []; ws();
      if (src[pos] === ']') { pos++; return arr; }
      for (;;) { arr.push(value()); ws(); if (src[pos] === ',') { pos++; continue; } if (src[pos] === ']') { pos++; return arr; } fail('배열'); }
    }
    const num = /^-?\d+(\.\d+)?([eE][-+]?\d+)?/.exec(src.slice(pos, pos + 40));
    if (num) { pos += num[0].length; return Number(num[0]); }
    const word = /^[A-Za-z_]\w*/.exec(src.slice(pos, pos + 80));
    if (!word) fail('값');
    pos += word[0].length;
    const w = word[0];
    if (w === 'true' || w === 'True') return true;
    if (w === 'false' || w === 'False') return false;
    if (w === 'null' || w === 'None') return null;
    ws();
    if (src[pos] !== '(') fail('알 수 없는 단어 ' + w);
    pos++;
    const args = []; ws();
    if (src[pos] === ')') pos++;
    else for (;;) { args.push(value()); ws(); if (src[pos] === ',') { pos++; continue; } if (src[pos] === ')') { pos++; break; } fail('인자'); }
    const fields = classes[w];
    if (!fields) return args;
    const o = {};
    fields.forEach((f, k) => { o[f] = args[k]; });
    return o;
  }
  if (!src) fail('빈 응답');
  return value();
}

const STAT = 'stats.{assist,death,kill,gold_earned,minion_kill,neutral_minion_kill,op_score,result,time_ccing_others,total_damage_dealt_to_champions,total_damage_taken,total_heal,vision_wards_bought_in_game,ward_place}';
const listFields = (n) => {
  const G = 'data.game_history[]', P = G + '.participants[]';
  return [`${G}.{created_at,game_length_second,game_map,game_type,id}`, `${P}.{champion_name,items[],position,spells[],team_key}`,
    `${P}.summoner.{game_name,tagline,puuid}`, `${P}.${STAT}`, `${G}.teams[].key`,
    `${G}.teams[].game_stat.{baron_kill,champion_kill,dragon_kill,horde_kill,is_win,rift_herald_kill,tower_kill}`, `${G}.average_tier_info.tier`];
};
const detailFields = () => {
  const T = 'data.game_detail.teams[]', P = T + '.participants[]';
  return ['data.game_detail.{created_at,game_length_second,game_map,game_type,id}', `${T}.key`,
    `${T}.game_stat.{baron_kill,champion_kill,dragon_kill,horde_kill,is_win,rift_herald_kill,tower_kill}`,
    `${P}.{champion_name,items[],position,spells[],team_key,is_target}`, `${P}.summoner.{game_name,tagline,puuid}`, `${P}.${STAT}`, 'data.game_detail.average_tier_info.tier'];
};

const POS = { TOP: 'TOP', JUNGLE: 'JUNGLE', MID: 'MIDDLE', MIDDLE: 'MIDDLE', ADC: 'BOTTOM', BOTTOM: 'BOTTOM', SUPPORT: 'UTILITY', UTILITY: 'UTILITY' };
const MAP = { SUMMONERS_RIFT: 11, HOWLING_ABYSS: 12 };
const TRINKETS = new Set([0, 3340, 3363, 3364, 3330, 3513]);
const n = (x) => (typeof x === 'number' && isFinite(x) ? x : undefined);

// OP.GG 게임 → match-v5 모양. 없는 지표(시야 점수, 오브젝트 피해, 주문 사용 횟수 등)는 비워 두면 엔진이 그 요소를 빼고 계산합니다.
export function toMatch(g, region = 'KR') {
  const teams = g.teams || [];
  const plist = teams.some((t) => Array.isArray(t.participants)) ? teams.flatMap((t) => t.participants || []) : g.participants || [];
  const tid = (k) => (k === 'RED' ? 200 : 100);
  const stat = (k) => teams.find((t) => tid(t.key) === k)?.game_stat || {};
  let id = 1;
  const participants = plist.map((q) => {
    const s = q.stats || {};
    const teamId = tid(q.team_key);
    const items = (q.items || []).filter((x) => !TRINKETS.has(x)).slice(0, 6);
    const p = {
      participantId: id++, teamId, puuid: q.summoner?.puuid, riotIdGameName: q.summoner?.game_name, riotIdTagline: q.summoner?.tagline,
      championName: q.champion_name, teamPosition: POS[q.position] || '', win: s.result === 'WIN',
      kills: n(s.kill) ?? 0, deaths: n(s.death) ?? 0, assists: n(s.assist) ?? 0,
      totalMinionsKilled: n(s.minion_kill), neutralMinionsKilled: n(s.neutral_minion_kill) ?? 0,
      goldEarned: n(s.gold_earned), totalDamageDealtToChampions: n(s.total_damage_dealt_to_champions), totalDamageTaken: n(s.total_damage_taken), totalHeal: n(s.total_heal),
      timeCCingOthers: n(s.time_ccing_others), visionWardsBoughtInGame: n(s.vision_wards_bought_in_game), wardsPlaced: n(s.ward_place),
      summoner1Id: q.spells?.[0], summoner2Id: q.spells?.[1],
      _opScore: n(s.op_score), _teamKills: n(stat(teamId).champion_kill), _source: 'OP.GG', _target: !!q.is_target,
    };
    items.forEach((it, k) => { p['item' + k] = it; });
    for (let k = items.length; k < 6; k++) p['item' + k] = 0;
    for (const k of Object.keys(p)) if (p[k] === undefined) delete p[k];
    return p;
  });
  const full = participants.length >= 10;
  if (!full) for (const p of participants) { p._partial = true; }
  return {
    metadata: { matchId: `OPGG_${region}_${g.id}`, source: 'OP.GG' },
    info: {
      gameCreation: Date.parse(g.created_at) || 0, gameDuration: n(g.game_length_second) ?? 0, mapId: MAP[g.game_map] ?? 30,
      gameType: g.game_type, participants, _tier: g.average_tier_info?.tier || g._tier || undefined,
      teams: [100, 200].map((t) => {
        const s = stat(t);
        return { teamId: t, win: !!s.is_win, objectives: { dragon: { kills: n(s.dragon_kill) ?? 0 }, baron: { kills: n(s.baron_kill) ?? 0 }, riftHerald: { kills: n(s.rift_herald_kill) ?? 0 }, horde: { kills: n(s.horde_kill) ?? 0 }, tower: { kills: n(s.tower_kill) ?? 0 }, champion: { kills: n(s.champion_kill) ?? 0 } } };
      }),
    },
  };
}

// call(toolName, args) → 응답 텍스트. 최근 전적 목록을 받고, 경기마다 10명 상세를 받아 비교 표본을 채웁니다.
export async function fetchOpgg(call, { gameName, tagLine, region = 'KR', limit = 20, lang = 'ko_KR', detail = true, onProgress = () => {} }) {
  const base = { region, lang, client_app: 'lol-score/1.0' };
  const hist = parseOpgg(await call('lol_list_summoner_matches', { ...base, game_name: gameName, tag_line: tagLine, limit: Math.max(5, Math.min(20, limit)), desired_output_fields: listFields() }));
  const games = hist?.data?.game_history || [];
  const entries = [];
  let partial = 0;
  for (const [k, g] of games.entries()) {
    onProgress(k, games.length);
    let match = null;
    if (detail) {
      try {
        const d = parseOpgg(await call('lol_get_summoner_game_detail', { ...base, game_id: g.id, created_at: g.created_at, focus_riot_id: `${gameName}#${tagLine}`, desired_output_fields: detailFields() }));
        if (d?.data?.game_detail) match = toMatch(d.data.game_detail, region);
      } catch { /* 상세를 못 받으면 목록 데이터(본인만)로 대신 */ }
    }
    if (!match) { match = toMatch(g, region); partial++; }
    entries.push({ match });
  }
  onProgress(games.length, games.length);
  return { entries, partial, opggUrl: `https://www.op.gg/summoners/${region.toLowerCase()}/${encodeURIComponent(gameName)}-${encodeURIComponent(tagLine)}` };
}

// Node/브라우저 공용 최소 MCP(Streamable HTTP) 클라이언트. 브라우저는 CORS 때문에 막히므로 CLI에서만 씁니다.
export function httpCaller(endpoint = OPGG_ENDPOINT) {
  let sid = null, seq = 1, ready = null;
  const post = async (body) => {
    const h = { 'content-type': 'application/json', accept: 'application/json, text/event-stream' };
    if (sid) h['mcp-session-id'] = sid;
    const r = await fetch(endpoint, { method: 'POST', headers: h, body: JSON.stringify(body) });
    sid = r.headers.get('mcp-session-id') || sid;
    const t = await r.text();
    if (!r.ok) throw new Error(`OP.GG ${r.status}: ${t.slice(0, 200)}`);
    if (!t.trim()) return null;
    const data = t.includes('data:') ? t.split('\n').filter((l) => l.startsWith('data:')).map((l) => l.slice(5)).pop() : t;
    return JSON.parse(data);
  };
  const init = async () => {
    await post({ jsonrpc: '2.0', id: seq++, method: 'initialize', params: { protocolVersion: '2025-03-26', capabilities: {}, clientInfo: { name: 'lol-score', version: '1.0' } } });
    await post({ jsonrpc: '2.0', method: 'notifications/initialized' });
  };
  return async (name, args) => {
    ready ??= init();
    await ready;
    const r = await post({ jsonrpc: '2.0', id: seq++, method: 'tools/call', params: { name, arguments: args } });
    if (r?.error) throw new Error(r.error.message);
    if (r?.result?.isError) throw new Error(r.result.content?.map((c) => c.text).join(' ') || 'OP.GG 도구 오류');
    return (r?.result?.content || []).filter((c) => c.type === 'text').map((c) => c.text)[0] || '';
  };
}
