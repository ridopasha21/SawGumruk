// Yeni muayene memurları için temel eğitim. Metinler SAW GÜMRÜK'ün kendi anlatımıdır; depoda doğrulanmış
// notlardan ve resmî mevzuattan özetlenmiştir. Kitap, dershane veya ticari program metni kullanılmaz.
// durum: 'taslak' → deneyimli bir memur onaylayana kadar her sayfada uyarı gösterilir.
// Alıştırmaların cevapları burada yazılmaz; modules/egitim.js uygulamanın hesap motoruyla hesaplar.
// Örnek oranlar öğretim içindir; güncel oran her zaman TARA ve resmî kaynaktan doğrulanır.

export const ORNEK_TARIH = '2026-12-17';

export const KONULAR = Object.freeze([
  {
    id: 'kiymet-vergi', baslik: 'Kıymet ve vergi zinciri', durum: 'taslak', kontrol: '2026-12-17',
    hedefler: ['İthalatta CIF, ihracatta FOB esasını bilmek', 'GV, İGV, ÖTV ve KDV matrahlarının sırasını kurmak', 'Bilinmeyen vergiyi sıfır saymamak'],
    dersler: [
      { baslik: 'Kıymet: CIF ve FOB', metin: 'FOB, eşyanın yükleme limanındaki bedelidir. CIF, buna navlun (taşıma) ve sigortanın eklenmiş hâlidir. Gümrüklenmiş değer hesabında ithalatta CIF, ihracatta FOB esas alınır.', dayanak: [{ belge: '5607', madde: '2/1-b' }] },
      { baslik: 'Gümrük vergisi ve ilave gümrük vergisi', metin: 'GV ve İGV, ithalatta CIF kıymet üzerinden yüzde olarak hesaplanır. Oran, eşyanın GTİP’ine ve menşeine göre değişir; bu uygulama yalnız “Diğer Ülkeler” sütununu kullanır. Tercihli menşe, muafiyet ve İGV tavanı ayrıca incelenir.', dayanak: [{ belge: '3350' }, { belge: '3351' }] },
      { baslik: 'ÖTV ve KDV matrahı', metin: 'Standart nispi örnekte ÖTV matrahı = CIF + GV + İGV (+ varsa matraha giren diğer unsurlar ve TRT bandrolü). KDV matrahı = ÖTV matrahı + ÖTV. Sıra önemlidir: her vergi kendinden öncekilerin üzerine kurulur. Alkol ve tütünde asgari maktu ve maktu vergi gibi özel yöntemler vardır.', dayanak: [{ belge: '4760', madde: '11' }, { belge: '4760', madde: '12' }, { belge: '3065', madde: '21' }, { belge: 'genelge-2015-13' }] },
      { baslik: 'Bilinmeyen sıfır değildir', metin: 'Bir verginin oranı veya uygulanıp uygulanmadığı bilinmiyorsa tutar boş kalır; sıfır yazılmaz. Sıfır, “bu vergi uygulanmıyor” diye açıkça doğrulandığında girilir. Eksik vergi varken gümrüklenmiş değer kesinleşmez.', dayanak: [{ belge: '5607', madde: '2/1-b' }] },
    ],
    alistirma: { id: 'airwrap-cif', tur: 'vergi-zinciri',
      senaryo: 'Yurt dışından getirilen 1 adet saç şekillendirme cihazı (GTİP 8516.32.00.00.19). FOB 10.000 TL, navlun 700 TL, sigorta 300 TL. TRT bandrolü ve kültür kesintisi bu örnekte uygulanmıyor (doğrulandı: 0). Örnek oranlar: GV %2,7 · İGV %30 · ÖTV %6,7 · KDV %20.',
      girdi: { gtip: '8516.32.00.00.19', fob: '10000', navlun: '700', sigorta: '300', oranlar: { gv: '2.7', igv: '30', otvTotal: '6.7', kdv: '20' } } },
    sorular: [
      { soru: 'İthalatta gümrüklenmiş değerin kıymet esası hangisidir?', secenekler: ['FOB', 'CIF', 'Fatura bedeli', 'Piyasa satış fiyatı'], dogru: 1,
        aciklama: 'İthalatta CIF (FOB + navlun + sigorta), ihracatta FOB esas alınır.', dayanak: [{ belge: '5607', madde: '2/1-b' }] },
      { soru: 'Standart nispi örnekte KDV matrahına aşağıdakilerden hangisi eklenir?', secenekler: ['Yalnız CIF', 'CIF + GV', 'ÖTV matrahı + ÖTV', 'Yalnız ÖTV'], dogru: 2,
        aciklama: 'KDV matrahı, ÖTV matrahının üzerine hesaplanan ÖTV eklenerek bulunur.', dayanak: [{ belge: '3065', madde: '21' }, { belge: 'genelge-2015-13' }] },
      { soru: 'Bir eşya için TRT bandrolünün uygulanıp uygulanmadığını bilmiyorsun. Ne yaparsın?', secenekler: ['0 yazarım', 'Boş bırakır, kapsamı kontrol ederim', 'KDV oranını kullanırım', 'GV tutarını yazarım'], dogru: 1,
        aciklama: 'Bilinmeyen tutar sıfır sayılmaz. Kapsam doğrulanır; uygulanmıyorsa açıkça 0 girilir.', dayanak: [{ belge: '3093', madde: '4/a' }, { belge: 'genelge-2015-13' }] },
    ],
  },
  {
    id: 'kemt', baslik: 'KEMT varakası', durum: 'taslak', kontrol: '2026-12-17',
    hedefler: ['Kalem bilgisini eksiksiz kaydetmek', 'Vergiye esas tarihi kontrol etmek', 'Taslak ile resmî belgeyi ayırmak'],
    dersler: [
      { baslik: 'Kalem bilgisi', metin: 'Her kalem için eşya cinsi, miktar ve birim yazılır. GTİP biliniyorsa 12 hane girilir; kısa numara kesin GTİP sayılmaz. Aynı eşya sonradan tekrar gelirse ürün havuzundan aynı bilgilerle eklenebilir.', dayanak: [{ belge: '10781' }, { belge: 'tara' }] },
      { baslik: 'Vergiye esas tarih', metin: 'Oranlar vergiye esas tarihe göre seçilir. KEMT’te bu alan olay tarihiyle, olay tarihi yoksa bugünün tarihiyle kendiliğinden dolar. Memur tarihi kontrol eder, doğru değilse değiştirir. Aynı eşya farklı tarihte farklı orana tabi olabilir.', dayanak: [{ belge: '4458' }] },
      { baslik: 'Hesapla, sonra kaydet', metin: 'Önce “Hesapla” ile matrah ve tutarlar görülür; eksik kalem (ör. bandrol, kültür kesintisi) belirtilmeden kaydedilmez. Çıktı taslaktır; resmî varaka veya tahakkuk yerine geçmez.', dayanak: [{ belge: '5607', madde: '2/1-b' }] },
    ],
    sorular: [
      { soru: 'KEMT’te vergiye esas tarih alanı nasıl dolar?', secenekler: ['Tespit tarihinden', 'Olay tarihinden; olay tarihi yoksa bugünün tarihiyle, gerekirse memur değiştirir', 'Fatura tarihinden', 'Hiç dolmaz, boş kalır'], dogru: 1,
        aciklama: 'Alan olay tarihiyle, olay tarihi girilmemişse bugünün tarihiyle kendiliğinden dolar. Oranlar bu tarihe göre seçildiği için memur tarihi kontrol eder ve gerekirse değiştirir.', dayanak: [{ belge: '4458' }] },
      { soru: '8516.32 gibi 6 haneli bir numara KEMT’te nasıl değerlendirilir?', secenekler: ['Kesin GTİP’tir', 'Kısa tarife numarasıdır, kesin GTİP değildir', 'Geçersizdir, kalem silinir', 'Otomatik olarak .00.00.00 tamamlanır'], dogru: 1,
        aciklama: 'Kısa numara taslakta saklanır ama 12 haneli GTİP yerine geçmez; otomatik oran için 12 hane gerekir.', dayanak: [{ belge: '10781' }] },
    ],
  },
  {
    id: 'yolcu', baslik: 'Yolcu muafiyetleri', durum: 'taslak', kontrol: '2026-12-15',
    hedefler: ['Ek-9 miktar sınırlarını bilmek', 'Grup içi toplamı kontrol etmek', 'Ticari ithalatla karıştırmamak'],
    dersler: [
      { baslik: 'Miktar sınırları', metin: 'Bakanlığın yolcu muafiyeti sayfasına göre: çay 1 kg; sigara 600 adet; alkollü içki %22’ye kadar 2 L, %22 üstü 1 L; seçili kıyılmış veya pipo tütünü 250 g. Sınırlar değişebilir; güncel sayfadan teyit edilir.', dayanak: [{ belge: 'yolcu-muafiyetleri' }] },
      { baslik: 'Kontrol yöntemi', metin: 'Her kalem kendi grubunda ölçülür; aynı gruptaki diğer kalemler ve sayfadaki özel koşullar ayrıca kontrol edilir. Bu karşılaştırma ticari ithalat veya 235/3 işlemleriyle birleştirilmez.', dayanak: [{ belge: 'yolcu-muafiyetleri' }, { belge: 'gumruk-yonetmeligi' }] },
    ],
    alistirma: { id: 'yolcu-sinir', tur: 'yolcu',
      senaryo: 'Bir yolcunun beraberinde: 2 karton sigara (her kartonda 10 paket, pakette 20 adet), 1,5 L %40 alkollü içki ve 0,8 kg kuru çay var. Her kalem için muafiyet sınırı içinde mi?',
      girdi: { kalemler: [ { ad: 'Sigara', profil: 'sigara', miktar: '400' }, { ad: 'Alkollü içki (%40)', profil: 'alkol', litre: '1.5', derece: '40' }, { ad: 'Kuru çay', profil: 'cay', miktar: '0.8' } ] } },
    sorular: [
      { soru: '%40 alkollü içkide yolcu muafiyet sınırı nedir?', secenekler: ['2 L', '1 L', '600 mL', 'Sınır yok'], dogru: 1,
        aciklama: '%22’nin üzerindeki alkollü içkilerde sınır 1 L, %22’ye kadar olanlarda 2 L’dir.', dayanak: [{ belge: 'yolcu-muafiyetleri' }] },
      { soru: '2 karton sigara (10 paket × 20 adet) muafiyet sınırını aşar mı?', secenekler: ['Evet, 400 adet sınırı aşar', 'Hayır, 400 adet 600 adet sınırının içindedir', 'Sigarada sınır yoktur', 'Karton başına sınır uygulanır'], dogru: 1,
        aciklama: '2 × 10 × 20 = 400 adet; sınır 600 adettir.', dayanak: [{ belge: 'yolcu-muafiyetleri' }] },
    ],
  },
  {
    id: 'gtip', baslik: 'GTİP ve sınıflandırma', durum: 'taslak', kontrol: '2026-12-17',
    hedefler: ['12 haneli GTİP’in yapısını okumak', 'Cetvelin yıllık ve yıl içi değiştiğini bilmek', 'Öneri ile sınıflandırma kararını ayırmak'],
    dersler: [
      { baslik: '12 hanenin yapısı', metin: 'İlk 2 hane fasıl, ilk 4 hane pozisyon, ilk 6 hane uluslararası alt pozisyondur. 8 haneye kadar Avrupa Birliği Kombine Nomenklatürü ile uyumlu bölüm, son 4 hane ise ulusal istatistik pozisyonudur. Örnek: 8516.32.00.00.19 → 85. fasıl, 85.16 pozisyonu.', dayanak: [{ belge: '10781' }] },
      { baslik: 'Cetvel her yıl yenilenir', metin: 'İstatistik Pozisyonlarına Bölünmüş Türk Gümrük Tarife Cetveli her yıl Aralık sonunda yeni bir kararla yayımlanır ve yıl içinde değişiklik kararları çıkabilir. Bir kod bölünebilir, kaldırılabilir veya tanımı değişebilir. Geçen yılın kodu bu yıl için doğrulanmadan kullanılmaz.', dayanak: [{ belge: '10781' }, { belge: 'tara' }] },
      { baslik: 'Öneri karar değildir', metin: 'Uygulamanın GTİP önerileri cetvelde metin aramasıdır, sınıflandırma kararı değildir. Güncel kod ve vergiler TARA’dan, tereddütte Bağlayıcı Tarife Bilgisi ve izahnamelerden kontrol edilir.', dayanak: [{ belge: 'tara' }] },
    ],
    sorular: [
      { soru: '8516.32.00.00.19 kodunda “85.16” neyi gösterir?', secenekler: ['Fasıl', 'Pozisyon', 'Ulusal istatistik pozisyonu', 'Vergi oranı'], dogru: 1,
        aciklama: 'İlk 2 hane (85) fasıl, ilk 4 hane (85.16) pozisyondur.', dayanak: [{ belge: '10781' }] },
      { soru: 'Geçen yıl kullandığın bir GTİP bu yıl için nasıl kullanılır?', secenekler: ['Aynen kullanılır', 'Bu yılın cetvelinde ve TARA’da doğrulanarak', 'Son iki hanesi silinerek', 'Oranı geçen yıldan taşınarak'], dogru: 1,
        aciklama: 'Cetvel yıllık ve yıl içi değişir; kod ve oran vergiye esas tarihteki cetvelden doğrulanır, eski orandan taşınmaz.', dayanak: [{ belge: '10781' }, { belge: 'tara' }] },
    ],
  },
]);
