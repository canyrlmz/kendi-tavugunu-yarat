// Bağlantı önizleme kapağı: public/og.jpg. Kullanım: npm run build && node tools/kapak.mjs && npm run build
import { chromium } from 'playwright';
import { open, GPU } from '../test/lib.mjs';
import { TOTAL_TR } from '../src/data.js';
const b = await chromium.launch(GPU), p = await open(b, { viewport: { width: 1200, height: 630 } });
await p.evaluate(async toplam => {
  await Promise.all(['900 60px "Unbounded Variable"', '800 28px "Manrope Variable"'].map(f => document.fonts.load(f, 'ğşİ')));
  const cv = Object.assign(document.createElement('canvas'), { width: 1200, height: 630 }), c = cv.getContext('2d'); cv.style.cssText = 'position:fixed;inset:0;z-index:99;width:1200px;height:630px';
  let g = c.createRadialGradient(800, 280, 40, 800, 280, 760); g.addColorStop(0, '#5b27b0'); g.addColorStop(.55, '#241048'); g.addColorStop(1, '#0b0614'); c.fillStyle = g; c.fillRect(0, 0, 1200, 630);
  const put = (combo, cx, top, k, dim) => { const t = Object.assign(document.createElement('canvas'), { width: 1024, height: 1280 }), x = t.getContext('2d');
    for (const [id, key] of [['outfit', 'c'], ['head'], ['hair', 'h'], ['beard', 'b'], ['glasses', 'g']]) { const a = __yusuf.getLayer(id, key ? combo[key] : 0); if (a) x.drawImage(a.img, ...a.rect); }
    if (dim) { x.globalCompositeOperation = 'source-atop'; x.fillStyle = `rgba(18,8,40,${dim})`; x.fillRect(0, 0, 1024, 1280); } c.imageSmoothingQuality = 'high'; c.drawImage(t, cx - 512 * k, top, 1024 * k, 1280 * k); };
  put({ h: 15, g: 13, b: 5, c: 9 }, 640, 150, .54, .3); put({ h: 18, g: 17, b: 8, c: 12 }, 1050, 150, .54, .3); put({ h: 0, g: 4, b: 2, c: 13 }, 850, 30, .72, 0);
  g = c.createLinearGradient(330, 0, 640, 0); g.addColorStop(0, '#0b0614'); g.addColorStop(1, 'rgba(11,6,20,0)'); c.fillStyle = g; c.fillRect(0, 0, 640, 630);
  c.fillStyle = '#fff'; c.shadowColor = '#b45cff'; c.shadowBlur = 28; c.font = '900 62px "Unbounded Variable"'; ['Kendi', 'Tavuğunu', 'Yarat'].forEach((t, i) => c.fillText(t, 52, 252 + i * 66));
  c.shadowBlur = 0; c.fillStyle = '#ffcf3f'; c.font = '800 24px "Manrope Variable"'; c.fillText(toplam + ' farklı Yusuf, hangisi sensin?', 54, 440); document.body.append(cv);
}, TOTAL_TR);
await p.screenshot({ path: 'public/og.jpg', type: 'jpeg', quality: 86 }); await b.close();
