// Mevzuat dizini. Yalnız resmî kaynaklar (5846 sayılı FSEK m.31: resmen yayımlanan mevzuat serbesttir).
// Ticari mevzuat programlarının (ör. satın alınmış külliyat yazılımları) açıklama, dipnot, düzen veya
// veri tabanı içeriği buraya ALINMAZ. Künye alanları yalnız resmî kaynakta görüldüyse doldurulur;
// doğrulanmayan alan null kalır ve arayüzde "doğrulanmadı" olarak görünür.
// kontrol: bağlantının ve künyenin resmî kaynakla son karşılaştırıldığı gün (hukuki tarih değildir).

export const RESMI_ALANLAR = Object.freeze([
  'mevzuat.gov.tr', 'www.mevzuat.gov.tr', 'resmigazete.gov.tr', 'www.resmigazete.gov.tr',
  'ticaret.gov.tr', 'www.ticaret.gov.tr', 'gib.gov.tr', 'www.gib.gov.tr', 'cdn.gib.gov.tr',
  'mevzuat.adalet.gov.tr', 'www.trt.net.tr', 'uygulama.gtb.gov.tr'
]);

const b = o => Object.freeze({ kabul: null, rg: null, yururluk: null, maddeler: null, metin: null, ...o });

export const BELGELER = Object.freeze([
  b({ id: '4458', tur: 'Kanun', ad: 'Gümrük Kanunu', no: '4458', kabul: '1999-10-27',
      url: 'https://www.mevzuat.gov.tr/mevzuatmetin/1.5.4458.pdf',
      fihrist: 'https://mevzuat.gov.tr/anasayfa/MevzuatFihristDetayIframe?MevzuatTur=1&MevzuatNo=4458&MevzuatTertip=5',
      konu: ['gümrük', 'beyan', 'muayene', 'gümrük vergisi', 'yolcu', 'serbest dolaşım', 'tasfiye'], kontrol: '2026-12-17' }),
  b({ id: 'gumruk-yonetmeligi', tur: 'Yönetmelik', ad: 'Gümrük Yönetmeliği', no: null,
      rg: { tarih: '2009-10-07', sayi: null, mukerrer: true },
      url: 'https://www.mevzuat.gov.tr/MevzuatMetin/yonetmelik/7.5.13472.pdf',
      fihrist: 'https://www.mevzuat.gov.tr/anasayfa/MevzuatFihristDetayIframe?MevzuatTur=7&MevzuatNo=13472&MevzuatTertip=5',
      ilkYayim: 'https://www.resmigazete.gov.tr/eskiler/2009/10/20091007M1-1.htm',
      konu: ['gümrük', 'muayene', 'beyanname', 'yolcu beraberi eşya', 'eşya'], kontrol: '2026-12-17' }),
  b({ id: '5607', tur: 'Kanun', ad: 'Kaçakçılıkla Mücadele Kanunu', no: '5607', kabul: '2007-03-21',
      url: 'https://www.mevzuat.gov.tr/MevzuatMetin/1.5.5607.pdf',
      maddeler: [{ no: '2/1-b', konu: 'Gümrüklenmiş değer: ithalatta CIF, ihracatta FOB, gümrük vergileri eklenir',
                   url: 'https://mevzuat.adalet.gov.tr/mevzuat/103106' }],
      konu: ['kaçakçılık', 'gümrüklenmiş değer', 'KEMT', 'el koyma', 'CIF', 'FOB'], kontrol: '2026-12-17' }),
  b({ id: '4760', tur: 'Kanun', ad: 'Özel Tüketim Vergisi Kanunu', no: '4760',
      url: 'https://gib.gov.tr/mevzuat/kanun/437',
      maddeler: [
        { no: '11', konu: 'ÖTV matrahı ve ölçü birimleri', url: 'https://gib.gov.tr/mevzuat/kanun/437/madde/8010' },
        { no: '12', konu: 'Nispi, asgari maktu ve maktu vergi uygulaması', url: 'https://gib.gov.tr/mevzuat/kanun/437/madde/8016' }],
      konu: ['ÖTV', 'özel tüketim vergisi', 'nispi', 'asgari maktu', 'maktu', 'alkol', 'tütün', 'sigara'], kontrol: '2026-12-17' }),
  b({ id: '3065', tur: 'Kanun', ad: 'Katma Değer Vergisi Kanunu', no: '3065',
      url: 'https://www.gib.gov.tr/mevzuat/kanun/436',
      maddeler: [{ no: '21', konu: 'İthalatta KDV matrahı (gümrük vergisine esas kıymet ve eklenen unsurlar)', url: 'https://www.gib.gov.tr/mevzuat/kanun/436' }],
      konu: ['KDV', 'katma değer vergisi', 'ithalat', 'matrah'], kontrol: '2026-12-17' }),
  b({ id: '2007-13033', tur: 'Bakanlar Kurulu Kararı', ad: 'KDV oranları kararı (2007/13033) ve 7346 sayılı CK ile değişik oranlar', no: '2007/13033',
      yururluk: null,
      url: 'https://cdn.gib.gov.tr/api/gibportal-file/file/getFileResources?objectKey=arsiv%2Fyardim-kaynaklar%2Fyararli-bilgiler%2Fkdv-oranlari.pdf',
      konu: ['KDV', 'oran', 'yüzde 20', '7346'], kontrol: '2026-12-17' }),
  b({ id: '3093', tur: 'Kanun', ad: 'Türkiye Radyo-Televizyon Kurumu Gelirleri Kanunu', no: '3093',
      url: 'https://www.trt.net.tr/bandrol/mevzuat/3093-sayili-turkiye-radyo-televizyon-kurumu-gelirleri-kanunu',
      maddeler: [{ no: '4/a', konu: 'Ticari ithalatta TRT bandrol ücreti', url: 'https://www.trt.net.tr/bandrol/mevzuat/3093-sayili-turkiye-radyo-televizyon-kurumu-gelirleri-kanunu' }],
      konu: ['TRT', 'bandrol', 'cihaz'], kontrol: '2026-12-15' }),
  b({ id: 'ck-2022-5610', tur: 'Cumhurbaşkanı Kararı', ad: 'TRT bandrolüne tabi cihazlar ve bandrol oranları', no: '2022/5610', rg: { tarih: '2022-05-26', sayi: null, mukerrer: false },
      url: 'https://www.trt.net.tr/bandrol/mevzuat/2022-5610-sayili-cumhurbaskani-karari',
      konu: ['TRT', 'bandrol', 'oran', 'televizyon', 'cep telefonu', 'bilgisayar', 'taşıt'], kontrol: '2026-12-18' }),
  b({ id: 'genelge-2015-13', tur: 'Genelge', ad: 'Gümrükler Genel Müdürlüğü Genelgesi 2015/13 (TRT bandrol ücreti)', no: '2015/13',
      url: 'https://ticaret.gov.tr/data/5d483f6c13b8762b40ceaeec/b236eb641bd35273c091b4e13e04bba7.pdf',
      konu: ['TRT', 'bandrol', 'matrah', 'ÖTV', 'KDV'], kontrol: '2026-12-15' }),
  b({ id: '3350', tur: 'Cumhurbaşkanı Kararı', ad: 'İthalat Rejimi Kararı (konsolide)', no: '3350',
      url: 'https://ticaret.gov.tr/ithalat/ithalat-mevzuati/ithalat-rejimi-karari-igv-karari-ve-ithalat-tebligleri/1-ithalat-rejimi-kararikarar-sayisi3350karar-metni-ve-tablolar-konsolide-edilmis-olup-gunceldir',
      konu: ['gümrük vergisi', 'GV', 'Diğer Ülkeler', 'tercihli', 'EMY', 'ek mali yükümlülük'], kontrol: '2026-12-17' }),
  b({ id: '3351', tur: 'Cumhurbaşkanı Kararı', ad: 'İthalatta İlave Gümrük Vergisi Uygulanmasına İlişkin Karar (konsolide)', no: '3351',
      url: 'https://www.ticaret.gov.tr/ithalat/ithalat-mevzuati/ithalat-rejimi-karari-igv-karari-ve-ithalat-tebligleri/2-ithalatta-ilave-gumruk-vergisi-uygulanmasina-iliskin-karar-karar-sayisi-3351-karar-metni-ve-tablolar-konsolide-edilmis-olup-gunceldir',
      konu: ['İGV', 'ilave gümrük vergisi', 'menşe', 'tavan'], kontrol: '2026-12-17' }),
  b({ id: '10781', tur: 'Cumhurbaşkanı Kararı', ad: '2026 Türk Gümrük Tarife Cetveli', no: '10781',
      rg: { tarih: '2025-12-30', sayi: '33123', mukerrer: true }, yururluk: '2026-01-01',
      url: 'https://www.ticaret.gov.tr/gumruk-islemleri/mevzuat/cumhurbaskanligi-karari-bkk',
      konu: ['GTİP', 'tarife', 'sınıflandırma', 'TGTC'], kontrol: '2026-12-15' }),
  b({ id: 'yolcu-muafiyetleri', tur: 'Bakanlık bilgi sayfası', ad: 'Yolcu muafiyetleri (Ek-9 miktarları)', no: null,
      url: 'https://ticaret.gov.tr/gumruk-islemleri/sikca-sorulan-sorular/bireysel/yolcu-muafiyetleri',
      konu: ['yolcu', 'muafiyet', 'Ek-9', 'sigara', 'alkol', 'çay', 'tütün'], kontrol: '2026-12-15' }),
  b({ id: 'tara', tur: 'Resmî uygulama', ad: 'TARA · Türk Gümrük Tarifesi arama (güncel önlemler ve vergiler)', no: null,
      url: 'https://uygulama.gtb.gov.tr/Tara/TarifeBasitArama',
      konu: ['GTİP', 'izin', 'belge', 'önlem', 'vergi', 'tarife'], kontrol: '2026-12-15' }),
]);

// Resmî Gazete'de yayımlanan ve uygulamayı etkileyen değişiklikler. Yalnız resmî kaynağı görülen kayıtlar.
export const DEGISIKLIKLER = Object.freeze([
  { tarih: '2026-12-13', belge: '4760', ozet: '12129 sayılı Cumhurbaşkanı Kararı: malt birasında asgari maktu ÖTV tutarı (17,8270 TL/litre/alkol derecesi, nispi %63).',
    url: 'https://www.resmigazete.gov.tr/eskiler/2026/12/20261213-2.pdf#page=2', uygulamada: 'data/rates.js · bira ÖTV kaydı' },
  { tarih: '2026-08-27', belge: '3350', ozet: 'Ticaret Bakanlığı 3350 konsolide tablolarını 27.08.2026 tarihli dosya ile güncelledi (GV satırları bu dosyadan doğrulandı).',
    url: 'https://ticaret.gov.tr/data/68d2951f13b876c2509a480b/rejim%202026%20%2827-08-2026%29.zip', uygulamada: 'data/rates.js · GV kayıtları' },
  { tarih: '2026-07-03', belge: '4760', ozet: '11489 sayılı Cumhurbaşkanı Kararı: tütün içeren sigarada nispi %42, asgari maktu 2,2953 TL/adet, maktu 23,7404 TL/20 adet.',
    url: 'https://www.resmigazete.gov.tr/eskiler/2026/07/20260703M1-2.pdf', uygulamada: 'data/rates.js · sigara ÖTV kaydı' },
  { tarih: '2025-12-30', belge: '10781', ozet: '2026 Türk Gümrük Tarife Cetveli yayımlandı (yürürlük 01.01.2026). Sonraki değişiklikler GTİP önerilerine dahil değildir.',
    url: 'https://www.ticaret.gov.tr/gumruk-islemleri/mevzuat/cumhurbaskanligi-karari-bkk', uygulamada: 'data/tgtc · GTİP önerileri' },
]);
