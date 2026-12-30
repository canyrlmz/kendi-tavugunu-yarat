// Statik çıktı: dist/ (çift tıkla açılır, Vercel ve GitHub Pages'e aynen yüklenir)
import * as esbuild from 'esbuild';
import fs from 'node:fs';
import { TOTAL_TR } from './src/data.js';
const host = process.env.SITE_URL || (process.env.VERCEL_PROJECT_PRODUCTION_URL && 'https://' + process.env.VERCEL_PROJECT_PRODUCTION_URL) || '';
const html = () => {
  fs.mkdirSync('dist', { recursive: true });
  fs.cpSync('public', 'dist', { recursive: true });
  fs.writeFileSync('dist/index.html', fs.readFileSync('src/index.html', 'utf8').replaceAll('%SITE%', host ? host.replace(/\/$/, '') + '/' : '').replaceAll('%TOPLAM%', TOTAL_TR));
};
const opts = {
  entryPoints: { app: 'src/main.js', style: 'src/style.css' }, bundle: true, minify: true, outdir: 'dist', target: ['es2020', 'safari15'],
  loader: { '.woff2': 'file', '.jpg': 'dataurl', '.png': 'dataurl', '.webp': 'dataurl' }, assetNames: 'fonts/[name]-[hash]', legalComments: 'none',
};
fs.rmSync('dist', { recursive: true, force: true }); html();
if (process.argv.includes('--serve')) {
  const c = await esbuild.context(opts); await c.watch();
  const { port } = await c.serve({ servedir: 'dist', port: Number(process.env.PORT) || 5173 });
  console.log(`http://localhost:${port}`);
} else { await esbuild.build(opts); console.log('dist/ hazır'); }
