// 브라우저에서 사용자 본인의 Riot API 키로 최근 경기(match-v5 + timeline-v5)와 솔로 랭크 티어를 받습니다.
// 키는 Riot 서버(*.api.riotgames.com)로만 보내고, 다른 곳에는 보내거나 저장하지 않습니다.
// Riot API는 브라우저 요청(CORS)을 허용하지만, claude.ai 아티팩트처럼 외부 요청을 막는 화면에서는 동작하지 않습니다.

// 서버 → [플랫폼 호스트, 경기 라우팅, 계정 라우팅]
export const RIOT_HOSTS = {
  KR: ['kr', 'asia', 'asia'], JP: ['jp1', 'asia', 'asia'],
  NA: ['na1', 'americas', 'americas'], BR: ['br1', 'americas', 'americas'], LAN: ['la1', 'americas', 'americas'], LAS: ['la2', 'americas', 'americas'],
  EUW: ['euw1', 'europe', 'europe'], EUNE: ['eun1', 'europe', 'europe'], TR: ['tr1', 'europe', 'europe'], RU: ['ru', 'europe', 'europe'], ME: ['me1', 'europe', 'europe'],
  OCE: ['oc1', 'sea', 'asia'], SG: ['sg2', 'sea', 'asia'], PH: ['ph2', 'sea', 'asia'], TH: ['th2', 'sea', 'asia'], TW: ['tw2', 'sea', 'asia'], VN: ['vn2', 'sea', 'asia'],
};

export class RiotError extends Error {
  constructor(kind, message, status) { super(message); this.kind = kind; this.status = status; }
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
// 개발용 키 한도: 호스트별 1초에 20회, 2분에 100회
const LIMITS = [[20, 1000], [100, 120000]];
const hist = {};
async function slot(host) {
  const h = (hist[host] ??= []);
  for (;;) {
    const now = Date.now();
    while (h.length && now - h[0] > 120000) h.shift();
    let wait = 0;
    for (const [n, ms] of LIMITS) {
      const recent = h.filter((t) => now - t < ms);
      if (recent.length >= n) wait = Math.max(wait, recent[recent.length - n] + ms - now + 50);
    }
    if (!wait) { h.push(now); return; }
    await sleep(wait);
  }
}

function caller(key, onWait) {
  return async (host, path, { optional = false } = {}) => {
    for (let attempt = 0; attempt < 5; attempt++) {
      await slot(host);
      let res;
      try {
        res = await fetch(`https://${host}.api.riotgames.com${path}`, { headers: { 'X-Riot-Token': key } });
      } catch (e) {
        throw new RiotError('blocked', `Riot 서버에 연결하지 못했습니다 (${e?.message || e})`, 0);
      }
      if (res.status === 429) {
        const s = Number(res.headers.get('retry-after')) || 10;
        onWait?.(s);
        await sleep(s * 1000);
        continue;
      }
      if (res.status === 401 || res.status === 403) {
        let detail = '';
        try { detail = (await res.json())?.status?.message || ''; } catch {}
        throw new RiotError('key', `API 키가 맞지 않거나 만료되었습니다 (${res.status}${detail ? ' ' + detail : ''})`, res.status);
      }
      if (res.status === 404) { if (optional) return null; throw new RiotError('notfound', '찾지 못했습니다', 404); }
      if (res.status >= 500) { await sleep(1500 * (attempt + 1)); continue; }
      if (!res.ok) throw new RiotError('http', `Riot API 오류 ${res.status}`, res.status);
      return res.json();
    }
    throw new RiotError('busy', 'Riot 서버가 계속 바쁩니다. 잠시 뒤 다시 시도하세요', 429);
  };
}

// 반환: { entries:[{match, timeline}], puuid, solo:{tier, rank, lp} | null }
export async function fetchRiot({ key, gameName, tagLine, region = 'KR', count = 20, timeline = true, queue = null, onProgress, onWait }) {
  key = String(key || '').replace(/[^A-Za-z0-9-]/g, ''); // 붙여넣을 때 섞인 공백·보이지 않는 문자 제거
  if (!/^RGAPI-[0-9a-f-]{30,}$/i.test(key)) throw new RiotError('format', 'API 키는 RGAPI-로 시작하는 전체 값을 넣어 주세요', 0);
  const [platform, route, accRoute] = RIOT_HOSTS[region] || RIOT_HOSTS.KR;
  const api = caller(key, onWait);
  const acc = await api(accRoute, `/riot/account/v1/accounts/by-riot-id/${encodeURIComponent(gameName)}/${encodeURIComponent(tagLine)}`)
    .catch((e) => { if (e.kind === 'notfound') throw new RiotError('notfound', `${gameName}#${tagLine}을(를) 찾지 못했습니다. 닉네임·태그를 확인하세요`, 404); throw e; });
  const league = await api(platform, `/lol/league/v4/entries/by-puuid/${acc.puuid}`, { optional: true }).catch(() => null);
  const s = (league || []).find((e) => e.queueType === 'RANKED_SOLO_5x5');
  const solo = s ? { tier: s.tier, rank: s.rank, lp: s.leaguePoints } : null;
  const ids = await api(route, `/lol/match/v5/matches/by-puuid/${acc.puuid}/ids?start=0&count=${Math.min(100, count)}${queue ? `&queue=${queue}` : ''}`);
  const entries = [];
  for (const [i, id] of ids.entries()) {
    onProgress?.(i, ids.length);
    const match = await api(route, `/lol/match/v5/matches/${id}`, { optional: true });
    if (!match?.info?.participants?.length) continue;
    const tl = timeline ? await api(route, `/lol/match/v5/matches/${id}/timeline`, { optional: true }).catch(() => null) : null;
    if (solo) match.info._tier = solo.tier;
    entries.push({ match, timeline: tl || undefined });
  }
  onProgress?.(ids.length, ids.length);
  return { entries, puuid: acc.puuid, solo };
}
