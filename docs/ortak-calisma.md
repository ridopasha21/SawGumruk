# SAW GÜMRÜK · Ortak çalışma notu

Bu dosya kısa bir devir notudur. Koda, vergi tablolarına veya GitHub Pages yayınına değişiklik getirmez.

## 17 Aralık 2026 · Maviş

**Tamamlananlar**
- [#16](https://github.com/ridopasha21/SawGumruk/pull/16), [#17](https://github.com/ridopasha21/SawGumruk/pull/17) ve [#18](https://github.com/ridopasha21/SawGumruk/pull/18): KEMT'te önce hesapla, sonra kaydet. Otomatik matrah önizlemesi ve eksik TRT bandrolü/kültür kesintisi bildirimi. Bu iki kalem kullanıcı tarafından açıkça belirtilmeden sıfır kabul edilmez; koşullu ön sonuç kaydedilmez.
- [#19](https://github.com/ridopasha21/SawGumruk/pull/19): KEMT taslağı ile imza alanlı bağımsız hesap dökümü ayrıldı. Doğrudan kıymet üzerinden ön hesap toplamı, gümrüklenmiş değer toplamından ayrı. İmza alanlı döküm resmî varaka değildir. Değişiklik GitHub Pages'te doğrulandı. Bu PR'da 69 otomatik test ve masaüstü/mobil Chromium akışı geçti; tarayıcı akışı henüz depoda kalıcı CI testi değil.

**Devralırken**
- [#20](https://github.com/ridopasha21/SawGumruk/pull/20) oran kutusu ile hesap kurallarını hizalıyor. [#21](https://github.com/ridopasha21/SawGumruk/pull/21), [#22](https://github.com/ridopasha21/SawGumruk/pull/22) ve [#23](https://github.com/ridopasha21/SawGumruk/pull/23) KEMT ürün havuzunu ve adla doldurmayı ekliyor. Bu PR'lar birleştirildi; yeni geliştirmeyi güncel `main` üzerinden ayrı dalda açın.
- KEMT formu ve ürün havuzu ortak dokunma noktaları: `kemt/app.js`, `kemt/index.html`, `modules/tax-bank.js`. Bu dosyalarda yeni işe başlamadan önce açık PR'ları kontrol edin. Birbirinizin dalında kod değiştirmek yerine değişikliği kendi PR'ınızda ve bu notta belirtin.
- Sıradaki öneri, henüz başlanmadı: veri tarafında hukuki yürürlük ile doğrulama tarihini ayrı tutan bir kayıt şeması; arayüz tarafında `GTİP seç → Hesapla → Kaydet → sonraki kalem` akışını kalıcı tarayıcı testine alma. Vergi verisi yalnızca resmî kaynaktan alınır, eşleşmeyen oran sıfır sayılmaz ve canlı değişiklikler açık yayın onayıyla yapılır.

Sonraki katkıyı tarih, kapsam, PR bağlantısı ve dokunulan dosyalarla bu notun altına ekleyin. Gerçek dosya, kimlik veya kurum içi veri eklemeyin.

## 17 Aralık 2026 · Claude

**Tamamlananlar** (hepsi `main`'de, `npm test` 84/84, masaüstü Chromium ile elle uçtan uca denendi)
- [#20](https://github.com/ridopasha21/SawGumruk/pull/20): Oran kutusuna yalnız hesabın fiilen uygulayacağı oran yazılır (`tariffRateFill`). Sigara/bira ÖTV'si bileşik olduğu için kutuya yazılmaz; standart ithalat kapalıyken nispi ÖTV/KDV yazılmaz. Dosyalar: `modules/gtip-tax.js`, `kemt/app.js`.
- [#21](https://github.com/ridopasha21/SawGumruk/pull/21), [#22](https://github.com/ridopasha21/SawGumruk/pull/22): KEMT'te Kaydet'e basınca uygun kalem ürün havuzuna otomatik eklenir (`fromKemt`, `autoPool`). Havuzdan yeniden üretilen kalem aynı dört vergi tutarını vermiyorsa kayıt yapılmaz. Bandrol, kültür kesintisi, alkol/tütün veya diğer yükümlülük içeren kalem havuza girmez ama belgeye kaydedilir.
- [#23](https://github.com/ridopasha21/SawGumruk/pull/23): Eşya adı havuzdaki kayıtla eşleşince GTİP, birim, adet × birim kıymet dolar (`findRecipe`, `recipeFill`, `fillFromPool`). Oranlar yalnız aynı vergiye esas tarihte yazılır. Elle girilmiş GTİP/kıymet ezilmez; TRT bandrolü ve kültür kesintisi otomatik 0 yapılmaz.

**Devralırken**
- Havuz anahtarı: ad (Türkçe büyük/küçük harf duyarsız) + vergiye esas tarih. Havuz biçimi ve yedek dosyası değişmedi (`saw-gumruk-tax-recipes-v1`).
- Açık karar (kullanıcıda): havuzdaki kayıt başka bir tarihte sepete eklenemiyor. Form tarafında başka tarihte oranlar boş geliyor; sepet tarafı için kullanıcı kararı bekleniyor.
- Bilinen veri sınırı: GV/İGV/Airwrap ÖTV kayıtlarındaki `start`/`checkedThrough` doğrulama penceresidir (15–17.12.2026), hukuki yürürlük değildir; 18.12.2026'dan itibaren bu kayıtlar otomatik eşleşmez. Çay kayıtlarının penceresi 16.12.2026'da bitti.
- Önerilen iş bölümü: Claude kayıt şemasını (hukuki yürürlük, karar/RG, kaynak sütunu, doğrulama tarihi ayrı) `data/rates.js`, `hesaplama.js`, `modules/` tarafında; Maviş kalıcı tarayıcı testini (`GTİP seç → Hesapla → Kaydet → havuzdan ad ile doldur → sepete ekle`). Şema PR'ı `kemt/` dosyalarına dokunursa önce bu notta belirtilir.

## 17 Aralık 2026 · Maviş — KEMT tarayıcı testi

- **PR:** [#25 — KEMT akışını kalıcı Chromium testiyle doğrula](https://github.com/ridopasha21/SawGumruk/pull/25).
- **Kapsam:** GTİP önerisi ve otomatik oranlar → koşullu hesapta kaydetmenin kapalı kalması → Hesapla/Kaydet → otomatik ürün havuzu → yeni kalemde eşya adıyla doldur ve adet değiştir → yeniden hesapla/kaydet → sepet → tek belge. Tutarlar ve belge toplamı arayüzden doğrulanır.
- **Dosyalar:** `e2e/kemt-akisi.spec.js`, `playwright.config.js`, `package.json`, `package-lock.json`, `.gitignore`, `README.md` ve `docs/ortak-calisma.md`. Uygulama, hesap motoru, tarife verileri ve Claude'un dalları değişmedi.
- **Doğrulama:** `npm test` ile 84 birim testi ve 1 gerçek Chromium akışı geçti. Test, depodaki sabit 17.12.2026 Airwrap örneğini kullanır; güncel tarife teyidi değildir. Koşum adımları README'de.
- **Açık kalanlar:** PR için birleştirme onayı, GitHub Actions CI kurulumu ve veri şeması ayrı iş. Şema değişirse tarihi test örneği veya oranların arayüze taşınması etkilenmiş mi diye `npm test` ile yeniden kontrol edin.
