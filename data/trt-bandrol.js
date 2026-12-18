// TRT bandrol ücreti: bandrole tabi cihazlar ve oranlar.
// Kaynak: TRT Bandrol resmî sitesi, 2022/5610 sayılı Cumhurbaşkanı Kararı sayfası (tablo iki ayrı okumada karşılaştırıldı).
// TRT'nin açıklamalar sayfası güncel oranların bu Kararla belirlendiğini yazar. Karar, Resmî Gazete'nin 26.05.2022 tarihli sayısında
// 2022/5609 ve 2022/5611 sayılı Kararlarla birlikte yayımlandı.
// Matrah (3093 sayılı Kanun m.4 ve TRT açıklamaları): gümrük giriş beyannamesindeki KDV matrahı, ÖTV hariç. Ticari ithalatta alınır;
// ticari amaç dışında getirilen cihazlar için m.4(b)'deki maktu tutarlar bu listenin konusu değildir.
// Liste "yayın alabilen" cihazlar içindir: kodu listede olan eşya yayın alamıyorsa bandrol alınmaz.

export const TRT_BANDROL = Object.freeze({
  karar: '2022/5610 sayılı Cumhurbaşkanı Kararı',
  rg: '2022-05-26',
  url: 'https://www.trt.net.tr/bandrol/mevzuat/2022-5610-sayili-cumhurbaskani-karari',
  aciklamalar: 'https://www.trt.net.tr/bandrol/aciklamalar',
  kanun: 'https://www.trt.net.tr/bandrol/mevzuat/3093-sayili-turkiye-radyo-televizyon-kurumu-gelirleri-kanunu',
  matrah: 'Gümrük giriş beyannamesindeki KDV matrahı (ÖTV hariç)',
  kontrol: '2026-12-18',
  satirlar: Object.freeze([
    { sira: '1', cihaz: 'Televizyon', oran: '16', kodlar: ['8528.72', '8528.73'] },
    { sira: '2', cihaz: 'Radyo, portatif radyo-teyp, radyo-pikap', oran: '16', kodlar: ['85.27'] },
    { sira: '3', cihaz: 'Video', oran: '16', kodlar: ['8521.10'] },
    { sira: '4', cihaz: 'Birleşik cihazlar (video-TV-radyo, video-TV, radyo-TV, müzik setleri)', oran: '16', kodlar: ['85.19', '8527.13', '8527.91', '8521.10', '8528.72', '8528.73'] },
    { sira: '5', cihaz: 'SIM kartlı cep telefonları ve akıllı saatler', oran: '12', kodlar: ['8517.13.00.00.00', '8517.14.00.00.01', '8517.14.00.00.19'] },
    { sira: '6', cihaz: 'Bilgisayarlar ve tablet bilgisayarlar', oran: '4', kodlar: ['8471.30', '8471.41', '8471.49', '8471.50'] },
    { sira: '7/a', cihaz: 'Yayın alabilen cihazı bulunan kara taşıtları', oran: '0.8', kodlar: ['87.01', '87.02', '87.03', '87.04', '87.05', '87.09', '87.11', '8716.10'] },
    { sira: '7/b', cihaz: 'Yayın alabilen cihazı bulunan diğer taşıtlar', oran: '0.02', kodlar: ['86.01', '86.02', '88.01', '88.02', '89.01', '89.02', '89.03', '89.04', '89.05', '8906.90'] },
    { sira: '8', cihaz: 'Görüntü veya ekranı olmayan yayın alıcıları (uydu alıcısı, set üstü kutu, TV tuner kartı)', oran: '12', kodlar: ['8528.71'] },
    { sira: '9', cihaz: 'Diğer cihazlar (radyolu veya TV’li ışıldak, kulaklık, banyo sistemi, navigasyon cihazı, buzdolabı, koşu bandı vb.)', oran: '14',
      kodlar: ['3922.10.00.00.11', '3922.10.00.00.12', '69.10', '8418.10', '8418.21', '8418.29', '8521.90', '8525.81.00.00.00', '8525.82.00.00.00',
        '8525.83.00.00.00', '8525.89.00.00.00', '8526.91.80.00.19', '8527.13.00.00.00', '8527.19.00.00.00', '8527.99.00.00.00', '8528.59.00.00.00',
        '8528.72', '8528.73', '9019.10.90.00.13', '9506.91.10.00.00', '9506.91.90.00.00', '8517.62.00.90.00'] },
    // 10. sıra: her türlü görsel ve/veya işitsel yayın alabilen diğer cihazlar · %0 (GTİP verilmemiş)
  ].map(Object.freeze)),
});
