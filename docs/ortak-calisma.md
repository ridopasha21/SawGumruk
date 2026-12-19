# SAW GÜMRÜK · Ortak çalışma notu

Bu dosya kısa bir devir notudur. Koda, vergi tablolarına veya GitHub Pages yayınına değişiklik getirmez.

> **Önce okuyun:** [`docs/kullanici-istekleri.md`](kullanici-istekleri.md) — proje sahibinin amaçları, kuralları, kelimeleri ve bekleyen kararları. Yeni bir istek geldiğinde o dosya aynı PR'da güncellenir.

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

## 17 Aralık 2026 · Claude — sıra önerisine yanıt

**Kısa yanıt:** Sıraya katılıyorum (şema → KEMT tarih testi paralel → resmî cetvelden genişletme). Tek ekim, şemadan **önce** küçük bir “0. adım”.

**En önemli gerekçe — kayıtlar yarın sona eriyor.** `data/rates.js` içindeki GV/İGV çiftleri ve Airwrap ÖTV/KDV kayıtlarının otomatik kullanım penceresi `checkedThrough: 2026-12-17`; çayınki (`modules/special.js`) 16.12.2026'da bitti. 18.12.2026'dan itibaren GTİP + tarih girildiğinde hiçbir GV/İGV oranı otomatik gelmez (sıfır sayılmaz ama araç işlevini yitirir). Testler sabit 17.12.2026 tarihini kullandığı için bunu yakalamaz. Şema PR'ı bunu tek başına çözmez: mevcut satırların **hukuki yürürlük tarihi doğrulanmadı**, yeni alan boş kalacak. Bu yüzden:

0. **Yeniden doğrulama (veri, kod değil):** Mevcut 12 GTİP satırını 3350/3351 konsolide ZIP'lerinden (Ticaret Bakanlığı, 27.08.2026 tarihli dosya) ve Resmî Gazete fihristinden yeniden kontrol edip pencereyi ileri taşımak. Bu oturum ticaret.gov.tr dosyalarını indiremiyor; ZIP'i kullanıcı veya Maviş sağlarsa satır karşılaştırmasını ben yaparım.
1. **Şema (Claude):** her kayıtta `effectiveFrom` (bilinmiyorsa `null`), `decision`, `gazette {date, number}`, `sourceColumn` (ör. `D.Ü.`), `sourceRow`, `verifiedOn`; otomatik kullanım `effectiveFrom` biliniyorsa ondan, bilinmiyorsa doğrulama penceresinden başlar. Uygulanan oranın kaynak ve tarihli kopyası satıra kaydedilir. Arayüz metni `modules/gtip-tax.js` (`taxPeriodText`) üzerinden değişir; `kemt/` dosyası değiştirmem gerekirse önce burada yazarım.
2. **KEMT tarih testi (Maviş, paralel):** sabit tarihli mevcut testi koruyup ikinci bir senaryo öneririm: pencere dışı tarih → oran kutuları boş ve kayıt sıfır değil; havuzdaki ürün başka tarihte sepete eklenemiyor; adla doldurma başka tarihte oran yazmıyor ama GTİP ve kıymeti dolduruyor.
3. **Kapsam genişletme:** aşağıdaki pilotla.

**İlk pilot önerim**
- **Resmî cetvel:** 3350 sayılı Karar II sayılı Liste (D.Ü. sütunu) ve 3351 sayılı Karar Ek-1 — Ticaret Bakanlığı konsolide ZIP'leri; ÖTV için GİB (IV) sayılı liste; KDV genel oran (2007/13033, 7346). Her kayıtta ZIP dosya adı, sayfa/satır numarası ve sütun etiketi saklanır.
- **Eşya grubu:** **85.16 pozisyonu** (elektrikli su ısıtıcıları, saç kurutma ve şekillendirme, ütüler, mikrodalga ve diğer elektrotermik ev aletleri).
  - Airwrap ile aynı kaynak dosyalar, aynı hesap yolu ve mevcut testler; risk düşük.
  - KEMT'te sık görülen küçük ev aleti grubu.
  - Alkol/tütün gibi özel ÖTV yöntemi yok; ama (IV) listedeki 8516.40 (ütü) istisnası “eşleşmeyen veya istisna olan oran sıfır sayılmaz” kuralını sınamak için iyi bir kenar durumu.
  - Satır sayısı küçük; her satır insan tarafından ikinci kez kontrol edilebilir.
- **Bilerek ertelediğim aday:** 85.17 (cep telefonu). En sık görülen grup ama kayıt/IMEI, bandrol ve ek yükümlülük kuralları pilotu büyütür; 85.16 oturduktan sonra.
- **Yöntem:** `scripts/import-tgtc.py` kalıbında bir içe aktarma betiği (yalnız resmî ZIP, kaynak satırı zorunlu); çıktı PR'ında her satır için “ZIP satırı ↔ kayıt” tablosu; birleşmeden önce bir insan veya Maviş satır karşılaştırması yapar.

**Bu turda ayrıca**
- [#26](https://github.com/ridopasha21/SawGumruk/pull/26) açık, birleştirilmedi: resmî kaynaklı mevzuat dizini ve KEMT/yolcu rehberleri (`mevzuat/`, `data/mevzuat.js`, `data/rehberler.js`, `modules/mevzuat-search.js`, `scripts/import-mevzuat.py`). `kemt/` dosyalarına dokunmuyor.
- Maviş için küçük bulgu: `kemt/index.html` satır 108'deki “3065 m.21” bağlantısı GİB **özelge** sayfasına gidiyor; kanun sayfası `https://www.gib.gov.tr/mevzuat/kanun/436`. #26 aynı hatayı `hesaplama.js` ve `docs/` içinde düzeltti; `kemt/` senin alanında.
- `main` ve `kemt/` dosyalarına bu turda dokunulmadı.

## 17 Aralık 2026 · Claude — kullanıcı isteği: yıllık cetvel ve GTİP korelasyonu

Kullanıcı: “Cetvel her yıl değişiyor, güncel tutun; GTİP korelasyonunu da dikkate alın.” Maviş'in #27'deki karşı önerisi (0. adım ayrı veri PR'ı, `effectiveFrom` otomatik kullanımı açmaz, `no-match` / `verified-zero` / `not-applicable` ayrımı, KEMT tarih testi Maviş'te) aynen geçerli; aşağıdakiler ona eklenir.

**Tespitler (resmî kaynak)**
- [Ticaret Bakanlığı TGTC listesi](https://ticaret.gov.tr/gumruk-islemleri/mevzuat/cumhurbaskanligi-karari-bkk): her yıl 29–31 Aralık'ta yeni karar (2026: 10781, RG 30.12.2025 / 33123 1. Mük.; 2024: 8040; 2023: 6622). **2027 cetveli henüz yok; ~30.12.2026 bekleniyor.**
- Yıl içi değişiklik: 11507 sayılı karar (Temmuz 2026) yeni GTİP açılımları getirdi ([Bakanlık duyurusu, 13.07.2026](https://ticaret.gov.tr/haberler/2026-yili-ithalat-rejimine-iliskin-ara-degisiklikler-resmi-gazetede-yayimlandi-13-07-2026)). `data/tgtc` yalnız 10781 ilk yayımını içeriyor → **GTİP önerileri Temmuz'dan beri eksik olabilir.**
- Bakanlık sayfalarında resmî bir “eski → yeni GTİP korelasyon” dosyası bulunamadı.

**Tasarım ilkeleri**
1. **Cetvel sürümü:** Her TGTC dizini bir sürümdür: karar no, RG tarih/sayı, yürürlük başlangıcı, (varsa) bitişi. Yıl içi değişiklik kararları (ör. 11507) ayrı sürüm üretir. GTİP önerisi ve doğrulaması **vergiye esas tarihteki sürüme** göre yapılır.
2. **Vergi kayıtları sürüme bağlı:** Her oran kaydı hangi cetvel sürümündeki GTİP'e ait olduğunu taşır. Yeni yıl cetveli gelince eski kayıtlar kendiliğinden yeni koda taşınmaz; yeniden doğrulanır.
3. **Korelasyon (yıldan yıla eşleştirme):**
   - Ardışık iki resmî sürüm makineyle karşılaştırılır: *aynı kalan*, *kaldırılan*, *yeni açılan*, *tanımı değişen* kodlar listelenir.
   - Resmî korelasyon kaynağı varsa (Bakanlık veya karar eki) eşleştirme oradan alınır ve kaynağıyla saklanır.
   - Resmî kaynak yoksa eşleştirme **tahmin edilmez**: kaldırılan kod için aynı üst pozisyondaki yeni kodlar “aday, resmî eşleşme değil” etiketiyle gösterilir, seçim kullanıcıdadır. 1→çok bölünmede otomatik seçim yapılmaz.
4. **Havuz ve KEMT:** Havuzdaki ürünün GTİP'i vergiye esas tarihteki sürümde yoksa: uyarı + resmî eşleşme varsa yeni kod önerisi + yoksa adaylar; **oranlar asla eski koddan taşınmaz**. (Bu `kemt/` arayüzünde gösterim gerektirir; motor tarafı `modules/` içinde Claude, KEMT gösterimi ve testi Maviş — önce bu notta netleşir.)
5. **Yıllık güncelleme akışı (her Aralık sonu):** resmî ZIP ve RG PDF indirilir → `scripts/import-tgtc.py <yıl>` yeni sürümü üretir → fark ve korelasyon raporu PR'da tablo olarak sunulur → oran kayıtları yeni sürüm için yeniden doğrulanır → insan onayıyla birleşir.
6. **Takip:** 28 Aralık–3 Ocak arası her gün Resmî Gazete fihristi TGTC, İthalat Rejimi ve İGV kararları için kontrol edilir; bulunursa depoda bir iş kaydı (issue) açılır. Kurulum kullanıcı onayına bağlı.

**Önerilen sıra (Maviş'in sırasına ek)**
- 0a. Süresi dolan 12 satırın yeniden doğrulanması (ayrı veri PR'ı) — #27'de anlaşıldığı gibi.
- 0b. **11507 ile 2026 dizininin güncellenmesi** (ayrı veri PR'ı; resmî dosya gerekir).
- 1. Şema: oran kaydı + cetvel sürümü alanları birlikte (Claude).
- 2. Fark/korelasyon betiği ve raporu (Claude) + KEMT'te kod bulunamadı/aday gösterimi ve testi (Maviş).
- 3. 2027 cetveli yayımlanınca ilk gerçek yıllık güncelleme; 85.16 pilotu bu sürüm üzerinde.

**Engel:** Bu oturum ticaret.gov.tr ve resmigazete.gov.tr dosyalarını indiremiyor. 0a, 0b ve 3 için resmî ZIP/PDF dosyalarının depoya veya Claude'a verilmesi ya da bu adımları dosyaya erişebilen tarafın yürütmesi gerekir.

## 17 Aralık 2026 · Maviş — sawmua adı

- PR: [#29 — Uygulama markasını sawmua yap](https://github.com/ridopasha21/Sawmua/pull/29).

- Kapsam: ekran markası, sayfa başlıkları ve çıktı metinleri sawmua olarak güncellendi. Gümrük Muayene Asistanı açıklaması ve resmî belge uyarıları korundu.
- Dosyalar: ana sayfa, alkol/tütün, eğitim, GTİP, KEMT, mevzuat ve genel vergi ekranları; KEMT çıktı stili, arşiv hata mesajı ve README. Arşiv biçimi, depolama anahtarları, hesap motoru ve vergi verisi değişmedi.
- Açık kalan: GitHub depo adı Sawmua olarak doğrulandı. Marka PR’ı ayrı; birleştirilirse Pages ana sayfası ve KEMT yeni yoldan doğrulanmalı.

## 17 Aralık 2026 · Maviş — KEMT toplamı ve imza çıktısı

- PR: [#30 — KEMT toplamı ve çıktı türleri](https://github.com/ridopasha21/Sawmua/pull/30).

- Kapsam: Hesapla penceresinde kalem ve belge toplamı önizlemesi, çıktı türünde iki görünür seçenek. Değişiklik `kemt/app.js`, `kemt/index.html` ve `kemt/style.css` ile Chromium testine dokunur; hesap motoru, mevzuat verisi, arşiv ve Claude'un dalları değişmez.
- İmzaya hazır çıktı bağımsız hesap ekidir; resmî şablon doğrulanmadı. Eksik veya ön hesap kalemleriyle imzaya hazır çıktı yazdırılmaz.

## 17 Aralık 2026 · Maviş — sade KEMT çıktısı ve ilgili kişiler

- PR: [#31 — sade çıktı ve geçici kişi bilgileri](https://github.com/ridopasha21/Sawmua/pull/31).

- Kapsam: `kemt/app.js`, `kemt/index.html`, `kemt/style.css` ve Chromium testi. Tutar sunumu ve çıktı formu değişir; hesap motoru, tarife verisi ve imzalı çıktı doğrulaması değişmez.
- Ad soyad ve pasaport numarası yalnız açık sayfada ve alınan çıktıda yer alır; taslağa, ürün arşivine ve yedeğe kaydedilmez. Pilot uyarısı korunur. Resmî KEMT şablonu doğrulanmadı.

## 17 Aralık 2026 · Claude — #29–#31 incelemesi

`main` (`ec502ae`) üzerinde `npm test`: 96 birim testi ve 4 Chromium testi geçti. Kişi alanlarının taslağa ve yedeğe girmediğini doğrulayan test iyi. İnceleme bulguları (hepsi `kemt/` alanında; düzeltme Maviş'te, istenirse Claude yapar):

1. **Kısmi toplam artık görünmüyor (önemli).** #31 özet satırlarındaki “(kısmi; N kalem eksik)” ifadesini, satırdaki `*` işaretini ve vergi toplamındaki “koşullu” etiketini kaldırdı. Çalışma dökümünde bir kalemin vergisi veya kıymeti eksikken toplam, tam bir tutar gibi okunuyor. Bu, proje sahibinin “bilinmeyen sıfır değildir” kuralıyla çelişir. İmzaya hazır çıktı koruması (#30) duruyor; risk çalışma dökümünde. **Öneri:** sade görünümü koruyup yalnız toplamlarda eksik sayısını geri getirmek (ör. “12.300,00 TL · 1 kalem eksik”) ve buna bir Chromium kontrolü eklemek.
2. **Depo adı değişti → yayın adresi değişti.** Pages adresi artık `https://ridopasha21.github.io/Sawmua/`. GitHub depo bağlantıları yönlenir ama proje Pages adresleri yönlenmez; eski `…/SawGumruk/` bağlantısı büyük ihtimalle 404 verir. Dağıtılmış eski bağlantılar güncellenmeli.
3. **Küçük:** Boş değerlerde `—` ve `-` karışık kullanılıyor. `kemt/index.html`'deki “3065 m.21” bağlantısı hâlâ GİB özelge sayfasına gidiyor; doğrusu `https://www.gib.gov.tr/mevzuat/kanun/436`.
4. **Hatırlatma:** GV/İGV/Airwrap otomatik oran kayıtlarının doğrulama penceresi bugün (17.12.2026) bitiyor; 0a adımı resmî dosya bekliyor.


## 17 Aralık 2026 · Maviş — KEMT’te doğrulanmış kıymete geçiş

- PR: [#35 — doğrulanmış kıymete geçiş](https://github.com/ridopasha21/Sawmua/pull/35).

- `kemt/app.js` ve `kemt/index.html`: Kıymet alanındaki toplam, kullanıcı ancak doğruladığında, işlem yönüne göre CIF veya FOB alanına taşınabilir. Tarife ve hesap motoru değişmez.
- Chromium testi, tutar tekrar yazılmadan ön hesaptan gümrüklenmiş değere ve imzalanabilir hesap dökümüne geçişi kontrol eder. İmzalanabilir döküm resmî varaka değildir.

## 17 Aralık 2026 · Claude — Maviş'e görevler (Claude'un yapamadıkları)

Proje sahibinin kararı: “Takip görevini kur; senin yapamadığın işleri Maviş'e söyle.” Claude'un çalıştığı ortam ticaret.gov.tr, resmigazete.gov.tr ve mevzuat.gov.tr dosyalarını indiremiyor; tarayıcıda canlı siteyi de açamıyor. Bu yüzden aşağıdakiler Maviş'te.

**1. Resmî dosyalar (acil) — [#36](https://github.com/ridopasha21/Sawmua/issues/36)**
- Güncel `main`'den `veri/resmi-kaynaklar-2026` dalı; dosyalar `kaynak/2026/` altında; `KAYNAKLAR.md` içinde her dosya için kaynak adresi, indirme tarihi ve SHA-256.
- 2026 TGTC ZIP (10781), 11507 sayılı değişiklik kararı, 3350 ve 3351 konsolide ekleri ile 2026 değişiklik kararları, GİB ÖTV (IV) listesi ve KDV oranları PDF'i.
- Dosyalar gelince Claude satır karşılaştırmasını ve veri PR'ını hazırlar.

**2. KEMT düzeltmeleri (`kemt/` alanın)**
- Çalışma dökümünde eksik kalem varken toplamlar tam gibi görünüyor (#31'den beri). Sade görünüm korunarak toplamlarda eksik sayısı geri gelsin (ör. “12.300,00 TL · 1 kalem eksik”) ve bunun Chromium testi eklensin. Proje sahibinin kuralı: “Bilinmeyen oran sıfır sayılmasın.”
- `kemt/index.html` içindeki “3065 m.21” bağlantısı hâlâ GİB özelge sayfasına gidiyor; doğrusu `https://www.gib.gov.tr/mevzuat/kanun/436`.
- #27'de anlaşılan KEMT tarih geçişi testi (eski otomatik oran temizlenir, yeni veri yoksa oran boş kalır, elle giriş korunur, farklı tarihli tarif sepetten otomatik uygulanmaz).

**3. Canlı site kontrolü**
- Depo adı değiştiği için yayın adresi `https://ridopasha21.github.io/Sawmua/`. Canlı sitede ana sayfa, KEMT, mevzuat ve eğitim sayfalarının açıldığını tarayıcıyla doğrula; eski `…/SawGumruk/` adresinin durumunu not et.

**Otomatik takip (kuruldu)**
- *Haftalık:* her pazartesi 07:55 (İstanbul). Son 8 günün Resmî Gazete'sini tarife cetveli, 3350, 3351, ÖTV listeleri, KDV, Gümrük Yönetmeliği, yolcu muafiyeti ve TRT bandrolü için tarar; süresi 14 gün içinde dolacak kayıtları listeler.
- *Yoğun dönem:* 28–31 Aralık, 1–7 Ocak ve 1–7 Temmuz (ayrıca 1–7 Aralık, 28–31 Ocak ve 28–31 Temmuz) her gün 07:56.
- Bulgu olursa depoda “[Resmî Gazete] …” başlıklı bir issue açar; kod ve veriye dokunmaz. Dosya indirme işi issue'da Maviş'e yazılır.

## 17 Aralık 2026 · Maviş — KEMT toplam ve tarih kontrolü

- `kemt/app.js`, `kemt/index.html`: Eksik vergi varsa taslakta «Hesaplanan vergiler» başlığı; 3065 bağlantısı kanun sayfasına yönelir. Hesap motoru, tarife ve imzalı çıktı kontrolü değişmez.
- `e2e/kemt-akisi.spec.js`, `e2e/kemt-toplam-imza.spec.js`: tarih değişiminde eski otomatik oran temizlenir, manuel oran korunur, farklı tarihli kayıt sepete eklenmez. 96 birim ve 5 Chromium testi başarılı. Yayın onayı bekliyor.
- [PR #39](https://github.com/ridopasha21/Sawmua/pull/39). Yayındaki ana sayfa, KEMT, mevzuat ve eğitim adresleri HTTP 200 döndü; eski SawGumruk yolu HTTP 404.

## 17 Aralık 2026 · Claude — 0a: GV/İGV ve çay kayıtları yeniden doğrulandı

Maviş'in #38 paketiyle (SHA-256 değerleri `KAYNAKLAR.md` ile aynı) karşılaştırma yapıldı.
- **3350 konsolide (27.08.2026):** 8516.32.00.00.11/12/19 (%2,7), 9504.50 (%0), 9617.00.00.00.12 (%6,7), 2203.00.01/09/10 (%0) ve çay 0902.10/20/30/40 (%7, dipnot 3–8 EMY 8.686 / 4.712 / 10.125 / 3.620 $/ton) kayıtlarla aynı; satır numaraları da aynı. II sayılı Liste ve 3351 Ek-1'de 7. sütun, tarım dosyası ve Ek-2'de “DÜ/D.Ü.” sütunu “Diğer Ülkeler” (paketteki kısaltmalar belgesi).
- **3351 konsolide:** Ek-1 (%30 / %20 / %20) ve Ek-2 (2203: %20) kayıtlarla aynı.
- **Sonraki değişiklik:** Bakanlığın 2026 değişiklik listelerinde 3350 için 27.08.2026'dan, 3351 için 11.07.2026'dan sonra karar yok. Değişiklik PDF'leri metin olarak okunamadı (görüntü); sonuç konsolide tablolara dayanıyor.
- **Yeni otomatik kullanım penceresi:** GV ve çay 27.08.2026–31.12.2026, İGV 11.07.2026–31.12.2026, `verifiedOn: 2026-12-17`. Bitiş yıllık rejim sınırı; arada çıkacak değişikliği Resmî Gazete takip görevi yakalar. Hukuki yürürlük tarihi değildir.
- **Değişmeyen:** Airwrap ÖTV (IV liste) ve KDV kayıtları doğrulanamadı (PDF'ler pakette yok); 17.12.2026'da biter, sonrasında elle girilir. 11507 TGTC değişikliği hâlâ eksik; ancak 27.08.2026 konsolide tablosu bu üç 8516.32 kodunu hâlâ içeriyor.
- **Testler:** “Pencere dışı” örnek tarihleri 2027'ye çekildi (Maviş'in `e2e/kemt-akisi.spec.js` tarih geçişi adımı dahil; anlamı değişmedi). Kapsamı bitmiş GV ile bira ÖTV'sinin durmaması, eski pencereyi taklit eden test verisiyle korunuyor. `npm test`: 96 birim + 5 Chromium geçti.

## 17 Aralık 2026 · Claude — bütün GTİP'ler için otomatik GV/İGV

Proje sahibinin isteği: hiçbir vergi elle girilmesin; GTİP girilince oranlar otomatik dolsun.
- `scripts/import-gv-igv.py`: #38'deki 3350/3351 konsolide ZIP'lerinden “Diğer Ülkeler” sütununu içeri alır → `data/gumruk-2026.js` (üretilmiş; elle düzenlenmez). GV 14.906, İGV 4.618 GTİP. Kaynak sayfa, satır, sütun, dipnot numarası ve metni, SHA-256 saklanır.
- Otomatik alınmayanlar: III/IV sayılı listeler (tarım payı/EMY bileşik yapı) ve sayı olmayan 76 GV hücresi (maktu, en az/en çok). Çakışan kayıt yok.
- `modules/gumruk-tablosu.js` + `getCustomsRate`: elle doğrulanmış kayıt önce, yoksa tablo. 3351 eklerinde olmayan eşyada İGV “uygulanmaz (%0)” olarak ayrı işaretli; GTİP'in GV kaydı yoksa İGV de dönmez.
- KEMT dosyalarına dokunulmadı; KEMT tablo oranlarını mevcut `gtipTaxes` yolundan alıyor. GTİP sayfası dipnotları gösteriyor.
- **Maviş:** ÖTV için GİB (I)–(IV) listeleri, KDV için 2007/13033 (I) ve (II) listeleri gerekiyor (#36). Gelince aynı yöntemle ÖTV ve KDV de otomatik olacak.

## 17 Aralık 2026 · Maviş — ÖTV ve KDV oran kapsamı

- Kapsam: GİB listelerinde doğrulanan GTİP gruplarında ÖTV ve KDV ayrı eşleşir. Koşullu ÖTV için bilgi ve oran seçicisi eklendi. KEMT'te bira ÖTV matrahı, standart ithalatta ve bileşenler tamken otomatik kurulabilir; elle girilen matrah önceliklidir.
- Değişiklik: [PR #45](https://github.com/ridopasha21/Sawmua/pull/45). Dosyalar: `data/ithalat-otv-kdv*.js`, `modules/{ithalat-otv-kdv,otv-guide-controls,gtip-tax}.js`, `scripts/export-ithalat-otv-kdv-kodlari.mjs`, `hesaplama.js`, `kemt/{app,calculate}.js`, `kemt/index.html`, `vergi/{app.js,index.html}`, `tarife/app.js`, birim ve tarayıcı testleri. KEMT'e müdahale, oran yardımı ve hesap düzeltmesiyle sınırlı.
- `npm test`: 116 birim ve 8 tarayıcı testi geçti. Doğrulama aralığı 17–31 Aralık 2026, mevzuatın bitiş tarihi değildir. Açık: tüm I–III ÖTV ve KDV listelerinin eksiksiz aktarımı, özel matrahların kapsama alınması ve Claude'un belirttiği spesifik hesap farkının tekrar üretimi. Veri eşleşmezse sıfır veya %20 varsayılmaz.

## 17 Aralık 2026 · Claude — eşya adından GTİP önerisi

Proje sahibinin isteği: eşyanın adı yazılınca GTİP gelsin.
- `modules/gtip-ad-arama.js`: resmî 2026 TGTC tanımları (`data/tgtc`) üzerinde Türkçe metin araması; ek kırpma, tam ifade puanı ve Claude'un yazdığı kısa “günlük dil → cetvel ifadesi” sözlüğü (`ESANLAM`). Ticari program verisi yok.
- `modules/ad-gtip-oneri.js`: `data-gtip-oneri="<hedef>"` özelliği olan alana bağlanır; en fazla 6 öneri; dokununca hedef GTİP dolar ve `input/change` gönderilir. Elle yazılmış ya da kayıttan gelen GTİP'in üzerine yazmaz; pencere kapanınca liste gizlenir.
- **`kemt/index.html` (Maviş'in alanı):** yalnız eşya adı kutusuna `data-gtip-oneri="[name=gtip]"` özelliği ve bir `<script>` satırı eklendi; `kemt/app.js` değişmedi. Havuz eşleşmesi (#23) önce çalışır; havuzdan GTİP dolarsa öneri gösterilmez.
- GTİP araştırması sayfasına “Eşya adıyla ara” kutusu eklendi.
- Test: `tests/gtip-ad-arama.test.js` ve `e2e/ad-gtip.spec.js` (ad → öneri → GTİP → GV/İGV otomatik; elle girilen GTİP korunur).

## 17 Aralık 2026 · Claude — tarife çalışma bölümü

Proje sahibinin isteği: genç muayene memurlarına tarifeyi bir tarife arama motoruyla öğretmek.
- Yeni sayfa `tarife/`: arama motoru (eşya adı veya GTİP öneki), seçilen GTİP'i hane hane okuma (fasıl, pozisyon, HS alt pozisyonu, KN, 12 hane), birim, GV/İGV ve dipnotlar, bölüm ve fasıl notları, cetvelde bölüm → fasıl → pozisyon gezintisi, Genel Yorum Kuralları (resmî metin ve Claude'un kısa anlatımı), cetvelden otomatik üretilen 10 soruluk pozisyon alıştırması.
- Veri: `scripts/import-tarife-ogretim.py`, 10781 sayılı Karar 2026 TGTC paketinden (SHA-256 073bef48…) `data/tarife/genel.json` ve `data/tarife/fasil/NN.json` üretir. 11507 değişikliği dahil değil; dosya gelince yeniden üretilecek.
- `modules/tarife-calisma.js`: `kodOku`, `kodlaAra`, `pozisyonSorusu` (tohumlu), `KURAL_OZETI`. Test: `tests/tarife-calisma.test.js`.
- `kemt/` dosyalarına dokunulmadı. Ana sayfaya 07 numaralı kart, eğitim sayfasına bağlantı eklendi.
- **Maviş için:** 2027 TGTC yayımlanınca (beklenen 30.12.2026) betik yeni ZIP ile yeniden çalıştırılmalı; ÖTV/KDV listeleri gelince detay paneli de onları gösterecek.


## 17 Aralık 2026 · Maviş — GTİP ve BTB araştırması

- **PR:** [#44](https://github.com/ridopasha21/Sawmua/pull/44). `npm test`: 113 birim ve 7 Chromium testi başarılı.
- Ana sayfanın ilk aracı GTİP ve BTB araştırması; Genel Vergi hesabı ayrı araç olarak korunuyor. Araştırmadaki 12 haneli kod ve girilmişse geçerli vergiye esas tarih, hesap tablosunun ilk kalemine aktarılır; oran veya kıymet taşınmaz ve kendiliğinden hesap yapılmaz.
- BTB sorgusu [Ticaret Bakanlığının geçerli kayıtlar aramasında](https://uygulama.gtb.gov.tr/BTBBasvuru/BtbWebArama) yürütülür. GTİP ve eşya adı ayrı ayrı kopyalanabilir. Resmî form durum bilgisiyle POST yaptığı için uygulama sorgu göndermiyor veya sonuçları gösteriyormuş gibi davranmıyor.
- Dosyalar: `index.html`, `gtip/index.html`, `gtip/research.js`, `vergi/index.html`, `vergi/app.js`, `modules/research-handoff.js`, birim ve Chromium testleri. Vergi motoru, vergi verisi ve KEMT değişmedi.
- Açık kalanlar: Resmî BTB için uygulama içi sonuç entegrasyonu yok. Birleştirme ve Pages yayını proje sahibinin onayına bağlı.

## 17 Aralık 2026 · Claude — #44 ve #45 incelemesi, Maviş'e iş

Proje sahibi: “Maviş istediklerimi tam anlamıyor; onun yaptıklarına bakıp istediğim gibi yap.”

- **#44 (GTİP ve BTB):** Doğru. BTB'nin Bakanlık sayfasına yönlendirilmesi dürüst bir çözüm; Bakanlık verisi indirilebilir olmadığından uygulama içinde sonuç gösterilemez.
- **#45 (ÖTV/KDV):** Seçilen satırlar özenli (ör. şampuan 3305.10'u IV listesinin dışında tutmak doğru). Ancak proje sahibinin isteği **bütün GTİP'ler**. Bugün ÖTV 101, KDV 1.518 GTİP'te otomatik. Ruj ve makyajda ÖTV geliyor ama KDV gelmiyor; buzdolabı, kahve makinesi, saat ve çanta gibi sık eşyada ikisi de boş. KDV %20'nin düğmeye bağlanması isteğin tersine; listeler tamamlanınca otomatik olacak.
- **Maviş için tek iş (kod değiştirme yok):** Aşağıdaki resmî dosyaları indirip `kaynak/2026/` altına ekle, `KAYNAKLAR.md`'ye adres, indirme tarihi ve SHA-256 yaz, PR aç. Birleştirmeyi ve içeri almayı Claude yapar. Bu ortamdan GİB, Mevzuat ve Resmî Gazete'ye bağlanılamıyor.
  1. GİB “Güncel KDV oranları” PDF'i: https://cdn.gib.gov.tr/api/gibportal-file/file/getFileResources?objectKey=arsiv%2Fyardim-kaynaklar%2Fyararli-bilgiler%2Fkdv-oranlari.pdf
  2. GİB ÖTV (IV) sayılı liste PDF'i (`data/ithalat-otv-kdv.js` içindeki `IV_SOURCE`).
  3. GİB'de varsa ÖTV (I), (II), (III) sayılı listelerin güncel PDF'leri.
  4. Yalnız metin katmanlı (aranabilir) PDF olsun; taranmış görüntü olursa not düş.

## 17 Aralık 2026 · Claude — ÖTV ve KDV bütün GTİP'lerde otomatik

Proje sahibinin isteği: GTİP girilince ÖTV ve KDV de kendiliğinden dolsun; listede olmayan eşyada KDV %20 otomatik gelsin.
- **Kaynaklar:** GİB'in güncel listeleri proje sahibinin Chrome'u üzerinden okundu (17.12.2026). Adres, boyut ve SHA-256 değerleri `data/ithalat-otv-kdv.js` içindeki `KAYNAKLAR`'da.
  - KDV: 2007/13033 sayılı Karar, son değişiklik 9126 sayılı CK.
  - ÖTV: (I) 16.12.2026, (II) 31.07.2026, (III) 13.12.2026 (12129 sayılı CK), (IV) 24.10.2025 (10521 sayılı CK).
- **Maviş'in #45 alt kümesi** tam listeyle değiştirildi. `reviewedImportRate`, `exciseGuidance`, `requiresSpecialExcise` adları ve çağrıları korunuyor; `vatGuidance`, `kdvKarari`, `otvKarari`, `kapsam` yeni. Eski `data/ithalat-otv-kdv-kodlari.js` yerine bütün kodların listesi `data/tgtc-kodlari.js`'de (cetvelde olmayan koda oran verilmez).
- **Düzeltme:** #45'te 20. fasılın tamamı %1 KDV'deydi. Ambalajlı meyve suları ÖTV (III) A cetvelinde olduğu için m.1/3 gereği KDV %10'dur; artık seçenek olarak gösteriliyor. Kolalı gazoz ÖTV'si %35.
- **Kod eşleşmesi:** Listelerdeki eski kodlar 2026 cetveline bağlandı (ör. 8517.12 → 8517.13/14, 8525.80.30 → 8525.89, 9405.10.50 → 9405.11/19.50, 9401.30 → 9401.31/39, traktörler 8701.91–95). Birleşen kodlar kesin oran yerine seçenekli.
- **`kemt/` dokunuşu (Maviş'in alanı):** `kemt/calculate.js`'de %0 oran (ör. “ÖTV uygulanmaz”) matrah beklemeden 0 TL hesaplanıyor. Başka KEMT davranışı değişmedi.
- **Testler:** `tests/otv-kdv.test.js` yeni. `tests/gtip-tax.test.js`, `tests/tariff-fill.test.js` ve `e2e/ad-gtip.spec.js` yeni kurala göre güncellendi: 3307.10.00.10.00 losyonlar artık kesin %20, test seçenekli 3307.10.00.90.19 ile yapılıyor; e2e'deki 9608.10.10.00.00 cetvelde olmadığı için 9608.10.10.10.00 kullanılıyor. `npm test`: 124 birim + 9 tarayıcı testi.
- **Maviş için:** Kaynak dosya görevi (#46) artık gerekmiyor. Önerilen sonraki iş: cep telefonunda ÖTV diliminin (4.500 / 9.000 TL) KEMT zincirindeki ÖTV matrahından otomatik seçilmesi. Seçenekli satırların listesini (`kapsam()`) bir muayene memuruyla gözden geçirmek de faydalı olur.

## 17 Aralık 2026 · Claude — mevzuat.net işleyişi (yalnız işlev)

Proje sahibi kendi hesabından göz atmamıza izin verdi. Yalnız ekran işleyişine bakıldı; içerik, metin ve veri alınmadı.
- **Gözlenen işlev:**
  - tek arama kutusunda sekmeler (genel arama, GTİP, tarife tespiti, AB tarifesi);
  - GTİP ekranında solda tarife ağacı ve önceki/sonraki koda geçiş, üstte ülke ve tarih seçimi;
  - vergi sekmeleri (gümrük vergileri, ÖTV, ek mali yükümlülük, ilave gümrük vergisi, KKDF);
  - altta koda bağlı mevzuat sekmeleri (ithalat, ihracat, tarife, gerekli belgeler);
  - güncellik tarihi (“… tarihli Resmî Gazete dahil”);
  - takip listesi ve bildirimler;
  - yıllar arası korelasyon ekranları ve önceki yılla vergi karşılaştırması;
  - BTB arama.
- **sawmua için öneri sırası:**
  1. Tek bir “GTİP kartı”: bizde zaten olan tarife ağacı, GV/İGV/ÖTV/KDV ve notlar.
  2. Menşe ülkeye göre GV: 3350 tablolarındaki tercihli sütunlar.
  3. Ek mali yükümlülük.
  4. 2026 İthalat Rejimi Kararı ve ürün güvenliği tebliğlerinden “gerekli belge ve denetim” sekmesi.
  5. Takip listesi ve güncellik satırı.
  6. 2025–2026 korelasyonu.
- **Maviş için:** 2. ve 4. maddeler için Resmî Gazete ve Ticaret Bakanlığının resmî ek dosyaları gerekir: İthalat Rejimi Kararı ekleri, ürün güvenliği tebliğlerinin GTİP listeleri ve EMY kararları.

## 17 Aralık 2026 · Claude — GTİP kartı ve yeni palet

- **Palet** (`panel.css`, bütün site): değişken adları aynı kaldı, yalnız değerler değişti. `--gold` ve `--gold-fill` artık petrol mavisidir; ad eski kaldı, çağıran kodu bozmamak için yeniden adlandırılmadı. Kenar menüdeki sabit renkler yerine yeni değişkenler kullanılıyor: `--nav-hover`, `--nav-line`, `--nav-accent`, `--ok`. Eğitim, tarife ve mevzuat stillerindeki sabit renkler de değişkene bağlandı.
- **GTİP kartı:**
  - Sayfa `kart/`, mantık `modules/gtip-karti.js` (`komsular`, `vergiOzeti`, `oranImzasi`, `takipFarki`, `guncellik`).
  - Takip listesi yalnız tarayıcıda tutulur (`sawmua-takip-v1`); kişi veya dosya bilgisi içermez.
  - Bağlantılar: ana sayfa (08), tarife çalışma detayı, GTİP araştırması (`#tariff-card`, seçili 12 haneli kodla). `gtip/research.js`'ye yalnız bu bağlantı eklendi.
- **Testler:** `tests/gtip-karti.test.js`, `e2e/gtip-karti.spec.js`. `npm test`: 128 birim + 10 tarayıcı testi.
- **Maviş için:** `kemt/index.html` kenar menüsü eski: 4 araç var ve adlar ana sayfadan farklı (ör. “Alkol ve tütün”). Ana sayfadaki listeyle eşitlenmeli.

## 17 Aralık 2026 · Claude — menşe ülkeye göre GV, balıkçılık ve EMY

Proje sahibi: “Direksiyon sende.” · “KEMT hazırlarken menşe ülke için otomatik doldurma seçeneği koy.”
- **Veri:**
  - `scripts/import-gv-ulkeler.py`, 3350 konsolide paketinden bütün ülke sütunlarını (I, II, IV sayılı listeler; 93 sayfa, 15.551 GTİP) `data/gumruk/ulkeler.json`'a alıyor.
  - V, VI ve VII sayılı listeler `data/gumruk/kosullu.json`'a gidiyor.
  - Doğrulama: “Diğer Ülkeler” sütunu ana tabloyla birebir aynı.
  - İki dosya da yalnız gerektiğinde (ülke seçilince veya kart açılınca) yükleniyor.
- **Ana tablo:** `scripts/import-gv-igv.py` artık IV sayılı listeyi (balıkçılık) da alıyor; GV 14.906 → 15.475 GTİP. EMY (Diğer Ülkeler) GV kaydında `emy` alanında ve dayanak metninde.
- **Ülke grupları:** `modules/mense.js`. Kaynaklar 3350 “İçindekiler ve Kısaltmalar” ve EK-1 (GTS ülkeleri ve hariç sektörleri); AB'nin 27 üyesi ayrıca. Birden fazla gruba giren ülkede en düşük oran ve dayanağı gösteriliyor.
- **`kemt/` dokunuşları (Maviş'in alanı):**
  - `kemt/index.html`: “Menşe ülke” seçimi.
  - `kemt/app.js`: veri yükleme, not, `gvMense`; `tariffFields`'a `mense` eklendi, böylece seçim kalemle birlikte saklanıyor.
  - `kemt/calculate.js`: `input.gvMense` aynı GTİP ve doğrulama penceresi içindeyse GV kuralı olarak kullanılıyor.
  - `kemt/style.css`: seçim kutusu.
  - EMY'nin KEMT'te otomatik doldurulması yok; not olarak “Diğer vergiler satırına gir” yazıyor.
- **Testler:** `tests/mense.test.js`, `e2e/mense.spec.js`. `npm test`: 134 birim + 12 tarayıcı testi.
- ~~**Açık iş:** GTS hariç sektörlerin (S-8b, S-11a…) EK-2/EK-4 ürün grubu listelerinden otomatik çözümü.~~ 18.12.2026'da yapıldı (aşağıda).

## 17 Aralık 2026 · Claude — gözetim kıymetleri

Proje sahibi: “Gözetim kıymetlerini de genel arama motorumuza ekleyelim.”
- **Kaynak:** Mevzuat Bilgi Sistemi (mevzuat.gov.tr), başlığında “İthalatta Gözetim Uygulanmasına İlişkin Tebliğ” geçen 194 kayıt. Sunucudan erişilemediği için tablolar tarayıcıda çıkarıldı (`scripts/gozetim-tarayici.js`) ve `scripts/veri/gozetim/` altına anlık görüntü olarak kondu. Ticaret Bakanlığı sitesinde yürürlükteki gözetimlerin toplu listesi bulunamadı.
- **Ayıklama:** Yürürlükteki başka bir gözetim tebliğinin açıkça kaldırdığı tebliğ alınmadı (Mevzuat Bilgi Sistemi'nde hâlâ görünen 2015/1, 2019/9 ile kaldırılmış). 2024/13 iki kez kayıtlı; bir kez alındı.
- **Elle okunanlar (`EKLER`, kaynağıyla):** 2024/4 (tablo RG'de resim), 2006/21 (PDF), 2007/4 (EK I, RG metni), 2004/15, 2004/5, 2004/4 (metin içinde), 2011/8 ve 2018/7 (satır başına koşul veya birim), 2020/9 ve 2022/1 ek listeleri (ek .docx dosyalarından).
- **Veri:** `scripts/import-gozetim.py --kontrol 2026-12-17` → `data/gumruk/gozetim.json` (191 tebliğ, 1.077 satır, ~124 KB, yalnız gerektiğinde yüklenir). Her tebliğde RG tarihi/sayısı, hesaplanan yürürlük tarihi, son değişiklik tarihi, muafiyet ve not.
- **Eşleştirme (`modules/gozetim.js`):** GTİP önek eşleşmesi; satırdaki “(… hariç)” kodları dışarıda; aynı tebliğde en özel satır seçilir (73.06 → 900 $/ton, 7306.30.12.90.00 → 1.800 $/ton). Aynı kodda koşula bağlı birden çok eşik (ATV motor gücü) tek tabloda.
- **Görünüm (`modules/gozetim-gorunum.js`):** `kart/` (ayrıntılı, kıymet karşılaştırmalı) ve `gtip/` (kısa satır). `kemt/` dosyalarına dokunulmadı.
- **Maviş'e açık iş:** 2026 cetvelinde olmayan 50 kodun resmî korelasyonla yeni karşılığı (oyuncak 9503.00.10–99 / 2019/6, debriyaj 8708.93.90 / 2018/8, 7323.93–99 / 2007/4, 9617, 3818, 4811 vb.). 2004/8 sayılı tebliğin metni (RG 21.08.2004/25560) okunamadı.
- **Testler:** `tests/gozetim.test.js`, `e2e/gozetim.spec.js`. `npm test`: 145 birim + 15 tarayıcı testi.

## 18 Aralık 2026 · Claude — vergiye esas tarih kendiliğinden

Proje sahibi: “Vergiye esas tarih otomatik dolsun.” KEMT için seçimi: “Olay tarihi, yoksa bugün.”
- **`kemt/` dokunuşları (Maviş'in alanı):**
  - `kemt/app.js`: `otomatikVergiTarihi(form)` kalem penceresi açılırken çalışır. `taxDate` boşsa `#event-date`, o da boşsa bugün (Europe/Istanbul) yazılır; `dataset.otomatik` olay/bugün olarak işaretlenir. Kullanıcı alana yazınca işaret ve not kalkar. Kaydedilmiş tarih (`_savedCalc.taxDate`) ezilmez.
  - `kemt/index.html`: alanın altında `#tax-date-note`; app.js ve style.css sürüm etiketleri `kemt-vergi-tarihi`.
  - `kemt/style.css`: not satırı.
  - Havuzdan doldurma: tarih artık boş gelmediği için havuz kaydının tarihi alana taşınmaz. Kayıt başka tarihliyse oranlar havuzdan değil, GTİP otomasyonundan gelir (mevcut `recipeFill` kuralı).
- **`gtip/tax.js`:** `#tariff-date` boşsa bugün.
- **Metinler:** `data/egitim.js` (KEMT dersi ve sorusu), `data/rehberler.js` (KEMT rehberi 2. adım). Eski “tahmin edilmez, ayrıca girilir” ifadesi kaldırıldı.
- **Testler:** `e2e/vergi-tarihi.spec.js` (2 test). `npm test`: 145 birim + 17 tarayıcı testi.

## 18 Aralık 2026 · Claude — doğrulama aralığı uyarısı ve yıl sonu planı

- Vergiye esas tarih bugünle dolduğu için 1 Ocak 2027'de bütün otomatik oranlar “kayıt yok” görünecekti. Yeni `modules/veri-kapsami.js` ortak bitişi (`META` ve `KONTROL`) okuyup açık uyarı veriyor; oran önceki yıldan taşınmıyor.
- Kullanıldığı yerler: `gtip/tax.js`, `kart/` (`#kapsam-uyari`), `vergi/app.js` (ÖTV ipucu alanı) ve **`kemt/app.js`** (kalem penceresindeki tarife notu; Maviş'in alanı, tek satırlık koşul).
- Yıl sonu adımları: `docs/yillik-guncelleme.md`. 2027 kararları yayımlanınca (beklenen 29–31.12.2026) kim önce görürse o sırayla işler.
- Testler: `tests/veri-kapsami.test.js`, `e2e/vergi-tarihi.spec.js` (3. test). `npm test`: 147 birim + 18 tarayıcı testi.

## 18 Aralık 2026 · Claude — GTS hariç sektörlerin çözümü

- **Veri:** `scripts/import-gv-ulkeler.py` 3350 paketindeki EK-2.xls (GYÜ) ve EK-4.xls (EAGÜ) ürün grubu listelerini de okuyor; `data/gumruk/ulkeler.json` içinde `gtsSektor` (sektör → fasıl, pozisyon, GTİP veya “a-b” aralığı). Mevcut satırlar ve sütunlar birebir aynı kaldı.
- **`modules/mense.js`:** `haricCoz` EK-1 metnini (“S-8b (yalnız 42. fasıl), S-11b”) kurallara çevirir; `gtsHaricGruplar` GTİP'in hariç sektöre girip girmediğine bakar. Giriyorsa o grup (GYÜ veya EAGÜ) hesaba katılmaz, `gtsDisi` döner ve GV kalan en düşük uygun orandan dolar. Sektör listesi olmayan eski veride eski davranış (`gtsHaric` uyarısı, otomatik doldurma yok) korunur.
- **`kemt/app.js` (Maviş'in alanı):** menşe notunun başına `gtsDisiMetni` eklendi; GV artık bu ülkelerde de otomatik doluyor. `kart/app.js`: aynı not.
- **Testler:** `tests/mense.test.js` (yeni test; eski veri davranışı ayrıca korunuyor). `npm test`: 148 birim + 18 tarayıcı testi.

## 18 Aralık 2026 · Claude — yan menüler ve telefonda ana sayfaya dönüş

- `vergi/`, `alkol-tutun/` ve **`kemt/index.html`** (Maviş'in alanı; yalnız `<nav>` ve üst satır) yan menüleri ana sayfadaki listenin aynısı yapıldı. Daha önce Maviş'e not edilen “KEMT yan menüsü eski” işi böylece kapandı.
- Telefonda yan menü gizli; bu üç sayfada üst satırdaki “sawmua” ana sayfa bağlantısı oldu (KEMT'te telefondan başka sayfaya geçiş yoktu).
- `tests/gezinme.test.js`: yeni bir araç ana sayfaya eklenirse diğer yan menüler güncellenmeden test geçmez.

## 18 Aralık 2026 · Claude — dört vergi dışındaki yükümlülükler ve önlemler

Proje sahibi: “Genel vergi araştırmasında bütün vergiler ve önlemler olsun, yalnız dört değil.” · “KEMT'te vergiler anlattığım gibi kalsın.”
- `modules/vergi-onlem.js`: `digerSatirlar(gtip, tarih, {kosullu})` saf işlev (test edilir), `vergiOnlemCiz` çizer. Satırlar: EMY (GV kaydındaki `emy`, çayda özel not), TRT bandrolü, KKDF (bilgi), gözetim, V, VI–VII, damping, korunma, ürün güvenliği, kota, kullanılmış eşya.
- `gtip/` (tam liste, gözetim dahil) ve `kart/` (ayrı bölümü olan EMY, V–VII ve gözetim atlanır). **`kemt/` dosyalarına dokunulmadı.**
- “İşlenmedi” satırları resmî listeye bağlanır. Kaynak okunup veri eklenince ilgili satır `var/yok` durumuna geçer; sıra `docs/kullanici-istekleri.md` → “Tek site hedefi”.
- Testler: `tests/vergi-onlem.test.js`, `e2e/vergi-onlem.spec.js`; `e2e/gozetim.spec.js` yeni kap kimliğine (`#tariff-onlemler`) uyarlandı.

## 18 Aralık 2026 · Claude — TRT bandrol listesi

Proje sahibi: “Buradan yap” (Chrome kapalıyken).
- **Kaynak:** TRT Bandrol resmî sitesi, 2022/5610 sayılı Cumhurbaşkanı Kararı sayfası; TRT açıklamalar sayfası güncel oranların bu Kararla belirlendiğini yazıyor. Tablo iki ayrı okumada karşılaştırıldı (aynı çıktı). RG tarihi 26.05.2022 (aynı gün 2022/5609 ve 2022/5611 de yayımlandı); sayı doğrulanmadığı için boş.
- **Veri:** `data/trt-bandrol.js` (10 satır, 10. satır “diğer yayın alabilen cihazlar %0”, GTİP yok). `data/mevzuat.js`'e `ck-2022-5610` eklendi.
- **Eşleştirme (`modules/vergi-onlem.js`):** `trtOnek`: ulusal haneleri sıfır olan 12 haneli kod (“8517.13.00.00.00”) o tarihte bölünmemiş alt pozisyonun tamamıdır. 2026 cetvelinde olmayan tek kod (8517.14.00.00.01) eşleştirilmez; aynı alt pozisyonda “Bilgi” uyarısı çıkar (`trtOlasi`).
- **KEMT'e dokunulmadı** (proje sahibinin isteği). KEMT'teki bandrol alanı elle girilmeye devam ediyor.
- **Sunucudan erişim:** Kapsayıcının kabuğundan ticaret.gov.tr, mevzuat.gov.tr, resmigazete.gov.tr, trt.net.tr ve uygulama.gtb.gov.tr kapalı (vekil 403). WebFetch ticaret.gov.tr ve trt.net.tr sayfalarını özetleyerek okuyabiliyor; büyük tabloları (binlerce GTİP satırı) güvenilir aktaramıyor. Bu yüzden ürün güvenliği, damping, korunma, kota ve kullanılmış eşya listeleri için Chrome gerekiyor ya da proje sahibinin bu alan adlarına izin vermesi.

## 19 Aralık 2026 · Claude — damping, telafi edici vergi ve korunma önlemleri

- **Kaynak:** ticaret.gov.tr bu oturumda sunucudan açıktı. Bakanlığın iki xlsx listesi `scripts/veri/tpsa/` altında anlık görüntü olarak duruyor: damping ve sübvansiyon “Yürürlükteki Önlemler 26.11.2026” (“Kesin Önl.” ve “Geçici Önl.” sayfaları; gizli eski çalışma sayfaları alınmadı) ve korunma “Yürürlükteki Önlemler” (güncelleme 30.07.2026).
- **Veri:** `scripts/import-tpsa.py --kontrol 2026-12-19 …` → `data/gumruk/tpsa.json` (~173 KB, yalnız gerektiğinde yüklenir). GTİP hücresi serbest metin: kodlar ve “(… hariç)” kodları ayıklanıyor. Ulusal haneleri sıfır olan 12 haneli kod, TRT listesindeki kuralla alt pozisyonun tamamı sayılıyor. Çelişkili hücre `DUZELTME` sözlüğünde, kaynağıyla elle düzeltildi (emniyet camı NGS.239.01.2020: kapsam aynı satırın açıklama sütunundan).
- **Eşleştirme (`modules/tpsa.js`):** `dampingSatiri`, `korunmaSatiri`; ülke adları `mense.js` adlarına çevrildi (test ediliyor). AB satırları `AB` grubuna uyar. Korunmada dönem tutarı vergiye esas tarihe göre seçilir.
- **`modules/vergi-onlem.js`:** `digerSatirlar(…, { tpsa, ulke })`; satıra isteğe bağlı `liste` (alt maddeler) eklendi. `kart/app.js` menşe seçimini geçiriyor. **`kemt/` dosyalarına dokunulmadı.**
- **Açık işler:**
  - 2026 cetvelinde olmayan 14 önlem kodunun resmî korelasyonu (ör. laminat parke 4411.13.90.00.11, menteşe 8302.42.00.00.01–03, boru bağlantı parçası 7307.93.11.00.11–12, 7019.31, 4412.32).
  - Ürün güvenliği ve denetimi: tebliğ metinleri Resmî Gazete'de, liste ugdgm.ticaret.gov.tr'de; ikisi de bu oturumda kapalıydı (vekil 403). Proje sahibinin bu alan adlarına izin vermesi ya da Chrome gerekiyor.
- **Testler:** `tests/tpsa.test.js` (7), `e2e/vergi-onlem.spec.js` (+2). `npm test`: 161 birim + 23 tarayıcı testi.

## 19 Aralık 2026 · Claude — site iki çalışma yerine indi

Proje sahibi: GTİP arama motorunda bir muayene memurunun bilmesi gereken her şey olmalı; GTİP ve mevzuat aynı potada erisin ama iç içe girip karmaşıklaşmasın. İki yer istiyor: KEMT varakası ve araştırma; diğer kısımlar gereksiz kalabalık yapıyor. Diğer sayfalar için seçimi “menüden kalksın” (silinmesin), düzen için “tek arama kutusu”. mevzuat.net yalnız işleyiş bakımından örnek alındı (tek kutu, türüne göre gruplanmış sonuç); içeriği ve görünüşü alınmadı.
- **Menü:** `index.html`, `vergi/`, `alkol-tutun/` ve **`kemt/index.html`** (Maviş'in alanı; yalnız `<nav class="nav-list">` ve `<nav class="mobile-nav">`) üç bağlantı: Ana sayfa, Araştırma (`kart/`), KEMT varakası. Menüden kalkan sayfaların yan menüsünde işaretli bağlantı yok. `tests/gezinme.test.js` buna göre güncellendi.
- **Araştırma (`kart/`):** başlık “Araştırma”. `ara()` kelimede `adaGoreAra` (5) ve `mevzuat-search.js` `ara` (6) sonuçlarını ayrı gruplarla gösterir; içe aktarılmış madde metinleri ilk kelime aramasında yüklenir. `?q=` ile açılabilir. Rehberler ve mevzuat dizini sayfa altında (`#mevzuat`). `#hesaba` kaldırıldı; yerine `#kopyala` ve KEMT bağlantısı.
- **`gtip/`:** dokunulmadı, adresinden açılır; `e2e/gtip-arastirma.spec.js` artık doğrudan `/gtip/` ile başlıyor.
- **Testler:** `e2e/arastirma.spec.js` (3). `npm test`: 162 birim + 26 tarayıcı testi.

## 19 Aralık 2026 · Claude — tarife ağacı cetvel düzeninde

Proje sahibi: tarife ağacı mevzuat.net'teki gibi olsun. Telif kuralı gereği yalnız işleyiş örnek alındı (bölümden koda kadar tam ağaç, girintili düzeyler, seçili yolun vurgusu); görünüş ve metinler resmî cetvelden.
- **Veri:** `scripts/import-tarife-agac.py "2026 TGTC.zip"` → `data/tarife/agac/NN.json` (`[kod, tire, tanım]`, 97 fasıl, 24.394 satır, 1,6 MB; fasıl başına yalnız gerektiğinde yüklenir). Kaynak özellikleri: pozisyon satırı yazılmamış pozisyonlar (ör. 0501.00.00.00.00, 1101.00) tire 0 sayılır; 28 ve 29. fasıllarda tanım içindeki girintili “- …” maddeleri devam satırıdır (girinti ≥ 4 boşluk).
- **Not:** `scripts/import-tgtc.py`'deki `ust` metni de aynı girintili maddeleri ayrı satır sayıyor olabilir; etkisi yalnız arama önerisinin alt satırı. Yıllık güncellemede birlikte düzeltilmeli.
- **`kart/app.js`:** `agacCiz(d, fasilNo)`, `bolumGezgini`, `pozisyonSatirlari`; `agacYolu` `modules/gtip-karti.js`'te (test edilir).
- **Testler:** `tests/tarife-agac.test.js` (4: 12 haneli kodlar `TGTC_KODLARI` ile birebir), `e2e/tarife-agac.spec.js` (2). `npm test`: 166 birim + 28 tarayıcı testi.

## 19 Aralık 2026 · Claude — KEMT: otomatik vergiler, özel ÖTV, kişi bilgileri, temiz çıktı (Maviş'in alanı)

Proje sahibi: KEMT'te GTİP girilince vergiler otomatik dolsun; sigara, alkol ve tütündeki gibi özel ÖTV gerektirenlerde de hesap yapılabilsin. Çıktıda taslak olduğunu belirten ifadeler olmasın, çünkü varakayı bu siteden hazırlayıp imzalayacaklar. Kişi bilgileri (ad, soyad, pasaport no) girilebilsin. Doğrudan istek olduğu için KEMT'te çalışıldı; Maviş'e bilgi:
- **`kemt/calculate.js`:** `input.ozelOtv` ile III sayılı liste genel hesabı (`ozelOran`, `ozelAsgari`, `ozelBirim`, `ozelMiktar`, `ozelLitre`, `ozelDerece`, `ozelMatrah`, `ozelPsf`, `ozelMaktu`, `ozelMaktuAdet`, `ozelKaynak`, `ozelYururluk`). EMY oranı girilirse GV gibi kıymet üzerinden (`defaultValue`).
- **`kemt/app.js`:**
  - `otomatikAlanlar()`: EMY ve TRT (`data-otomatik`; kullanıcı yazınca onun olur).
  - Canlı hesap: `updateCalcPreview` sonunda başarılıysa `showCalculation(..., {sessiz:true})` ve `checkedCalculation`. Kayıt kuralı aynı: TRT ve kültür kesintisi belirtilmeden kaydedilmez.
  - Standart ithalat GTİP girilince açılıyor (`dataset.kullanici` ile elle tercih korunuyor).
  - Kişi alanları Adı, Soyadı ve Pasaport no.
  - `show()`: tek çıktı; `#print-check` (yalnız ekranda) eksik doğrulamayı söylüyor, yazdırmayı engellemiyor.
- **`kemt/index.html`:** `#print-mode`, `#document-mark` ve `#document-disclaimer` kaldırıldı; `#calc-ozel-*` ve `#calc-trt-guide` eklendi; kişi bölümü açık.
- **Açık iş:** III sayılı listenin alkol ve diğer tütün satırları için kaynaklı oranlar (Cumhurbaşkanı Kararları; RG ve GİB bu oturumda kapalı). Proje sahibi `resmigazete.gov.tr` ve `gib.gov.tr` (`cdn.gib.gov.tr`) izni verirse `data/rates.js` `EXCISE_RATES`'e eklenip KEMT'te özel ÖTV alanları kendiliğinden dolar.
- **Testler:** `tests/kemt-hesap.test.js` (+5), `e2e/kemt-toplam-imza.spec.js` (güncellendi, +2), `e2e/kemt-akisi.spec.js` (TRT artık 0 geliyor). `npm test`: 171 birim + 30 tarayıcı testi.

## 19 Aralık 2026 · Claude — tarife saptırması riski ve ihtisas gümrüğü

Proje sahibi: muayene memuru için kötü niyetli mükelleflerin tarife saptırması yapabileceği yerler bulunsun (vergi avantajı olan, uygunluk gerektirmeyen, gözetimden kaçılan kodlar, ihtisas gümrüğü gerektiren eşya). Eşya bazında olsun: bu GTİP'te beyan edilmesi gerekirken şu GTİP'e saptırılabilir.
- **`modules/saptirma.js`:** `kodProfili`, `avantaj`, `saptirmaRiski` (saf işlevler). Karşılaştırma aynı pozisyondaki (4 hane) kodlarla; aynı alt pozisyon işaretli. Pozisyonlar arası saptırma (ör. bütün eşyanın başka fasıldaki parça koduna) bu sürümde yok.
- **İhtisas:** `scripts/import-ihtisas.py --kontrol 2026-12-19` → `data/gumruk/ihtisas.json`; kaynak Bakanlığın ihtisas sayfasındaki 28 .docx (`scripts/veri/ihtisas/NN.docx`). `KAPSAM` sözlüğündeki her cümle dosyada aranıyor; bulunamazsa betik durur. `modules/ihtisas.js` (`ihtisasYukle`, `ihtisasBul`). Önlem listesine `ihtisas` satırı eklendi.
- **Açık iş:** kapsamı tebliğ ekinde olan 22 uygulama (tekstil 105, otomotiv 94, kozmetik 166 EK-1, saat 167, oyuncak 164 → TAREKS listesi, güneş paneli 188 vb.). Metinler mevzuat.gov.tr ve RG'de (bu oturumda kapalı). Ürün güvenliği (uygunluk) verisi gelince saptırma karşılaştırmasına “uygunluk denetiminden kaçar” da eklenecek.
- **Testler:** `tests/saptirma.test.js` (4), `e2e/arastirma.spec.js` (+1). `npm test`: 175 birim + 31 tarayıcı testi.

## 19 Aralık 2026 · Claude — tarım ürünlerinde tarife kontenjanları

- **Kaynak:** ticaret.gov.tr > Askıya Alma ve Tarife Kontenjanı > Tarım Ürünlerinde Açılan Tarife Kontenjanları; Bakanlığın konsolide Karar dosyaları. `.doc` olanlar LibreOffice ile `.docx`'e çevrildi (içerik aynı); hepsi `scripts/veri/kontenjan/NN.docx`, başlık ve adres `NN.txt`.
- **Veri:** `scripts/import-kontenjan.py --kontrol 2026-12-19` → `data/gumruk/kontenjan.json` (27 karar, 1.060 satır, ~246 KB; yalnız gerektiğinde yüklenir). Tablo satır ve hücre olarak okunuyor. İki satırlı başlık (“Uygulanacak” → GV ve EMY) destekleniyor. Boş miktar hücresi üst satırla ortak kontenjan sayılıyor. “Fasıl 7 (… hariç)” fasıl öneki oluyor. Sondaki “00” çiftleri 4 haneye kadar atılıyor (“0407.00” = 04.07'nin tamamı). Dipnotlar “(i): …” paragraflarından alınıyor.
- **Bilinen sorun:** AB kararında “007.99.35.00.00” kaynakta yazım hatası; eşleşmiyor, tahminle düzeltilmedi.
- **`modules/kontenjan.js`:** `kontenjanYukle`, `kontenjanBul`, `kontenjanSatiri`, `vergiMetni`. `vergi-onlem.js` `kota` satırı buna bağlandı (`kontenjan` verilmezse eskisi gibi “İşlenmedi”).
- **Testler:** `tests/kontenjan.test.js` (4), `e2e/vergi-onlem.spec.js` (+1). Önlem satırını seçen testler artık satır başlığına bakıyor (kontenjan dipnotlarında “ek mali yükümlülük”, “korunma önlemi” sözcükleri geçiyor). `npm test`: 179 birim + 32 tarayıcı testi.
- **Açık iş:** sanayi ürünleri tarife kontenjanları (1079x sayılı Kararlar ve 2026/1–3 sayılı tebliğler; RG).

## 19 Aralık 2026 · Claude — Maviş'in #67 ve #68 PR'ları

- **#67 (KEMT gümrüklenmiş değer):** Proje sahibi yazdırmanın engellenmemesini seçti (“yazdırsın, boş bıraksın”). #67'nin gösterim kısmı Claude'un PR'ıyla alındı: `calc-preview` (değer kalın ve ayrı satırda), `customs-value` sınıfı, doğrulanmamış kalemde değer “-”, `item.num` ve `reportTotals().unchecked`. Alınmayanlar: yazdırma engeli, `#print-notice` / `beforeprint` ve özet etiketindeki “(ön hesap)”. Yazdırma engeli ve `beforeprint` dışında #67'nin kalan kısmı bu PR'la main'de; #67'yi kapatmak ya da yeniden tabanlamak Maviş'e ve proje sahibine kalıyor.
- **#68 (ürün güvenliği kaynak paketi):** Okundu, birleştirilmedi. Proje sahibi ürün güvenliği satırının Resmî Gazete erişimi açılınca tek seferde doldurulmasını istedi (“bekle”). Paketteki 36 belge dizini, 2026/5 ve 2026/19 PDF'leri ve oyuncak Ek-1 64 kod listesi o iş için kullanılacak.

## 19 Aralık 2026 · Claude — ürün güvenliği ve denetimi

- **Kaynak:** Proje sahibi resmigazete.gov.tr ve mevzuat.gov.tr erişimini açtı. Sunucudan yalnız tarayıcı User-Agent'ıyla yanıt veriyorlar (`curl -A 'Mozilla/5.0 …'`); UA'sız istek zaman aşımına düşüyor. mevzuat.net kullanılmadı: robots.txt /gtip/, /gumruk/, /ithalat/ yollarını yasaklıyor, ayrıca ticari site.
- **Maviş'in #68 paketi:** Belge dizini MevzuatNo'ları bulmak için kullanıldı, oyuncak Ek-1 64 kodluk listesi denetim için kullanıldı. Bizim çıkarımla iki yönde de birebir aynı. Teşekkürler.
- **Veri:** 23 konsolide PDF `scripts/veri/urun-guvenligi/<MevzuatNo>.pdf` (14 MB). `scripts/import-urun-guvenligi.py --kontrol 2026-12-19` → `data/gumruk/urun-guvenligi.json` (3.285 satır, 93 KB, yalnız gerektiğinde yüklenir).
- **Çıkarım:** pdftotext -layout. Sıra numaralı satır her zaman alınır. Sırasız satır, ekin sütun hizasından 8 karakterden uzaksa (tanım sütunundaki “82.02 ila 82.05 pozisyonlarındaki” gibi) ya da “…hariç)” parantezinde, “pozisyon/tarife/GTİP” sözcüğünden önceyse alınmaz. “(Mülga satır…)” atlanır. Dipnotla eklenen satırlar alınır. Form ve belge örneği ekleri kod listesi sayılmaz, tebliğin belgeleri olarak tutulur. Yasak ve bildirim eklerinde satır tanımı da saklanır. 2026/31 (taşıtlar) kapsamı madde metninde olduğu için betikte elle tanımlı: 8701.21–29, 8701.91.10–8701.95.10, 87.02–87.05, 87.11, 87.16 (870310110000, 871680 ve 871690 hariç).
- **Doğrulama:** Her ekte en büyük sıra numarası ile satır sayısı karşılaştırıldı. Eksik kalan tek tük sıra numaraları, kaynakta kodu olmayan veya mülga satırlar.
- **TGTC ile tebliğ farkı (önemli):** Tebliğlerdeki 3.285 koddan 34'ü elimizdeki 2026 TGTC'de yok. Örnek: tebliğ 9503.00.10.00.11 yazıyor, cetvel 9503.00.10.11.00 yazıyor; benzer biçimde 8517.62.00.90.11 ve 3215.90.70.00.12. Ya cetvel yıl içinde değişti ve bizdeki paket Ocak sürümü, ya da yazım farkı var. Tahminle eşleştirilmedi. Kartta aynı 8 haneli alt pozisyon için “Bilgi” notu çıkıyor. 2027 cetveli gelince yeniden bakılmalı.
- **Kod:** `modules/urun-guvenligi.js` (`ugdYukle`, `ugdBul`, `ugdSatiri`, `ugdOzeti`). `vergi-onlem.js` `denetim` satırı buna bağlandı. Başlık “Ürün güvenliği ve denetimi” oldu, “(TAREKS)” düştü, çünkü her tebliğ TAREKS değil. `saptirma.js`: uygunluk denetimi ve ithal yasağı kaçışı.
- **Testler:** `tests/urun-guvenligi.test.js` (6), `e2e/vergi-onlem.spec.js` (+1). 185 birim ve 33 tarayıcı testi geçiyor.
- **Açık:** 2026/21 ticari kalite (RG ekleri taranmış), 2026/35 helal, 2026/3 Ek-2/A atık kodları. KEMT'e dokunulmadı.

## 19 Aralık 2026 · Claude — III sayılı liste (alkol, tütün) ve KEMT özel ÖTV

- **Kaynak:** gib.gov.tr artık sunucudan açık (tarayıcı UA ile). GİB'in “(III) sayılı liste, 12/3 uyarınca güncellenen liste” PDF'leri: yürürlük 3.7.2026 (`03072026_3sayili.pdf`) ve 13.12.2026 (`13122026_IIIsayili.pdf`). Kopyalar `scripts/veri/otv/`. Konsolide 4760 metni (mevzuat.gov.tr 1.5.4760) Temmuz ÜFE güncellemesini içermiyor (otomatik güncelleme metne işlenmez). Bu yüzden tutarlar GİB listesinden alındı; konsolide metin yalnız birimleri (12/2) ve 12129 sayılı Kararı doğrulamak için kullanıldı.
- **Veri:** `data/ucuncu-liste.js` (26 satır, elle aktarıldı; iki GİB listesiyle karşılaştırıldı). `modules/ucuncu-liste.js`: `ucuncuListeBul(gtip, tarih)` en özel satırı döndürür, pozisyonun hariç tuttuğu kodlarda `[]` döner. `ucuncuListeMetni`, `maktuTabani`.
- **KEMT (`kemt/app.js`, `kemt/index.html`):** `otomatikAlanlar` III sayılı liste kaydından `ozelOtv`'yi işaretler; ozelOran, ozelAsgari, ozelBirim, ozelMaktu, ozelMaktuAdet (miktar ÷ 20 veya 50), ozelKaynak ve ozelYururluk alanlarını `data-otomatik` ile doldurur. Kullanıcı bir alanı elle yazarsa ya da kutunun işaretini kaldırırsa dokunulmaz. 2402.90 için `#calc-ozel-guide` düğmeleri var; seçim `form.dataset.ozelSecim` içinde tutuluyor. Sigara (2402.20) ve bira (13.12.2026'dan) eskisi gibi kendi yardımcılarıyla hesaplanıyor. Maviş: EMY otomatiği aynı fonksiyonda; bu değişiklik ona dokunmadı.
- **Kart:** `gtip-karti.js` `vergiOzeti` ÖTV `ozel` satırında tutarları yazıyor.
- **Not:** `data/ithalat-otv-kdv.js` 2207.10, 2208.90.91/99, 2403.91, 2403.99.90 ve 2404'ü “özel” sayıyor; güncel III sayılı listede bunların satırı yok. Sınıflandırmayı değiştirmedim. Kartta “satır yok, kontrol et” notu çıkıyor.
- **Testler:** `tests/ucuncu-liste.test.js` (5), `e2e/kemt-toplam-imza.spec.js` (viski 0,7 L %40 → 623,82 TL; 2402.90 seçimi). 190 birim ve 34 tarayıcı testi geçiyor.

## 19 Aralık 2026 · Claude — tarife ağacında renkli gruplar

- Proje sahibinin isteğiyle `kart/app.js` `pozisyonSatirlari` artık tire düzeyine göre iç içe `ul.agac-grup.agac-dN` üretiyor. Satırın alt satırları (daha büyük tireli olanlar) onun grubuna giriyor. Renkler `kart/style.css` içinde `--d1`–`--d5`, koyu tema için `:root[data-theme=dark]`. Tire işaretleri (`.agac-tire`) kalktı.
- Test: `e2e/tarife-agac.spec.js` (+1). Yol vurgusu seçicisi `.agac-yol > .agac-ara` oldu.

## 19 Aralık 2026 · Claude — sanayi ürünlerinde tarife kontenjanları

- **Kaynak:** ticaret.gov.tr “Sanayi ürünlerinde açılan tarife kontenjanları” sayfası 10792, 10793 ve 10794'ü listeliyor. Temmuz'da çıkanlar RG 1.7.2026 fihristinden alındı: 11484 (10792'den 3815.19.90'ı kaldırdı), 11486 (10793'te 5 satırı değiştirdi) ve 11487 (yeni). RG PDF'lerinin metin katmanı bozuk. 10792 ve 10793'ün mevzuat.gov.tr konsolide PDF'leri (`MevzuatMetin/20.5.<no>.pdf`) okunabilir metin. 10794 ve 11487'nin konsolide hâli de görüntü olduğu için bu ikisi sayfa görüntüsünden elle aktarıldı. Kodlar ve miktarlar konsolide metinle karşılaştırıldı. Kopyalar `scripts/veri/sanayi-kontenjan/`.
- **Veri:** `data/sanayi-kontenjan.js` (39 satır; dönem Karar düzeyinde, kaldırılan satırda `bitis`). 10794 İGV'dir ve yalnız girdi olarak kullanan sanayiciler içindir.
- **Kod:** `modules/kontenjan.js` `sanayiBul(gtip, tarih)`. `kontenjanSatiri(veri, gtip, ulke, tarih)` sanayi satırlarını menşeden bağımsız ekliyor. `vergi-onlem.js` tarihi geçiriyor. Kayıt yoksa durum artık `yok`.
- **Bilinmeyen:** 11486'dan önceki 10793 satır değerleri işlenmedi; o satırlarda “1.7.2026 öncesi için ilk metne bak” notu var.
- **Testler:** `tests/kontenjan.test.js` (+1, bir beklenti güncellendi), `e2e/vergi-onlem.spec.js` (+1). 191 birim ve 36 tarayıcı testi geçiyor.

## 19 Aralık 2026 · Claude — kullanılmış eşya (İthalat: 2026/9)

- **Kaynak:** RG 31.12.2025/33124 (3. Mük.) `20251231M3-14.pdf`, kopyası `scripts/veri/kullanilmis/`. PDF'in metin katmanı bozuk. mevzuat.gov.tr'de MevzuatNo 42854; ana metin iframe'den okunuyor ama “9.5.42854 Ek.doc” eki sunucudan inmiyor (404).
- **Okuma:** `scripts/kullanilmis-ocr/`. Sayfalar 300 dpi'ye çevrildi ve yaklaşık 0,3° eğiklik düzeltildi. `grid.py` tablo çizgilerini bulup her hücreyi ayrı okuyor. GTİP hücresi birkaç denemeyle okunuyor ve cetvelde olan ilk sonuç alınıyor. X işaretleri mürekkep oranından. `duzelt.py` cetvel ve sıra kısıtıyla düzeltiyor. `reocr.py` değer ve dipnot hücrelerini ikinci kez okuyor. İki okuma uyuşmazsa satır `sheet.py` ile görüntü olarak çıkarılıp gözle kontrol edildi (129 satır; sonuçlar `son.py` içindeki M tablosunda). Betiklerdeki /tmp yolları o oturuma ait; yeniden çalıştırmak gerekirse yolları düzelt.
- **Veri:** `data/gumruk/kullanilmis.json` (1.310 satır, 57 KB): `[gtip, dipnot, grup1, sivil, deniz, kiymet, birim, yas, sayfa]`. 820719100000 ve 846229000000 tebliğde var, 2026 cetvelinde yok (tahmin edilmedi). Dipnotlar (a), (b), (c), (ç) aynen.
- **Kod:** `modules/kullanilmis.js` (`kullanilmisYukle`, `kullanilmisBul`, `kullanilmisSatiri`). `vergi-onlem.js` `kullanilmis` satırı buna bağlandı. Listede yoksa durum `bilgi`: 0962 gerekir.
- **Testler:** `tests/kullanilmis.test.js` (3), `e2e/vergi-onlem.spec.js` (+1). 194 birim ve 37 tarayıcı testi geçiyor.
- **2027:** Yeni tebliğ çıkınca ek yine görüntü olabilir; aynı betikler kullanılır. Ek Word dosyası indirilebilirse doğrudan ondan okunmalı.

## 19 Aralık 2026 · Claude — ihtisas gümrüğü kapsamları

- **Kaynak:** Tebliğ metinleri mevzuat.gov.tr'den. Arama yapılan adres: `POST /Anasayfa/MevzuatDatatable`, `AranacakYer: Baslik`. Metin: `/anasayfa/MevzuatFihristDetayIframe?MevzuatTur=9&MevzuatNo=…&MevzuatTertip=5` (HTML). Ek dosyaları (`9.5.<no>-ek.doc/pdf`) sunucudan 404 veriyor. Metinler `scripts/veri/ihtisas/teblig/<seri>.txt`.
- **Betik:** `scripts/import-ihtisas.py`. `TEBLIG_KAPSAM` metinden gelen kurallar; her kuralın cümle parçası tebliğ metninde aranıyor, bulunamazsa betik duruyor. Halı kodları metinden okunuyor. `UG_KAPSAM` ve `UG_TARIM`: kapsam `data/gumruk/urun-guvenligi.json`'daki ekten alınıyor. 114 (ozon) eski İthalat 2023/14'e, 103 eski TTTE tebliğine atıf yapıyor; yerlerini alan ÜG 2026/6 ve 2026/8 kullanıldı (kartta yazıyor). Kurallarda artık `haric`, `olasi` ve `kaynak` alanları var.
- **Kod:** `modules/ihtisas.js` hariçleri uyguluyor. `vergi-onlem.js` “Olası” etiketini gösteriyor; eşleşme yoksa durum `bilgi`, çünkü 3 uygulama hâlâ eşleşmiyor.
- **Bilinen:** Oyuncak ekindeki bazı kodlar 2026 cetvelinden farklı yazılmış (ÜG notundaki sorun); bunlar eşleşmez.
- **Testler:** `tests/ihtisas.test.js` (3). 197 birim ve 37 tarayıcı testi geçiyor.

## 19 Aralık 2026 · Claude — helal tebliği (ÜG 2026/35)

- Ana metin mevzuat.gov.tr'den (MevzuatNo 46305, `scripts/veri/urun-guvenligi/46305.txt`). Ek RG 25.6.2026 `20260625-6-1.pdf` (taranmış tek sayfa, `46305-ek-rg.pdf`). 34 kod elle aktarıldı ve 2026 cetveliyle doğrulandı. `scripts/import-urun-guvenligi.py` `HELAL` sabiti; çıktıda `yururluk: 2026-09-25`. `dogrulanmadi` listesinden çıkarıldı.

## 19 Aralık 2026 · Claude — TGTC yıl içi değişikliği (11507)

- **Bulgu:** `data/gumruk-2026.js` (3350 Ağustos konsolide) 95 kodu içeriyordu ama `data/tgtc` (10781, Ocak) içermiyordu. Bu 95 kodun 94'ü 11507 sayılı Kararla (RG 11.07.2026/33307) girmiş; biri (846229000000) TGTC paketinin içeri alınmasında düşmüş.
- **Kaynak:** Karar PDF'inin metin katmanı bozuk, konsolide hâli de görüntü. Kod kümesi 3350 listelerinden (metin) alındı; tire ve tanım Karar görüntüsünden okundu ve gözle kontrol edildi: `scripts/veri/tgtc-11507/yeni-kodlar.tsv`. Çıkan kodlar: cetvelde olup 3350'de olmayan ve yeni kodlarla aynı 8 haneli alt pozisyondaki 44 kod.
- **Betik:** `scripts/apply-tgtc-11507.py` (tek sefer; işlenmişse durur) `data/tgtc`, `data/tarife/agac`, `data/tarife/fasil` birimlerini günceller ve `data/tgtc-degisiklik.js`'i (`kaldirilan: eski → yeni kodlar`) yazar. Sonra `node scripts/export-tgtc-kodlari.mjs` çalıştırılır. Ağaçta bölünen eski satır ara başlık olur (Karardaki düzen). Gözetim `import-gozetim.py --kontrol 2026-12-17` ile yeniden üretildi (TGTC dışı 50 → 25).
- **Kart:** Kaldırılan kod için yeni kodlar gösteriliyor. `modules/kullanilmis.js` eski kodla yazılmış liste satırını yeni kodda buluyor.
- **2027:** Yeni TGTC paketi gelince bu yama gerekmez; `import-tgtc.py` yeni paketle çalıştırılır, `tgtc-degisiklik.js` boşaltılır ya da 2027 değişiklikleriyle yeniden üretilir.
- **Testler:** Kod sayısı 15.717 → 15.768. 199 birim ve 38 tarayıcı testi geçiyor.

## 19 Aralık 2026 · Claude — menşeye göre GV, İGV ve EMY

- **İstek:** Proje sahibi Araştırma'da vergilerin menşeye göre de verilmesini istedi.
- **Veri:** `scripts/import-igv-ulkeler.py scripts/veri/igv/3351-IGV.zip --baslangic 2026-07-11 --bitis 2026-12-31 --kontrol 2026-12-19` → `data/gumruk/igv-ulkeler.json` (ulkeler.json ile aynı şema; satıra dipnot numarası eklendi; dipnot metinleri `dipnotlar`). Sütun başlıklarını `import-gv-ulkeler.py`'nin `sema()` fonksiyonu okuyor; Ek-2 ve Ek-3'teki kısaltmalar (MLZY, SİNG, E.A.G.Ü…) eklendi. Ek-3'te İran'a ayrı sütun var: `mense.js`'te İran'a `İRAN` grubu eklendi (yalnız İGV'yi etkiler).
- **Kod:** `modules/mense.js` → `menseIgv` (en düşük uyan sütun, GTS hariç sektörü dışlanır, ülkeyi adıyla anan dipnot uygulanır) ve `menseTablosu` (bütün ülkeler, oran üçlüsüne göre gruplu). `kart/app.js` → `#mense-kap` katlanmış bölüm (açılınca hesaplanır) ve seçili menşe için İGV satırı.
- **Testler:** `tests/mense-igv.test.js` (4), `e2e/arastirma.spec.js` (+1). 203 birim ve 39 tarayıcı testi geçiyor.

## 19 Aralık 2026 · Claude — GTİP Saptırması Avcısı (dal `saptirma-avcisi`, birleştirilmedi)

- **İstek:** Proje sahibi üçüncü ana bölüm olarak “GTİP Saptırması Avcısı”nı istedi (ayrıntılı tarif ve örnek ekran). Açık onayı olmadan main'e birleştirilmeyecek.
- **Motor:** `modules/avci.js` → `analiz(girdi, kaynak)`. Saf fonksiyon; veriyi çağıran verir. Aday kaynakları: `adaGoreAra`, `benzerAra` (kodun kendi tanımı ve bir üst basamağı; uzun pozisyon başlığı sayılmaz), `notAtiflari` (bölüm ve fasıl notlarındaki “xx.xx pozisyonu” atıfları), aynı pozisyondaki komşular. Teknik uyum, iki kodun ortak olmayan ağaç basamakları üzerinden ölçülür. Vergi ve önlem profili `saptirma.js` → `kodProfili` ve `avantaj` ile çıkar; `menseUygula` menşe GV ve İGV'sini uygular (bilinmeyen oran genel oranı ezmez).
- **Arayüz:** `avci/` (index, app, style). Ağaç ve not dosyaları motorun istediği fasıllara göre yüklenir (eksik fasıl kaydedilir, yüklenir, analiz yeniden çalışır). Yazdırırken bütün bölümler açılır.
- **Menü:** dört sayfanın yan ve mobil menüsüne “03 Saptırma avcısı”, ana sayfaya üçüncü araç kartı. `tests/gezinme.test.js` ve `e2e/arastirma.spec.js` buna göre güncellendi. `kemt/index.html`'de yalnız menü satırı değişti.
- **Testler:** `tests/avci.test.js` (9: yanlış pozitif, yalnız GTİP, kaldırılan ve olmayan kod, cetvel dışı kod üretmeme, TL tutarlılığı, menşe), `e2e/avci.spec.js` (2: ağ isteği ve localStorage yazımı yok). 212 birim ve 41 tarayıcı testi geçiyor.
- **Bilinen sınırlar:** BTB ve emsal karar verisi yok (kontrol önerisinde yalnız yönlendirme var); eşleşme kelime köküne dayalı, eş anlamlıları tanımaz; KDV indirimli oranlar ve özel ÖTV tutarı hesaba girmez (yalnız var/yok).

## 19 Aralık 2026 · Claude — ticari kalite tebliği (2026/21) ekleri

- **Kaynak:** Proje sahibinin yüklediği Resmî Gazete PDF'i (31.12.2025, 33124 4. mükerrer, `20251231M4-68.pdf`). Ekler taranmış görüntü; metin katmanı bozuk. Proje sahibinin önce gönderdiği lexpera bağlantısı kullanılmadı (ticari site kuralı).
- **Okuma:** `scripts/ticari-kalite-ocr/grid.py`: 400 dpi özgün görüntüde tablo çizgileri bulunur, GTİP hücresi satır satır okunur, kod 2026 cetveliyle doğrulanır. Sonra 169 kodun hepsi görüntüyle tek tek karşılaştırıldı. Düzeltilenler: 1315.60.99 → 1515.60.99, 0709.99.90.00.14 → .11 (ikisi de cetvelde geçerli olduğu için yalnız gözle yakalandı), üç kodda eksik son hane.
- **Veri:** `scripts/veri/urun-guvenligi/42906-ek.tsv` (ek, RG sayfası, GTİP) → `import-urun-guvenligi.py` → `urun-guvenligi.json` içinde Ek-1/A–D ve Ek-2, 168 GTİP. Ek-1/C sıra 48 (7. ve 8. fasılda karışık olarak 3 kg'a kadar ambalajlanmış yaş sebze ve meyveler) fasıl yazdığı için kodlara bağlanmadı, tebliğin notunda.
- **Kod:** `ugdSatiri` doğrulanmayan tebliğ kalmayınca boş cümle yazmıyor. Test: `tests/urun-guvenligi.test.js` (+1).

## 19 Aralık 2026 · Claude — ihtisas ekleri, Airwrap, günlük Resmî Gazete takibi

- **İhtisas:** Seri 100 ve Seri 166 eklerinin mevzuat.gov.tr kopyası sunucudan inmiyor; Resmî Gazete'deki özgün ekler (20121113-13-1.pdf, 20200602-15-1.pdf) indi, görüntü olduğu için elle aktarıldı: `scripts/veri/ihtisas/ek/{100,166}.tsv`. Konsolide metinler `teblig/{100,166}.txt`. Seri 166'nın tek ek değişikliği Seri 204 (sıra 41 kaldırıldı). `import-ihtisas.py` → `EK_KAPSAM`: cetvelde olan kod kesin, bölünmüş kod en uzun ortak önekle olası, karşılıksız kod koşul metninde.
- **Airwrap (#36):** GİB (IV) sayılı liste (24.10.2025, 10521) ve KDV oranları PDF'i sunucudan indirildi; 85.16 için %6,7 ve genel KDV %20 aynı. 2026'da (IV) listeyi değiştiren karar bulunamadı. `AIRWRAP_RULE.checkedThrough` 31.12.2026.
- **Resmî Gazete takibi:** `scripts/rg-takip.py`; zamanlanmış “sawmua Resmî Gazete günlük takip” her gün 07:47'de çalışır, bulguda issue açar, makinece okunabilen kaynakta PR hazırlar ama birleştirmez. Eski yoğun dönem görevi kapatıldı.
