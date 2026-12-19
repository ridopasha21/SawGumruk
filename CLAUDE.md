# sawmua: Claude için çalışma notu

Bu dosya yeni bir Claude oturumunun projeyi kaldığı yerden sürdürmesi içindir. Önce bunu, sonra `docs/kullanici-istekleri.md`, `docs/ortak-calisma.md` (en alttaki son kayıtlar) ve `CHANGELOG.md`'yi oku.

## Proje

- **sawmua**: gümrük muayene memurları için bağımsız test, hesaplama ve eğitim aracı. Proje sahibi bir muayene memuru; Türkçe yazar, çoğu zaman telefondan.
- Canlı site: https://ridopasha21.github.io/Sawmua/ (GitHub Pages, **main = canlı**). Durağan site, ES modülleri, derleme yok.
- Hedef (18.12.2026): Memur işini yaparken başka siteye ihtiyaç duymasın. GTİP kartı tek masa: bir kod girilince o koda ait her şey aynı ekranda.
- **Üç çalışma yeri (19.12.2026):** Araştırma (`kart/`; GTİP, eşya adı ve mevzuat tek kutuda, sonuçlar türüne göre ayrı), KEMT varakası ve GTİP Saptırması Avcısı (`avci/`, motor `modules/avci.js`; proje sahibinin açık onayı olmadan main'e birleştirilmez). Diğer sayfalar menüde yok ama silinmedi. Yeni özellik bu üç yerden birine girer; menüye yeni sayfa eklenmez. Yeni bilgi Araştırma'da iç içe değil, ayrı ve gerekirse katlanmış bölüm olarak durur.
- İki yardımcı var: Claude ve Maviş (ChatGPT). Ortak not defteri `docs/ortak-calisma.md`.

## Proje sahibinin kuralları (değişmez)

- **Telif:** Telif nedeniyle proje sahibinin başı belaya girmemeli. Ticari mevzuat programlarının (Külliyat, mevzuat.net vb.) içeriği, açıklaması, düzeni alınmaz; yalnız işlevden esinlenilir. Veri yalnız resmî kaynaktan (FSEK m.31). alomaliye, lexpera, kpmg gibi ticari siteler veri kaynağı olmaz.
- **Kurum içi veri kullanılmaz.**
- **Bilinmeyen oran sıfır sayılmaz, manuel giriş korunur.** Kayıt yoksa “yok/işlenmedi” yazılır; tahmin edilmez, önceki yıldan taşınmaz.
- **Proje sahibinin sözleri** belgelere ve PR'lara olduğu gibi yapıştırılmaz; Türkçe editörü gibi düzeltilerek yazılır.
- **main'i güncelleme yetkisi var, onay sorulmaz.** Kendi kuralların: testler geçer, dal ve PR açılır, değişiklik `CHANGELOG.md` ve `docs/`'a yazılır; `kemt/` dosyalarına dokunulursa `docs/ortak-calisma.md`'ye not düşülür; **Maviş'in PR'ları birleştirilmez** (#38 ve #47 taslak).
- **KEMT'in vergi düzeni** proje sahibinin anlattığı gibi kalır (18.12.2026). Tam vergi ve önlem listesi yalnız GTİP araştırması ve GTİP kartında.
- **KEMT çıktısı imzalanacak belgedir (19.12.2026):** çıktıda taslak, “resmî değildir” gibi ifadeler olmaz; uyarılar yalnız ekranda. Kişi bilgileri (ad, soyad, pasaport no) yalnız çıktıya yazılır, kaydedilmez ve gönderilmez.
- **Vergiye esas tarih** kendiliğinden dolar: KEMT'te olay tarihi, yoksa bugün; diğer sayfalarda bugün (Europe/Istanbul). Elle yazılan tarih ezilmez.
- Dosya indirmek, form göndermek, ücret ödemek gibi işlerde güvenlik kuralları geçerli; tarayıcıya uzak kütüphane enjekte edilmez.

## Çalışma düzeni

- Depo: `ridopasha21/Sawmua`. Yeni iş için: `git fetch origin main && git checkout -B <dal> origin/main`.
- Birim testleri: `npm run test:unit`.
- Tarayıcı testleri (Playwright yüklü ama paket bağlantısı yoksa köprü):
  ```sh
  P=$(npm root -g)/playwright   # ya da /opt/npm-tools/node_modules/playwright
  mkdir -p node_modules/@playwright/test && ln -sfn $P node_modules/playwright
  printf "export * from 'playwright/test';\nexport { default } from 'playwright/test';\n" > node_modules/@playwright/test/index.mjs
  printf "module.exports = require('playwright/test');\n" > node_modules/@playwright/test/index.js
  printf '{"name":"@playwright/test","version":"0.0.0-kopru","exports":{".":{"import":"./index.mjs","require":"./index.js"}}}\n' > node_modules/@playwright/test/package.json
  node $P/cli.js test; rm -rf node_modules test-results playwright-report
  ```
- PR ve birleştirme (`gh` vekil üzerinden çalışır; Actions yolları kapalı):
  ```sh
  N=$(gh api repos/ridopasha21/Sawmua/pulls -f title='…' -f head=<dal> -f base=main -F body=@pr.md --jq .number)
  sleep 9; gh api -X PUT repos/ridopasha21/Sawmua/pulls/$N/merge -f merge_method=squash -f sha=$(git rev-parse HEAD) -f commit_title="… (#$N)" --jq .merged
  ```
  Hemen birleştirince “Base branch was modified” gelirse biraz bekleyip yeniden dene.
- Mobil (iPhone 13) ve masaüstü, açık ve koyu temada ekran görüntüsüyle kontrol; yatay taşma ve konsol hatası olmamalı.
- Renk ve tasarım belirteçleri `panel.css` içinde (göz yormayan petrol tonları).

## Veri ve kaynaklar

- Her oran ve önlem resmî kaynağa, tarihe ve kontrol gününe bağlı. Doğrulama aralığı `modules/veri-kapsami.js` (şu an 31.12.2026'ya kadar).
- Betikler: `scripts/import-tgtc.py`, `export-tgtc-kodlari.mjs`, `import-gv-igv.py`, `import-gv-ulkeler.py` (EK-2/EK-4 GTS sektörleri dahil), `import-igv-ulkeler.py` (İGV ülke sütunları), `import-gozetim.py` (+ `gozetim-tarayici.js`), `import-tarife-ogretim.py`, `import-tarife-agac.py` (tarife ağacı), `apply-tgtc-11507.py` (yıl içi TGTC değişikliği), `import-tpsa.py` (damping, korunma), `import-ihtisas.py` (ihtisas gümrükleri), `import-kontenjan.py` (tarım kontenjanları), `import-mevzuat.py`, `import-urun-guvenligi.py` (ürün güvenliği tebliğleri). III sayılı liste (alkol, tütün) `data/ucuncu-liste.js`'te elle; Ocak ve Temmuz'da GİB'in güncellenen listesiyle yenilenir. Resmî Gazete takibi: `scripts/rg-takip.py` (günlük fihrist, asıl ve mükerrer; ilgili başlıkları ve etkilenen dosyaları listeler). Her gün 07:47'de “sawmua Resmî Gazete günlük takip” zamanlanmış görevi bunu çalıştırır, bulguda kayıt (issue) açar, makinece okunabilen kaynakta PR hazırlar ama birleştirmez. Yıl sonu sırası: `docs/yillik-guncelleme.md` (2027 kararları 29–31.12.2026'da bekleniyor).
- Ağ (19.12.2026): sunucudan ticaret.gov.tr açık; resmigazete.gov.tr ve mevzuat.gov.tr proje sahibinin izniyle açık, ama yalnız tarayıcı User-Agent'ıyla (`curl -A 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36'`). ugdgm.ticaret.gov.tr ve uygulama.gtb.gov.tr kapalı. mevzuat.net erişilebilir ama kullanılmaz (ticari, robots.txt). gib.gov.tr de tarayıcı UA ile açık (19.12.2026); trt.net.tr kapalıydı; proje sahibi izinleri claude.ai > Ayarlar > Yetenekler'den veriyor. Kapalıysa yol: proje sahibinin Chrome'u (Claude in Chrome) ya da WebFetch ile küçük sayfalar (büyük tablolar WebFetch ile aktarılmaz).

## Sıradaki işler

`docs/kullanici-istekleri.md` → “Tek site hedefi” ve “Bütün vergiler ve önlemler”. GTİP araştırmasında “İşlenmedi” görünen satırlar sırayla doldurulacak:
1. ~~Ürün güvenliği ve denetimi~~ (19.12.2026, `import-urun-guvenligi.py`; 2026/35 helal ve 2026/21 ticari kalite de işlendi)
2. ~~Damping ve telafi edici vergi~~ (19.12.2026, `data/gumruk/tpsa.json`)
3. ~~Korunma önlemi~~ (19.12.2026). Bakanlık listeleri güncellenince `scripts/import-tpsa.py` yeniden çalıştırılır.
4. ~~Tarife kontenjanı~~: tarım (`import-kontenjan.py`) ve sanayi (`data/sanayi-kontenjan.js`, elle; yılbaşı ve Temmuz kararlarıyla yenilenir) yapıldı (19.12.2026). Kullanılmış veya yenileştirilmiş eşya da yapıldı (19.12.2026, `data/gumruk/kullanilmis.json`, `scripts/kullanilmis-ocr/`)
5. BTB: yazılı bilgiler kartta, görseller Bakanlığın kendi kaydından açılır (telif kuralı; kopyalamak için proje sahibine ayrıca sorulur)

Açık küçük işler: ihtisas gümrüğünde solvent (Seri 100 eki) ve kozmetik (Seri 166 Ek-1) GTİP listeleri (ekler sunucudan inmiyor), damping listesinde 2026 cetvelinde olmayan 14 kodun korelasyonu, gözetimde 2026 cetvelinde olmayan 25 kodun resmî korelasyonu (11507 işlendi, 19.12.2026), 2004/8 sayılı gözetim tebliğinin metni, KEMT'te EMY'nin otomatik dolması (Maviş'in alanı, önce ona sorulur).
