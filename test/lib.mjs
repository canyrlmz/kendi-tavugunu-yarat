import fs from 'node:fs';
import path from 'node:path';
export const URL0 = 'https://yusuf.test/';
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.jpg': 'image/jpeg' };
// dist/ gerçek bir https adresindeymiş gibi sunulur (paylaşım ve pano API'leri güvenli bağlam ister)
export async function open(browser, opt = {}, hash = '') {
  const cx = await browser.newContext({ locale: 'tr-TR', acceptDownloads: true, ...opt });
  await cx.route('**/*', r => { const u = new URL(r.request().url()); if (u.origin + '/' !== URL0) return r.fulfill({ body: 'dis', contentType: 'text/plain' }); const f = path.join('dist', u.pathname === '/' ? 'index.html' : u.pathname); return fs.existsSync(f) ? r.fulfill({ body: fs.readFileSync(f), contentType: TYPES[path.extname(f)] || 'application/octet-stream' }) : r.fulfill({ status: 404, body: '' }); });
  const p = await cx.newPage(); p.errs = []; p.on('pageerror', e => p.errs.push(String(e.stack || e))); p.on('console', m => m.type() === 'error' && p.errs.push(m.text()));
  await p.goto(URL0 + hash); await p.waitForFunction(() => window.__yusuf, null, { timeout: 25000 }); return p;
}
export const suite = name => { let n = 0; return { ok(c, m) { if (!c) { console.error(`HATA [${name}] ${m}`); process.exitCode = 1; } else n++; }, done(x = '') { console.log(`${process.exitCode ? 'BAŞARISIZ' : 'tamam'} [${name}] ${n} kontrol ${x}`); } }; };
// gerçek ekran kartı: yazılımsal çizim hem yavaş hem yanıltıcı
export const GPU = { args: ['--use-angle=d3d11', '--ignore-gpu-blocklist', '--enable-gpu'] };
