// Otomatik oranların doğrulandığı tarih aralığı ve aralık dışı uyarısı.
// Yeni yılın kararları ve cetveli işlenince META ve KONTROL güncellenir; bu modül kendiliğinden uyar.
import { META } from '../data/gumruk-2026.js';
import { KONTROL } from '../data/ithalat-otv-kdv.js';

const tr = iso => iso.split('-').reverse().join('.');

export const KAPSAM = Object.freeze({
  // GV, İGV, ÖTV ve KDV'nin hepsi bu güne kadar doğrulandı
  bitis: [META.gv.bitis, META.igv.bitis, KONTROL.checkedThrough].sort()[0],
  gvBaslangic: META.gv.baslangic,
  igvBaslangic: META.igv.baslangic,
});

/**
 * Tarih otomatik oranların doğrulama aralığı dışındaysa kısa uyarı, içindeyse ''.
 * Aralık dışı oran tahmin edilmez ve önceki yıldan taşınmaz.
 */
export function kapsamUyarisi(tarih) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(tarih ?? '')) return '';
  if (tarih > KAPSAM.bitis) {
    return 'Otomatik oranlar ' + tr(KAPSAM.bitis) + ' tarihine kadar doğrulandı. ' + tr(tarih) +
      ' için yeni yılın kararları ve cetveli henüz işlenmedi; oranlar kendiliğinden gelmez ve önceki yıldan taşınmaz. TARA’dan doğrula.';
  }
  if (tarih < KAPSAM.gvBaslangic) {
    return 'Bu tarih için GV oranları işlenmedi: GV ' + tr(KAPSAM.gvBaslangic) + ', İGV ' + tr(KAPSAM.igvBaslangic) +
      ' tarihinden itibaren otomatik gelir. Eski tarihli işlemde oranı o tarihteki karardan doğrula.';
  }
  return '';
}
