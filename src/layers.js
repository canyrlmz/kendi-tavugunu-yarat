// Karakter katmanları: aynı pozda çekilmiş stüdyo karelerinden kesilen saydam parçalar.
// Hepsi 1024×1280'lik ortak tuvale göre hizalıdır; her görselin yanında tuvaldeki yeri [x, y, w, h] durur.
import SRC from './assets/layers/index.js';
export const W = 1024, H = 1280;
// Çizim sırası (arkadan öne). cat=null → sabit katman
export const LAYERS = [
  { id: 'outfit', cat: 'c', part: 'body' },
  { id: 'head', cat: null, part: 'head' },
  { id: 'lids', cat: null, part: 'head' },
  { id: 'hair', cat: 'h', part: 'head' },
  { id: 'beard', cat: 'b', part: 'head' },
  { id: 'glasses', cat: 'g', part: 'head' },
];
const A = {};
const load = ([k, [src, rect]]) => new Promise((ok, no) => {
  const img = new Image(); A[k] = { img, rect };
  img.onload = () => ok(); img.onerror = () => no(new Error('Görsel açılamadı: ' + k)); img.src = src;
});
export const ready = Promise.all(Object.entries(SRC).map(load));
// "Tamamen tıraşlı" gibi görseli olmayan seçeneklerde null döner
export const getLayer = (id, opt) => { const L = LAYERS.find(l => l.id === id); return A[L.cat ? id + opt : id] || null; };

// 2B birleştirme: kartlar, favoriler ve PNG çıktısı
export function compose(ctx, combo, x, y, w, src = [0, 0, W, H]) {
  const h = w * src[3] / src[2], k = w / src[2];
  ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip(); ctx.imageSmoothingQuality = 'high';
  for (const L of LAYERS) {
    const a = L.id !== 'lids' && getLayer(L.id, L.cat ? combo[L.cat] : 0); if (!a) continue;
    const [ax, ay, aw, ah] = a.rect; ctx.drawImage(a.img, x + (ax - src[0]) * k, y + (ay - src[1]) * k, aw * k, ah * k);
  }
  ctx.restore();
}
