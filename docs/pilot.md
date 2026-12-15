# Pilot değişiklik notu · 15.12.2026

## Amaç ve kapsam
Görünen adı “Gümrük Muayene Asistanı” yap, manuel oran ve menşe alanlarını gösterme, tek dosyadaki motoru ayır. İşlem tarihi geçerli resmî satırın yürürlük penceresinde ve son doğrulama tarihinde olmalı. Geçmiş sürümler yeni kayıt eklenerek korunmalı. Son doğrulama tarihi hukuki bitiş tarihi değildir.

| Ürün grubu | GTİP satırı | Oran/tutar | Yürürlük ve kaynak |
|---|---|---|---|
| Tütün içeren sigara | 2402.20 | %42; 2,2953 TL/adet; 23,7404 TL/20 adet | [11489 sayılı Karar](https://www.resmigazete.gov.tr/eskiler/2026/07/20260703M1-2.pdf), 03.07.2026 |
| Malttan üretilen bira | 2203.00 | %63; 17,8270 TL/litre/alkol derecesi | [12129 sayılı Karar](https://www.resmigazete.gov.tr/eskiler/2026/12/20261213-2.pdf#page=2), 13.12.2026 |

[4760 sayılı Kanun m.11](https://gib.gov.tr/mevzuat/kanun/437/madde/8010): sigarada nihai tüketici perakende satış fiyatı esas alınır; nispi ve asgari tutardan yükseğe maktu eklenir. Birada nispi tutar ile litre × alkol derecesi × asgari maktu karşılaştırılır. İthalatta biranın nispi matrahı, ÖTV hariç KDV matrahını oluşturan unsurlardır. Bu matrah verilmezse birada yalnız alt sınır gösterilir. Diğer alkollü içkilerde bu sürüm yalnız hacim ve saf alkol dönüşümü yapar.

GV ve İGV seçimi yalnız resmî tablonun “Diğer Ülkeler” sütununu kabul eder ([3350 ve 3351](https://ticaret.gov.tr/ithalat/ithalat-mevzuati/ithalat-rejimi-karari-igv-karari-ve-ithalat-tebligleri)). İlk yayımdaki pilotta GV/İGV oranı yoktu. Aşağıdaki 15.12.2026 tarihli kontrollü kayıtlar geliştirme dalındadır. KDV, KKDF, fon ve diğer kalemler ile genel toplam gösterilmez; bilinmeyen değer sıfıra dönüştürülmez. Örnek FOB yolu, resmî kıymet tespiti veya TCMB kur doğrulaması değildir. Ülke sütunu varsayımı yasal menşe tespiti sayılmaz.

## Dosyalar ve inceleme
- `index.html`, `style.css`, `app.js`: sade form, matrah/kaynak ayrımı ve kopyalama.
- `hesaplama.js`, `modules/decimal.js`, `data/rates.js`: kural seçimi ve hesap çekirdeği.
- `tests/hesaplama.test.js`: yürürlük sınırı, miktar ve kur girdisi, iki ÖTV karşılaştırma dalı ve kuruş gösterimi.
- Kesin ondalık ara hesap yapılır. Son satır tutarı en yakın kuruşa, yarım yukarı yuvarlanır. BİLGE’nin işlem bazlı tahakkuk yuvarlaması bu pilotta doğrulanmış sayılmaz.
- Üçüncü taraf kütüphane, servis, API anahtarı ve veri iletimi eklenmedi. Çıktılar sentetik test içindir.

## Risk ve geri dönüş
Yalnız desteklenen ürün ve tarihleri kullanın. Beyan, tahakkuk, TTB, 235/3 ve KEMT henüz kapsam dışı. Dal ana dala birleştirilmediyse mevcut sürüm etkilenmez. Birleştirilirse yetkili geliştirici değişiklik commit’ini `git revert` ile geri alabilir. Kaynak kontrol penceresi dolduğunda yeni doğrulanmış oran kaydı eklenmelidir; bitiş tarihi tahmin edilmemelidir.

## KEMT taslak eki
`kemt/` ekranı en çok 1000 satırı tek belgeye alır. Excel’den 10 sütunu sekmeli olarak yapıştırın veya elle satır ekleyin. Tarayıcının **Yazdır → PDF olarak kaydet** seçeneği tek, çok sayfalı PDF üretir. Sütun başlıkları tekrarlanır, genel toplamlar son bölümde bir kez yer alır. Tutarlar TL kuruşu üzerinden toplanır; boş hücre sıfır değildir. Arayüz bir vergi veya kıymet tespiti yapmaz. Resmî KEMT şablonu bu değişiklik kapsamında doğrulanmadı; çıktı taslaktır.

### KEMT: tür bazlı vergi dökümü
Tür alanlarına hesaplanmış TL tutarı girilir, oran veya tarife mevzuatı uygulanmaz. GV, İGV, Toplu Konut Fonu, EMY, TRT bandrolü, ÖTV toplamı, KDV, KKDF, tütün fonu ve diğer yükümlülükler ayrı gösterilir. Nispi ve asgari ÖTV adaylarını iki kez girmeyin: yalnız fiilen uygulanacak toplam ÖTV tek hücreye girilir. Temel 10 sütunlu yapıştırma çalışmaya devam eder; ayrıntılı şablon 20 sütundur; eski 21 sütunlu biçim geriye uyumludur. Eski vergi toplamı yeni tür tutarlarıyla çift sayılmaz. Bilinmeyen kalemler kısmi, türlere ayrılamayan fark ayrı gösterilir. Kısa tarife numarası taslakta saklanır ve kesin 12 haneli GTİP olarak kullanılmaz.

### Diğer Ülkeler: manuel GV/İGV yedeği
Doğrulanmış otomatik oran yoksa gelişmiş alandan GV ve/veya İGV yüzdesi ayrı girilebilir. Bu girişler yalnız kıymete göre yüzde hesabı içindir ve resmî oran olarak doğrulanmaz. Boş bırakılan kalem hesaplanmaz, açıkça girilen 0 geçerli bir manuel girdidir. Tarih veya eşya değişince manuel girişler temizlenir. Otomatik oran her zaman önceliklidir. Diğer eksik vergiler varsa tam ithalat toplamı üretilmez.

### KEMT: kalem hesabı ve yazdırma düzeni
Tabloda **Hesapla** ile miktar × birim FOB, doğrudan CIF ya da FOB + açıkça girilen navlun/sigorta; her vergi için doğrudan tutar veya kullanıcı matrahı × yüzde. GV/İGV için kıymeti matrah olarak kullanmak açık bir seçimdir; KDV/ÖTV matrahı ve oranı tahmin edilmez. [5607 sayılı Kanun m.2/1-b](https://mevzuat.adalet.gov.tr/mevzuat/103106) uyarınca ithalat için CIF ve ihracat için FOB esas alınır, gümrük vergileri eklenir. Kullanıcı dahil vergilerin tamamını girdiğini işaretlemedikçe gümrüklenmiş değer çıkarılmaz. Hesaplanan satırın eşya, miktar, tarife, kıymet veya vergi girdisi değişirse ya da işlem yönü farklılaşırsa satır yeniden hesaplanmadan belge oluşturulamaz. Kur, kıymet, uygulanabilir vergi ve KDV/ÖTV matrahını hukuken doğrulamaz.
Yazdır/PDF düzeni belge bilgileri, gruplu eşya listesi, ek notlar, türlere göre vergi, genel toplam ve boş imza alanlarını tek dosyada toplar. Çıktı logolu veya resmî şablon iddiasıyla sunulmaz; üzerinde **TASLAK** ibaresi vardır.

### Ana sayfa ve gezinme
GitHub Pages kökü ana sayfadır. Genel vergi ekranı (`vergi/`) GV ve İGV yüzdesini gümrük kıymetine uygular, manuel ÖTV ve KDV desteği sunar; buradan alkol/tütün ekranına (`alkol-tutun/`) tek tıkla geçilir. KEMT kendi yolunda (`kemt/`) kalır. Tüm araçlar aynı masaüstü ve mobil menüyü kullanır. Henüz doğrulanmamış bir tam ithalat toplamı üretilmez.

### İki ekranda koşullu toplam
Genel vergi ve alkol/tütün ekranları aynı yüzde/matrah hesap yolunu kullanır. Otomatik doğrulanmış kalemler önceliklidir. KDV ve desteklenmeyen ÖTV’de, tutar veya kullanıcının doğruladığı matrah ve oran beklenir. Hangi matrahın hukuken uygulanacağı tahmin edilmez. Tüm beş bölüm (GV, İGV, ÖTV, KDV, diğer yükümlülükler) açıkça belirlenir ve kullanıcı eksiksizliği onaylarsa görünen satır tutarları üzerinden koşullu toplam oluşur. Boş değer sıfır değildir. Bir girdi değişirse eksiksizlik onayı yeniden alınır. Tam otomatik veya resmî tahakkuk değildir.

### KEMTV sütunları
Düzenleme tablosunda FOB/CIF ayrı kıymet grubudur; GV, İGV, ÖTV ve KDV her biri görünür sütundur. Diğer vergi türleri ek sütun olarak açılabilir. Baskı/PDF ana tablosunda GV, İGV, ÖTV, KDV ve vergi toplamı ayrı sütunlardır. Diğer vergi tutarları mevcutsa, aynı tek PDF'de satır numarasına bağlı ek vergi dökümü bulunur; ikinci kez toplanmaz. Boş hücre '—', eksik bileşeni olan tutar 'kısmi' olarak işaretlenir. Excel yapıştırma şablonunun sütun sırası ve hesaplama motoru değişmemiştir.

## Resmî GV/İGV anlık görüntüsü · 15.12.2026
Bakanlığın [3350 kararının 2026 konsolide ekleri](https://ticaret.gov.tr/data/68d2951f13b876c2509a480b/rejim%202026%20%2827-08-2026%29.zip) ve [3351 konsolide ekleri](https://ticaret.gov.tr/data/63bd486013b8763b44f9da6c/%C4%B0GV.zip) indirilerek aynı GTİP satırı ve D.Ü. sütunu karşılaştırıldı. Kodda her kayıt eki ve satırı ayrı saklanır. Bu oranlar **15.12.2026 kontrolüyle sınırlıdır**; geçmiş veya sonraki bir tarihte geçerli olduğu varsayılmaz. 3350 ve 3351 kararlarının ana metinleri 01.01.2021’de yürürlüğe girmiştir; bu, aşağıdaki satır oranlarının ilk yürürlük tarihinin 01.01.2021 olduğu anlamına gelmez.

| Doğrulanan 12 haneli tarife satırı | D.Ü. GV | D.Ü. İGV |
|---|---:|---:|
| 8516.32.00.00.11 / .12 / .19 | %2,7 | %30 |
| 9504.50.00.00.00 | %0 | %20 |
| 9617.00.00.00.12 | %6,7 | %20 |
| 2203.00.01.00.00 / 2203.00.09.00.00 / 2203.00.10.00.00 | %0 | %20 |

2203.00 pilot ürün grubunda bu üç ayrı satırın oranı aynıdır. Diğer gruplarda yalnız tam eşleşme yapılır. Örnek ürün adı veya fotoğraf tarife sınıflandırması sayılmaz. [3351 sayılı Karar m.2](https://www.ticaret.gov.tr/ithalat/ithalat-mevzuati/ithalat-rejimi-karari-igv-karari-ve-ithalat-tebligleri/2-ithalatta-ilave-gumruk-vergisi-uygulanmasina-iliskin-karar-karar-sayisi-3351-karar-metni-ve-tablolar-konsolide-edilmis-olup-gunceldir) kapsamındaki tercihli menşe, muafiyet ve toplam vergi tavanı ayrı doğrulanır. Tarife oranıyla hesaplanan tutar ön hesaptır. Olmayan/uyuşmayan kayıt sıfır değildir. KDV/ÖTV için mevcut kapsam ve manuel akış değişmez. Canlı web kazıması yapılmaz; kaynak kontrol edilerek sürümde tarihli veri güncellenir.

### Ticari TRT bandrolü ve diğer vergiler
[3093 sayılı Kanun m.4/a](https://www.trt.net.tr/bandrol/mevzuat/3093-sayili-turkiye-radyo-televizyon-kurumu-gelirleri-kanunu) ve [Gümrükler Genel Müdürlüğü Genelge 2015/13](https://ticaret.gov.tr/data/5d483f6c13b8762b40ceaeec/b236eb641bd35273c091b4e13e04bba7.pdf) esas alınır. Ticari ithalatta Bandrol, ÖTV ile Bandrolün kendisi dahil edilmemiş KDV başlangıç matrahına cihaz için doğrulanmış oran uygulanarak hesaplanır. Genelgedeki standart nispi örnekte önce Bandrol ÖTV matrahına eklenir; ardından Bandrol ve hesaplanan ÖTV birlikte KDV matrahına girer. Kapsam, ürün ve oran için [TRT güncel kategori listesi](https://www.trt.net.tr/bandrol/aciklamalar) ve [2022/5610](https://www.trt.net.tr/bandrol/mevzuat/2022-5610-sayili-cumhurbaskani-karari) kontrol edilir. Hiçbir cihaz oranı otomatik atanmaz. Kullanıcı standart zinciri açıkça seçebilir veya hukuken doğruladığı ayrı matrah/tutar girebilir. Yolcu maktu bandrolü, özel matrah ve istisnalar bu zincirin kapsamı dışındadır.
Diğer yükümlülükler tek tutar veya KKDF, fon, EMY ve kalan tutarlar olarak girilir. İki yöntem birlikte kabul edilmez ve üstte ayrı gösterilen TRT/GV/İGV/ÖTV/KDV tekrar eklenmez. Koşullu genel toplam ancak bandrol dahil bütün kalemler belirtilip onaylandığında gösterilir.
