# Kendi Tavuğunu Yarat

50.400 farklı Yusuf, hangisi sensin? Tarayıcıda çalışan, telefona uygun 2.5D karakter yaratma oyunu.

## Hemen oyna

`dist/index.html` dosyasına çift tıkla. Kurulum gerekmez.
Paylaşım bağlantıları arkadaşlarında ancak oyun internete konunca açılır.

## Yayınla

**Vercel:** Projeyi GitHub'a yükle, Vercel'de "Add New > Project" ile seç. Ayarlar `vercel.json` içinde hazır.
Ya da bu klasörde `npx vercel --prod` çalıştır.

**GitHub Pages:** Depoyu `main` dalıyla yükle, Settings > Pages > Source kısmında "GitHub Actions" seç. Her yüklemede kendisi yayınlanır.

Yayınlanan sayfayı bağlantıyı bilen herkes açabilir; Yusuf'un yüzü de herkese açık olur.

## Geliştir

```
npm install
npm run dev      # http://localhost:5173
npm run build    # dist/ klasörünü üretir
npx playwright install chromium webkit   # testler için bir kez
npm test
```

`npm test` 50.400 kombinasyonu WebGL sahnesinde çizer ve hepsinin farklı göründüğünü doğrular, katman hizasını ölçer, sonra tüm düğmeleri masaüstü Chrome, Android Chrome ve iPhone Safari (WebKit) görünümlerinde dener.

## Nasıl çalışıyor

- `src/assets/layers/`: 62 saydam görsel. Baş, göz kapakları, 20 saç, 17 gözlük, 9 sakal, 14 kıyafet (gözlüksüz ve tıraşlı seçenekleri görselsiz). 50.400 hazır resim yok; seçimler üst üste bindirilir.
- `src/layers.js`: çizim sırası ve 2B birleştirme (kartlar, PNG).
- `src/stage.js`: Three.js sahnesi. Katmanlara derinlik, nefes, göz kırpma, baş hareketi, yakınlaştırma ve tarama geçişi.
- `src/data.js`: seçenekler, puanlar, gizli kombinasyonlar, unvanlar, rozetler. Yazıları buradan değiştir. Yeni seçenekleri listelerin sonuna ekle; ilk 4.800 Yusuf numarası sabit kalır, ama sonradan gelen numaralar kayar.
- `src/share.js`: bağlantı ve PNG üretimi. `src/main.js`: ekranlar ve düğmeler.
- `tools/kapak.mjs`: bağlantı önizleme kapağını (`public/og.jpg`) yeniler.
- `tools/build_layers.py`: aynı pozdaki stüdyo karelerini katmanlara ayırır (Python, `opencv-python-headless`, `numpy`).

Görseller, Yusuf'un kendi fotoğrafları referans alınarak Gemini ile üretilen stüdyo karelerinden kesildi.
Favoriler, rozetler ve oylar yalnızca oynayanın tarayıcısında saklanır.
