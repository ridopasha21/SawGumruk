// Kullanılmış veya yenileştirilmiş eşya ithalatı (İthalat: 2026/9). Ek-1 listesi: data/gumruk/kullanilmis.json.
// Kullanılmış eşyanın serbest dolaşıma girişi her durumda izne tabidir (m.4): listede ise 0970, değilse 0962 izin belgesi.
let soz = null;
export const kullanilmisYukle = (url = new URL('../data/gumruk/kullanilmis.json', import.meta.url)) =>
  soz ??= fetch(url).then(r => { if (!r.ok) throw new Error(); return r.json(); }).catch(e => { soz = null; throw e; });

const rakam = g => String(g ?? '').replace(/\D/g, '');
const KAYNAK = { ad: 'İthalat: 2026/9 · Kullanılmış veya yenileştirilmiş eşya (Ek-1)', url: 'https://www.resmigazete.gov.tr/eskiler/2025/12/20251231M3-14.pdf' };

export function kullanilmisBul(veri, gtip) {
  const d = rakam(gtip);
  if (!veri || d.length !== 12) return null;
  const s = veri.satirlar.find(x => x[0] === d);
  if (!s) return null;
  const [kod, dipnot, grup1, sivil, deniz, kiymet, birim, yas, sayfa] = s;
  return { kod, dipnot: dipnot ? dipnot.split('+') : [], grup1: !!grup1, sivil: !!sivil, deniz: !!deniz, kiymet, birim, yas, sayfa };
}

export function kullanilmisSatiri(veri, gtip) {
  const kaynak = KAYNAK;
  if (!veri) return { durum: 'bilgi', kaynak, metin: 'Kullanılmış eşya listesi yüklenemedi. Kullanılmış veya yenileştirilmiş eşyanın ithalatı her durumda izne tabidir; listeyi tebliğden kontrol et.' };
  const x = kullanilmisBul(veri, gtip);
  if (!x) return { durum: 'bilgi', kaynak,
    metin: 'Bu GTİP Ek-1 listesinde (' + veri.satirlar.length + ' satır) yok. Eşya kullanılmış veya yenileştirilmiş ise ithalatı yine izne tabidir: beyannamede “0962-TPS-İzin Belgesi (Kullanılmış Eşya-Liste Dışı)” aranır.' };
  const liste = [];
  if (x.grup1) liste.push('Grup 1 (belirli eşya): ' + (x.yas ? 'eşya yaşı en çok ' + x.yas + ' yıl; ' : '') +
    (x.kiymet ? 'yatırım teşvik belgesi yoksa birim gümrük kıymeti en az ' + x.kiymet + ' ABD doları/' + x.birim.toLocaleLowerCase('tr-TR') + ' (diğer yurt dışı giderler dâhil)' : 'birim kıymet şartı yok') +
    '; teşvik belgesi varsa birim kıymete bakılmaz.');
  if (x.sivil) liste.push('Grup 2 (sivil havacılık eşyası): sivil hava taşıtı veya onda kullanılmaya mahsus ise Ulaştırma ve Altyapı Bakanlığı (SHGM) uygunluk yazısı aranır, birim kıymete bakılmaz.' +
    (x.grup1 ? ' Değilse Grup 1 şartları uygulanır.' : ' Değilse 0970 düzenlenmez; liste dışı (0962) işlem görür.'));
  if (x.deniz) liste.push('Grup 2 (deniz taşıtları): deniz taşıtı ise Ulaştırma ve Altyapı Bakanlığı uygunluk yazısı aranır, birim kıymete bakılmaz.' +
    (x.grup1 ? ' Değilse Grup 1 şartları uygulanır.' : ' Değilse 0970 düzenlenmez; liste dışı (0962) işlem görür.'));
  for (const d of x.dipnot) if (veri.dipnotlar[d]) liste.push('Dipnot (' + d + '): ' + veri.dipnotlar[d]);
  liste.push('Kaynak: Ek-1, Resmî Gazete PDF sayfa ' + x.sayfa + '.');
  return { durum: 'var', kaynak, liste,
    metin: 'Kullanılmış veya yenileştirilmiş ise ithalatı izne tabidir. Bu GTİP Ek-1 listesinde: beyannamede “0970-TPS-İzin Belgesi (Kullanılmış Eşya-Liste)” aranır. İzin belgesi 6 ay geçerlidir.' };
}
