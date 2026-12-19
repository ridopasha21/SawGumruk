// Tarife saptırması riski: eşya bazında, aynı pozisyondaki kodlar arasında hangi beyanın yükümlülükten kaçırdığı.
// “Bu eşya şu kodda olmalıyken şu koda saptırılabilir” (aşağı) ve “Bu kod beyan edildiyse eşya aslında şu olabilir” (yukarı).
// Yalnız sitedeki resmî kaynaklı veriler kullanılır: GV, İGV, ÖTV, KDV, EMY, TRT bandrolü, gözetim, damping, korunma,
// ihtisas gümrüğü ve özel ÖTV (III sayılı liste). Kaydı olmayan vergi karşılaştırılmaz (sıfır sayılmaz).
import { vergiOzeti } from './gtip-karti.js';
import { gozetimBul, esikMetni } from './gozetim.js';
import { dampingBul, korunmaBul, korunmaDonemi, ulkeUyar } from './tpsa.js';
import { trtBandrolSatirlari } from './vergi-onlem.js';
import { requiresSpecialExcise } from './ithalat-otv-kdv.js';
import { gtipTaxes } from './gtip-tax.js';
import { ihtisasBul } from './ihtisas.js';
import { ugdOzeti } from './urun-guvenligi.js';
export { ihtisasBul, ihtisasYukle } from './ihtisas.js';

const rakam = g => String(g ?? '').replace(/\D/g, '');
const yuzde = v => '%' + String(Math.round(v * 100) / 100).replace('.', ',');
const nokta = d => d.replace(/^(\d{4})(\d{2})(\d{2})(\d{2})(\d{2})$/, '$1.$2.$3.$4.$5');

/**
 * Bir kodun yükümlülük profili. veri: { gozetim, tpsa, ihtisas } (her biri yüklenemediyse null), ulke: mense.js kaydı ya da null.
 * vergi: { GV, İGV, ÖTV, KDV } → sayı (yüzde) ya da null (kayıt yok / seçim / özel hesap: karşılaştırılmaz).
 * yuk: 100 birim kıymete düşen GV + İGV + ÖTV + KDV (zincir); dördü de biliniyorsa.
 */
export function kodProfili(gtip, tarih, veri = {}, ulke = null) {
  const d = rakam(gtip), ozet = vergiOzeti(d, tarih);
  if (!ozet) return null;
  const vergi = Object.fromEntries(['GV', 'İGV', 'ÖTV', 'KDV'].map(t => {
    const v = ozet[t];
    return [t, v?.durum === 'uygulanmaz' ? 0 : v?.durum === 'oran' && /^\d+(\.\d+)?$/.test(String(v.oran)) ? Number(v.oran) : null];
  }));
  const { GV: g, 'İGV': i, 'ÖTV': o, KDV: k } = vergi;
  const yuk = [g, i, o, k].every(x => x !== null) ? g + i + o * (100 + g + i) / 100 + k * (100 + g + i + o * (100 + g + i) / 100) / 100 : null;
  const gv = gtipTaxes(nokta(d), tarih).find(r => r.kind === 'GV');
  const gz = veri.gozetim ? gozetimBul(veri.gozetim, d).kesin : null;
  const dmp = veri.tpsa ? dampingBul(veri.tpsa, d).kesin.filter(r => ulkeUyar(r, ulke)) : null;
  const krn = veri.tpsa ? korunmaBul(veri.tpsa, d).kesin.filter(r => ulkeUyar(r, ulke) && korunmaDonemi(r, tarih)) : null;
  return {
    kod: d, vergi, yuk,
    emy: gv?.emy && Number(gv.emy) > 0 ? Number(gv.emy) : 0,
    trt: trtBandrolSatirlari(d).length > 0,
    ozelOtv: requiresSpecialExcise(d),
    gozetim: gz && gz.map(k => esikMetni(k) || 'gözetim belgesi / kayıt'),
    damping: dmp && [...new Set(dmp.map(r => r.ulke + ' ' + r.oran))],
    korunma: krn && krn.map(r => r.madde + ': ' + korunmaDonemi(r, tarih).miktar),
    ihtisas: veri.ihtisas ? ihtisasBul(veri.ihtisas, d).map(k => k.ad + (k.kosul ? ' (' + k.kosul + ')' : '')) : null,
    ugd: veri.ugd ? ugdOzeti(veri.ugd, d) : null,
  };
}

/**
 * Doğru kod yerine saptırılan kod beyan edilirse elde edilen avantajlar.
 * Dönüş: { puan, maddeler: [metin], vergiFarki } — puan sıralama içindir, hukuki değer taşımaz.
 */
export function avantaj(dogru, saptirilan) {
  const maddeler = [];
  let puan = 0;
  for (const t of ['GV', 'İGV', 'ÖTV', 'KDV']) {
    const a = dogru.vergi[t], b = saptirilan.vergi[t];
    if (a !== null && b !== null && b < a) maddeler.push(t + ' ' + yuzde(a) + ' → ' + yuzde(b));
  }
  let vergiFarki = null;
  if (dogru.yuk !== null && saptirilan.yuk !== null) {
    vergiFarki = dogru.yuk - saptirilan.yuk;
    if (vergiFarki > 0.005) { puan += vergiFarki; maddeler.push('100 TL kıymette yaklaşık ' + String(Math.round(vergiFarki * 100) / 100).replace('.', ',') + ' TL daha az vergi'); }
  } else puan += maddeler.length * 2;
  if (dogru.emy > saptirilan.emy) { puan += dogru.emy - saptirilan.emy; maddeler.push('Ek Mali Yükümlülük ' + yuzde(dogru.emy) + ' → ' + yuzde(saptirilan.emy)); }
  const kacis = (ad, a, b, ek = 15) => { if (a?.length && b && !b.length) { puan += ek; maddeler.push(ad + ': ' + a.join('; ')); } };
  kacis('Gözetimden kaçar', dogru.gozetim, saptirilan.gozetim);
  kacis('Damping/telafi edici vergiden kaçar', dogru.damping, saptirilan.damping, 25);
  kacis('Korunma önleminden kaçar', dogru.korunma, saptirilan.korunma, 20);
  kacis('İhtisas gümrüğünden kaçar', dogru.ihtisas, saptirilan.ihtisas, 10);
  kacis('Uygunluk denetiminden kaçar', dogru.ugd?.denetim, saptirilan.ugd?.denetim, 15);
  kacis('İthal yasağından kaçar', dogru.ugd?.yasak, saptirilan.ugd?.yasak, 40);
  if (dogru.trt && !saptirilan.trt) { puan += 5; maddeler.push('TRT bandrolü listesinden çıkar'); }
  if (dogru.ozelOtv && !saptirilan.ozelOtv) { puan += 30; maddeler.push('Özel ÖTV’den (III sayılı liste: alkol, tütün) çıkar'); }
  return { puan, maddeler, vergiFarki };
}

/**
 * Seçili kod için iki yönlü saptırma listesi. kodlar: 2026 cetvelindeki 12 haneli kodlar (sıralı).
 * Karşılaştırma aynı pozisyondaki (4 hane) kodlarla yapılır; aynı alt pozisyondakiler işaretlenir.
 */
export function saptirmaRiski(gtip, tarih, kodlar, veri = {}, { ulke = null, limit = 8 } = {}) {
  const d = rakam(gtip), ben = kodProfili(d, tarih, veri, ulke);
  if (!ben) return { asagi: [], yukari: [] };
  const asagi = [], yukari = [];
  for (const c of kodlar) {
    if (c === d || !c.startsWith(d.slice(0, 4))) continue;
    const o = kodProfili(c, tarih, veri, ulke);
    if (!o) continue;
    const ayniAlt = c.slice(0, 6) === d.slice(0, 6);
    const a = avantaj(ben, o), y = avantaj(o, ben);
    if (a.maddeler.length) asagi.push({ kod: c, ayniAlt, ...a });
    if (y.maddeler.length) yukari.push({ kod: c, ayniAlt, ...y });
  }
  const sirala = l => l.sort((x, y) => y.puan - x.puan || (y.ayniAlt - x.ayniAlt) || x.kod.localeCompare(y.kod)).slice(0, limit);
  return { profil: ben, asagi: sirala(asagi), yukari: sirala(yukari) };
}
