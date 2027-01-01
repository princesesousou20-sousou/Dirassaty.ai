api/ai.js
const MAX_BODY = 3_000_000, MAX_IMG = 900_000, PREFIX = 'data:image/jpeg;base64,';
const fail = (res, status, error) => res.status(status).json({ error });

function jpeg(s) {
  if (typeof s !== 'string' || s.length > MAX_IMG || !s.startsWith(PREFIX)) return null;
  const data = s.slice(PREFIX.length);
  if (data.length % 4 || !/^[A-Za-z0-9+/]+={0,2}$/.test(data)) return null;
  const b = Buffer.from(data, 'base64');
  const ok = b.length > 100 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff && b.at(-2) === 0xff && b.at(-1) === 0xd9;
  return ok ? data : null;
}

function providers({ text, data, search, fast }) {
  const e = process.env, list = [];
  if (e.GEMINI_API_KEY && e.AI_MODEL) list.push({
    name: 'gemini',
    url: `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent((fast && e.AI_MODEL_FAST) || e.AI_MODEL)}:streamGenerateContent?alt=sse`,
    headers: { 'Content-Type': 'application/json', 'x-goog-api-key': e.GEMINI_API_KEY },
    body: { contents: [{ parts: [{ text }, ...data.map(d => ({ inline_data: { mime_type: 'image/jpeg', data: d } }))] }], generationConfig: { maxOutputTokens: 8192 }, ...(search ? { tools: [{ google_search: {} }] } : {}) },
  });
  // أي مزوّد متوافق مع واجهة OpenAI
  if (e.AI2_URL?.startsWith('https://') && e.AI2_KEY && e.AI2_MODEL) list.push({
    name: 'fallback', url: e.AI2_URL,
    headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + e.AI2_KEY },
    body: { model: e.AI2_MODEL, stream: true, max_tokens: 8192, messages: [{ role: 'user', content: data.length ? [{ type: 'text', text }, ...data.map(d => ({ type: 'image_url', image_url: { url: PREFIX + d } }))] : text }] },
  });
  return list;
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  const env = process.env;
  const u = env.SUPABASE_URL || env.NEXT_PUBLIC_SUPABASE_URL, k = env.SUPABASE_PUBLISHABLE_KEY || env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (req.method !== 'POST') return fail(res, 405, 'طريقة غير مسموحة');
  if (!u || !k || !providers({ text: '', data: [] }).length) return fail(res, 503, 'الخدمة غير مهيأة');
  if (!String(req.headers['content-type']).startsWith('application/json')) return fail(res, 415, 'نوع غير مدعوم');
  if (Number(req.headers['content-length'] || 0) > MAX_BODY) return fail(res, 413, 'حجم الطلب كبير');
  const auth = String(req.headers.authorization || '');
  if (!/^Bearer [\w-]+\.[\w-]+\.[\w-]+$/.test(auth)) return fail(res, 401, 'سجّل الدخول');

  const abort = new AbortController();
  res.on('close', () => abort.abort());
  const signal = AbortSignal.any([abort.signal, AbortSignal.timeout(55_000)]);
  try {
    const headers = { apikey: k, Authorization: auth, 'Content-Type': 'application/json' };
    const who = await fetch(u + '/auth/v1/user', { headers, signal });
    if (!who.ok || !(await who.json()).id) return fail(res, 401, 'انتهت الجلسة');

    let body;
    try { body = req.body; } catch { return fail(res, 400, 'طلب غير صالح'); }
    const { text, images = [], search, fast } = body || {};
    if (typeof text !== 'string' || !text || text.length > 20_000 || !Array.isArray(images) || images.length > 4) return fail(res, 400, 'طلب غير صالح');
    if (images.reduce((n, i) => n + String(i).length, text.length) > MAX_BODY) return fail(res, 413, 'حجم الطلب كبير');
    const data = images.map(jpeg);
    if (data.includes(null)) return fail(res, 400, 'صورة غير صالحة');

    // الحد يُحسب في قاعدة البيانات من auth.uid()، ويفشل مغلقاً
    const rate = await fetch(u + '/rest/v1/rpc/check_ai_rate', { method: 'POST', headers, body: '{}', signal });
    if (!rate.ok) return fail(res, 503, 'تعذر التحقق من حد الاستخدام');
    if ((await rate.json()) !== true) {
      res.setHeader('Retry-After', '60');
      return fail(res, 429, 'بلغتَ حد الاستخدام حالياً. حاول لاحقاً.');
    }

    // موجّه المزوّدين: يُجرَّب الأساسي ثم الاحتياطي قبل إرسال أي حرف
    let r, pick, limited = null;
    for (const p of providers({ text, data, search: search === true, fast: fast === true })) {
      const t = new AbortController(), timer = setTimeout(() => t.abort(), 20_000);
      try {
        r = await fetch(p.url, { method: 'POST', signal: AbortSignal.any([signal, t.signal]), headers: p.headers, body: JSON.stringify(p.body) });
      } catch { r = null; } finally { clearTimeout(timer); }
      if (r?.ok) { pick = p; break; }
      if (r?.status === 429) limited = r.headers.get('retry-after') || '60';
      console.error('ai provider failed', p.name, r?.status || 'network');
      if (signal.aborted) break;
    }
    if (!pick) {
      if (!limited) return fail(res, 502, 'مزوّدو الذكاء الاصطناعي غير متاحين');
      res.setHeader('Retry-After', limited);
      return fail(res, 429, 'بلغ مزوّد الذكاء الاصطناعي حدّه الفعلي. أعيدي المحاولة لاحقاً.');
    }
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.setHeader('X-AI-Provider', pick.name);
    const dec = new TextDecoder(), sources = [];
    let buf = '';
    for await (const chunk of r.body) {
      buf += dec.decode(chunk, { stream: true });
      const lines = buf.split('\n');
      buf = lines.pop();
      for (const l of lines) {
        if (!l.startsWith('data:') || l.includes('[DONE]')) continue;
        const j = JSON.parse(l.slice(5)), c = j.candidates?.[0];
        res.write(j.choices?.[0]?.delta?.content || c?.content?.parts?.map(p => p.text || '').join('') || '');
        for (const g of c?.groundingMetadata?.groundingChunks || []) if (g.web) sources.push({ url: g.web.uri, title: g.web.title });
      }
    }
    res.end('\x1e' + JSON.stringify(sources));
  } catch {
    if (res.headersSent) res.end();
    else fail(res, 502, 'تعذر إتمام الطلب');
  }
}
