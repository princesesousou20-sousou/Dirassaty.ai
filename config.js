api/config.js// لا يُرسل إلى المتصفح إلا رابط Supabase ومفتاحه العام
function isPublic(key) {
  if (/^sb_publishable_[\w-]+$/.test(key)) return true;
  try { return JSON.parse(Buffer.from(key.split('.')[1], 'base64url')).role === 'anon'; } catch { return false; }
}

export default function handler(req, res) {
  const env = process.env;
  const url = (env.SUPABASE_URL || env.NEXT_PUBLIC_SUPABASE_URL || '').trim().replace(/\/$/, '');
  const key = (env.SUPABASE_PUBLISHABLE_KEY || env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '').trim();
  const ok = /^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(url) && isPublic(key);
  if (!ok) console.error('config: SUPABASE_URL or public key is missing or invalid');
  res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.send('window.__DIRASSATY_CONFIG__=' + JSON.stringify({ supabaseUrl: ok ? url : '', supabaseKey: ok ? key : '' }) + ';');
}
