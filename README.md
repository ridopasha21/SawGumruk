# SAW GÜMRÜK · Gümrük Muayene Asistanı

Bağımsız, resmî olmayan hesaplama pilotu. Gerçek yolcu, beyanname veya kurum içi veri kullanmayın. Şimdilik yalnız doğrulanmış satırları gösterir, tahakkuk veya ithalat uygunluğu üretmez.

## Yerelde açma ve test
- Ön koşul: Python 3 ve Node.js 22+.
- `python3 -m http.server 8080 --bind 127.0.0.1` ile açıp tarayıcıdan `http://127.0.0.1:8080` adresine gidin. Modüller için doğrudan dosyaya çift tıklamak yerine yerel HTTP kullanın.
- `hesaplama.js` tarayıcıdan bağımsız motor, `data/rates.js` tarihli kaynak kayıtları, `modules/decimal.js` kesin ondalık aritmetiktir.
- Kaynaklar, kapsam ve inceleme notları: [docs/pilot.md](docs/pilot.md).

Bu paket, site, DNS veya GitHub Pages ayarlarını değiştirmez.

### Testleri çalıştırma

Node.js 22 veya üzeri ve Python 3 gerekir. İlk kurulumda:

```sh
npm ci
npx playwright install chromium
npm test
```

`npm test` önce birim testlerini, ardından gerçek Chromium'daki KEMT testini çalıştırır. Yalnız birim testleri için `npm run test:unit`, yalnız tarayıcı testi için `npm run test:e2e` kullan. Tarayıcı testi uygulamayı yerelde `127.0.0.1:4173` üzerinden açar. Canlı siteye bağlanmaz ve gerçek belge verisi kullanmaz. Tarih ve beklenen tutarlar sabit test örneğidir, güncel tarife teyidi değildir.

Linux'ta Chromium sistem bağımlılıkları eksikse [Playwright kurulum rehberine](https://playwright.dev/docs/browsers#install-system-dependencies) bak. Uyumlu bir Chromium zaten kuruluysa çalıştırılabilir dosyanın yolunu `CHROMIUM_EXECUTABLE` ile verebilirsin.
