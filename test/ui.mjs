// Tüm düğmeler ve modlar. Kullanım: node test/ui.mjs masaustu|iphone|android
import { chromium, webkit, devices } from 'playwright'; import fs from 'node:fs'; import { open, suite, URL0, GPU } from './lib.mjs';
const who = process.argv[2], cfg = { masaustu: [chromium, { viewport: { width: 1440, height: 860 } }], iphone: [webkit, devices['iPhone 13']], android: [chromium, devices['Pixel 7']] }[who];
const t = suite('arayüz ' + who), b = await cfg[0].launch(cfg[0] === chromium ? GPU : {}), opt = cfg[1], out = process.argv[3];
const p = await open(b, opt); p.setDefaultTimeout(9000); const ev = f => p.evaluate(f), no = () => ev(() => __yusuf.toNo(__yusuf.S.combo)), shot = n => out && p.screenshot({ path: `${out}/${who}-${n}.png` });
const over = () => ev(() => document.documentElement.scrollWidth - innerWidth), close = () => p.click('#shClose');
await p.waitForTimeout(500); await shot('baslangic'); await p.click('#titleCta .btn >> nth=0');
const kontrol = await ev(() => [...document.querySelectorAll('button')].filter(x => x.offsetParent && !x.textContent.trim() && !x.getAttribute('aria-label')).length); t.ok(kontrol === 0, 'etiketsiz düğme: ' + kontrol);
const key = ['h', 'g', 'b', 'c'], size = [10, 10, 6, 8];
for (let c = 0; c < 4; c++) { await p.click(`#tabs button >> nth=${c}`); t.ok(await p.locator('.card').count() === size[c], 'kart sayısı ' + key[c]);
  for (let i = size[c] - 1; i >= 0; i--) { await p.locator('.card').nth(i).click(); t.ok(await ev(`__yusuf.S.combo.${key[c]}`) === i && await p.locator('.card').nth(i).getAttribute('aria-checked') === 'true', `kart ${key[c]}${i}`); }
  await p.waitForTimeout(700); const blank = await ev(() => [...document.querySelectorAll('.card canvas')].filter(c => { const d = c.getContext('2d').getImageData(130, 170, 1, 1).data; return !d[3]; }).length); t.ok(blank === 0, `boş kart görseli ${key[c]}: ${blank}`); await shot('kat-' + key[c]); }
let a = await no(); await p.locator('.card').nth(4).click(); await p.click('[aria-label="Geri al"]'); t.ok(await no() === a, 'geri al');
await p.click('#lock'); const c0 = await ev(() => __yusuf.S.combo.c); for (let i = 0; i < 6; i++) await p.click('[aria-label="Uyumlu rastgele Yusuf"]'); t.ok(await ev(() => __yusuf.S.combo.c) === c0, 'kilit korunmadı'); await p.click('#lock');
a = await no(); await p.click('[aria-label="Tamamen rastgele kombinasyon"]'); await p.waitForFunction(() => !__yusuf.S.busy); t.ok(await no() !== a, 'tam kaos');
await p.click('#nameDice'); await p.fill('#name', 'Şığ <b>Öz</b> Tavuk'); await p.press('#name', 'Enter'); t.ok(await ev(() => __yusuf.S.name) === 'Şığ <b>Öz</b> Tavuk', 'isim');
await p.click('[aria-label="Favorilere ekle"]'); await p.click('[aria-label="Uyumlu rastgele Yusuf"]'); await p.click('[aria-label="Favorilere ekle"]');
await p.click('[aria-label="Favoriler"]'); t.ok(await p.locator('.pc').count() === 2 && await p.locator('.pc b b').count() === 0, 'favoriler / html kaçışı'); await shot('favoriler'); await p.locator('.mini:has-text("Sil")').first().click(); t.ok(await p.locator('.pc').count() === 1, 'favori silme'); await p.locator('.mini:has-text("Aç")').click();
await p.click('.nav [aria-label="Karşılaştır"]'); await p.locator('.mini').nth(1).click(); await p.click('text=Rastgele rakip getir'); t.ok(await p.locator('.cmp tr').count() === 9, 'karşılaştırma'); await shot('karsilastir'); await close();
await p.click('[aria-label="Yarışma"]'); await p.click('text=Temayı değiştir'); await p.click('text=Yarışmayı başlat'); t.ok(await p.locator('.rank').count() === 4, 'yarışma'); await shot('yarisma'); await close();
await p.click('[aria-label="Oylama"]'); for (let i = 0; i < 7; i++) { t.ok(await p.locator('button.pc').count() === 2, 'oylama turu ' + i); if (i === 3) await shot('oylama'); await p.locator('button.pc').nth(i % 2).click(); } t.ok(await p.locator('text=Şampiyon').count() > 0, 'şampiyon'); await close();
await p.click('[aria-label="Sesi kapat"]'); await p.click('[aria-label="Sesi aç"]'); for (const z of ['Yakınlaştır', 'Uzaklaştır', 'Görünümü sıfırla']) await p.click(`[aria-label="${z}"]`);
const bx = await p.locator('#gl').boundingBox(); await p.mouse.move(bx.x + bx.width / 2, bx.y + bx.height / 2); await p.mouse.down(); await p.mouse.move(bx.x + bx.width / 2 + 90, bx.y + bx.height / 2, { steps: 4 }); await p.mouse.up(); t.ok(await ev(() => __yusuf.stage.goal.yaw > .1), 'döndürme');
await ev(() => __yusuf.apply({ h: 6, g: 4, b: 1, c: 1 })); t.ok(await p.locator('#secret').isVisible(), 'gizli kombinasyon'); await p.click('[aria-label="Rozetler"]'); t.ok(await p.locator('.bl li.got').count() >= 3, 'rozetler'); await shot('rozetler'); await close();
await p.click('#actions .pri'); await p.waitForTimeout(1500); t.ok(await p.locator('.score strong').textContent() === String(await ev(() => __yusuf.rate(__yusuf.S.combo).score)), 'puan sayacı'); await shot('sonuc');
// PNG
if (who === 'iphone') { await p.click('text=PNG olarak indir'); await p.waitForSelector('img.out'); t.ok(await ev(() => document.querySelector('img.out').decode().then(() => document.querySelector('img.out').naturalWidth)) === 1080, 'iPhone PNG önizleme'); await shot('png-ios'); const [d] = await Promise.all([p.waitForEvent('download'), p.click('text=Dosya olarak indir')]); t.ok(d.suggestedFilename().endsWith('.png'), 'ios indirme'); await close(); }
else { const [d] = await Promise.all([p.waitForEvent('download'), p.click('text=PNG olarak indir')]); const f = fs.readFileSync(await d.path()); t.ok(f.readUInt32BE(16) === 1080 && f.readUInt32BE(20) === 1500 && f.length > 2e5, 'PNG boyutu'); if (out) fs.writeFileSync(`${out}/${who}-kart.png`, f); }
// Paylaşım: önce API yok, sonra var
await ev(() => { try { delete Navigator.prototype.share; } catch {} Object.defineProperty(navigator, 'share', { value: undefined, configurable: true, writable: true }); });
await p.click('text=Arkadaşına meydan oku'); const link = await p.inputValue('.link input'); t.ok(link.startsWith(URL0 + '#y=') && link.includes('m=1'), 'bağlantı ' + link); await p.click('.link .btn'); t.ok(await p.waitForSelector('.toast:has-text("kopyalan"),.toast:has-text("Kopyalan")').then(() => 1), 'kopyala bildirimi'); await shot('paylas'); await close();
await ev(() => { navigator.share = async d => { window.__sh = d; }; }); await p.click('text=Bağlantıyı paylaş'); t.ok((await ev(() => window.__sh.url)).includes('#y='), 'Web Share');
const [wa] = await Promise.all([p.context().waitForEvent('page'), p.click('text=WhatsApp ile paylaş')]); t.ok(wa.url().startsWith('https://wa.me/?text=') && decodeURIComponent(wa.url()).includes('#y='), 'WhatsApp'); await wa.close();
await p.click('text=Düzenlemeye dön'); const mine = await no(); t.ok(await over() <= 0, 'yatay taşma'); t.ok(!p.errs.length, p.errs.join('\n'));
await p.reload(); await p.waitForFunction(() => window.__yusuf); t.ok(await ev(() => __yusuf.db.last.no) === mine, 'yenileyince kayıt'); await p.context().close();
// Arkadaş bağlantıyı açar
const q = await open(b, opt, link.slice(URL0.length)); t.ok(await q.evaluate(() => __yusuf.toNo(__yusuf.S.combo)) === Number(/y=(\d+)/.exec(link)[1]), 'aynı kombinasyon açılmadı'); t.ok(await q.locator('#invite').isVisible(), 'meydan okuma'); if (out) await q.screenshot({ path: `${out}/${who}-davet.png` });
await q.click('text=Meydan okumayı kabul et'); await q.click('#actions .pri'); t.ok(await q.locator('.duel').count() === 1, 'düello sonucu'); await q.context().close();
for (const bad of ['#y=9999', '#y=abc']) { const z = await open(b, opt, bad); t.ok(await z.locator('.toast.bad').count() === 1, 'bozuk bağlantı uyarısı ' + bad); await z.context().close(); }
// ekran boyutları
const sizes = who === 'masaustu' ? [[1024, 700], [1280, 720], [1920, 1000], [820, 1180]] : [[320, 568], [360, 640], [430, 932]]; const s = await open(b, { ...opt, viewport: { width: sizes[0][0], height: sizes[0][1] } }); await s.click('#titleCta .btn');
for (const [width, height] of sizes) { await s.setViewportSize({ width, height }); await s.waitForTimeout(250); const o = await s.evaluate(() => { const r = [...document.querySelectorAll('.top button,#actions .btn,#tabs button,.right .nm')].filter(e => { const q = e.getBoundingClientRect(); return q.width && (q.right > innerWidth + 1 || q.bottom > innerHeight + 1 || q.left < -1); }); return [r.length, document.querySelector('.stage').clientHeight, r.map(e => e.textContent || e.className).join()]; }); t.ok(o[0] === 0 && o[1] > 150, `${width}x${height}: taşan ${o}`); if (out) await s.screenshot({ path: `${out}/${who}-${width}.png` }); }
t.done(); process.exit(process.exitCode || 0);
