# Değişiklik geçmişi

## 19.12.2026 · İhtisas gümrüğü: solvent ve kozmetik listeleri; Airwrap ÖTV ve KDV doğrulandı
- Solvent ve bazı petrol ürünleri (Seri No: 100) ile kozmetik (Seri No: 166) ihtisas gümrüklerinin GTİP listeleri Resmî Gazete'deki eklerden aktarıldı. Kozmetikte Seri No: 204 ile kaldırılan satır (3401.20.10) listede yok. 28 uygulamanın 27'si artık GTİP'e bağlı; kalan, doğası gereği GTİP'i olmayan boru hattı ve elektrik taşımacılığı.
- Ekteki kodlardan 2026 cetvelinde bölünmüş olanlar “olası” olarak gösteriliyor; doğrudan karşılığı olmayanlar (ör. 3402.11, 2710.20.15) uygulamanın koşul metninde yazıyor.
- 8516.32 (saç şekillendirme cihazları) için ÖTV %6,7 ve KDV %20, GİB'in güncel (IV) sayılı liste ve KDV oranları PDF'leriyle yeniden doğrulandı; otomatik kullanım 31.12.2026'ya kadar uzatıldı.

## 19.12.2026 · Resmî Gazete günlük takibi
- `scripts/rg-takip.py` Resmî Gazete'nin günlük fihristini (asıl sayı ve mükerrerler) doğrudan okuyor ve sawmua'yı ilgilendiren başlıkları konusu ve etkilenen veri dosyalarıyla listeliyor: tarife cetveli, ithalat rejimi, İGV, ÖTV, KDV, gümrük mevzuatı, ihtisas, ürün güvenliği, gözetim, damping ve korunma, kontenjan, kullanılmış eşya, TRT bandrolü, serbest ticaret ve menşe, EMY.
- Haftalık ve yoğun dönem takipleri tek bir günlük görevde birleşti; Bakanlık ve GİB sayfaları her ayın ilk günü ayrıca kontrol ediliyor.

## 19.12.2026 · Ticari kalite denetimi (Ürün Güvenliği ve Denetimi: 2026/21)
- Bazı tarım ürünlerinin ithalatında ticari kalite denetimine tabi 168 GTİP Araştırma'daki ürün güvenliği satırına ve Saptırma Avcısı'nın karşılaştırmasına eklendi: bitkisel yemeklik yağlar, kuru ve kurutulmuş ürünler, yaş meyve ve sebzeler, yumurta ve Ek-2'deki diğer ürünler.
- Ekler Resmî Gazete'de taranmış görüntü olarak yayımlandığı için görüntüden okundu; her kod görüntüyle ayrıca karşılaştırıldı ve 2026 cetveliyle doğrulandı.
- 7. ve 8. fasılda karışık olarak 3 kg'a kadar ambalajlanmış yaş sebze ve meyveler de kapsamda; bu satır GTİP değil fasıl yazdığı için yalnız tebliğ notunda.

## 19.12.2026 · GTİP Saptırması Avcısı (üçüncü bölüm, onay bekliyor)
- Menüde üçüncü çalışma yeri: “Saptırma avcısı” (`avci/`). Beyan edilen 12 haneli GTİP ve eşya açıklaması girilir; ticari ad, malzeme, işlev, kullanım amacı, marka, menşe, tarih, kıymet, miktar ve belge notu isteğe bağlıdır.
- Alternatif kodlar yalnız 2026 cetvelinden gelir: eşya bilgisinin cetvel tanımlarıyla örtüşmesi, bölüm ve fasıl notlarındaki pozisyon atıfları ve aynı pozisyondaki komşu kodlar. Sıralama önce teknik uyuma göre yapılır; daha yüksek vergili kod sırf vergisi için öne çıkmaz.
- Göstergeler: tanım uyuşmazlığı, “Diğerleri” beyan edilmişken daha özel alt kod (GYK 3(a)), parça ve komple, set (GYK 3(b)), malzeme ile fasıl uyuşmazlığı. Risk düzeyi (yüksek, orta, düşük, yetersiz veri) gerekçeleriyle yazılır. Yüksek risk için hem teknik gösterge hem önemli vergi veya belge farkı gerekir.
- Sonuç ekranı: beyan ve alternatif yan yana, vergi farkı (kıymet girilirse TL olarak), belge ve önlem farkı (gözetim, TAREKS, ihtisas, damping, korunma), muayene memuruna önerilen kontroller, alternatif kartları (neden, ayırt edici tanım, dayanak, belirsizlik), 14 satırlık karşılaştırma tablosu, eksik bilgiler ve kaynaklar. Menşe seçilirse GV ve İGV o ülkenin oranıyla hesaplanır.
- Rapor yazdırılabilir ve PDF olarak kaydedilebilir; rapor kesin idari tespit olmadığını açıkça yazar.
- Girilen bilgiler kaydedilmez ve gönderilmez. Yapay zekâ katmanı kapalıdır (`modules/avci-yz.js`).

## 19.12.2026 · Araştırma: menşeye göre vergiler
- Vergiler bölümünde katlanır “Menşeye göre vergiler” tablosu var. Bütün ülkeler için GV, İGV ve (varsa) EMY hesaplanıyor; aynı oranları alan ülkeler tek satırda toplanıyor ve en düşük toplam üstte. Seçili menşe vurgulanıyor.
- İGV artık menşeye göre: 3351 sayılı Kararın Ek-1, Ek-2 ve Ek-3 tablolarındaki bütün ülke sütunları içeri alındı (4.618 GTİP; Diğer Ülkeler sütunu mevcut tabloyla birebir aynı). Menşe seçilince İGV satırının altında o ülkenin oranı, sütunu ve dipnotu görünüyor.
- Dipnotta ülkesi adıyla geçen oranlar uygulanıyor (ör. Pakistan menşeli için “%19,09 uygulanır”). “DTÖ üyesi olmayan ülkeler” gibi dipnotlar yalnız metin olarak gösteriliyor.
- GTS hariç sektörleri İGV'de de dikkate alınıyor. Tabloda sayısal oran yoksa “—” yazıyor, sıfır sayılmıyor.

## 19.12.2026 · Cetvel 11507 sayılı Kararla güncel
- Gümrük tarife cetveli (kod listesi, tarife ağacı, eşya adı araması) artık 11.07.2026 tarihli 11507 sayılı Cumhurbaşkanı Kararını içeriyor. 95 kod girdi, 44 kod çıktı. Değişenler: oyuncaklar (95.03), akıllı saatler (8517.62.00.90), kablosuz kulaklıklar (8518.30), polietilen ve polipropilen kompaundları, kağıt ve karton, vanalar, fren ve debriyaj aksamı vb.
- Sorun şuydu: Gümrük vergisi tabloları (3350, Ağustos 2026 konsolide) yeni kodları kullanıyordu, cetvelimiz Ocak sürümündeydi. Örneğin 9503.00.10.00.11 için vergi kaydı vardı ama kart “cetvelde yok” diyordu. Artık açılıyor. Ürün güvenliği tebliğlerindeki “cetvelde yok” 34 kodun hepsi de çözüldü; gözetimde bu tür kodlar 50'den 25'e indi.
- Kaldırılan bir kod girilince kart, Kararın tarihini ve aynı alt pozisyondaki yeni kodları gösteriyor.
- Kullanılmış eşya listesi eski kodla yazılmışsa (8517.62.00.90.00 gibi) yeni kodda o satır notla gösteriliyor.
- 2026 TGTC paketinin içeri alınmasında düşmüş 8462.29.00.00.00 “Diğerleri” satırı eklendi.

## 19.12.2026 · Helal uygunluk belgesi (Ürün Güvenliği ve Denetimi: 2026/35)
- Helal tebliğinin ekindeki 34 GTİP ürün güvenliği satırına eklendi: çikolata, şekerleme, bisküvi, maya, soya sosu, jelatin, gliserol, lesitin vb. Tebliğ 25.9.2026'da yürürlüğe girdi; denetim TAREKS üzerinden.
- Ek, Resmî Gazete'de taranmış tek sayfa olarak yayımlandığı için görüntüden aktarıldı. 34 kodun hepsi 2026 cetvelinde var.

## 19.12.2026 · İhtisas gümrüğü: 28 uygulamanın 25'inde GTİP kapsamı
- Önceden yalnız 6 uygulamanın GTİP kapsamı vardı; şimdi 25'inin var. Kapsam üç yerden geliyor. Bakanlık sayfası. Tebliğin kendi metni: tekstil (50–63. fasıl ve 3926.20), mobilya, cam, saat, güneş paneli, gübre, halı listesi, oyun alet ve makineleri. Atıf yapılan ürün güvenliği eki: pil ve akümülatör, telsiz ekipmanı (cep telefonu hariç), oyuncak (96.09 hariç), ozon ve florlu gazlar, atık ve metal hurda, zirai karantina, canlı hayvan ve hayvansal ürün, üretim materyali.
- Tebliğde hariç tutulanlar eşleşmez; örneğin mobilyada 9401.30, 9403.10 ve 9403.60.30.00.00, camda 7005.30.00.00.00.
- Otomotiv, ham petrol ve akaryakıt ve LPG tebliğleri GTİP değil tanım veriyor. Bu uygulamalarda pozisyonlar tanıma göre eklendi ve kartta “Olası” diye işaretlendi.
- Henüz eşleşmeyen üç uygulama var: solvent (tebliğ eki indirilemedi), kozmetik (Ek-1 indirilemedi) ve boru hattı (GTİP'e değil taşıma şekline bağlı).

## 19.12.2026 · Kullanılmış veya yenileştirilmiş eşya
- Önlem listesindeki son “İşlenmedi” satırı da doldu. Kaynak: Kullanılmış veya Yenileştirilmiş Eşya İthalatına İlişkin Tebliğ (İthalat: 2026/9), Ek-1 listesi (1.310 GTİP).
- GTİP listedeyse kart, beyannamede “0970-TPS-İzin Belgesi (Kullanılmış Eşya-Liste)” arandığını yazar. Ayrıca grubu gösterir: Grup 1'de yaş sınırı ve en düşük birim gümrük kıymeti, Grup 2'de sivil havacılık veya deniz taşıtı için Ulaştırma ve Altyapı Bakanlığı uygunluk yazısı. Dipnotlar da tebliğdeki metniyle verilir.
- Listede değilse satır “Bilgi” durumundadır: kullanılmış eşya ise ithalatı yine izne tabidir ve “0962 (Liste Dışı)” izin belgesi aranır.
- Liste Resmî Gazete'de taranmış görüntü olarak yayımlandığı için görüntüden okundu. Her GTİP 2026 cetveliyle doğrulandı; iki okumanın uyuşmadığı 129 satır sayfa görüntüsüyle tek tek kontrol edildi.

## 19.12.2026 · Sanayi ürünlerinde tarife kontenjanları
- “Tarife kontenjanı ve kota” satırı artık sanayi ürünlerini de gösteriyor. Kaynaklar: 10792, 10793, 10794 ve 11487 sayılı Cumhurbaşkanı Kararları, 11484 ve 11486 sayılı değişiklikleriyle (konsolide metinler mevzuat.gov.tr'den; 10794 ve 11487 Resmî Gazete görüntüsünden elle aktarıldı). Toplam 39 satır.
- Her satırda eşya tanımı, kontenjan miktarı ve birimi, GV veya İGV oranı, geçerlilik dönemi, dipnotun anlamı (yalnız tanımdaki ürün; (a) ise nihai kullanım) ve Karar künyesi yazar. Sanayi kontenjanı menşeden bağımsızdır, menşe seçilse de görünür.
- Vergiye esas tarihe göre süzülür: örneğin 3815.19.90'da 30.6.2026'ya kadar 10792, 1.7.2026'dan itibaren 11487 sayılı Karar çıkar.
- Kayıt yoksa satır artık “Bilgi” değil “Yok”: tarım ve sanayi kontenjanlarının ikisi de işlendi.

## 19.12.2026 · Tarife ağacı: renkli gruplar
- Proje sahibi tire işaretli düz listeyi pratik bulmadı. Alt açılımlar artık iç içe gruplar hâlinde: her tire düzeyinin kendi rengi var (1 petrol, 2 hardal, 3 mor, 4 mavi, 5 ve sonrası kiremit). Grup, o renkte bir kenar çizgisi ve hafif bir zemin tonuyla ayrılıyor. Kod numarası da düzeyin renginde. Ara başlıklar (kodsuz satırlar) kalın yazılıyor. Koyu temada renkler açık tonlarla veriliyor.

## 19.12.2026 · III sayılı liste: alkol ve tütün ÖTV'si kendiliğinden
- Alkollü içkiler (2203–2208) ve tütün mamulleri (2402.10, 2402.90, 24.03, makaron) için ÖTV oranı, asgari maktu ve maktu tutar artık kayıtlı. Kaynak: GİB'in 4760/12-3 uyarınca güncellediği III sayılı liste (yürürlük 3.7.2026; 13.12.2026 listesinde yalnız bira değişti) ve biradaki 12129 sayılı Cumhurbaşkanı Kararı.
- Birimler Kanunun 12/2 maddesine göre: bira litre × alkol derecesi; şarap, vermut ve fermente içkiler litre; distile içkiler saf alkol litresi; tütün gram veya adet, maktu 50 gram veya 20 adet başına.
- KEMT: Bu kodlarda “Özel ÖTV” hesabı kendiliğinden açılır. Oran, asgari maktu, maktu, kaynak ve yürürlük dolar; tütünde maktu ambalaj sayısı miktardan hesaplanır. 2402.90'da eşyaya uyan satır (puro mu sigara mı) düğmeyle seçilir. Elle yazılan değer ezilmez.
- GTİP kartında ÖTV satırı “özel hesap” yerine tutarları gösterir.
- Listede pozisyonun hariç tuttuğu kodlarda (2207.10, 2208.90.91/99, 2403.91, 2403.99.90) ve 2404'te tutar yazılmaz; kartta bu not çıkar.
- Tutarlar 31.12.2026'ya kadar geçerli; Ocak 2027 ÜFE güncellemesi işlenmeden sonraki tarihlere taşınmaz.

## 19.12.2026 · Ürün güvenliği ve denetimi
- GTİP kartı ve araştırmasında “Ürün güvenliği ve denetimi” satırı artık “İşlenmedi” değil. Kaynak: Mevzuat Bilgi Sistemi'ndeki 2026 Ürün Güvenliği ve Denetimi tebliğlerinin konsolide metinleri (Temmuz 2026 değişiklikleri dahil). 23 tebliğden 19'unun eklerindeki 3.285 GTİP satırı işlendi.
- Her eşleşmede tebliğ adı ve numarası, ek, sıra numarası, ekin başlığı, TAREKS ve tebliğdeki belgeler yazar. İthali yasak ve bildirime tabi eklerde (ör. 2026/19 dökme alkollü içkiler, 2026/6 yasak kimyasallar, 2026/23 metal hurdalar) satırdaki tanım da tırnak içinde verilir, çünkü yasak çoğu zaman tanımdaki koşula bağlıdır.
- Uyarı ekranda: GTİP eşleşmesi denetimin kesin olduğu anlamına gelmez; eşyanın tanımı, istisnalar ve rejim şartı tebliğden kontrol edilmeli.
- Tebliğde yazan kod 2026 cetvelinde yoksa (34 kod, ör. oyuncaklarda 9503.00.10.00.11) tahminle eşleştirilmez; aynı 8 haneli alt pozisyondaki kod için “Bilgi” notu çıkar.
- İşlenmeyenler ekranda adıyla yazılır: 2026/21 ticari kalite denetimi (Resmî Gazete'deki ekleri taranmış görüntü) ve 2026/35 helal. 2026/3'ün Ek-2/A'sı GTİP yerine atık kodu kullandığı için eşleştirilmedi.
- Tarife saptırması riski bölümüne “Uygunluk denetiminden kaçar” ve “İthal yasağından kaçar” nedenleri eklendi.

## 19.12.2026 · KEMT: gümrüklenmiş değer belirgin (Maviş #67'den)
- Hesap penceresinde kalemin gümrüklenmiş değeri kalın ve ayrı satırda; belge toplamı ve vergi toplamı ayrı satırlarda. Kalem koşulluyken (TRT bandrolü veya kültür kesintisi belirtilmemişken) değer gösterilmez.
- Varakada gümrüklenmiş değer sütunu ve genel toplam belirgin. Doğrulanmamış kalemin değeri ve kalemlerden biri doğrulanmamışsa genel toplam “-” (sıfır sayılmaz). Satırlar kalemin gerçek sıra numarasıyla.
- Proje sahibinin kararıyla yazdırma engellenmiyor: eksik kalem varken varaka basılır, o kalemin değeri boş kalır, uyarı yalnız ekranda. Sayfa başlığındaki “Taslağı” sözcüğü kaldırıldı (tarayıcı PDF üstbilgisine yazabiliyordu).

## 19.12.2026 · Tarım ürünlerinde tarife kontenjanları
- “Tarife kontenjanı ve kota” satırı artık “İşlenmedi” değil (tarım ürünleri). Kaynak: Ticaret Bakanlığının 27 konsolide tarife kontenjanı Kararı (AB, Birleşik Krallık, EFTA ülkeleri, Balkanlar, İsrail, Mısır, Fas, İran, Şili, Morityus vb.), 1.060 satır. Her satırda menşe, madde ismi, kontenjan miktarı ve dönemi, uygulanacak vergi (dipnot varsa aynen, ör. “DÜ gümrük vergisinin %50'si”) ve Karar künyesi yazar. Menşe seçilirse yalnız o ülke gösterilir; AB satırları üye ülkelere uyar. Birleşik hücrelerde ortak kontenjan işaretlenir.
- Kayıt yoksa satır “Bilgi”: sanayi ürünleri kontenjanları (Resmî Gazete'de, bu oturumda kapalıydı) henüz işlenmedi; korunma kapsamındaki kontenjanlar korunma satırında.

## 19.12.2026 · Tarife saptırması riski ve ihtisas gümrüğü
- Araştırma'da yeni katlanmış bölüm “Tarife saptırması riski”: seçili kod aynı pozisyondaki bütün kodlarla karşılaştırılır, iki liste çıkar. “Bu eşya şu kodlara saptırılabilir”: eşya gerçekten bu koddaysa daha az yükümlülük getiren kodlar. “Bu kod beyan edildiyse eşya aslında şu olabilir”: beyan edilen kodun gizleyebileceği daha yüklü kodlar. Her kodda neden yazılır: vergi farkı (GV, İGV, ÖTV, KDV; 100 TL kıymete düşen yaklaşık fark), EMY, TRT bandrolü, gözetimden, damping ve korunma önleminden, ihtisas gümrüğünden ya da özel ÖTV'den kaçış. Menşe seçilirse damping ve korunma o ülkeye göre süzülür. Kaydı olmayan vergi karşılaştırılmaz. Örnek: 8516.32 saç kıvırma cihazı 8516.90 parça olarak beyan edilirse İGV %30 → %0 ve ÖTV %6,7 → %0.
- “İhtisas gümrüğü” satırı önlemler listesinde: Ticaret Bakanlığının 28 ihtisas uygulamasının yetkili gümrük müdürlükleri. GTİP ile eşleşenler yalnız Bakanlık metninde kapsamı açık olanlar (alkollü içki 22.03–22.08, çay 09.02–09.03, deri 41–42 ve ayakkabı 64, çakmak 96.13, orman ürünleri 44.01…44.16, seramik sofra eşyası 6912.00). Tekstil, otomotiv, kozmetik, oyuncak gibi kapsamı tebliğ ekinde olanlar adıyla listelenir, GTİP ile eşleştirilmez.

## 19.12.2026 · KEMT: otomatik vergiler, özel ÖTV, kişi bilgileri, temiz çıktı
- Kalem penceresinde GTİP ve kıymet girilince vergiler kendiliğinden hesaplanıyor; “Hesapla”ya basmak gerekmiyor. “Standart ithalat” (ÖTV ve KDV matrahının zincirden hesabı) GTİP girilince kendiliğinden açılıyor; elle kapatılırsa kapalı kalıyor.
- Ek Mali Yükümlülük oranı GV kaydından (menşe seçiliyse o ülkenin sütunundan) dolup kıymet üzerinden hesaplanıyor. TRT bandrolü 2022/5610 listesinden geliyor: listede yoksa 0; tek oran varsa o oran; birden çok cihaz satırı varsa (ör. televizyon) seçim düğmeleri çıkıyor. Kültür kesintisi için resmî kayıt olmadığından “uygulanmıyor” düğmesi duruyor; belirtilmeden kalem kaydedilmiyor.
- Özel ÖTV (III sayılı liste): alkollü içki ve tütün mamullerinde genel hesap. ÖTV = nispi tutar ile asgari maktu tutardan büyük olan + maktu tutar (4760 m.12). Birimler: litre, saf alkol litresi, litre × derece, adet, gram. Nispi matrah alkolde ÖTV hariç KDV matrahı (standart ithalatta kendiliğinden), tütünde perakende satış fiyatı. Sigara ve malt birasında kaynaklı oranlar eskisi gibi kendiliğinden geliyor; diğer ürünlerde oran ve tutarlar resmî Karardan, kaynağı ve yürürlük tarihiyle yazılıyor (Resmî Gazete ve GİB bu oturumda sunucudan kapalıydı).
- Kişi bilgileri: Adı, soyadı ve pasaport no; bölüm açık geliyor. Bilgiler yalnız çıktıya yazılıyor, hiçbir yere gönderilmiyor ve kaydedilmiyor.
- Çıktı tek tür: “Kaçak Eşyaya Mahsus Tespit Varakası”. Taslak işareti, “resmî belge değildir” ve benzeri ifadeler çıktıdan kalktı. Eksik doğrulama uyarısı yalnız ekranda (yazdırılmaz); o kalemin gümrüklenmiş değeri boş kalır.

## 19.12.2026 · Tarife ağacı cetvel düzeninde
- Araştırma'daki tarife ağacı artık resmî cetvelin satır sırasını ve tire düzeyini birebir gösteriyor: kodsuz ara başlıklar (“- - Diğerleri”, “- - - Bünyesinde bir fan olanlar”) dahil. Kaynak: Ticaret Bakanlığı 2026 TGTC paketi; yalnız kod ve tanım alındı.
- Seçili kodun pozisyondan koda kadar üst satırları kalın; kod işaretli. Ağacın başında “Bölüm ve fasıllar” ile bütün bölüm ve fasıllar arasında gezilebiliyor; kod seçilmeden açıldığında bölüm listesi açık geliyor. “Tümünü aç” düğmesi var.

## 19.12.2026 · Site iki çalışma yerine indi
- Menüde ve ana sayfada yalnız iki yer var: **Araştırma** ve **KEMT varakası**. Genel vergi hesabı, özel vergi hesabı, eski GTİP araştırması, mevzuat, eğitim ve tarife çalışma sayfaları menüden kalktı; hiçbir şey silinmedi, eski adresler açılmaya devam ediyor.
- Araştırma (eski GTİP kartı, `kart/`): tek kutuya kod, eşya adı ya da mevzuat kelimesi yazılır. Kelimeyle aramada sonuçlar “GTİP” ve “Mevzuat ve rehberler” başlıkları altında ayrı gelir; kodla aramada yalnız GTİP. Rehber sonucu sayfanın altındaki rehberi açar; belge ve madde sonuçları resmî kaynakta açılır. Sayfanın altında rehberler ve mevzuat dizini katlanmış durur.
- Kod seçilince: “GTİP’i kopyala” (BTB aramasına yapıştırmak için) ve “KEMT varakasına geç”. Genel vergi hesabına aktarma düğmesi kalktı.

## 19.12.2026
- Damping, telafi edici vergi ve korunma önlemleri artık “İşlenmedi” değil. Kaynak: Ticaret Bakanlığının yürürlükteki önlemler listeleri (damping ve sübvansiyon 26.11.2026 tarihli, 269 satır; korunma 30.07.2026 tarihli, 11 önlem). GTİP araştırmasında ve GTİP kartında her önlem ülke, oran veya miktar, tebliğ numarası ve RG tarihiyle yazılır.
- GTİP kartında menşe ülke seçiliyse yalnız o ülkenin önlemi gösterilir; o ülkeye önlem yoksa “Yok” ve önlem uygulanan ülkeler yazılır. Avrupa Birliği satırları üye ülkelere uyar.
- Firmaya göre değişen oranlar tahmin edilmez; “oran firmaya göre değişir, firma listesi tebliğde” yazar. Bakanlığın satır notları (ör. kısmi askıya alma, oran indirimi) aynen gösterilir.
- Korunma önleminde vergiye esas tarihe düşen dönemin tutarı yazılır (ör. PET reçine 19.12.2026'da 120 ABD $/ton, 15.01.2027'de 115 ABD $/ton). Süresi dolmuş ve listede uzatma kaydı olmayan önlem (ör. PET cips, 12.12.2026) “Bilgi” olarak, kontrol uyarısıyla görünür.
- Listede 2026 cetvelinde artık bulunmayan 14 kod tahminle eşleştirilmez; aynı alt pozisyonda “bu kod 2026 cetvelinde yok” uyarısı çıkar. KEMT'e dokunulmadı.

## 18.12.2026
- TRT bandrol ücreti artık “İşlenmedi” değil: 2022/5610 sayılı Cumhurbaşkanı Kararının bandrole tabi cihaz ve oran listesi (TRT'nin resmî sitesinden, iki ayrı okumayla karşılaştırıldı) GTİP araştırmasında ve GTİP kartında. Örnek: televizyon %16, SIM kartlı cep telefonu %12, bilgisayar %4, kara taşıtı %0,8. Aynı kod birden çok cihaz satırındaysa hepsi yazılır. Matrah: KDV matrahı, ÖTV hariç; yalnız yayın alabilen cihazda ve ticari ithalatta. Listedeki 2022 tarihli bir kod (8517.14.00.00.01) 2026 cetvelinde olmadığı için tahminle eşleştirilmez, uyarı verilir. KEMT'e dokunulmadı.
- GTİP araştırmasında ve GTİP kartında dört verginin altında tam liste: Ek Mali Yükümlülük, TRT bandrol ücreti, KKDF, gözetim, askıya alma (V), nihai kullanım (VI–VII), damping ve telafi edici vergi, korunma önlemi, ürün güvenliği ve denetimi, tarife kontenjanı ve kota, kullanılmış eşya. Her satırda durum yazar: Var, Yok, Bilgi ya da İşlenmedi. “İşlenmedi” satırları kaynak eklenene kadar Bakanlığın resmî listesine bağlanır; kayıt yoksa vergi sıfır sayılmaz. KEMT'in vergi düzeni değişmedi.
- Gezinme: Genel vergi hesabı, Özel vergi hesabı ve KEMT sayfalarının yan menüsü ana sayfadaki 9 araçlık listeyle aynı oldu (önceden 4 eski bağlantı vardı, Özel vergi hesabı KEMT'te “Alkol ve tütün” görünüyordu). Telefonda yan menü gizli olduğundan üst satırdaki “sawmua” artık ana sayfaya götürüyor. Menülerin ayrışmasını `tests/gezinme.test.js` yakalıyor.
- GTS hariç sektörleri artık çözülüyor: 3350 sayılı Kararın EK-2 (GYÜ) ve EK-4 (EAGÜ) ürün grubu listeleri işlendi. Pakistan, Bangladeş, Sri Lanka, Etiyopya, Kamboçya ve Nepal için eşya hariç sektördeyse o grubun indirimi düşer ve GV kalan en düşük uygun oranla (ör. D-8, TPS-OIC veya Diğer Ülkeler) kendiliğinden dolar; sektör dışındaysa indirim uygulanır. Önceden bu ülkelerde GV hiç dolmuyor, yalnız uyarı çıkıyordu.
- Doğrulama aralığı uyarısı: vergiye esas tarih 31.12.2026'dan sonraysa (veya GV oranlarının işlendiği 27.08.2026'dan önceyse) GTİP araştırması, GTİP kartı, genel vergi hesabı ve KEMT açıkça uyarır. Oranlar önceki yıldan taşınmaz. Yıl sonu güncelleme adımları `docs/yillik-guncelleme.md` içinde.
- Vergiye esas tarih kendiliğinden dolar. KEMT kalem penceresinde alan boşsa belge bilgilerindeki olay tarihi, olay tarihi yoksa bugünün tarihi (İstanbul saatiyle) yazılır; altında nereden geldiği görünür. Elle yazılan veya kalemle kaydedilmiş tarih ezilmez. GTİP araştırmasında tarih artık bugünle açılır; oranlar tarih girmeden gelir. Genel vergi hesabı, alkol ve tütün, GTİP kartı ve tarife sayfası zaten bugünle açılıyordu. Eğitim ve KEMT rehberi metinleri yeni davranışa göre güncellendi.

## 17.12.2026
- Gözetim kıymetleri GTİP kartına ve GTİP araştırmasına geldi. Kaynak Mevzuat Bilgi Sistemi'nde yürürlükte görünen 191 “İthalatta Gözetim Uygulanmasına İlişkin Tebliğ” (1.077 satır, kontrol 17.12.2026). Kartta eşik (ör. 10 ABD $/kg brüt), birim gümrük veya CIF kıymeti ayrımı, koşul (“yalnız …”), muafiyet, yürürlük ve son değişiklik tarihi, tebliğe bağlantı ve “beyan edilen birim kıymet” karşılaştırması var. Kayda alma (2020/9 tekstil, 2022/1 tarım; kayıt merkeziyle) ve kıymet eşiği olmayan gözetim belgesi ayrıca gösterilir. 2026 cetvelinde artık bulunmayan 50 kod tahminle eşleştirilmez; aynı alt pozisyonda “kodu değişmiş olabilir” uyarısı çıkar.
- Menşe ülkeye göre GV: KEMT kalem penceresinde ve GTİP kartında “Menşe ülke” seçimi (3350 tablolarının bütün sütunları). Balıkçılık ürünlerinde GV ve Ek Mali Yükümlülük. V sayılı (askıya alınan) ve VI–VII sayılı (nihai kullanım) liste uyarıları.
- Göz yormayan yeni palet (açık ve koyu tema), hizalı rakamlar, belirgin klavye odağı, hareket azaltma tercihine uyum.
- Yeni “GTİP kartı” (`kart/`): tarife ağacı, kod şeridi, önceki/sonraki kod, GV/İGV/ÖTV/KDV ve dayanakları, kodun okunuşu, notlar, güncellik satırı ve takip listesi.
- ÖTV ve KDV bütün GTİP'lerde GİB'in güncel listelerinden kendiliğinden gelir. Listede olmayan eşyada KDV %20 ve “ÖTV uygulanmaz” otomatiktir. Eşyanın niteliğine bağlı satırlarda (tıbbi cihaz, kitap, meyve suyu vb.) gerekçeli seçenek düğmeleri; maktu ve dilimli ailelerde özel hesap uyarısı. Ambalajlı meyve suyunda KDV %1 hatası düzeltildi (ÖTV'ye tabi gıdada %10). KEMT'te %0 oran matrah beklemeden 0 TL.
- Yeni “Tarife çalışma” sayfası (`tarife/`): genç muayene memurları için tarife arama motoru, GTİP'i hane hane okuma, bölüm ve fasıl notları, cetvelde gezinti, Genel Yorum Kuralları ve resmî cetvelden üretilen pozisyon alıştırması. Kaynak: 2026 TGTC (10781 sayılı Karar); 11507 değişikliği dahil değil.
- Eşya adı yazılınca resmî cetvel tanımlarından GTİP önerisi (KEMT ve GTİP araştırması). Öneriye dokununca GTİP ve GV/İGV dolar; elle girilen GTİP korunur.
- GV ve İGV, cetveldeki bütün GTİP'ler için resmî 3350/3351 tablolarından otomatik geliyor (Diğer Ülkeler, dipnotlarıyla). Bileşik/maktu GV ve III/IV sayılı listeler otomatik değil. İGV eklerinde olmayan eşyada İGV “uygulanmaz” olarak işaretli.
- GV/İGV (12 satır) ve çay kayıtları 3350/3351 konsolide tablolarıyla yeniden doğrulandı; otomatik kullanım GV ve çay için 27.08–31.12.2026, İGV için 11.07–31.12.2026. Airwrap ÖTV/KDV doğrulanamadı, süresi doldu.
- Yeni “Temel eğitim” sayfası (`egitim/`): kıymet ve vergi zinciri, KEMT, yolcu muafiyetleri ve GTİP konularında ders, alıştırma ve kısa sınav. Alıştırma cevapları hesap motoruyla üretilir; içerik onaylanana kadar taslak.
- Yeni “Mevzuat ve rehberler” sayfası (`mevzuat/`): resmî kaynaklı mevzuat dizini, Türkçe arama, KEMT ve yolcu muafiyeti rehberleri, değişiklik kaydı ve 30 günden eski kontrol uyarısı. `scripts/import-mevzuat.py` resmî metni madde madde içeri alır. 3065 m.21 bağlantıları özelge sayfası yerine kanun sayfasına düzeltildi (kemt/index.html hariç).
- KEMT hesap penceresinde eşya adı havuzdaki bir kayıtla eşleşince GTİP, birim, adet × birim kıymet ve standart ithalat dolar; oranlar yalnız aynı vergiye esas tarihte doldurulur. Elle doldurulmuş GTİP veya kıymet ezilmez; TRT bandrolü ve kültür kesintisi otomatik 0 yapılmaz.
- KEMT’te Kaydet’e basınca uygun kalem ürün havuzuna otomatik eklenir; ayrı “Havuza kaydet” düğmesi kaldırıldı. Aynı ad ve tarihli kayıt çoğaltılmaz veya ezilmez. Uygun olmayan kalem belgeye yine kaydedilir; nedeni durum satırında görünür.
- KEMTV hesap penceresinden “Ürün havuzuna kaydet”: standart ithalat, adet birimi ve oranla hesaplanan GV/İGV/ÖTV/KDV olan kalem, birim kıymeti ve oran kaynaklarıyla havuza alınır. Kayıt, havuzdan yeniden üretildiğinde aynı vergi tutarlarını vermiyorsa saklanmaz. Sepete ekleme kuralı (yalnız aynı vergiye esas tarih) değişmedi.
- GTİP aramasında tarihli, kaynaklı pilot oranlar; KEMT’te aynı kayıtlarla hesap ve manuel giriş.
- 8516.32 alt kodlarında standart nispi ÖTV/KDV, sigara ve malt birasında ayrı asgari maktu yöntemleri.
- KEMT’te doğrulanmış salt maktu TL/birim hesabı ve Alkol/Tütün’de ölçü birimi seçimi.
- GV/İGV çift satırları 17.12.2026 için yeniden doğrulandı. Çay kayıtlarının kapsamı değişmedi.
- KEMT oran kutusu: yalnız hesabın fiilen uygulayacağı resmî oran yazılır. Sigara/bira ÖTV’si bileşik olduğundan (nispi + asgari maktu + maktu) kutuya yazılmaz; standart ithalat matrahı kapalıyken nispi ÖTV ve KDV oranı da yazılmaz. Kayıt yoksa kutu boş kalır, sıfır sayılmaz.

## 16.12.2026
- GV, İGV, çay EMY ve ÖTV artık ortak tarih kilidine bağlı değil.
- 3350 ve 3351 sayılı kararların Ticaret Bakanlığı tablolarında pilot satırları yeniden kontrol edildi: 15–16.12.2026. Bu, verginin yasal başlangıç/bitiş tarihi değildir.
- ÖTV: 11489 sayılı karar (sigara, yürürlük 03.07.2026) ve 12129 sayılı karar (malt birası, yürürlük 13.12.2026) 2026 sonuna kadar pilot kapsamındadır. Ocak dönemi yeniden doğrulanmalıdır.
- Doğrulama kapsamı dışında kalan vergi otomatik sıfırlanmaz; diğer vergilerin hesabı devam eder. Tamamlanmayan toplam koşullu kalır ya da gösterilmez.

## Geliştirme dalı · 15.12.2026
- Görünen ad: Gümrük Muayene Asistanı.
- Tarihli sigara ve malt birası ÖTV pilotu; doğrulanmamış oranlar ve toplamlar gösterilmez.
- “Diğer Ülkeler” sütunu politikası, sade form ve bağımlılıksız otomatik testler.
