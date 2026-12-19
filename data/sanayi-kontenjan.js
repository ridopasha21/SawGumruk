// Sanayi ürünlerinde açılan tarife kontenjanları (2026). Kaynak: Cumhurbaşkanı Kararları (Resmî Gazete),
// konsolide metinler mevzuat.gov.tr'den. Kopyalar scripts/veri/sanayi-kontenjan/.
//  - 10792 (RG 31.12.2025, 33124 3. Mük.; 11484 ile 3815.19.90 satırı 1.7.2026'da kaldırıldı): 1.1.2026–15.2.2027, GV.
//  - 10793 (aynı RG; 11486 ile bazı satırlar 1.7.2026'da değişti, konsolide metinden): 16.2.2026–31.12.2026, GV.
//  - 10794 (aynı RG): 1.1.2026–31.12.2026, İGV; yalnız girdi olarak kullanan sanayiciler. RG görüntüsünden elle aktarıldı.
//  - 11487 (RG 1.7.2026, 33297): 1.7.2026–15.2.2027, GV. RG görüntüsünden elle aktarıldı.
// Dipnot *: vergi yalnız tanımda özellikleri belirtilen ürüne indirilmiştir. (a): yalnız tanımdaki amaç için; nihai kullanım hükümlerine tabidir.
// Kontenjandan yararlanma Ticaret Bakanlığının ithal lisansına bağlıdır; kontenjan dışında İthalat Rejimi Kararındaki vergi uygulanır.
const RG = 'https://www.resmigazete.gov.tr/eskiler/';
const K = {
  10792: { ad: '10792 sayılı Cumhurbaşkanı Kararı', rg: '31.12.2025/33124 (3. Mük.)', url: 'https://www.mevzuat.gov.tr/MevzuatMetin/20.5.10792.pdf', baslangic: '2026-01-01', bitis: '2027-02-15', vergi: 'GV' },
  10793: { ad: '10793 sayılı Cumhurbaşkanı Kararı', rg: '31.12.2025/33124 (3. Mük.)', url: 'https://www.mevzuat.gov.tr/MevzuatMetin/20.5.10793.pdf', baslangic: '2026-02-16', bitis: '2026-12-31', vergi: 'GV' },
  10794: { ad: '10794 sayılı Cumhurbaşkanı Kararı', rg: '31.12.2025/33124 (3. Mük.)', url: RG + '2025/12/20251231M3-5.pdf', baslangic: '2026-01-01', bitis: '2026-12-31', vergi: 'İGV',
    kosul: 'Yalnız eşyayı üretiminde girdi olarak kullanan sanayicilerin ithalatında; ilave gümrük vergisi uygulanmaz.' },
  11487: { ad: '11487 sayılı Cumhurbaşkanı Kararı', rg: '1.7.2026/33297', url: RG + '2026/07/20260701-5.pdf', baslangic: '2026-07-01', bitis: '2027-02-15', vergi: 'GV' },
};
const D11486 = { not: 'Satır 11486 sayılı Kararla (RG 1.7.2026) değiştirildi; 1.7.2026 öncesi için ilk metne bak.' };
// [karar, kodlar (GTP), dipnot, tanım, birim, miktar, oran, {bitis, not}]
const S = [
  [10792, ['2712.20.90'], '*', 'Parafin.', 'Ton', '10.000', '0'],
  [10792, ['2811.19.80.90.19'], '*', 'Ağırlıkça %98,5 veya daha fazla saflıkta fosforöz asit (CAS RN 13598-36-2).', 'Ton', '2.000', '0'],
  [10792, ['2914.19.90'], '*', 'Minimum %99,5 saflıkta asetilaseton (CAS RN 123-54-6): en çok %0,1 asetik asit ve %0,1 su içeren, en çok 15 APHA renk değerinde, kırınma indisi 1,450 ± 0,002, yoğunluğu 0,970–0,975 g/cm3 (20°C).', 'Ton', '1.100', '0'],
  [10792, ['2915.21'], '*', 'Ağırlıkça %99 veya daha fazla saflıkta asetik asit (CAS RN 64-19-7).', 'Ton', '70.000', '0'],
  [10792, ['2915.32'], '*', 'Vinil asetat.', 'Ton', '107.000', '0'],
  [10792, ['2916.12.00.00.13'], '*', 'Butil akrilat (CAS RN 141-32-2).', 'Ton', '65.000', '0'],
  [10792, ['2926.10'], '*,a', '55. fasıl ve 68.15 GTP’li ürünlerin üretiminde kullanılan akrilonitril.', 'Ton', '60.000', '0'],
  [10792, ['2931.90.00'], '*,a', 'Tekstil apreleme malzemesinin hammaddesi olarak kullanılan, ağırlıkça %99 veya daha fazla saflıkta oktametilsiklotetrasiloksan (CAS RN 556-67-2).', 'Ton', '5.000', '0'],
  [10792, ['2932.20.90'], '*', 'Epsilon-kaprolakton.', 'Ton', '800', '0'],
  [10792, ['3804.00'], '*', 'Kuru ağırlığı hesaplandığında %55 veya daha fazla sodyum lignosülfonat içeren sodyum lignosülfonat sulu çözeltisi.', 'Ton', '1.800', '0'],
  [10792, ['3815.19.90'], '*,a', 'Dizel üretiminde organik ve inorganik safsızlıklara karşı kullanılan, tek bileşenler veya set hâlinde ithal edilen katalizör sistemi bileşenleri (seramik malzeme CAS RN 66402-68-4; alüminyum oksit üzerinde desteklenen molibden, nikel, kobalt oksit karışımları vb.; ayrıntı Kararda).', 'Ton', '800', '0',
    { bitis: '2026-06-30', not: '11484 sayılı Kararla 1.7.2026’da kaldırıldı; 1.7.2026’dan itibaren 11487 sayılı Karar.' }],
  [10792, ['3903.30'], '*,a', 'Çamaşır makinesi, bulaşık makinesi ve buzdolabı iç ve dış aksam parçalarının üretiminde kullanılan, kendinden renkli, UV dayanımı ve antistatik özelliklere sahip akrilonitril butadien stiren kopolimeri (gerilme katsayısı, kopma dayanımı, erime akış hızı ve renk değerleri Kararda).', 'Ton', '4.000', '0'],
  [10792, ['3907.29.20'], '*', 'Tolüen diamin ve propilen oksit reaksiyonu sonucu elde edilen polieter polyol (OH 380–415 mg KOH/g, viskozite 15000–20000 mPas).', 'Ton', '2.200', '0'],
  [10792, ['3907.29.20'], '*', 'Sükroz-gliserol ve propilen oksit reaksiyonu sonucu elde edilen polieter polyol (OH 430–470, viskozite 15000–20000 mPas).', 'Ton', '14.500', '0'],
  [10792, ['5902.10.90'], '*,a', 'Her nevi taşıt aracı lastiği üretiminde kullanılmak üzere, ağırlıkça %90–98 poliamid 6, %2–7 resorsinol-formaldehit lateks ve en çok %1 pamuk ipliği içeren lastik kord bezi.', 'Ton', '1.800', '0'],
  [10792, ['8414.30.81.90.00'], '*,a', 'Rotatif (rotary) tip kompresör: soğutma kapasitesi 2–8 kW, tek veya üç fazlı motorlu, R32 veya R410 soğutucu kullanan, klimaların üretimine mahsus.', 'Adet', '2.000.000', '0'],
  [10792, ['8504.31.80'], '*,a', 'Elektrik transformatörü (güç kapasitesi 1 kVA’yı geçmeyen, ferrit nüveli, fiş veya kablosu ve sıvı izolasyonu olmayan); çamaşır ve kurutma makinesi, bulaşık makinesi, fırın, klima, buzdolabı ve termosifonların güç ve kontrol kartlarında kullanılmaya mahsus.', 'Adet', '13.000.000', '0'],
  [10792, ['8504.31.80'], '*,a', 'Elektrik transformatörü (güç kapasitesi 1 kVA’yı geçmeyen, fiş veya kablosu ve sıvı izolasyonu olmayan); TV, görsel çözümler (monitör, akıllı tahta) ve set üstü kutuların imalatında kullanılmaya mahsus.', 'Adet', '10.000.000', '0'],
  [10792, ['8507.50.00'], '*,a', 'Nikel-metal hidrit (NiMh) akümülatör: 150–300 V, uzunluğu 220–500 mm, genişliği 500–1125 mm, yüksekliği 100–235 mm; 87. fasıldaki motorlu taşıtların imaline mahsus.', 'Adet', '185.000', '0'],
  [10792, ['8507.60.00', '8507.80.00'], '*,a', 'Yeniden şarj edilebilir lityum iyon polimer pil: 1 060 mAh, nominal 7,4 V, 8,4 V (±0,05), 86,4 × 45 × 11 mm; yazarkasaların imaline mahsus.', 'Adet', '100.000', '0'],
  [10792, ['8507.60.00'], '*,a', 'Lityum-iyon akümülatör: kalınlığı en çok 6 mm, genişliği en çok 100 mm, uzunluğu en çok 150,15 mm, 1.000–10.000 mAh, en çok 150 g; 8517.13.00 ürünlerinin imaline mahsus.', 'Adet', '11.000.000', '0'],
  [10792, ['8507.60.00'], '*,a', 'Lityum iyonlu akümülatör: 150–300 V, uzunluğu 290–490 mm, genişliği 670–1120 mm, yüksekliği 140–230 mm; 87. fasıldaki motorlu taşıtların imaline mahsus.', 'Adet', '138.000', '0'],
  [10792, ['8529.90.93.00.00', '8539.51.00.00.00', '9405.41.31.00.00', '9405.42.31.00.00', '9405.49.40.00.00'], '*,a', 'Yalnız LED diyotlu baskılı devre kartı (prizma veya lensli, bağlayıcılı olsun olmasın); 85.28 başlığındaki ürünlerin arka ışık ünitelerinin imaline mahsus.', 'Adet', '40.000.000', '0'],
  [10792, ['9503.00.75'], '*,a', 'Plastik gövdeli, önünde voltaj kontrol potansiyometresi ve renkli kabloları olan kare veya dikdörtgen baskı devre kartı; oyuncak arabaların imaline mahsus.', 'Adet', '5.000.000', '0'],
  [10792, ['9503.00.29', '9503.00.95'], '*,a', 'Plastik gövdeli, hoparlör delikli, yalıtım şeritli, basınçla çalışan ve önceden yüklenmiş sesleri olan ses mekanizması; oyuncak bebeklerin imaline mahsus.', 'Adet', '3.000.000', '0'],
  [10792, ['9607.20.10'], '*,a', 'Fermuar imaline mahsus adi metalden fermuar sürgüleri, monte edilmiş fermuar dişli dar bant, pin/kutucuk ve diğer fermuar aksamı.', 'Ton', '5.000', '0'],
  [10792, ['9607.20.90'], '*,a', 'Plastik zincir dişleri monte edilmiş dar şeritler, fermuar imaline mahsus.', 'Ton', '5.000', '0'],
  [10793, ['2921.45.00'], '*', '2-aminonaftalin-1,5-disülfonik asit (CAS RN 117-62-4) veya sodyum tuzlarından (CAS RN 19532-03-7 veya 62203-79-6) biri.', 'Kg', '110.000', '0', D11486],
  [10793, ['2921.45.00'], '*', '7-aminonaftalin-1,3,6-trisülfonik asit (CAS RN 118-03-6).', 'Kg', '90.000', '0', D11486],
  [10793, ['2921.51.19'], '*', '2,4-diaminobenzensülfonik asit (CAS RN 88-63-1).', 'Kg', '55.000', '0', D11486],
  [10793, ['2924.21.00'], '*', '(3-aminofenil) üre hidroklorür (CAS RN 59690-88-9).', 'Kg', '70.000', '0', D11486],
  [10793, ['2930.90.95'], '*', '2-[(4-amino-3-metoksifenil)sülfonil]etil hidrojen sülfat (CAS RN 26672-22-0).', 'Kg', '35.000', '0', D11486],
  [10793, ['3806.10'], '*', 'Yalnız doğal reçine ve doğal reçinelerden elde edilen reçine asitleri.', 'Kg', '40.000.000', '0'],
  [10793, ['3815.90.90'], '*', 'Yalnız titanyum oksit ve tungsten trioksit içeren katalizör.', 'Kg', '450.000', '0'],
  [10793, ['7606.12.99'], '*,a', 'NADCAP ve AS9100 sertifikalı 7040 serisi alüminyum alaşımlı levha (kesit alanına göre 130–149 mm veya 150–180 mm kalınlıkta); havacılık endüstrisi ürünlerinin imaline mahsus.', 'Kg', '30.000', '0'],
  [10794, ['5903.10.90.90.00', '5903.20.90.90.00', '5903.90.99.90.00'], '', 'Diğerleri (yalnızca imperteks kumaş).', 'm²', '8.000.000', '0'],
  [11487, ['2909.49.80'], '*', 'Ağırlıkça %99 veya daha fazla saflıkta 3-metoksi-3-metil-1-butanol (CAS RN 56539-66-3).', 'Kg', '500.000', '0'],
  [11487, ['3815.19.90', '3815.11.00'], '*,a', 'Dizel üretiminde organik ve inorganik safsızlıklara karşı kullanılan, tek bileşenler veya set hâlinde ithal edilen katalizör sistemi bileşenleri (seramik malzeme CAS RN 66402-68-4; alüminyum oksit üzerinde desteklenen molibden, nikel, kobalt oksit karışımları vb.; ayrıntı Kararda).', 'Kg', '800.000', '0'],
  [11487, ['9607.20.90'], '*,a', 'Plastik zincir dişleri monte edilmiş dar şeritler, fermuar imaline mahsus.', 'Kg', '5.000.000', '0'],
];
export const SANAYI_KONTENJAN = Object.freeze(S.map(([karar, kodlar, dipnot, tanim, birim, miktar, oran, ek = {}]) =>
  Object.freeze({ karar: { ...K[karar], ...(ek.bitis ? { bitis: ek.bitis } : {}) }, kararNo: karar, kodlar, dipnot, tanim, birim, miktar, oran, not: ek.not ?? '' })));
export const SANAYI_KAYNAK = { ad: 'Ticaret Bakanlığı · Sanayi ürünlerinde açılan tarife kontenjanları', url: 'https://ticaret.gov.tr/ithalat/askiya-alma-ve-tarife-kontenjani/sanayi-urunlerinde-acilan-tarife-kontenjanlari' };
