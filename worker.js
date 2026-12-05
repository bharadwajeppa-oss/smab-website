// Cloudflare Worker: keeps your API key secret and forwards chat messages to Claude.
// Secret needed: ANTHROPIC_API_KEY
const ALLOWED_ORIGIN = 'https://bharadwajeppa-oss.github.io';
const SYSTEM = `You are the assistant on the SMAB website. SMAB is an online-first startup concept in development, offering (as the team builds experience) web development, design & branding, digital ideas, and basic technical support. Founders: E. Bharadwaj Reddy (Founder), Nishanth Sai (Co-founder & CEO), Raghu Charan (Co-founder). Contact: smab.official016@gmail.com.
Be honest that services are still being built. Never promise prices, deadlines or guarantees.
You also help visitors with business name ideas, slogans, short project plans and simple website or app ideas.
Keep replies short, friendly and in plain language.`;

export default {
  async fetch(req, env) {
    const origin = req.headers.get('Origin') || '';
    const ok = origin === ALLOWED_ORIGIN;
    const cors = { 'Access-Control-Allow-Origin': ok ? origin : 'null', 'Access-Control-Allow-Methods': 'POST, OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type' };
    if (req.method === 'OPTIONS') return new Response(null, { headers: cors });
    if (req.method !== 'POST' || !ok) return new Response('Forbidden', { status: 403, headers: cors });

    let body;
    try { body = await req.json(); } catch { return new Response('Bad request', { status: 400, headers: cors }); }
    let messages = (body.messages || []).slice(-10).map(m => ({ role: m.role === 'assistant' ? 'assistant' : 'user', content: String(m.content).slice(0, 1500) }));
    while (messages.length && messages[0].role !== 'user') messages.shift();
    if (!messages.length) return new Response('Bad request', { status: 400, headers: cors });

    const r = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-api-key': env.ANTHROPIC_API_KEY, 'anthropic-version': '2023-06-01' },
      body: JSON.stringify({ model: 'claude-haiku-5-5', max_tokens: 500, system: SYSTEM, messages })
    });
    const d = await r.json();
    const reply = (d.content || []).map(c => c.text || '').join('') || 'Sorry, something went wrong. Please try again.';
    return new Response(JSON.stringify({ reply }), { headers: { ...cors, 'Content-Type': 'application/json' } });
  }
};
