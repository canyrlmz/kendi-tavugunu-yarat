import { Stage, FlatStage } from './stage.js';
import { compose, getLayer, ready } from './layers.js';
import { CATS, KEYS, SIZE, STATS, item, toNo, fromNo, TOTAL, TOTAL_TR, orderOf, same, SECRETS, secretOf, rate, STYLE_NAME, NAMES, TITLES, THEMES, themeScore, BADGES } from './data.js';
import { db, save, wipe, blocked } from './store.js';
import { play } from './sound.js';
import { fmtNo, isLocal, linkFor, readLink, portrait, makePng, fileName, copyText } from './share.js';

const $ = id => document.getElementById(id);
const ic = (n, x = '') => `<svg class="ic ${n === 'hen' ? 'hen ' : ''}${x}" aria-hidden="true"><use href="#i-${n}"/></svg>`;
const rnd = n => Math.floor(Math.random() * n), pick = a => a[rnd(a.length)];
function el(tag, props = {}, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) k === 'html' ? e.innerHTML = v : k.startsWith('on') ? e.addEventListener(k.slice(2), v) : k in e && k !== 'role' ? e[k] = v : e.setAttribute(k, v);
  e.append(...kids.filter(x => x != null)); return e;
}
const btn = (label, icon, onclick, cls = '') => el('button', { className: 'btn ' + cls, onclick, html: icon ? ic(icon) : '' }, el('span', { textContent: label }));

const S = { combo: { h: 0, g: 2, b: 2, c: 0 }, name: 'Tavuk Yusuf', named: false, cat: 'h', locks: {}, hist: [], redo: [], title: 0, rival: null, busy: false };
let stage, demo;
const PLAIN = { h: 5, g: 10, b: 5, c: 0 };   // sade Yusuf: kısa saç, gözlüksüz, tıraşlı
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, phone = matchMedia('(pointer: coarse)').matches;
const randomCombo = () => fromNo(1 + rnd(TOTAL));
const me = () => ({ combo: { ...S.combo }, name: S.name, title: S.title });

// ---------- bildirim ----------
function toast(msg, cls = '', icon) {
  const t = el('div', { className: 'toast ' + cls, html: icon ? ic(icon) : '' }, el('span', { textContent: msg }));
  const host = $('sheet').open ? $('sheet') : document.body; if ($('toasts').parentElement !== host) host.append($('toasts')); // dialog üst katmanda kalır
  $('toasts').append(t); while ($('toasts').children.length > (phone ? 2 : 3)) $('toasts').firstChild.remove();
  setTimeout(() => { t.classList.add('bye'); setTimeout(() => t.remove(), 320); }, 3200);
}
let warned = false;
function persist() { if (!save() && blocked && !warned) { warned = true; toast('Tarayıcın kayda izin vermiyor. Favoriler ve rozetler bu sekme kapanınca silinir.', 'bad'); } }
function badge(id) { if (db.badges[id]) return; db.badges[id] = Date.now(); persist(); toast('Yeni rozet: ' + BADGES.find(b => b.id === id).name, 'gold', 'badge'); play('win'); }
function count(id, goal) { db.count[id] = (db.count[id] || 0) + 1; if (db.count[id] >= goal) badge(id); }   // sayarak kazanılan rozetler

// ---------- karakter ----------
function apply(next, { remember = true, animate = true, cat } = {}) {
  if (same(next, S.combo) && stage.combo) return false;
  if (remember) { S.hist.push({ ...S.combo }); if (S.hist.length > 60) S.hist.shift(); S.redo = []; }
  const diff = KEYS.filter(k => next[k] !== S.combo[k]);
  S.combo = { ...next }; stage.setCombo(S.combo, { animate });
  if (animate) stage.burst(cat || (diff.length === 1 ? diff[0] : 'all'), diff.length === 1 ? 30 : 60);
  if (document.body.dataset.screen !== 'title') { if (remember) count('kulucka', 100); track(); }
  refresh(); return true;
}
function track() {
  for (const k of KEYS) if (!db.tried[k].includes(S.combo[k])) db.tried[k].push(S.combo[k]);
  if (db.tried.h.length === SIZE.h) badge('berber'); if (db.tried.c.length === SIZE.c) badge('gardirop'); if (db.tried.g.length === SIZE.g) badge('gozluk'); if (db.tried.b.length === SIZE.b) badge('sakal');
  if (S.combo.c === 13) badge('kostum'); if (S.combo.h === 14 && S.combo.b === 5) badge('haslak');
  const s = secretOf(S.combo);
  if (s && !db.secrets[s.id]) { db.secrets[s.id] = 1; toast('Gizli kombinasyon: ' + s.name, 'gold', 'hen'); stage.burst('all', 100); play('win'); badge('gizli'); if (Object.keys(db.secrets).length === SECRETS.length) badge('gizliHepsi'); }
  db.last = { no: toNo(S.combo), name: S.name, named: S.named }; persist();
}
function step(from, to) { if (S.busy || !from.length) return; to.push({ ...S.combo }); apply(from.pop(), { remember: false }); refreshActions(); play('pick'); }
const undo = () => { if (S.hist.length && !S.busy) count('kararsiz', 10); step(S.hist, S.redo); }, redo = () => step(S.redo, S.hist);
function load(combo, name) { apply(combo); setName(name); screen('edit'); }   // başka bir Yusuf'u aç; "Geri al" öncekine döner
function styledRandom() {
  const tag = pick(Object.keys(STYLE_NAME)), out = { ...S.combo };
  for (const c of CATS) if (!S.locks[c.id]) { const fit = c.items.map((x, i) => i).filter(i => c.items[i].tags.includes(tag)); out[c.id] = pick(fit.length ? fit : c.items.map((_, i) => i)); }
  return [out, tag];
}
function rollCount() { db.rolls++; if (db.rolls >= 10) badge('zar'); persist(); }
function randomYusuf() {
  if (KEYS.every(k => S.locks[k])) return toast('Dört kategori de kilitli. Rastgele için en az birinin kilidini aç.', 'bad');
  let n, tag, i = 0; do { [n, tag] = styledRandom(); } while (same(n, S.combo) && ++i < 20);
  play('roll'); if (apply(n)) toast(`${STYLE_NAME[tag]} tarzında bir Yusuf`); rollCount();
}
function mixCat() {   // yalnızca açık olan kategoriyi karıştır
  const n = SIZE[S.cat]; let i; do i = rnd(n); while (i === S.combo[S.cat]);
  play('roll'); apply({ ...S.combo, [S.cat]: i }, { cat: S.cat }); showPicked(); rollCount();
}
async function chaos() {
  if (S.busy) return; S.busy = true; refreshActions(); play('roll');
  const from = { ...S.combo }; let n; do n = randomCombo(); while (same(n, from));
  try {
    if (!calm) for (const k of KEYS) { stage.setCombo({ ...S.combo, ...Object.fromEntries(KEYS.slice(0, KEYS.indexOf(k) + 1).map(q => [q, n[q]])) }); stage.burst(k, 14); play('pick'); await new Promise(r => setTimeout(r, 170)); }
    apply(n); setName(pick(NAMES), false); play('cluck'); rollCount(); count('tilki', 5);
  } finally { S.busy = false; refreshActions(); }
}
function setName(v, own = true) { S.name = v.trim().slice(0, 24) || 'İsimsiz Yusuf'; S.named = own; if (document.activeElement !== $('name')) $('name').value = S.name; }

// ---------- düzenleme ekranı ----------
const CROPS = { h: [232, 70, 560, 431], g: [340, 338, 346, 266], b: [317, 440, 390, 300], c: [56, 540, 912, 702] };
let cardJob = 0;
function drawCards(rebuild) {
  const box = $('cards'), cat = CATS.find(c => c.id === S.cat), order = orderOf(cat);
  if (rebuild) {
    box.replaceChildren(...order.map(i => [cat.items[i], i]).map(([x, i]) => el('button', { className: 'card', role: 'radio', 'data-i': i, 'aria-label': x.name, title: x.desc, onclick: () => { play('pick'); apply({ ...S.combo, [cat.id]: i }, { cat: cat.id }); } },
      el('canvas', { width: 260, height: 200 }), el('span', { textContent: x.name }))));
    box.setAttribute('role', 'radiogroup'); box.setAttribute('aria-label', cat.name); box.scrollTo(0, 0);
  }
  [...box.children].forEach(b => b.setAttribute('aria-checked', +b.dataset.i === S.combo[cat.id]));
  const ctx = KEYS.filter(k => k !== cat.id).map(k => S.combo[k]).join() + cat.id;
  if (box.dataset.ctx === ctx && !rebuild) return; box.dataset.ctx = ctx;
  const job = ++cardJob; let i = 0; const step = () => { if (job !== cardJob || i >= cat.items.length) return; const cv = box.children[i]?.firstChild; if (!cv) return; const c = cv.getContext('2d'); c.clearRect(0, 0, 260, 200); compose(c, { ...S.combo, [cat.id]: order[i] }, 0, 0, 260, CROPS[cat.id]); i++; setTimeout(step, 8); }; step();
}
const showPicked = () => $('cards').querySelector('[aria-checked=true]')?.scrollIntoView({ block: 'nearest', inline: 'center', behavior: calm ? 'auto' : 'smooth' });
function openCat(id, scroll = true) {
  S.cat = id; stage.focus(id); [...$('tabs').children].forEach(t => t.setAttribute('aria-selected', t.dataset.id === id));
  drawCards(true); refresh(); if (scroll) $('cards').querySelector('[aria-checked=true]')?.scrollIntoView({ block: 'nearest', inline: 'center' });
}
function statBars(st) { return STATS.map((n, i) => `<div class="stat">${n}<em>${st[i]}</em><i style="--v:${st[i] / 100}"></i></div>`).join(''); }
function refresh() {
  const r = rate(S.combo), cur = item(S.cat, S.combo[S.cat]), sec = secretOf(S.combo), n = toNo(S.combo);
  $('no').innerHTML = `Yusuf<b>${fmtNo(n)}</b>`;
  $('optName').textContent = cur.name; $('optDesc').textContent = cur.desc;
  const lk = !!S.locks[S.cat]; $('lock').innerHTML = ic(lk ? 'lock' : 'open') + (lk ? 'Kilitli' : 'Kilitle'); $('lock').setAttribute('aria-pressed', lk); $('lock').title = 'Kilitli kategori “Rastgele” düğmesinde değişmez';
  const st = $('stats'); if (!st.children.length) st.innerHTML = statBars(r.stats); else [...st.children].forEach((e, i) => { e.querySelector('i').style.setProperty('--v', r.stats[i] / 100); e.querySelector('em').textContent = r.stats[i]; });
  $('traits').replaceChildren(...CATS.map(c => el('li', {}, el('button', { onclick: () => openCat(c.id), html: `${ic(c.id)}<span><small>${c.name}</small>${item(c.id, S.combo[c.id]).name}</span>${S.locks[c.id] ? ic('lock', 'lk') : ''}` }))));
  $('secret').hidden = !sec || document.body.dataset.screen === 'title'; if (sec) $('secret').textContent = sec.name;
  if (document.body.dataset.screen === 'edit') drawCards(false);
  refreshActions();
}
const isFav = () => db.favs.findIndex(f => f.no === toNo(S.combo));
function refreshActions() {
  const a = $('actions').children; if (!a.length) return; for (const i of [0, 1, 3, 4]) a[i].disabled = S.busy; $('mix').disabled = S.busy; $('undo').disabled = !S.hist.length || S.busy; $('redo').disabled = !S.redo.length || S.busy;
  const f = isFav() >= 0; a[2].classList.toggle('on', f); a[2].setAttribute('aria-pressed', f); a[2].setAttribute('aria-label', f ? 'Favorilerden çıkar' : 'Favorilere ekle');
}
function toggleFav() {
  const i = isFav(); if (i >= 0) { db.favs.splice(i, 1); toast('Favorilerden çıkarıldı'); }
  else { if (db.favs.length >= 40) return toast('Kümes doldu: en fazla 40 favori. Birini silip tekrar dene.', 'bad'); db.favs.unshift({ no: toNo(S.combo), name: S.name }); toast(S.name + ' favorilere eklendi', '', 'heart'); play('cluck'); if (db.favs.length >= 5) badge('fav'); }
  persist(); refreshActions();
}

// ---------- ekranlar ----------
function screen(s) {
  document.body.dataset.screen = s; clearInterval(demo); $('sheet').open && $('sheet').close();
  stage.focus(s === 'edit' ? S.cat : 'all'); stage.resetView();
  if (s === 'title') renderTitle(); if (s === 'edit') { openCat(S.cat); $('name').value = S.name; track(); }
  refresh();
}
function start(combo, name) { if (combo) { S.hist = []; S.redo = []; apply(combo, { remember: false }); } if (name) setName(name); play('cluck'); screen('edit'); }
// Sıfırdan başlama seçenekleri. Karakter değişimi geri alınabilir; kümes sıfırlama ayrıca onay ister.
function fresh() {
  const go = (combo, name) => { S.locks = {}; S.cat = 'h'; const last = db.last && fromNo(db.last.no);
    if (document.body.dataset.screen === 'title') { S.hist = last ? [last] : []; S.redo = []; apply(combo, { remember: false }); setName(name); screen('edit'); } else load(combo, name);
    badge('sifir'); play('cluck'); toast('Yeni Yusuf hazır. Önceki için “Geri al”a bas.'); };
  const rand = randomCombo(), opt = (combo, t, d, f) => { const c = pcard({ combo, name: t }, [el('small', { textContent: d })]); return el('button', { className: 'pc', onclick: f }, ...c.childNodes); };
  sheet('Sıfırdan başla', el('p', { textContent: 'Favorilerin ve rozetlerin durur. Beğenmezsen “Geri al” ile önceki Yusuf’a dönersin.' }),
    el('div', { className: 'two' }, opt(PLAIN, 'Sade Yusuf', 'Kısa saç, gözlüksüz, tıraşlı. Üstüne sen ekle.', () => go(PLAIN, 'Tavuk Yusuf')), opt(rand, 'Sürpriz Yusuf', 'Bütün parçalar rastgele, sen düzelt.', () => { rollCount(); go(rand, pick(NAMES)); })),
    el('div', { className: 'danger' }, el('p', { textContent: `Kümeste ${db.favs.length} favori, ${Object.keys(db.badges).length} rozet ve ${Object.keys(db.secrets).length} gizli kombinasyon var.` }), btn('Kümesi sıfırla', 'trash', wipeAsk)));
}
function wipeAsk() {
  sheet('Kümes sıfırlansın mı?', el('p', { textContent: 'Bu cihazdaki favoriler, rozetler, gizli kombinasyonlar, şampiyonlar ve kaldığın Yusuf silinir. Bu işlem geri alınamaz.' }),
    el('div', { className: 'bar' }, btn('Vazgeç', 'undo', fresh, 'pri'), btn('Evet, hepsini sil', 'trash', () => {
      wipe(); warned = false; S.locks = {}; S.cat = 'h'; S.hist = []; S.redo = []; S.rival = null; if (location.hash) history.replaceState(null, '', location.href.split('#')[0]);
      setName('Tavuk Yusuf'); document.body.dataset.screen = 'title'; apply(PLAIN, { remember: false }); screen('title'); toast('Kümes sıfırlandı. Oyun ilk günkü gibi.'); }, 'bad')));
}
function renderTitle() {
  const L = S.rival, cta = $('titleCta'), inv = $('invite'); inv.hidden = !L;
  if (L) {
    const sc = rate(L.combo).score; inv.replaceChildren(el('b', { textContent: L.name }), document.createTextNode(L.duel ? ` sana meydan okuyor: ${sc} puan. Geçebilir misin?` : ` ile tanış. ${fmtNo(toNo(L.combo))} numaralı Yusuf, ${sc} puan.`));
    cta.replaceChildren(L.duel ? btn('Meydan okumayı kabul et', 'swords', () => start(randomCombo(), pick(NAMES)), 'pri') : btn('Bu Yusuf’u düzenle', 'hen', () => start(L.combo, L.name), 'pri'),
      L.duel ? btn('Rakibin Yusuf’unu incele', 'h', () => start(L.combo, L.name)) : btn('Kendi Yusuf’unu yarat', 'dice', () => start(randomCombo(), pick(NAMES))));
    return;
  }
  const last = db.last && fromNo(db.last.no);
  cta.replaceChildren(btn(last ? 'Kaldığın yerden devam et' : 'Yusuf’u tasarla', 'hen', () => last ? start(last, db.last.name) : start({ h: 0, g: 2, b: 2, c: 0 }, 'Tavuk Yusuf'), 'pri'),
    el('div', { className: 'pair' }, last ? btn('Sıfırdan başla', 'fresh', fresh) : null, btn(last ? 'Rastgele' : 'Rastgele Yusuf’la başla', 'dice', () => { rollCount(); start(randomCombo(), pick(NAMES)); })));
  if (!calm && !stage.flat) demo = setInterval(() => { if (!document.hidden && !$('sheet').open) apply({ ...S.combo, ...(() => { const k = pick(KEYS); let i; do i = rnd(SIZE[k]); while (i === S.combo[k]); return { [k]: i }; })() }, { remember: false }); }, 1900);
}
function finish() {
  S.title = rnd(TITLES.length); const p = me(), r = rate(p.combo), sec = secretOf(p.combo);
  screen('result'); $('flash').classList.remove('go'); void $('flash').offsetWidth; $('flash').classList.add('go'); stage.reveal(); play('win');
  const num = el('strong', { textContent: calm ? r.score : 0 });
  const kids = [el('h2', { textContent: p.name }), el('p', { className: 'tt', textContent: TITLES[p.title] }),
    el('div', { className: 'score' }, num, el('p', { textContent: `100 üzerinden Yusuf puanı. En baskın tarz: ${STYLE_NAME[r.style]} (4 parçanın ${r.syn} tanesi uyumlu).${sec ? ` Gizli kombinasyon bonusu: ${sec.name}.` : ''}` })),
    el('ul', { className: 'spec', html: CATS.map(c => `<li><small>${c.name}</small>${item(c.id, p.combo[c.id]).name}</li>`).join('') })];
  if (S.rival?.duel) {
    const o = rate(S.rival.combo).score, d = r.score - o;
    kids.push(el('p', { className: 'duel', textContent: d > 0 ? `${S.rival.name} geçildi! ${o} puana karşı ${r.score}.` : d === 0 ? `${S.rival.name} ile berabere: ${o} puan. Bir tık daha lazım.` : `${S.rival.name} hâlâ önde: ${o} puan. ${-d} puan daha gerekiyor.` }));
    if (d > 0) badge('gecti');
  }
  kids.push(el('div', { className: 'rbtn' }, btn('Arkadaşına meydan oku', 'swords', () => share(p, true), 'pri wide'), btn('WhatsApp ile paylaş', 'chat', () => whatsapp(p)), btn('PNG olarak indir', 'down', e => download(p, e.currentTarget)),
    btn('Bağlantıyı paylaş', 'share', () => share(p, false)), btn('Karşılaştır', 'compare', compare), btn('Düzenlemeye dön', 'undo', () => screen('edit')), btn('Sıfırdan başla', 'fresh', () => { S.rival = null; fresh(); })));
  $('result').replaceChildren(...kids); document.querySelector('main').scrollTo(0, 0);
  if (!calm) { const t0 = performance.now(), f = t => { const u = Math.min(1, Math.max(0, (t - t0) / 1100)); num.textContent = Math.round(r.score * (1 - (1 - u) ** 3)); if (u < 1) requestAnimationFrame(f); }; requestAnimationFrame(f); }
  badge('ilk'); if (r.score >= 85) badge('yuksek'); if (r.score < 40) badge('dusuk'); const hr = new Date().getHours(); if (hr < 5) badge('gece');
}

// ---------- paylaşım ----------
const shareText = (p, duel) => { const s = rate(p.combo).score; return duel ? `${p.name} ${s} puan aldı. Daha iyi bir Yusuf yapabilir misin?` : `${p.name}, ${TITLES[p.title]}. Puanı ${s}. ${TOTAL_TR} farklı Yusuf, hangisi sensin?`; };
const localWarn = () => isLocal() ? el('p', { className: 'warn', textContent: 'Oyun şu an yalnızca bu bilgisayarda açık. Bağlantının arkadaşında çalışması için önce oyunu yayınlaman gerekiyor. PNG’yi şimdiden gönderebilirsin.' }) : null;
function whatsapp(p) {
  const url = 'https://wa.me/?text=' + encodeURIComponent(shareText(p, false) + ' ' + linkFor(p, false));
  if (isLocal()) return shareSheet(p, false, url);
  window.open(url, '_blank', 'noopener'); badge('paylas');
}
async function share(p, duel) {
  const data = { title: 'Kendi Tavuğunu Yarat', text: shareText(p, duel), url: linkFor(p, duel) };
  if (navigator.share && !isLocal()) {
    try { await navigator.share(data); badge('paylas'); return; } catch (e) { if (e.name === 'AbortError') return; }
  }
  shareSheet(p, duel);
}
function shareSheet(p, duel, wa) {
  const url = linkFor(p, duel), inp = el('input', { value: url, readOnly: true, 'aria-label': 'Paylaşım bağlantısı', onfocus: e => e.target.select() });
  sheet(duel ? 'Arkadaşına meydan oku' : 'Yusuf’unu paylaş', localWarn(), el('p', { textContent: duel ? 'Bağlantıyı açan arkadaşın senin puanını görür ve onu geçmeye çalışır.' : 'Bağlantıyı açan herkes aynı kombinasyonu görür.' }),
    el('div', { className: 'link' }, inp, btn('Kopyala', '', async () => { if (await copyText(shareText(p, duel) + ' ' + url)) { toast('Bağlantı kopyalandı'); badge('paylas'); } else { inp.focus(); inp.select(); toast('Kopyalanamadı. Bağlantıyı seçtim, elle kopyalayabilirsin.', 'bad'); } })),
    el('div', { className: 'bar' }, btn('WhatsApp’ta aç', 'chat', () => { window.open(wa || 'https://wa.me/?text=' + encodeURIComponent(shareText(p, duel) + ' ' + url), '_blank', 'noopener'); badge('paylas'); }), btn('PNG olarak indir', 'down', e => download(p, e.currentTarget))));
}
async function download(p, b) {
  if (b) b.disabled = true;
  try {
    const blob = await makePng(p); badge('pilav'); const file = new File([blob], fileName(p), { type: 'image/png' }), url = URL.createObjectURL(blob);
    const ios = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    if (!ios) { const a = el('a', { href: url, download: file.name }); document.body.append(a); a.click(); a.remove(); toast('PNG indirildi: ' + file.name, '', 'down'); setTimeout(() => URL.revokeObjectURL(url), 60000); return blob; }
    // iPhone: Fotoğraflar'a kaydetmek için paylaşım menüsü ya da basılı tutma
    const can = navigator.canShare?.({ files: [file] });
    sheet('Yusuf görselin hazır', el('img', { className: 'out', src: await new Promise((ok, no) => { const f = new FileReader(); f.onload = () => ok(f.result); f.onerror = no; f.readAsDataURL(blob); }), alt: p.name + ' kartı' }), el('p', { textContent: 'Görsele basılı tutup “Fotoğraflar’a Kaydet” diyebilirsin.' }),
      el('div', { className: 'bar' }, can ? btn('Kaydet veya gönder', 'share', async () => { try { await navigator.share({ files: [file] }); } catch (e) { if (e.name !== 'AbortError') toast('Menü açılamadı. Görsele basılı tutarak kaydet.', 'bad'); } }, 'pri') : null, btn('Dosya olarak indir', 'down', () => { const a = el('a', { href: url, download: file.name }); document.body.append(a); a.click(); a.remove(); })));
    return blob;
  } catch (e) { console.error(e); toast('PNG oluşturulamadı. Sayfayı yenileyip tekrar dene.', 'bad'); } finally { if (b) b.disabled = false; }
}

// ---------- pencereler ----------
function sheet(title, ...kids) { $('shTitle').textContent = title; $('shBody').replaceChildren(...kids.filter(Boolean)); if (!$('sheet').open) $('sheet').showModal(); $('shBody').scrollTop = 0; }
const pcard = (p, extra, cls = '') => el('div', { className: 'pc ' + cls }, portrait(p.combo), el('div', { className: 'in' }, el('b', { textContent: p.name }), ...extra));
const favP = f => ({ combo: fromNo(f.no), name: f.name, title: 0 });
function favorites() {
  if (!db.favs.length) return sheet('Favoriler', el('div', { className: 'empty', textContent: 'Kümes henüz boş. Beğendiğin bir Yusuf’ta kalp düğmesine bas, burada saklansın.' }));
  sheet('Favoriler', el('div', { className: 'grid' }, ...db.favs.map(f => pcard(favP(f), [el('small', { textContent: `${fmtNo(f.no)}, ${rate(fromNo(f.no)).score} puan` }),
    el('div', { className: 'row' }, el('button', { className: 'mini', textContent: 'Aç', onclick: () => load(fromNo(f.no), f.name) }),
      el('button', { className: 'mini', textContent: 'Sil', 'aria-label': f.name + ' favorisini sil', onclick: () => { db.favs.splice(db.favs.indexOf(f), 1); persist(); refreshActions(); favorites(); } }))]))),
    db.favs.length > 1 ? el('div', { className: 'bar' }, btn('Favorileri karşılaştır', 'compare', () => compare())) : null);
}
let cmp = null;
function compare(keep) {
  const pool = [me(), ...db.favs.filter(f => f.no !== toNo(S.combo)).map(favP)]; while (pool.length < 4) pool.push({ combo: randomCombo(), name: pick(NAMES), title: 0 });
  if (keep !== true || !cmp) cmp = { pool, a: 0, b: 1 };
  const draw = () => {
    const [A, B] = [cmp.pool[cmp.a], cmp.pool[cmp.b]], ra = rate(A.combo), rb = rate(B.combo);
    const side = k => { const p = cmp.pool[cmp[k]], win = (k === 'a' ? ra.score - rb.score : rb.score - ra.score) > 0; return pcard(p, [el('small', { textContent: `${win ? 'Önde, ' : ''}${rate(p.combo).score} puan` }), el('button', { className: 'mini', textContent: 'Değiştir', 'aria-label': 'Bu tarafta başka bir Yusuf göster', onclick: () => { const o = k === 'a' ? 'b' : 'a'; do cmp[k] = (cmp[k] + 1) % cmp.pool.length; while (cmp[k] === cmp[o]); draw(); } })], win ? 'win' : ''); };
    const row = (n, x, y, w) => `<tr><td class="${w && x > y ? 'w' : ''}">${x}</td><td>${n}</td><td class="${w && y > x ? 'w' : ''}">${y}</td></tr>`;
    sheet('Karşılaştır', el('div', { className: 'two' }, side('a'), side('b')), el('table', { className: 'cmp', html: row('Puan', ra.score, rb.score, 1) + STATS.map((s, i) => row(s, ra.stats[i], rb.stats[i], 1)).join('') + CATS.map(c => row(c.name, item(c.id, A.combo[c.id]).name, item(c.id, B.combo[c.id]).name)).join('') }),
      el('div', { className: 'bar' }, btn('Rastgele rakip getir', 'dice', () => { cmp.pool.push({ combo: randomCombo(), name: pick(NAMES), title: 0 }); cmp.b = cmp.pool.length - 1; draw(); })));
  }; draw();
}
function contest() {
  const th = pick(THEMES);
  sheet('Rastgele yarışma', el('div', { className: 'theme' }, el('b', { textContent: th.name }), el('span', { textContent: th.desc })), el('p', { textContent: 'Yusuf’un, rastgele üretilen üç rakiple bu temada yarışacak. Puanı temaya uygunluk belirler.' }),
    pcardWrap(me()), el('div', { className: 'bar' }, btn('Yarışmayı başlat', 'cup', () => runContest(th, me()), 'pri'), btn('Rastgele bir Yusuf’la gir', 'dice', () => { rollCount(); runContest(th, { combo: randomCombo(), name: pick(NAMES) + ' (sen)', title: 0 }); }), btn('Temayı değiştir', 'reset', contest)));
}
const pcardWrap = p => el('div', { style: 'max-width:200px;margin:0 auto' }, pcard(p, [el('small', { textContent: 'Senin yarışmacın' })]));
function runContest(th, mine) {
  const names = [...NAMES].filter(n => n !== mine.name).sort(() => Math.random() - .5);
  const all = [{ ...mine, me: 1 }, ...[0, 1, 2].map(i => ({ combo: randomCombo(), name: names[i], title: 0 }))].map(p => ({ ...p, s: themeScore(p.combo, th) })).sort((a, b) => b.s - a.s || (b.me || 0) - (a.me || 0));
  const place = all.findIndex(p => p.me) + 1; play(place === 1 ? 'win' : 'cluck');
  sheet('Yarışma sonucu', el('div', { className: 'theme' }, el('b', { textContent: th.name }), el('span', { textContent: place === 1 ? 'Kazandın! Kümes ayakta.' : `${place}. oldun. Birinci ${all[0].name}, ${all[0].s} puan.` })),
    el('div', { className: 'grid' }, ...all.map((p, i) => pcard(p, [el('span', { className: 'rank', textContent: `${i + 1}. ${p.s} puan` }), p.me ? el('small', { textContent: 'Senin yarışmacın' }) : null], p.me ? 'win' : ''))),
    el('div', { className: 'bar' }, btn('Yeni yarışma', 'cup', contest, 'pri'), btn('Birinciyi düzenle', 'hen', () => load(all[0].combo, all[0].name.replace(' (sen)', '')))));
  if (place === 1) badge('yaris');
}
function vote() {
  const seen = new Set(), list = []; const add = p => { const n = toNo(p.combo); if (!seen.has(n) && list.length < 8) { seen.add(n); list.push(p); } };
  add(me()); db.favs.slice(0, 3).forEach(f => add(favP(f))); const nm = [...NAMES].sort(() => Math.random() - .5); while (list.length < 8) add({ combo: randomCombo(), name: nm[list.length], title: 0 });
  list.sort(() => Math.random() - .5); round(list, []);
}
function round(cur, next) {
  if (!cur.length) { if (next.length === 1) return champion(next[0]); cur = next; next = []; }
  const size = cur.length + next.length * 2, title = { 8: 'Çeyrek final', 4: 'Yarı final', 2: 'Final' }[size] || 'Oylama', [a, b, ...rest] = cur;
  const card = p => { const c = pcard(p, [el('small', { textContent: 'Buna oy ver' })]); return el('button', { className: 'pc', 'aria-label': p.name + ' için oy ver', onclick: () => { play('pick'); round(rest, [...next, p]); } }, ...c.childNodes); };
  sheet('En iyi Yusuf oylaması', el('p', { textContent: `${title}, ${size / 2 - rest.length / 2} / ${size / 2}. Beğendiğin Yusuf’a dokun.` }), el('div', { className: 'two' }, card(a), card(b)));
}
function champion(p) {
  const n = toNo(p.combo), v = db.votes[n] || { name: p.name, w: 0 }; v.w++; v.name = p.name; db.votes[n] = v; persist(); play('win');
  const top = Object.entries(db.votes).sort((a, b) => b[1].w - a[1].w).slice(0, 6);
  sheet('En iyi Yusuf', el('div', { style: 'max-width:240px;margin:0 auto 18px' }, pcard(p, [el('span', { className: 'rank', textContent: 'Şampiyon' })], 'win')), el('h3', { textContent: 'Bu cihazdaki şampiyonlar' }),
    el('div', { className: 'grid' }, ...top.map(([no, x]) => pcard({ combo: fromNo(+no), name: x.name }, [el('small', { textContent: `${x.w} şampiyonluk` })]))),
    el('div', { className: 'bar' }, btn('Yeni oylama', 'vote', vote, 'pri'), btn('Şampiyonu düzenle', 'hen', () => load(p.combo, p.name))));
  badge('oy');
}
function badges() {
  sheet('Rozetler', el('h3', { textContent: `Rozetler, ${Object.keys(db.badges).length} / ${BADGES.length}` }), el('ul', { className: 'bl', html: BADGES.map(b => `<li class="${db.badges[b.id] ? 'got' : ''}">${ic(db.badges[b.id] ? 'badge' : 'lock')}<span><b>${b.name}</b>${b.desc}</span></li>`).join('') }),
    el('h3', { textContent: `Gizli kombinasyonlar, ${Object.keys(db.secrets).length} / ${SECRETS.length}` }), el('ul', { className: 'bl', html: SECRETS.map(s => `<li class="${db.secrets[s.id] ? 'got' : ''}">${ic('hen')}<span><b>${db.secrets[s.id] ? s.name : 'Henüz bulunmadı'}</b>${s.hint}</span></li>`).join('') }));
}

// ---------- kurulum ----------
function build() {
  const nav = [['Favoriler', 'heart', favorites], ['Karşılaştır', 'compare', () => compare()], ['Yarışma', 'cup', contest], ['Oylama', 'vote', vote], ['Rozetler', 'badge', badges]];
  $('nav').replaceChildren(...nav.map(([n, i, f]) => el('button', { onclick: f, 'aria-label': n, title: n, html: ic(i) + `<span>${n}</span>` })));
  const snd = el('button', { id: 'snd', onclick: () => { db.sound = !db.sound; persist(); s(); play('pick'); } }), s = () => { snd.innerHTML = ic(db.sound ? 'sound' : 'mute'); snd.setAttribute('aria-label', db.sound ? 'Sesi kapat' : 'Sesi aç'); snd.title = db.sound ? 'Sesi kapat' : 'Sesi aç'; }; s(); $('nav').append(snd);
  $('tabs').replaceChildren(...CATS.map(c => el('button', { role: 'tab', 'data-id': c.id, onclick: () => openCat(c.id), html: ic(c.id) + `<span>${c.name}</span>` })));
  $('actions').replaceChildren(btn('Rastgele', 'dice', randomYusuf), btn('Tam kaos', 'chaos', chaos), btn('Favori', 'heart', toggleFav), btn('Sıfırdan', 'fresh', fresh), btn('Yusuf’u tamamla', 'hen', finish, 'pri'));
  ['Uyumlu rastgele Yusuf', 'Tamamen rastgele kombinasyon', 'Favorilere ekle', 'Sıfırdan başla'].forEach((t, i) => { $('actions').children[i].title = t; $('actions').children[i].setAttribute('aria-label', t); });
  $('undo').onclick = undo; $('redo').onclick = redo; $('mix').onclick = mixCat; $('mix').innerHTML = ic('dice'); $('mix').title = 'Yalnızca bu kategoriyi karıştır'; $('mix').setAttribute('aria-label', 'Yalnızca bu kategoriyi karıştır');
  $('lock').onclick = () => { S.locks[S.cat] = !S.locks[S.cat]; refresh(); };
  $('home').onclick = () => { S.rival = null; if (location.hash) history.replaceState(null, '', location.href.split('#')[0]); screen('title'); };
  $('name').oninput = e => { S.name = e.target.value.trim() || 'İsimsiz Yusuf'; S.named = true; }; $('name').onblur = () => { $('name').value = S.name; track(); }; $('name').onkeydown = e => { if (e.key === 'Enter') e.target.blur(); };
  $('nameDice').onclick = () => { let n; do n = pick(NAMES); while (n === S.name); setName(n, false); $('name').value = S.name; play('cluck'); };
  $('shClose').onclick = () => $('sheet').close(); $('sheet').onclick = e => { if (e.target === $('sheet')) $('sheet').close(); };
  document.querySelector('.zoom').onclick = e => { const z = e.target.closest('button')?.dataset.z; if (z === 'reset') stage.resetView(); else if (z) stage.zoomBy(z === 'in' ? 1.2 : 1 / 1.2); };
  addEventListener('keydown', e => { const k = e.key.toLowerCase(); if ((e.ctrlKey || e.metaKey) && (k === 'z' || k === 'y') && e.target.tagName !== 'INPUT' && document.body.dataset.screen === 'edit' && !$('sheet').open) { e.preventDefault(); k === 'y' || e.shiftKey ? redo() : undo(); } });
  addEventListener('hashchange', () => fromUrl(true));
}
function fromUrl(live) {
  const L = readLink(); if (!L) { if (live) { S.rival = null; } return false; }
  if (L.error) { S.rival = null; toast('Bu bağlantıdaki Yusuf bulunamadı. Bağlantı eksik kopyalanmış olabilir.', 'bad'); return false; }
  S.rival = L; S.combo = { ...L.combo }; setName(L.name); S.title = L.title; if (live) { S.hist = []; S.redo = []; stage.setCombo(S.combo); screen('title'); } return true;
}
async function boot() {
  try { await ready; } catch { $('load').querySelector('p').textContent = 'Yusuf’un görseli yüklenemedi. Bağlantını kontrol edip sayfayı yenile.'; return; }
  const cv = $('gl');
  try { stage = new Stage(cv, { calm }); }
  catch (e) { console.warn(e); const c2 = cv.cloneNode(); cv.replaceWith(c2); stage = new FlatStage(c2); toast('Bu tarayıcıda 3B hızlandırma kapalı. Oyun düz görünümde çalışıyor.', 'bad'); }
  if (!stage.flat) { cv.addEventListener('webglcontextlost', e => { e.preventDefault(); toast('Grafik belleği doldu, sahne yenileniyor.', 'bad'); }); cv.addEventListener('webglcontextrestored', () => stage.resize()); }
  build(); if (!fromUrl(false) && db.last && fromNo(db.last.no)) { S.combo = fromNo(db.last.no); S.name = db.last.name; }
  stage.setCombo(S.combo, { animate: false }); screen('title'); $('load').classList.add('off');
  window.__yusuf = { getLayer, S, stage, apply, makePng, me, rate, fromNo, toNo, linkFor, readLink, db };
}
boot();
