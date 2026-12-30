// Katman hizası ve çakışma: saç gözü, sakal ağzı/gözü, kıyafet yüzü kapatmamalı; her seçenek gözle görülür farklı olmalı
import { chromium } from 'playwright'; import { open, suite, GPU } from './lib.mjs';
const t = suite('katmanlar'), b = await chromium.launch(GPU), p = await open(b, { viewport: { width: 900, height: 800 } });
const r = await p.evaluate(() => {
  const { getLayer } = window.__yusuf, K = .5, W = 512, A = {};
  const data = (id, i) => { const cv = document.createElement('canvas'); cv.width = W; cv.height = 640; const c = cv.getContext('2d', { willReadFrequently: true }), a = getLayer(id, i); if (a) { const [x, y, w, h] = a.rect; c.drawImage(a.img, x * K, y * K, w * K, h * K); } return c.getImageData(0, 0, W, 640).data; };
  const cover = (d, x0, y0, x1, y1) => { let s = 0, n = 0; for (let y = y0 * K | 0; y < y1 * K; y++) for (let x = x0 * K | 0; x < x1 * K; x++) { s += d[(y * W + x) * 4 + 3]; n++; } return s / n / 255; };
  const eyes = d => Math.max(cover(d, 418, 402, 470, 426), cover(d, 552, 402, 604, 426));
  const diff = (a, c) => { let n = 0; for (let i = 0; i < a.length; i += 4) { const A = a[i + 3] / 255, C = c[i + 3] / 255; if (Math.abs(a[i] * A - c[i] * C) + Math.abs(a[i + 1] * A - c[i + 1] * C) + Math.abs(a[i + 2] * A - c[i + 2] * C) + Math.abs(a[i + 3] - c[i + 3]) > 60) n++; } return n; };
  const L = { hair: 20, glasses: 18, beard: 10, outfit: 14 }, D = {}; for (const k in L) D[k] = [...Array(L[k]).keys()].map(i => data(k, i));
  const each = (k, f) => D[k].map(f), head = data('head', 0);
  A.hairEyes = each('hair', eyes); A.beardEyes = each('beard', eyes); A.beardLips = each('beard', d => cover(d, 470, 554, 556, 574)); A.beardChin = each('beard', d => cover(d, 480, 620, 540, 640));
  A.outfitFace = each('outfit', d => cover(d, 420, 380, 600, 535)); A.outfitNeck = each('outfit', d => cover(d, 440, 655, 590, 690)); A.headFace = cover(head, 420, 300, 600, 600);
  // saç katmanı başın üstünü tamamen örtmeli (altta boşluk kalmasın): saç + baş birlikte dolu mu
  A.hole = each('hair', d => { let m = 1; for (let y = 236; y < 420; y += 2) for (let x = 420; x < 606; x += 2) { const i = ((y * K | 0) * W + (x * K | 0)) * 4 + 3; m = Math.min(m, 1 - (1 - d[i] / 255) * (1 - head[i] / 255)); } return m; });
  A.glassAxis = each('glasses', (d, i) => { if (!getLayer('glasses', i)) return 512; return axis(d); }); A.glassBox = each('glasses', (d, i) => getLayer('glasses', i) ? Math.max(cover(d, 400, 250, 624, 352), cover(d, 400, 512, 624, 640)) : 0); A.none = [getLayer('glasses', 10), getLayer('beard', 5)].every(x => x === null);
  function axis(d) { let a = 1e9, z = 0; for (let i = 3; i < d.length; i += 4) if (d[i] > 90) { const x = (i >> 2) % W; a = Math.min(a, x); z = Math.max(z, x); } return (a + z) / 2 / K; }
  A.min = Object.fromEntries(Object.entries(D).map(([k, v]) => { let m = 1e9, w; v.forEach((a, i) => v.forEach((c, j) => { if (j > i) { const q = diff(a, c); if (q < m) { m = q; w = [i, j]; } } })); return [k, [m, w]]; })); return A; });
const f = a => a.map(x => +x.toFixed(2)).join(' ');
t.ok(r.hairEyes.every(x => x < .03), 'saç gözü kapatıyor: ' + f(r.hairEyes)); t.ok(r.beardEyes.every(x => x < .01), 'sakal gözde: ' + f(r.beardEyes)); t.ok(r.beardLips.every(x => x < .2), 'sakal dudağı kapatıyor: ' + f(r.beardLips));
t.ok(r.beardChin[0] > .3 && r.beardChin[3] > .25 && r.beardChin[4] < .02 && r.beardChin[5] === 0, 'sakal bölgesi: ' + f(r.beardChin));
t.ok(r.outfitFace.every(x => x < .01), 'kıyafet yüzde: ' + f(r.outfitFace)); t.ok(r.outfitNeck.every(x => x > .99), 'boyunda boşluk: ' + f(r.outfitNeck)); t.ok(r.headFace > .99, 'yüzde boşluk ' + r.headFace); t.ok(r.hole.every(x => x > .97), 'saç-baş birleşiminde boşluk: ' + f(r.hole));
t.ok(r.none, 'gözlüksüz ve tıraşlı seçenekleri boş olmalı'); t.ok(r.glassBox.every(x => x < .002), 'gözlük alnı veya ağzı kapatıyor: ' + f(r.glassBox));
t.ok(r.glassAxis.every(x => Math.abs(x - 512) < 14), 'gözlük kaymış: ' + f(r.glassAxis));
for (const [k, [m, w]] of Object.entries(r.min)) t.ok(m > 500, `${k} ${w} neredeyse aynı (${m} px)`);
t.ok(!p.errs.length, p.errs.join()); t.done('en yakın iki seçenek farkı (px): ' + Object.entries(r.min).map(([k, v]) => k + ' ' + v[0]).join(', ')); process.exit(process.exitCode || 0);
