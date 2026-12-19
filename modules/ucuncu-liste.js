// III sayılı liste (alkol ve tütün) kaydı: GTİP ve tarihe göre uygulanacak oran, asgari maktu ve maktu.
import { UCUNCU_LISTE, UCUNCU_LISTE_HARIC } from '../data/ucuncu-liste.js';

const rakam = g => String(g ?? '').replace(/\D/g, '');
export const BIRIM_ADI = { 'litre-derece': 'litre × alkol derecesi', litre: 'litre', 'saf-litre': 'saf alkol litresi', adet: 'adet', gram: 'gram' };
const MAKTU_TABAN = { adet: 20, gram: 50 };

/** Tarihte yürürlükte olan en özel satırlar. 2402.90'da iki satır döner (eşyaya göre seçilir). Kayıt yoksa []. */
export function ucuncuListeBul(gtip, tarih) {
  const d = rakam(gtip);
  if (d.length !== 12 || !/^\d{4}-\d{2}-\d{2}$/.test(tarih ?? '')) return [];
  if (UCUNCU_LISTE_HARIC.some(h => d.startsWith(h))) return [];
  const uyan = UCUNCU_LISTE.filter(r => d.startsWith(rakam(r.gtip)));
  if (!uyan.length) return [];
  const uzun = Math.max(...uyan.map(r => rakam(r.gtip).length));
  return uyan.filter(r => rakam(r.gtip).length === uzun && r.baslangic <= tarih && tarih <= r.bitis);
}

/** Kayıt pozisyonda var ama tarih kontrol aralığının dışında mı? */
export const ucuncuListedeMi = gtip => {
  const d = rakam(gtip);
  return !UCUNCU_LISTE_HARIC.some(h => d.startsWith(h)) && UCUNCU_LISTE.some(r => d.startsWith(rakam(r.gtip)));
};

const sayi = v => Number(v).toLocaleString('tr-TR', { maximumFractionDigits: 4 });
/** Makaron 50 adet; sigara 20 adet; diğer tütün 50 gram. */
export const maktuTabani = r => r.gtip.startsWith('4813') ? 50 : MAKTU_TABAN[r.maktuBirim] ?? null;

export function ucuncuListeMetni(r) {
  return '%' + sayi(r.oran) + ' · asgari ' + sayi(r.asgari) + ' TL/' + BIRIM_ADI[r.birim] +
    (r.maktu ? ' · maktu ' + sayi(r.maktu) + ' TL/' + maktuTabani(r) + ' ' + r.maktuBirim : '');
}
