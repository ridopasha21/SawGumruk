# Yıl sonu güncellemesi (2026 → 2027)

Bütün otomatik oranlar **31.12.2026'ya kadar** doğrulandı. Vergiye esas tarih artık kendiliğinden bugünle dolduğu için 1 Ocak 2027'den itibaren her sayfada şu uyarı çıkar: “Otomatik oranlar 31.12.2026 tarihine kadar doğrulandı … yeni yılın kararları ve cetveli henüz işlenmedi; oranlar kendiliğinden gelmez ve önceki yıldan taşınmaz.” Uyarının kaynağı `modules/veri-kapsami.js`. Aşağıdaki adımlar bitince `KAPSAM.bitis` yeni tarihe kendiliğinden geçer.

Beklenen yayın: 2027 TGTC, İthalat Rejimi Kararı (3350'nin yerine geçen karar) ve İGV kararı, Resmî Gazete'nin 29–31.12.2026 tarihli mükerrer sayıları. Gözetim ve ürün güvenliği tebliğleri de genellikle 31 Aralık'ta yenilenir. TGTC yıl içi değişiklikleri: 2026'da 11507 sayılı Karar `scripts/apply-tgtc-11507.py` ile işlendi. 2027 paketi gelince `data/tgtc-degisiklik.js` 2027 için sıfırlanır (kaldirilan: {}, eklenen: []). İGV ülke sütunları: 2027 İGV.zip gelince `python3 scripts/import-igv-ulkeler.py <zip> --baslangic … --bitis … --kontrol …`. Kullanılmış eşya: 2027 İthalat tebliği (…/9) çıkınca Ek-1 `scripts/kullanilmis-ocr/` ile yeniden okunur (ek Word olarak inerse ondan). Sanayi kontenjanları: 2027 için RG'de çıkacak “Bazı Sanayi Ürünlerinin İthalatında Tarife Kontenjanı” Kararları `data/sanayi-kontenjan.js`'e yeni Karar olarak eklenir; 2026 Kararları dönem sonunda (31.12.2026 veya 15.2.2027) kendiliğinden düşer. III sayılı liste (alkol, tütün): GİB'in Ocak 2027 “12/3 uyarınca güncellenen liste” PDF'i gelince `data/ucuncu-liste.js` satırlarına yeni dönem eklenir (eski dönem `bitis` ile kapanır). Ürün güvenliği: yeni MevzuatNo'lar `scripts/import-urun-guvenligi.py` içindeki TEBLIGLER haritasına yazılır, PDF'ler `scripts/veri/urun-guvenligi/`'ne indirilir, betik yeniden çalıştırılır; satır sayısı ile en büyük sıra numarası karşılaştırılır.

## Sıra

Her adımda resmî dosya indirilir, SHA-256 kaydedilir, çıktı PR'da önce/sonra sayılarıyla gösterilir. Eşleştirme ve oran tahmin edilmez.

1. **TGTC 2027** (Ticaret Bakanlığı, “Cumhurbaşkanı Kararı (BKK)” sayfası, ZIP):
   - `python3 scripts/import-tgtc.py <2027-TGTC.zip>` → `data/tgtc/` (dosya adı deseni `FILENAME` 2027'ye göre güncellenir)
   - `node scripts/export-tgtc-kodlari.mjs` → `data/tgtc-kodlari.js`
   - `python3 scripts/import-tarife-ogretim.py <2027-TGTC.zip>` → `data/tarife/`
   - `python3 scripts/import-tarife-agac.py <2027-TGTC.zip>` → `data/tarife/agac/` (tarife ağacı; `FILENAME` deseni 2027'ye göre)
   - Eski → yeni kod farkı (kaldırılan, eklenen) PR'da tablo olarak verilir. Resmî korelasyon tablosu yoksa eski kod “karşılığı doğrulanmadı” kalır.
2. **GV ve İGV** (Ticaret Bakanlığı, İthalat Rejimi Kararı ve İGV Kararı konsolide ZIP'leri):
   - `python3 scripts/import-gv-igv.py <rejim.zip> <igv.zip> --baslangic-gv 2027-01-01 --baslangic-igv 2027-01-01 --bitis 2027-12-31 --kontrol <gün>`
   - `python3 scripts/import-gv-ulkeler.py <rejim.zip> --baslangic 2027-01-01 --bitis 2027-12-31 --kontrol <gün>`
   - Ülke grupları (`modules/mense.js` → `ULKELER`, GTS hariç sektörleri) yeni kararın EK-1'iyle karşılaştırılır.
3. **ÖTV ve KDV** (GİB oran listeleri): `data/ithalat-otv-kdv.js` içindeki `KAYNAKLAR` (boyut, SHA-256, son değişiklik) yeniden kontrol edilir; liste değiştiyse satırlar güncellenir. `KONTROL.checkedThrough` 2027-12-31 yapılır.
   - Yeni TGTC'de bölünen veya birleşen kodlar için ÖTV/KDV önekleri gözden geçirilir.
4. **Gözetim** (Mevzuat Bilgi Sistemi): `scripts/gozetim-tarayici.js` tarayıcıda yeniden çalıştırılır, `scripts/veri/gozetim/` güncellenir, `python3 scripts/import-gozetim.py --kontrol <gün>`. TGTC dışı kod sayısı (`meta.tgtcDisi`) yeni cetvelle yeniden hesaplanır.
5. **Testler:** Sabit 2026 tarihli testler kendi verileriyle kalır. Yeni yıl için en az bir GV, İGV, ÖTV, KDV ve gözetim örneği eklenir; `tests/veri-kapsami.test.js` yeni bitişe göre güncellenir.
6. **Belgeler:** `CHANGELOG.md`, `docs/ortak-calisma.md`; mevzuat dizininde yeni kararların kaydı.

## Yapılmayacaklar

- 2026 oranları 2027 tarihine kopyalanmaz. Yeni karar işlenene kadar uyarı görünür ve alan elle doldurulur.
- Doğrulama penceresi, kaynak okunmadan ileri alınmaz.
