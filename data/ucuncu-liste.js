// 4760 sayılı ÖTV Kanunu (III) sayılı liste: alkollü içkiler (A cetveli) ve tütün mamulleri (B cetveli).
// Kaynaklar (resmî):
//  - GİB, “(III) sayılı liste, 4760/12-3 uyarınca güncellenen liste (Yürürlük: 3/7/2026)”: Temmuz 2026 Yİ-ÜFE güncellemesi işlenmiş tutarlar.
//    Kopya: scripts/veri/otv/gib-03072026-III-sayili-liste.pdf
//  - GİB, aynı listenin 13/12/2026 yürürlüklü hâli: yalnız bira tutarı değişmiş, diğer satırlar 3/7/2026 ile aynı.
//    Kopya: scripts/veri/otv/gib-13122026-III-sayili-liste.pdf
//  - 12129 sayılı Cumhurbaşkanı Kararı (RG 13/12/2026, 33459): bira asgari maktu tutarı. Konsolide Kanun metninde (mevzuat.gov.tr, 1.5.4760) işli;
//    kopya: scripts/veri/otv/4760-konsolide.pdf
// Birimler Kanunun 12/2 maddesine göre:
//  - 2203.00: bir litredeki her bir alkol derecesi; 22.04, 22.05 (2205.10.90.00.12 hariç), 2206.00: her bir litre;
//    diğer A cetveli malları: içerdiği alkolün (saf alkol) her bir litresi.
//  - B cetveli: asgari maktu sigara ve makaronda adet, diğer tütün mamullerinde gram başına; maktu 20 adet sigara,
//    50 adet makaron veya 50 gram tütün başına.
// Tutarlar her yıl Ocak ve Temmuz'da Yİ-ÜFE ile güncellenir (12/3). Bu kayıtlar 31.12.2026'ya kadar kontrol edildi;
// 2027 Ocak güncellemesi işlenmeden sonraki tarihlere taşınmaz.
const GIB = 'https://cdn.gib.gov.tr/api/gibportal-file/file/getFileResources?objectKey=arsiv%2Fyardim-kaynaklar%2Fyararli-bilgiler%2Fozel-tuketim-vergisi-oranlari%2F03072026_3sayili.pdf';
const RG_12129 = 'https://www.resmigazete.gov.tr/eskiler/2026/12/20261213-2.pdf';
const GIB_ARALIK = 'https://cdn.gib.gov.tr/api/gibportal-file/file/getFile?objectKey=PAGE/UNIVERSAL/2026/13122026_IIIsayili.pdf';
const GIB_AD = 'GİB, III sayılı liste (4760/12-3 güncellemesi, yürürlük 3.7.2026; 13.12.2026 listesinde aynı)';
const TEMMUZ = { baslangic: '2026-07-03', bitis: '2026-12-31', dayanak: GIB_AD, kaynak: GIB_ARALIK };

// [gtip, mal ismi, oran %, asgari maktu, asgari birimi, maktu, maktu birimi (adet/gram), ek alan]
const A = (gtip, ad, asgari, birim, ek = {}) => ({ cetvel: 'A', gtip, ad, oran: '0', asgari, birim, maktu: null, maktuBirim: null, ...TEMMUZ, ...ek });
const B = (gtip, ad, oran, asgari, birim, maktu, maktuBirim, ek = {}) => ({ cetvel: 'B', gtip, ad, oran, asgari, birim, maktu, maktuBirim, ...TEMMUZ, ...ek });

export const UCUNCU_LISTE = Object.freeze([
  A('2203.00', 'Malttan üretilen biralar', '14.4937', 'litre-derece', { oran: '63', bitis: '2026-12-12', dayanak: 'GİB, III sayılı liste (yürürlük 3.7.2026)', kaynak: GIB }),
  A('2203.00', 'Malttan üretilen biralar', '17.8270', 'litre-derece', { oran: '63', baslangic: '2026-12-13',
    dayanak: '12129 sayılı Cumhurbaşkanı Kararı (RG 13.12.2026, 33459); GİB III sayılı liste (yürürlük 13.12.2026)', kaynak: RG_12129 }),
  A('22.04', 'Taze üzüm şarabı (kuvvetlendirilmiş şaraplar dahil); üzüm şırası', '71.2692', 'litre'),
  A('2204.10', 'Köpüklü şaraplar', '481.5146', 'litre'),
  A('22.05', 'Vermut ve diğer taze üzüm şarapları', '726.7254', 'litre'),
  A('2205.10.10.00.00', 'Vermut, alkol derecesi hacim itibariyle %18 veya daha az olanlar', '577.1023', 'litre'),
  A('2205.10.90.00.12', 'Vermut, alkol derecesi hacim itibariyle %22 ve fazla olanlar', '2227.9277', 'saf-litre'),
  A('2206.00', 'Fermente edilmiş diğer içecekler (elma şarabı, armut şarabı, bal şarabı, sake gibi)', '157.2270', 'litre'),
  A('2207.20', 'Tağyir edilmiş etil alkol ve damıtım yoluyla elde edilen diğer alkollü içkiler (tağyir edilmiş etil alkol hariç)', '2227.9277', 'saf-litre'),
  A('22.08', 'Damıtım yoluyla elde edilen alkollü içkiler, likörler ve diğer alkollü içecekler', '2227.9277', 'saf-litre'),
  A('2208.20', 'Üzüm şarabı veya üzüm cibresinin damıtılmasıyla elde edilen alkollü içkiler', '2227.9277', 'saf-litre'),
  A('2208.50', 'Cin ve Geneva', '2227.9277', 'saf-litre'),
  A('2208.60', 'Votka', '2227.9277', 'saf-litre'),
  A('2208.70', 'Likörler', '2227.9277', 'saf-litre'),
  A('2208.90', 'Diğerleri', '2227.9277', 'saf-litre'),
  A('2208.90.48.00.11', 'Rakı (muhtevası 2 litreyi geçmeyen kaplarda)', '1980.3822', 'saf-litre'),
  A('2208.90.71.00.11', 'Rakı (muhtevası 2 litreyi geçen kaplarda)', '1980.3822', 'saf-litre'),
  B('2402.10', 'Purolar, uçları açık purolar ve sigarillolar', '45', '2.1643', 'gram', '3.1238', 'gram'),
  B('2402.90', 'Tütün yerine geçen maddelerden yapılmış purolar, uçları açık purolar ve sigarillolar', '45', '2.1643', 'gram', '3.1238', 'gram', { secim: 'puro' }),
  B('2402.90', 'Tütün yerine geçen maddelerden yapılmış sigaralar', '42', '2.2953', 'adet', '23.7404', 'adet', { secim: 'sigara' }),
  B('24.03', 'Diğer mamul tütün ve mamul tütün yerine geçen maddeler; homojenize veya yeniden tertip edilmiş tütün; tütün hülasa ve esansları', '42', '2.2953', 'gram', '23.7404', 'gram'),
  B('2403.11.00.00.00', 'Nargile tütünleri', '0', '0.8135', 'gram', '3.0257', 'gram'),
  B('2403.19.10.00.19', 'Diğerleri (net muhtevası 500 gramı geçmeyen ambalajlarda)', '55', '0.3078', 'gram', '3.0257', 'gram'),
  B('2403.19.90.00.19', 'Diğerleri (net muhtevası 500 gramı geçen ambalajlarda)', '55', '0.3078', 'gram', '3.0257', 'gram'),
  B('2403.99.10.00.00', 'Enfiye ve çiğnemeye mahsus tütün', '42', '2.2953', 'gram', '23.7404', 'gram'),
  B('4813.10.00.80.00', 'Makaron', '0', '0.3321', 'adet', null, null),
].map(Object.freeze));

// Listedeki pozisyonun “hariç” tuttuğu ve ayrı satırı da olmayan kodlar: III sayılı listede değildir.
export const UCUNCU_LISTE_HARIC = Object.freeze(['220430', '22089091', '22089099', '240391', '24039990']);
// 2402.20 (sigara) KEMT'in sigara yardımcısıyla hesaplanır (data/rates.js EXCISE_RATES).
export const UCUNCU_LISTE_SIGARA = '2402.20';
