// st: [karizma, havalılık, gizem, tavukluk] 0–10 · tags: uyum hesabı
const o = (name, desc, st, ...tags) => ({ name, desc, st, tags });
export const CATS = [
  { id: 'h', name: 'Saç', items: [
    o('İtalyan tıraşı', 'Textured fade', [8, 9, 5, 4], 'sokak', 'cool'),
    o('French Crop', 'Kısa ve net kâkül', [6, 8, 5, 5], 'sokak', 'spor'),
    o('Crew Cut', 'Askerden yeni gelmiş', [6, 5, 3, 3], 'spor', 'klasik'),
    o('Quiff', 'Rüzgâr hep arkadan', [9, 8, 5, 5], 'cool', 'klasik'),
    o('Side Part', 'Yandan ayrık, ağırbaşlı', [8, 5, 6, 3], 'klasik'),
    o('Buzz Cut', 'Sıfır bakım, tam özgüven', [6, 8, 7, 4], 'spor', 'sokak'),
    o('Pompadour', 'Hacim bir yaşam tarzı', [9, 7, 5, 8], 'cool', 'klasik'),
    o('Curtain', 'Doksanlardan sevgiler', [7, 7, 7, 6], 'bohem', 'sokak'),
    o('Dağınık orta uzunluk', 'Yataktan yeni kalktı', [5, 6, 8, 9], 'bohem'),
    o('Man Bun', 'Tepede küçük bir yumurta', [6, 6, 9, 9], 'bohem', 'cool'),
  ] },
  { id: 'g', name: 'Gözlük', items: [
    o('Wayfarer', 'Kalın siyah klasik', [8, 9, 8, 3], 'cool', 'sokak'),
    o('Clubmaster', 'Üstü kalın, altı metal', [8, 6, 6, 4], 'klasik', 'bohem'),
    o('İnce dikdörtgen', 'Toplantı birazdan başlıyor', [6, 4, 5, 6], 'klasik'),
    o('Yuvarlak metal', 'Kitap kulübü başkanı', [6, 6, 8, 7], 'bohem'),
    o('Aviator', 'Kokpitten selamlar', [9, 9, 8, 5], 'cool', 'spor'),
    o('Şeffaf asetat', 'Yok gibi ama var', [6, 7, 4, 6], 'sokak', 'bohem'),
    o('Mat siyah', 'Kalın, köşeli, iddialı', [7, 7, 6, 4], 'sokak', 'klasik'),
    o('Füme gri', 'Ne düşündüğü belli değil', [7, 8, 10, 4], 'cool', 'spor'),
    o('Kare metal', 'Mimar olmayan mimar', [7, 6, 6, 5], 'klasik', 'sokak'),
    o('Koyu kahverengi', 'Kaplumbağa desenli', [7, 5, 6, 6], 'bohem', 'klasik'),
  ] },
  { id: 'b', name: 'Sakal', items: [
    o('Tam sakal', 'İçinde kuş yuvası olabilir', [8, 7, 8, 6], 'bohem', 'cool'),
    o('Kısa sakal', 'Berberin gururu', [9, 7, 5, 3], 'klasik', 'cool'),
    o('Kirli sakal', 'Üç gündür planlı', [8, 9, 6, 4], 'sokak', 'cool'),
    o('Çene sakalı', 'Cesaret ister', [5, 5, 8, 9], 'bohem', 'sokak'),
    o('Bıyık', 'Komşu abi enerjisi', [7, 6, 7, 10], 'klasik', 'spor'),
    o('Tamamen tıraşlı', 'Yumurta gibi pürüzsüz', [6, 5, 3, 7], 'spor', 'klasik'),
  ] },
  { id: 'c', name: 'Kıyafet', items: [
    o('Hoodie', 'Kapüşonlu mor rahatlık', [5, 7, 6, 6], 'sokak', 'spor'),
    o('Deri ceket', 'Motoru yok ama olsun', [8, 10, 8, 4], 'cool', 'sokak'),
    o('Şişme mont', 'Kışlık tüy takviyesi', [5, 7, 4, 10], 'sokak', 'spor'),
    o('Gömlek', 'Ütülü, açık mavi, hazır', [7, 5, 4, 4], 'klasik', 'bohem'),
    o('Takım elbise', 'Düğün mü var?', [10, 6, 7, 3], 'klasik', 'cool'),
    o('Oversize tişört', 'Üstünde tavuk var', [5, 7, 4, 10], 'sokak', 'bohem'),
    o('Spor kombin', 'Isınma beş dakika', [6, 7, 3, 6], 'spor'),
    o('Smart casual', 'Kahve ısmarlayan adam', [9, 8, 7, 4], 'klasik', 'cool', 'bohem'),
  ] },
];
export const KEYS = ['h', 'g', 'b', 'c'];
export const SIZE = Object.fromEntries(CATS.map(c => [c.id, c.items.length]));
export const TOTAL = KEYS.reduce((a, k) => a * SIZE[k], 1);
export const STATS = ['Karizma', 'Havalılık', 'Gizem', 'Tavukluk'];
export const item = (k, i) => CATS.find(c => c.id === k).items[i];

export const toNo = s => ((s.h * SIZE.g + s.g) * SIZE.b + s.b) * SIZE.c + s.c + 1;
export function fromNo(n) {
  if (!Number.isInteger(n) || n < 1 || n > TOTAL) return null;
  let v = n - 1; const c = v % SIZE.c; v = v / SIZE.c | 0; const b = v % SIZE.b; v = v / SIZE.b | 0;
  return { h: v / SIZE.g | 0, g: v % SIZE.g, b, c };
}
export const same = (a, b) => KEYS.every(k => a[k] === b[k]);

// Gizli kombinasyonlar: verilen parçaların hepsi eşleşirse açılır
export const SECRETS = [
  { id: 'ajan', name: 'Ajan 00-Gıdak', hint: 'Takım elbise, kalın siyah gözlük, yandan ayrık saç, pürüzsüz yüz.', m: { h: 4, g: 0, b: 5, c: 4 } },
  { id: 'rock', name: 'Kümesin Rock Yıldızı', hint: 'Bol hacimli saç, pilot gözlüğü ve deri.', m: { h: 6, g: 4, c: 1 } },
  { id: 'barista', name: 'Üçüncü Nesil Barista', hint: 'Topuz, yuvarlak metal, gür sakal.', m: { h: 9, g: 3, b: 0 } },
  { id: 'kod', name: 'Gece 3’te Kod Yazan Tavuk', hint: 'Dağınık saç, ince çerçeve, kapüşon.', m: { h: 8, g: 2, c: 0 } },
  { id: 'kaset', name: 'Doksanlar Kaseti', hint: 'Ortadan ayrık saç, şeffaf çerçeve, bol tişört.', m: { h: 7, g: 5, c: 5 } },
  { id: 'kutup', name: 'Kutup Tavuğu', hint: 'Şişme mont, gür sakal, füme cam.', m: { g: 7, b: 0, c: 2 } },
  { id: 'hoca', name: 'Beden Eğitimi Hocası', hint: 'Asker tıraşı, bıyık, eşofman üstü.', m: { h: 2, b: 4, c: 6 } },
  { id: 'damat', name: 'Damat Adayı', hint: 'Quiff, clubmaster, takım elbise.', m: { h: 3, g: 1, c: 4 } },
  { id: 'civciv', name: 'Yumurtadan Yeni Çıkmış', hint: 'En kısa saç, pürüzsüz yüz, tavuklu tişört.', m: { h: 5, b: 5, c: 5 } },
];
export const secretOf = s => SECRETS.find(x => Object.entries(x.m).every(([k, v]) => s[k] === v)) || null;

export function rate(s) {
  const it = KEYS.map(k => item(k, s[k]));
  const stats = STATS.map((_, i) => Math.round(it.reduce((a, x) => a + x.st[i], 0) / 40 * 100));
  const count = {}; it.forEach(x => x.tags.forEach(t => count[t] = (count[t] || 0) + 1));
  const [style, syn] = Object.entries(count).sort((a, b) => b[1] - a[1])[0];
  const raw = stats[0] * .45 + stats[1] * .35 + stats[2] * .1 + stats[3] * .1;
  const score = Math.max(1, Math.min(100, Math.round((raw - 50) * 1.55 + 34 + syn * 7.5 + (secretOf(s) ? 14 : 0))));
  return { stats, score, style, syn, tags: count };
}
export const STYLE_NAME = { sokak: 'Sokak', cool: 'Cool', klasik: 'Klasik', spor: 'Spor', bohem: 'Bohem' };

export const NAMES = ['Gıdak Yusuf', 'Horoz Efendi', 'Tavuk Suyu Yusuf', 'Kümes Kralı', 'Yusuf Bey', 'Sir Gıdaklot', 'Pilav Üstü Yusuf', 'Yumurta Yusuf',
  'Yusuf Reis', 'Piliç Yusuf', 'Köy Horozu', 'Kanat Yusuf', 'Civciv Yusuf', 'DJ Gıdak', 'Yusuf 2.0', 'Folluk Paşası', 'Serbest Gezen Yusuf', 'Çıtır Yusuf', 'Gurk Yusuf', 'Tavuk Norris'];
export const TITLES = ['Kümesin Genel Müdürü', 'Serbest Gezen Karizma', 'Sabah Ezanından Önce Öten', 'Çift Sarılı Efsane', 'Yem Saatinin Hâkimi', 'Mahallenin Baş Horozu',
  'Lisanslı Gıdaklayıcı', 'Tüyleri Diken Diken Eden', 'Follukta Doğan Yıldız', 'Izgaradan Kaçan Kahraman', 'Organik Sertifikalı Yakışıklı', 'Kanatları Olan Ama Uçmayan',
  'Pilavın Üstündeki Taç', 'Yumurta mı Tavuk mu Sorusunun Cevabı', 'Tavuk Dünyasının CEO’su', 'Gıdaklamadan Anlaşılan Adam'];

// Yarışma temaları: ağırlıklar stat sırasıyla, tag uyumu ek puan
export const THEMES = [
  { name: 'Kuzenin düğünü', desc: 'Jüri şıklık arıyor.', w: [5, 1, 1, 1], tag: 'klasik' },
  { name: 'Halı saha maçı', desc: 'Rahat hareket şart.', w: [1, 4, 0, 2], tag: 'spor' },
  { name: 'Çatı partisi', desc: 'Kapıdaki görevli bakıyor.', w: [2, 5, 2, 0], tag: 'cool' },
  { name: 'Mahalle turu', desc: 'Köşe başında herkes seni izliyor.', w: [2, 4, 1, 2], tag: 'sokak' },
  { name: 'Şiir gecesi', desc: 'Derin bakışlar puan getirir.', w: [2, 0, 5, 1], tag: 'bohem' },
  { name: 'Kümes güzellik yarışması', desc: 'En tavuk olan kazanır.', w: [1, 0, 0, 6], tag: 'bohem' },
];
export function themeScore(s, th) {
  const r = rate(s), W = th.w.reduce((a, b) => a + b, 0);
  return Math.round(Math.min(100, r.stats.reduce((a, v, i) => a + v * th.w[i], 0) / W * .8 + (r.tags[th.tag] || 0) * 6));
}
export const BADGES = [
  { id: 'ilk', name: 'İlk Yumurta', desc: 'Bir Yusuf tamamla' },
  { id: 'zar', name: 'Zar Tutan', desc: '10 kez rastgele üret' },
  { id: 'gizli', name: 'Folluk Dedektifi', desc: 'Bir gizli kombinasyon bul' },
  { id: 'gizliHepsi', name: 'Kümesin Hafızası', desc: 'Gizli kombinasyonların hepsini bul' },
  { id: 'yuksek', name: 'Altın Horoz', desc: '85 puan veya üstü bir Yusuf yap' },
  { id: 'dusuk', name: 'Islak Tavuk', desc: '40 puan altı bir Yusuf tamamla' },
  { id: 'fav', name: 'Kümes Sahibi', desc: '5 favori kaydet' },
  { id: 'yaris', name: 'Podyum Tavuğu', desc: 'Bir yarışma kazan' },
  { id: 'oy', name: 'Demokrasi Horozu', desc: 'Bir oylamayı sonuna kadar bitir' },
  { id: 'berber', name: 'Berber Çırağı', desc: '10 saç modelinin hepsini dene' },
  { id: 'gardirop', name: 'Gardırop Faresi', desc: '8 kıyafetin hepsini dene' },
  { id: 'paylas', name: 'Gıdak Gazetesi', desc: 'Bir Yusuf paylaş' },
  { id: 'gece', name: 'Gece Tavuğu', desc: 'Gece 00.00–05.00 arası oyna' },
  { id: 'gecti', name: 'Meydan Muharebesi', desc: 'Bir meydan okumayı geç' },
];
