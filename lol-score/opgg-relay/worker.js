// OP.GG 공식 MCP 서버(https://mcp-api.op.gg/mcp)는 다른 사이트의 브라우저 요청(CORS)을 허용하지 않습니다.
// 이 Cloudflare Worker는 GitHub Pages의 평가 페이지에서 온 요청만 OP.GG로 그대로 넘기고, 응답에 CORS 허용 헤더를 붙입니다.
// 키나 개인정보는 없습니다. 무료 요금제(하루 10만 요청)로 충분합니다.
const TARGET = 'https://mcp-api.op.gg/mcp';
const ALLOWED = ['https://ohayomiae-cyber.github.io', 'http://localhost:8000', 'http://localhost:3000', 'http://localhost:8765'];

export default {
  async fetch(req) {
    const origin = req.headers.get('origin') || '';
    const ok = ALLOWED.includes(origin);
    const cors = {
      'access-control-allow-origin': ok ? origin : ALLOWED[0],
      'access-control-allow-methods': 'POST, OPTIONS',
      'access-control-allow-headers': 'content-type, accept, mcp-session-id, mcp-protocol-version',
      'access-control-expose-headers': 'mcp-session-id',
      'access-control-max-age': '86400',
      vary: 'origin',
    };
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
    if (!ok) return new Response('forbidden origin', { status: 403, headers: cors });
    if (req.method !== 'POST') return new Response('POST only', { status: 405, headers: cors });
    const h = new Headers();
    for (const k of ['content-type', 'accept', 'mcp-session-id', 'mcp-protocol-version']) { const v = req.headers.get(k); if (v) h.set(k, v); }
    const res = await fetch(TARGET, { method: 'POST', headers: h, body: await req.text() });
    const out = new Headers(cors);
    for (const k of ['content-type', 'mcp-session-id']) { const v = res.headers.get(k); if (v) out.set(k, v); }
    return new Response(res.body, { status: res.status, headers: out });
  },
};
