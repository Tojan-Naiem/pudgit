// POST /api/guide  { part, ctx, extra }
// Asks Groq to write one part of the guide. The key (GROQ_API_KEY) never
// leaves the server. On a rate limit it returns 429 with retryAfter seconds
// so the browser can wait and try again.

import { buildMessages, PART_NAMES } from '../lib/prompts.js';

const MODEL = process.env.GROQ_MODEL || 'openai/gpt-oss-120b';

function parseJSON(text) {
  const s = String(text || '').replace(/^\s*```(?:json)?/i, '').replace(/```\s*$/, '');
  const a = s.indexOf('{'), b = s.lastIndexOf('}');
  if (a < 0 || b < a) throw new Error('No JSON in reply');
  return JSON.parse(s.slice(a, b + 1));
}

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'POST only' });
  if (!process.env.GROQ_API_KEY) return res.status(500).json({ error: 'GROQ_API_KEY is not set on the server.' });

  const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});
  const { part, ctx, extra } = body;
  if (!PART_NAMES.includes(part) || !ctx || !extra) return res.status(400).json({ error: 'Send part, ctx and extra.' });

  const { messages, max } = buildMessages(part, ctx, extra);
  const payload = {
    model: MODEL,
    messages,
    temperature: 0.3,
    max_completion_tokens: max + 500,
    response_format: { type: 'json_object' },
  };
  // gpt-oss models think before answering; keep that short to save tokens.
  if (MODEL.startsWith('openai/gpt-oss')) payload.reasoning_effort = 'low';

  try {
    const r = await fetch((process.env.GROQ_BASE_URL || 'https://api.groq.com/openai/v1') + '/chat/completions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + process.env.GROQ_API_KEY },
      body: JSON.stringify(payload),
    });

    if (r.status === 429) {
      const wait = Math.ceil(parseFloat(r.headers.get('retry-after') || '20')) || 20;
      return res.status(429).json({ error: 'Groq rate limit', retryAfter: Math.min(wait, 90) });
    }
    const j = await r.json().catch(() => ({}));
    if (r.status === 413) return res.status(413).json({ error: 'This repo is too big for Groq\'s free plan in one call. Upgrade the Groq plan or set GROQ_MODEL to a model with a higher limit.' });
    if (!r.ok) return res.status(502).json({ error: 'Groq: ' + (j.error?.message || r.status) });

    const text = j.choices?.[0]?.message?.content;
    let data;
    try { data = parseJSON(text); }
    catch { return res.status(502).json({ error: 'Groq returned text that was not valid JSON.', retryable: true }); }

    // Keep only issue picks that point at issues GitHub really returned.
    if (part === 'issues') {
      const real = new Set((extra.issues || []).map((i) => i.n));
      data.issues = (Array.isArray(data.issues) ? data.issues : []).filter((p) => p && real.has(Number(p.n))).slice(0, 12);
    }

    return res.status(200).json({ part, model: MODEL, usage: j.usage || null, data });
  } catch (e) {
    return res.status(500).json({ error: e.message || 'Request to Groq failed' });
  }
}
