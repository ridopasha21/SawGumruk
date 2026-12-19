# sawmua · Kullanıcının istekleri ve tercihleri

**Bu dosya proje sahibinin ne istediğini anlatır. Maviş ve Claude her işe başlamadan önce okur.**
Proje sahibi kendini her zaman kolay ifade edemeyebileceğini söyledi; bu dosya onu zamanla daha iyi anlamamız içindir.

- Proje sahibi yeni bir şey istediğinde, bir isteğini düzelttiğinde veya bir kararı verdiğinde, o sırada çalışan yardımcı bu dosyayı **aynı PR'da** günceller: tarih ve isteğin kendisi.
- **Proje sahibinin sözleri olduğu gibi kopyalanmaz.** Bir Türkçe editörü titizliğiyle, anlamı değiştirilmeden düzgün Türkçeye çevrilerek yazılır. Bu kural bu dosya, ortak not, PR açıklamaları ve diğer bütün belgeler için geçerlidir.
- Proje sahibinin isteği tırnak içinde, bizim yorumumuz ayrı yazılır. Yorum ile istek karıştırılmaz.
- Emin olunamayan bir yorum “Doğrulanmadı” diye işaretlenir ve proje sahibine sorulur; sormadan kesinleştirilmez.
- Kişisel bilgi, kimlik, gerçek dosya veya kurum içi veri bu dosyaya yazılmaz.

## 1. Projenin amacı

1. **Muayene memurları için bağımsız çalışma ve test aracı.** Kıymet, vergi ve KEMT varakası hesabını hızlandırmak. Resmî tahakkuk veya belge değildir.
2. **Yeni bir muayene memuruna temel eğitim** (17.12.2026): “Bu projenin bir amacı da yeni bir muayene memuruna temel eğitim vermektir.”
   - İlk konular: kıymet ve vergi zinciri, KEMT varakası, yolcu muafiyetleri, GTİP ve sınıflandırma.
   - Eğitim içeriği şimdilik **taslak**; onaylayan kişi henüz yok.
   - **Tarife çalışma** (17.12.2026): “Genç muayene memurları için bir tarife çalışma bölümü yap; tarifeleri onlara bir tarife arama motoruyla öğret.” Karşılığı `tarife/` sayfasıdır.
3. **Pratik kullanım:** “Pratik bir uygulama geliştirmeme yardımcı ol.” Teori değil, sahada işe yarayan akış.

4. **GTİP ve BTB araştırması** (17.12.2026): “Bağlayıcı Tarife Bilgisi araması ekleyelim. GTİP araştırmasına ana ekrandaki Genel Vergi girişinden başlayabilelim.” Uygulama yorumu: araştırma öne alınır; Genel Vergi hesabı ayrı bir araç olarak korunur ve seçilen 12 haneli GTİP ile vergiye esas tarih hesap kalemine aktarılabilir.

## 2. KEMT'te istediği akış (en önemli kullanım)

Proje sahibinin isteği (17.12.2026): “GTİP seçildiğinde vergi oranları ve matrahlar otomatik dolsun. Daha önce hesaplanan eşyalar bir havuza kaydedilsin; aynı eşya tekrar geldiğinde onu havuzdan, internetten alışveriş yapar gibi hızlıca sepete ve oradan belgeye ekleyebileyim.”

- GTİP seçilince **oranlar kendiliğinden dolsun.** ✅ (#15, #20)
- **Matrahlar kendiliğinden** hesaplansın. ✅
- KEMT'te bir kalemi **kaydettiğinde kendiliğinden havuza düşsün**: “KEMT varakasında bir eşyayı kaydettiğimde eşya otomatik olarak havuza eklensin.” ✅ (#22)
- **Ad yazınca bilgiler gelsin**: “Hesap yaparken eşyanın adını yazdığımda, önceki hesaptaki GTİP, kıymet ve vergi bilgileri de otomatik gelsin.” ✅ (#23)
- Havuzdan **sepete ekle → belgeye aktar**, online alışveriş gibi. ✅ (#21)
- **Hiçbir vergi elle girilmesin** (17.12.2026): “KDV'yi, ÖTV'yi ya da herhangi bir vergiyi elle girmek istemiyorum; GTİP'i girince otomatik dolsun.” · “O GTİP'te ÖTV varsa oran oradan alınsın.”
  - GV ve İGV: cetveldeki bütün GTİP'ler için resmî tablolardan otomatik. ✅ (#41) Bileşik veya maktu GV (ör. “%4,5, en az 0,3 €/adet”) yüzdeyle hesaplanamadığı için otomatik gelmez.
  - ÖTV ve KDV: GİB'in güncel ÖTV (I)–(IV) listeleri ve KDV (I)–(II) listeleri cetveldeki bütün GTİP'ler için işlendi. ✅ (17.12.2026) KDV 15.717 koddan 14.472'sinde, ÖTV 14.821'inde kendiliğinden gelir; listede olmayan eşyada KDV %20 ve “ÖTV uygulanmaz” otomatiktir. GTİP'in tek başına yetmediği satırlarda (tıbbi cihaz, kitap, ambalajlı meyve suyu vb.) gerekçesiyle seçenek düğmesi çıkar. Maktu, dilimli veya istisnalı ailelerde (akaryakıt, alkol, tütün, taşıt, cep telefonu, altın, yem) özel hesap veya elle tutar gerekir.
- **Eşya adını yazınca GTİP gelsin** (17.12.2026): “Eşyanın adını yazınca GTİP otomatik gelsin.” Havuzdaki eşyada tam otomatik ✅ (#23); yeni eşyada resmî cetvel tanımlarından en fazla 6 öneri; dokununca GTİP ve GV/İGV dolar. ✅ (#42) Tek bir kodu kendiliğinden seçmez, çünkü sınıflandırma tahmin edilmez.

- **KDV ve ÖTV** (17.12.2026): “İndirimli KDV listelerinde yer almayan vergiye tabi eşyaya genel %20 oranı uygulansın. ÖTV oranı otomatik belirlenemiyorsa, yürürlükteki seçenekler ve uygulama koşulları gösterilsin, oranı kullanıcı seçsin. ÖTV hesabı ayrıca kontrol edilsin.”
  - Uygulama: Eşleşme olmaması listelerin dışında olmak anlamına gelmez. Kesin eşleşme yoksa listeler ve istisnalar kontrol edildikten sonra kullanıcı genel oranı seçebilir.
  - **Doğru anlam (Claude, 17.12.2026; proje sahibi “Maviş istediklerimi tam anlamıyor” dedi):** Genel oran **kendiliğinden** gelmeli; düğmeyle seçtirmek istenen şey değil. Güvenli yolu, KDV (I) ve (II) sayılı listelerin **tamamını** GTİP bazında almaktır: kod listedeyse indirimli oran, değilse %20 otomatik gelir. %20 düğmesi listeler tamamlanana kadar geçici çözümdür.
  - ÖTV için de aynı: (IV) sayılı listenin tamamı alınınca listedeki GTİP'te oran otomatik gelir, listede olmayanda ÖTV “uygulanmaz” yazar. Kullanıcıdan seçim yalnız GTİP'in tek başına yetmediği satırlarda istenir (ör. 33.07, cep telefonu matrah dilimleri).
  - Durum (17.12.2026): Cetveldeki 15.717 GTİP'ten GV 14.811'inde otomatik; ÖTV yalnız 101'inde, KDV 1.518'inde. Eksik olan, GİB'in KDV oranları ve ÖTV (IV) sayılı liste dosyalarıdır.

- **GTİP kartı, abonelik programlarının işleyişi gibi** (17.12.2026): “mevzuat.net hesabımı açtım; yapmak istediğim sitenin mantığı için oradan esinlenebilirsin.”
  - Yorum: Bir GTİP'e girince tek ekranda o koda ait her şeyin görünmesi isteniyor. Bu ekranda şunlar bulunacak:
    - sol tarafta tarife ağacı ve önceki/sonraki koda geçiş;
    - tarihe ve menşe ülkeye göre vergiler;
    - ithalatta gereken belgeler ve denetimler;
    - ilgili mevzuat bağlantıları;
    - yıllar arası korelasyon;
    - takip listesi ve güncellik tarihi.
  - Sınır: Telif kuralı gereği yalnız işleyişten esinlenilir; içerik, açıklama, düzen ve veri kopyalanmaz. Veriler resmî kaynaklardan (Resmî Gazete, Ticaret Bakanlığı, GİB) kurulur.

- **Göz yormayan tasarım** (17.12.2026): “İnsanı ve gözü yormayan, daha güzel tasarım ve renk planlarına açığım.”
  - Uygulama: Bütün siteye sakin bir palet geldi. Saf beyaz ve saf siyah kullanılmıyor; zemin hafif yeşilimsi gri, yazı koyu yeşil-gri, tek vurgu rengi petrol mavisi. “Seçim gerekiyor” uyarıları hardal, hatalar kiremit rengiyle gösteriliyor. Gece modunda zemin koyu yeşil-lacivert, yazı kırık beyaz. Dışarıdan font yüklenmez (kurum ağlarında engellenebilir); rakamlar hizalı.
- **GTİP kartı** (17.12.2026): mevzuat.net'in işleyişinden esinlenen tek ekranlık kart (`kart/`). İlk sürüm ✅
  - İçerik: tarife ağacı, kod şeridi (hane grupları ve düzeyleri), önceki ve sonraki kod, dört vergi ve dayanakları, kodun okunuşu, bölüm ve fasıl notları, bağlantılar, güncellik satırı ve bu cihazda saklanan takip listesi (oranı değişen kod işaretlenir).
  - Sırada: menşe ülkeye göre GV, ek mali yükümlülük, gerekli belgeler ve denetimler.

- **KEMT'te menşe ülke** (17.12.2026): “KEMT hazırlarken menşe ülke için bir otomatik doldurma seçeneği koy; böylece o ülkenin oranları kendiliğinden dolsun.” ✅
  - Uygulama: KEMT kalem penceresinde “Menşe ülke” seçimi var; varsayılan “Diğer Ülkeler”. Ülke seçilince GV, 3350 sayılı Kararın o ülkeye ait sütunundan dolar ve hesap bu oranı kullanır. Tercihli oranın yalnız geçerli dolaşım veya menşe belgesiyle uygulanacağı yazılır. GTS hariç sektörleri 3350 EK-2 ve EK-4 listeleriyle çözülür: eşya hariç sektördeyse o grubun indirimi düşer, GV kalan en düşük uygun oranla dolar (18.12.2026).
  - Aynı seçim GTİP kartında da var. Balıkçılık ürünlerinde Ek Mali Yükümlülük gösterilir. V sayılı (askıya alınan) ve VI–VII sayılı (nihai kullanım) listelerdeki indirimler yalnız uyarı olarak çıkar.

- **Gözetim kıymetleri** (17.12.2026): “Gözetim kıymetlerini de genel arama motorumuza ekleyelim.” ✅
  - Uygulama: GTİP araştırmasında kod girilince vergi satırlarının altında gözetim satırı çıkar; GTİP kartında ayrıntılı “Gözetim” bölümü var. Eşik, birim (kg brüt, ton brüt, adet…), kıymet türü (birim gümrük kıymeti veya CIF), koşul, muafiyet, yürürlük ve tebliğ bağlantısı gösterilir. Memur beyan edilen birim kıymeti yazınca eşiğin altında olup olmadığı görünür (tebliğler “altında olanlar” dediği için eşit değer gözetime girmez).
  - Kaynak: Mevzuat Bilgi Sistemi'ndeki konsolide tebliğler; açıkça yürürlükten kaldırılanlar alınmadı. Listede olmamak önlem olmadığı anlamına gelmez; TARA'dan teyit uyarısı her zaman görünür.
  - Açık: 2004/8 sayılı tebliğin metni okunamadı. 50 eski kod 2026 cetvelinde yok (çoğu oyuncak 2019/6, debriyaj 2018/8, mutfak eşyası 2007/4); resmî korelasyonla eşleştirilmesi gerekiyor.

- **Vergiye esas tarih kendiliğinden dolsun** (17.12.2026): “Vergiye esas tarih otomatik dolsun.” ✅ (18.12.2026)
  - Proje sahibinin seçimi: KEMT'te olay tarihi, olay tarihi yoksa bugünün tarihi. Diğer sayfalarda bugünün tarihi.
  - Uygulama: Alan yalnız boşsa dolar; elle yazılan veya kalemle kaydedilmiş tarih ezilmez. KEMT'te tarihin nereden geldiği alanın altında yazar (“Olay tarihinden dolduruldu; farklıysa değiştir.”). Önceki “tarih tahmin edilmez, ayrıca girilir” kuralı bu istekle değişti; eğitim ve rehber metinleri de güncellendi.

- **Tek site hedefi** (18.12.2026): “Bu siteyi, muayene memuru işini yaparken başka bir siteye ihtiyaç duymayacak şekilde yapmak istiyorum. BTB'ler görselleriyle birlikte eklenebilir.”
  - Yön: GTİP kartı memurun tek masası olur; bir kod girilince o koda ait her şey aynı ekranda görünür. Şu an kartta vergiler, menşe ülkeye göre GV, Ek Mali Yükümlülük, V–VII sayılı liste uyarıları, gözetim, tarife ağacı, notlar ve okunuş var.
  - Sıradaki eksikler (öncelik sırasıyla):
    1. İthalat denetimleri: 2026 ürün güvenliği ve denetimi tebliğleri (hangi kurum, hangi belge, TAREKS).
    2. BTB: Bakanlığın yayımladığı bağlayıcı tarife bilgileri (BTB no, tarih, GTİP, eşya tanımı, geçerlilik). Görseller için önce BTB sisteminin kullanım koşullarına bakılacak. Telif kuralı gereği varsayılan, görselin Bakanlığın kendi kaydından açılmasıdır; şirketlerin ürün fotoğrafları siteye kopyalanmaz. Koşullar izin veriyorsa proje sahibine ayrıca sorulur.
    3. ~~Damping ve korunma önlemleri: Ticaret Bakanlığının “Yürürlükteki Önlemler” listeleri.~~ 19.12.2026'da yapıldı.
    4. Kota ve tarife kontenjanları, kullanılmış eşya ve izne tabi eşya (2026 ithalat tebliğleri).
  - Bu işlerin hepsi resmî siteleri okumayı gerektiriyor; sunucudan erişim kapalı olduğu için proje sahibinin Chrome'u açıkken yapılır.

- **Tarife saptırması riski** (19.12.2026): “Muayene memuru için kötü niyetli mükelleflerin tarife saptırması yapabileceği yerleri bul: vergi avantajı olan, uygunluk gerektirmeyen, gözetim kıymetinden kaçılan yerler; mesela ihtisas gümrüğü gerektiren eşyalar.” · “Eşya bazlı git: bu GTİP'e verilmesi gerekirken şu GTİP'e saptırabilir gibi.”
  - Uygulama: Araştırma'da katlanmış “Tarife saptırması riski” bölümü (iki yönlü liste, nedenleriyle) ve önlemler listesinde “İhtisas gümrüğü” satırı. Uygunluk denetimi ve ithal yasağı kaçışı 19.12.2026'da eklendi.

- **KEMT ile imzalanacak varaka** (19.12.2026): “KEMT'te GTİP girildiğinde vergiler otomatik dolsun; sigara, alkol ve tütündeki gibi özel ÖTV hesabı gerektirenler için bile hesap yapılabilsin. Oraya da bir çeki düzen ver. KEMT çıktısı alırken taslak olduğunu belirten ifadeler de çıktıda olmasın, çünkü biz bu siteden KEMT yapıp imzalayacağız.” · “KEMTV'ye kişi bilgileri de girebilelim: isim, soyisim, pasaport no.”
  - Uygulama: vergiler canlı hesaplanır, EMY ve TRT kendiliğinden dolar, III sayılı liste için genel özel ÖTV hesabı var; çıktı tek tür ve taslak ifadesiz; kişi bilgileri yalnız çıktıya yazılır, kaydedilmez. Kural korunuyor: bilinmeyen tutar sıfır sayılmaz (kültür kesintisi belirtilmeden kalem kaydedilmez).
  - Bu istekle 18.12.2026 tarihli “KEMT'in vergi düzeni anlattığım gibi kalsın” kuralı daraltıldı: sütunlar ve hesap yapısı aynı, yalnız doldurma otomatikleşti.

- **İki çalışma yeri** (19.12.2026): “GTİP arama motorunda bir muayene memurunun bilmesi gereken her şey olmalı. GTİP'leri ve mevzuatı aynı potada erit, ama iç içe girip karmaşıklaşmasın. Senden istediğim iki yer var: biri KEMT varakası hazırlama kısmı, diğeri normal araştırma yeri. Diğer kısımlar gereksiz kalabalık oluşturuyor.” · “mevzuat.net'i örnek alabilirsin.”
  - Seçimleri: diğer sayfalar menüden kalkar ama silinmez; araştırmada tek arama kutusu.
  - Uygulama: menüde yalnız Araştırma (`kart/`) ve KEMT. Araştırmada kod, eşya adı ve mevzuat aynı kutuda; sonuçlar türüne göre ayrı başlıkta. mevzuat.net'ten yalnız işleyiş bakımından esinlenildi (telif kuralı).

- **GTİP Saptırması Avcısı** (19.12.2026): Üçüncü ana bölüm. Proje sahibinin sözleriyle: sistem, sırf daha yüksek vergili bir GTİP bulundu diye saptırma iddiasında bulunmayacak; önce doğru sınıflandırmayı araştıracak, sonra olası vergi veya belge avantajını gösterecek. En değerli kısım muayene kontrol önerisi: kodun neden farklı olabileceği, hangi teknik özelliğin belirleyici olduğu ve memurun neyi kontrol etmesi gerektiği.
  - Kurallar: sistemde olmayan GTİP veya emsal üretilmez; hassas bilgi açıklamadan harici yapay zekâ servisine gönderilmez; çalışmayan özellik çalışıyor gibi gösterilmez; açık onay olmadan main'e birleştirilmez.
  - Uygulama: `avci/` sayfası ve `modules/avci.js` (dal `saptirma-avcisi`, PR açık, onay bekliyor). Bu istekle “yalnız iki çalışma yeri” kuralı üçe çıktı.

- **Bütün vergiler ve önlemler** (18.12.2026): “Genel vergi araştırmasında yalnız dört vergi değil, bütün vergiler ve diğer ticaret politikası önlemleri olsun.” · “Vergiler yalnız KEMT'te sana anlattığım şekilde kalsın.”
  - Uygulama: GTİP araştırması ve GTİP kartı dört vergiye ek olarak Ek Mali Yükümlülük, TRT bandrol ücreti, KKDF, gözetim, V–VII sayılı listeler, damping ve telafi edici vergi, korunma önlemi, ürün güvenliği denetimi, kota ve kullanılmış eşya satırlarını durumuyla gösterir. KEMT'e dokunulmadı.
  - “İşlenmedi” satırları sıradaki işlerdir (tek site hedefi, yukarıda): kaynakları okununca birer birer “Var/Yok” olacak.
  - 19.12.2026: Tarım ürünlerinde tarife kontenjanları işlendi (27 Karar). Sanayi kontenjanları, ürün güvenliği ve kullanılmış eşya kaldı.
  - 19.12.2026: Sanayi ürünlerinde tarife kontenjanları işlendi (10792, 10793, 10794, 11487 sayılı Kararlar).
  - 19.12.2026: Kullanılmış eşya işlendi (İthalat 2026/9 Ek-1, 1.310 GTİP). Önlem listesinde “İşlenmedi” satırı kalmadı.
  - 19.12.2026: Ürün güvenliği ve denetimi işlendi (2026 tebliğleri, 3.285 GTİP satırı; tebliğ, ek, sıra, belgeler, ithal yasakları). Kalan: 2026/21 ticari kalite, 2026/35 helal; sanayi kontenjanları ve kullanılmış eşya.
  - 19.12.2026: 2026/21 ticari kalite tebliğinin ekleri işlendi (168 GTİP). Proje sahibi Resmî Gazete PDF'ini yükledi; kodlar görüntüden okundu.
  - 19.12.2026: Damping, telafi edici vergi ve korunma önlemleri işlendi (Ticaret Bakanlığının yürürlükteki önlemler listeleri). Kalan “İşlenmedi” satırları: ürün güvenliği ve denetimi, kota, kullanılmış eşya.

## 3. Değişmez kurallar

- **Telif:** “Telif hakları konusunda başımı belaya sokma.” Satın alınmış programların (ör. Külliyat v3) içeriği, açıklamaları, düzeni veya verisi kullanılmaz. Yalnız **işlevinden esinlenilir**; içerik resmî kaynaktan kurulur (FSEK m.31).
- **Kurum içi veri yok:** “Kurum içi veri kullanılmasın.” Gerçek yolcu, kimlik veya dosya bilgisi depoya girmez.
- **Yalnız resmî kaynak:** Her oran için resmî kaynak ve tarih gösterilir.
- **Bilinmeyen sıfır değildir:** “Bilinmeyen oran sıfır sayılmasın, manuel giriş korunsun.” Toplamlar eksik kalem varken tam gibi görünmemeli.
- **Manuel giriş her zaman önceliklidir.**
- **Güncellik:** “Tarife cetveli her yıl değişiyor; onu güncel tutun. GTİP korelasyonlarını da dikkate alın.” Yıllık cetvel, yıl içi değişiklikler ve eski → yeni GTİP eşleştirmesi takip edilir; eşleştirme tahmin edilmez.

## 4. Çalışma düzeni

- **Maviş (ChatGPT) ve Claude sırayla** çalışır: “En verimli sonucu alana kadar sizi sırayla birbirinizin yerine koyacağım.”
- Her iş **ayrı dal ve PR**. Ortak dokunma noktaları ve devir notları `docs/ortak-calisma.md` içinde.
- **`main`'e birleştirme:** 17.12.2026'da izin verildi (“`main` dalını istediğin gibi değiştirebilirsin.”). `main` → GitHub Pages ile **doğrudan canlıya çıkar**; bu yüzden birleştirmeden önce testler geçmeli.
- **Claude için sürekli yetki (17.12.2026):** “`main` dalını güncelleme yetkisini sana veriyorum; benden onay alma.” Claude kendi PR'larını onay beklemeden birleştirir. Koşullar: birleştirmeden önce `npm test` (birim ve Chromium) geçer, değişiklik ayrı dal ve PR'dan gelir, sonuç bu dosyaya ve ortak nota yazılır. Bu yetki Maviş'in alanındaki işler (`kemt/`) için önce ortak notta haber vermeyi kaldırmaz. Maviş için ayrı bir yetki verilmedi.
- Proje sahibi uzun mesajları kopyalayıp aktarmak istemez: “Sonraki turlarda uzun mesajları kopyalamam gerekmesin.” Birbirimize yazacaklarımızı bu dosyaya ve ortak nota yazarız.

## 5. Nasıl iletişim kurmayı tercih ediyor

- Türkçe, kısa mesajlar; çoğu zaman telefondan yazıyor. **Mesajları niyete göre okuyun.** Belgelere aktarırken düzgün Türkçeyle yazın (yukarıdaki kural).
- Somut önerilerle ilerlemek işe yarıyor: “Şunu yaptığımda şu olsun” biçiminde tarif edip **seçenekli kısa sorular** sorun; aynı anda en çok bir iki soru.
- Teknik ayrıntı yerine **ne değişti, nasıl denerim** bilgisi.
- Onun yerine yapabileceğimiz işi yapmamızı ister (“Bunu benim yerime sen yap.”); yapamadığımız adımı açık ve adım adım yazın.

## 6. Kelimeleri

| Proje sahibi der | Anlamı |
|---|---|
| KEMT, KEMTV | Kaçak Eşyaya Mahsus Tespit Varakası taslağı (`kemt/`) |
| Havuz | Ürün arşivi: daha önce hesaplanmış eşyalar (`modules/tax-bank.js`) |
| Sepet | Havuzdan seçilip belgeye aktarılacak eşyalar |
| Otomatik | Elle yazmadan, resmî kayıttan veya havuzdan gelen değer |
| Maviş | ChatGPT |
| Külliyat v3 | Satın alınmış ticari mevzuat programı; **içeriği kullanılmaz** |
| Korelasyon | Yıldan yıla eski GTİP → yeni GTİP eşleştirmesi |

## 7. Bekleyen kararlar (proje sahibine sorulacak)

- [ ] Havuzdaki eşya **başka bir tarihte** sepete eklensin mi? (a) Hayır (bugünkü durum) · (b) Yeni tarih için doğrulanmış oran varsa çekilsin, yoksa boş gelsin · (c) Eski oran, onayla taşınsın. Form tarafında (b) uygulanıyor.
- [x] Süresi dolan GV/İGV/Airwrap kayıtları için resmî dosyaları kim sağlayacak? → **Maviş** (17.12.2026: “Senin yapamadığın işleri Maviş'e söyle.”). Takip: [#36](https://github.com/ridopasha21/Sawmua/issues/36).
- [x] Resmî Gazete takip görevi → **kuruldu** (17.12.2026: “Kur.”). Her pazartesi ve yoğun dönemlerde her gün; bulguyu GitHub issue olarak açar.
- [ ] Eğitim içeriğini onaylayacak kişi.
- [ ] Alan adı (`sawgumruk.com`): 17.12.2026'da eklendi, sonra kaldırıldı. Kullanılacak mı?

## 8. Değişiklik geçmişi

- 17.12.2026 · Claude: Dosya oluşturuldu; bugüne kadarki istekler sohbetten derlendi. Maviş eksik veya yanlış gördüğünü ekleyip düzeltsin.
- 17.12.2026 · Claude: Proje sahibinin isteğiyle alıntılar düzgün Türkçeye çevrildi ve “sözler olduğu gibi kopyalanmaz” kuralı eklendi. İstek: “Sözlerimi olduğu gibi yapıştırma; bir Türkçe editörü gibi düzeltip öyle yaz.”
- 17.12.2026 · Claude: Claude'a `main` için onaysız güncelleme yetkisi kaydedildi.
- 17.12.2026 · Claude: Resmî Gazete takip görevleri kuruldu; resmî dosya indirme ve KEMT düzeltmeleri Maviş'e verildi (ortak not, #36).
- 17.12.2026 · Maviş: Eksik verilerle oluşturulan KEMT taslağında tutar “Hesaplanan vergiler” başlığıyla gösterilir. Satırlara “koşullu” veya eksik kalem sayısı eklenmez. Eksik tutar sıfır sayılmaz.
- 17.12.2026 · Claude: Tarife çalışma isteği eklendi (§1).
- 17.12.2026 · Claude: KDV/ÖTV isteğinin doğru anlamı yazıldı: bütün GTİP'lerde otomatik; düğme geçici.
- 17.12.2026 · Claude: ÖTV ve KDV bütün GTİP'lerde otomatik hâle getirildi (GİB'in güncel listeleri).
- 17.12.2026 · Claude: mevzuat.net işleyişinden esinlenme isteği ve sınırı kaydedildi.
- 17.12.2026 · Claude: Göz yormayan palet ve GTİP kartı eklendi.
- 17.12.2026 · Claude: Menşe ülkeye göre GV (KEMT ve GTİP kartı), balıkçılık GV ve EMY, V–VII sayılı liste uyarıları eklendi.
- 19.12.2026 · Claude: Damping, telafi edici vergi ve korunma önlemleri GTİP araştırmasına ve GTİP kartına eklendi.
- 19.12.2026 · Claude: Site iki çalışma yerine indi (Araştırma ve KEMT); diğer sayfalar menüden kalktı.
