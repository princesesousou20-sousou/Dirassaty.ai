// شغّله بعد أي تعديل على <script> أو <style> مضمّن: node scripts/update-csp.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
const html = readFileSync('index.html', 'utf8'), cfg = JSON.parse(readFileSync('vercel.json', 'utf8'));
const hashes = tag => [...html.matchAll(new RegExp(`<${tag}>([\\s\\S]*?)</${tag}>`, 'g'))]
  .map(m => `'sha256-${createHash('sha256').update(m[1]).digest('base64')}'`).join(' ');
const h = cfg.headers[0].headers.find(x => x.key === 'Content-Security-Policy');
const set = (name, value) => {
  const parts = h.value.split('; ').filter(p => !p.startsWith(name + ' '));
  h.value = [...parts, `${name} ${value}`].join('; ');
};
set('script-src', `'self' ${hashes('script')}`);
set('style-src-elem', `'self' ${hashes('style')}`);
set('style-src-attr', `'unsafe-inline'`);
writeFileSync('vercel.json', JSON.stringify(cfg, null, 2));
