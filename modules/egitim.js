// Eğitim alıştırmalarının çözümü ve cevap kontrolü. Çözümler elle yazılmaz: KEMT hesap motoru
// (kemt/calculate.js) ve yolcu muafiyet yardımcısı (modules/special.js) ile hesaplanır.
import { calculateItem } from '../kemt/calculate.js';
import { passengerInfo } from './special.js';
import { decimal } from './decimal.js';
import { cents } from '../kemt/model.js';

const show = s => s; // motor çıktısı zaten '297,00' biçiminde

export function vergiZinciriCozumu(girdi, tarih) {
  const r = girdi.oranlar;
  const row = { description: 'Eğitim alıştırması', gtip: girdi.gtip, quantity: '1', unit: 'adet', fob: girdi.fob };
  const input = { freight: girdi.navlun, insurance: girdi.sigorta, standardImport: true, complete: true, taxDate: tarih,
    taxes: { gv: { rate: r.gv }, igv: { rate: r.igv }, otvTotal: { rate: r.otvTotal }, kdv: { rate: r.kdv }, trt: { amount: '0' }, culture: { amount: '0' } } };
  const res = calculateItem(row, input, 'İthalat');
  const a = Object.fromEntries(res.audit.map(x => [x.key, x]));
  const yuzde = k => '%' + String(r[k]).replace('.', ',');
  return [
    { alan: 'cif', etiket: 'CIF kıymet', tutar: show(res.fields.cif), aciklama: 'FOB ' + girdi.fob + ' + navlun ' + girdi.navlun + ' + sigorta ' + girdi.sigorta + ' TL.' },
    { alan: 'gv', etiket: 'Gümrük vergisi (GV)', tutar: a.gv.amount, aciklama: 'CIF ' + a.gv.basis + ' × ' + yuzde('gv') + '.' },
    { alan: 'igv', etiket: 'İlave gümrük vergisi (İGV)', tutar: a.igv.amount, aciklama: 'CIF ' + a.igv.basis + ' × ' + yuzde('igv') + '.' },
    { alan: 'otvMatrah', etiket: 'ÖTV matrahı', tutar: a.otvTotal.basis, aciklama: 'CIF + GV + İGV (bandrol bu örnekte 0).' },
    { alan: 'otv', etiket: 'ÖTV', tutar: a.otvTotal.amount, aciklama: 'ÖTV matrahı × ' + yuzde('otvTotal') + ', kuruşa yuvarlanır.' },
    { alan: 'kdvMatrah', etiket: 'KDV matrahı', tutar: a.kdv.basis, aciklama: 'ÖTV matrahı + ÖTV.' },
    { alan: 'kdv', etiket: 'KDV', tutar: a.kdv.amount, aciklama: 'KDV matrahı × ' + yuzde('kdv') + '.' },
    { alan: 'vergi', etiket: 'Vergi toplamı', tutar: show(res.fields.tax), aciklama: 'GV + İGV + ÖTV + KDV (bandrol ve kesinti 0).' },
    { alan: 'deger', etiket: 'Gümrüklenmiş değer', tutar: show(res.fields.value), aciklama: 'CIF + vergi toplamı.' },
  ];
}

// Kursiyerin yazdığı tutarı motor çıktısıyla kuruş kuruş karşılaştırır. '297', '297,00', '1.234,50', '1234.5' kabul edilir.
export function tutarKontrol(cevap, beklenen) {
  let c;
  try { c = cents(String(cevap ?? '').trim()); } catch { return { durum: 'gecersiz' }; }
  if (c === null) return { durum: 'bos' };
  return { durum: c === cents(beklenen) ? 'dogru' : 'yanlis' };
}

export function yolcuCozumu(girdi) {
  return girdi.kalemler.map(k => {
    let info;
    if (k.profil === 'alkol') {
      const litres = decimal(k.litre, 'Litre', { positive: true }), degrees = decimal(k.derece, 'Derece', { positive: true });
      info = passengerInfo('alkol', { litres, degrees });
    } else {
      info = passengerInfo(k.profil, { quantity: decimal(k.miktar, 'Miktar', { positive: true }) });
    }
    return { ad: k.ad, miktar: info.amount.replace(/\.?0+$/, '').replace('.', ',') + ' ' + info.unit, sinir: info.limit + ' ' + info.unit, icinde: info.within };
  });
}

export function soruKontrol(soru, secim) {
  return { dogru: secim === soru.dogru, dogruCevap: soru.secenekler[soru.dogru], aciklama: soru.aciklama };
}
