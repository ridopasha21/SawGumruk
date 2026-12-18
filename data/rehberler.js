// Muayene rehberleri SAW GÜMRÜK'ün kendi metnidir: depodaki doğrulanmış notlardan (docs/) özetlenmiştir.
// Ticari programlardan veya başka derlemelerden metin alınmaz. Her adım en az bir resmî dayanağa bağlıdır
// (belge: data/mevzuat.js kimliği, madde: varsa). Rehber resmî talimat değildir.

export const REHBERLER = Object.freeze([
  Object.freeze({
    id: 'kemt', baslik: 'KEMT varakası için vergi ön hesabı', kontrol: '2026-12-17',
    ozet: 'El konulan eşyanın kıymeti ve vergilerinin taslak hesabında sıra ve dikkat edilecekler.',
    adimlar: Object.freeze([
      { metin: 'Eşya cinsini, miktarı ve birimi yaz. GTİP biliniyorsa 12 hane gir; kısa numara kesin GTİP sayılmaz, güncel kodu TARA’dan teyit et.',
        dayanak: [{ belge: '10781' }, { belge: 'tara' }] },
      { metin: 'Vergiye esas tarih kendiliğinden dolar: olay tarihi girildiyse o, girilmediyse bugünün tarihi. Doğru tarih bu değilse değiştir; oranlar bu tarihe göre seçilir.',
        dayanak: [{ belge: '4458' }] },
      { metin: 'Kıymeti belirle: ithalatta CIF, ihracatta FOB esas alınır. Gümrüklenmiş değer, kıymete gümrük vergileri eklenerek bulunur.',
        dayanak: [{ belge: '5607', madde: '2/1-b' }] },
      { metin: 'GV ve İGV için “Diğer Ülkeler” oranı kullanılır. Tercihli menşe, muafiyet ve İGV tavanı ayrıca kontrol edilir.',
        dayanak: [{ belge: '3350' }, { belge: '3351' }] },
      { metin: 'Ticari ithalatta TRT bandrolünün kapsamını cihaz listesinden kontrol et. Uygulanmıyorsa bunu açıkça 0 olarak belirt; boş bırakılan tutar sıfır sayılmaz.',
        dayanak: [{ belge: '3093', madde: '4/a' }, { belge: 'genelge-2015-13' }] },
      { metin: 'Standart nispi örnekte ÖTV matrahı: kıymet + GV + İGV + bandrol. KDV matrahı: buna ÖTV eklenir. Alkol ve tütünde özel yöntem uygulanır.',
        dayanak: [{ belge: '4760', madde: '11' }, { belge: '4760', madde: '12' }, { belge: '3065', madde: '21' }, { belge: 'genelge-2015-13' }] },
      { metin: 'Bütün vergiler belirlenmeden gümrüklenmiş değer kesinleşmez. Çıktı taslaktır; resmî varaka veya tahakkuk yerine geçmez.',
        dayanak: [{ belge: '5607', madde: '2/1-b' }] },
    ]),
  }),
  Object.freeze({
    id: 'yolcu', baslik: 'Yolcu beraberi eşyada muafiyet miktarları', kontrol: '2026-12-15',
    ozet: 'Bakanlığın Ek-9 bilgi sayfasındaki miktar sınırlarıyla hızlı karşılaştırma.',
    adimlar: Object.freeze([
      { metin: 'Miktar sınırları: çay 1 kg; sigara 600 adet; alkollü içki %22’ye kadar 2 L, %22 üstü 1 L; seçili kıyılmış veya pipo tütünü 250 g.',
        dayanak: [{ belge: 'yolcu-muafiyetleri' }] },
      { metin: 'Her kalemi kendi grubunda ölç; aynı gruptaki diğer kalemleri ve sayfadaki özel koşulları ayrıca kontrol et.',
        dayanak: [{ belge: 'yolcu-muafiyetleri' }] },
      { metin: 'Bu karşılaştırma ticari ithalat veya 235/3 işlemleriyle birleştirilmez; güncel miktarı Bakanlık sayfasından teyit et.',
        dayanak: [{ belge: 'yolcu-muafiyetleri' }, { belge: 'gumruk-yonetmeligi' }] },
    ]),
  }),
]);
