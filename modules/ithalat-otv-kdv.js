import { KAYNAKLAR, KONTROL, KDV_SATIRLARI, OTV_SATIRLARI, OTV_YOK_GEC_FASILLAR } from '../data/ithalat-otv-kdv.js';
import { TGTC_KODLARI } from '../data/tgtc-kodlari.js';

// Bütün 12 haneli GTİP'ler için ithalatta ÖTV ve KDV kararı.
// Durumlar: 'oran' (kesin, otomatik) · 'yok' (ÖTV listelerde yok → uygulanmaz) · 'secim' (GTİP tek başına yetmez;
// kullanıcı eşyanın niteliğine göre seçer) · 'ozel' (maktu, dilimli veya istisnalı; özel hesap ya da elle tutar).
// Kod 2026 TGTC'de yoksa null döner; bilinmeyen oran asla 0 sayılmaz.

// Dört listenin güncel hâllerinin yayımlandığı GİB sayfası (“hiçbir listede yok” kararının kaynağı).
const OTV_LISTELERI = 'https://www.gib.gov.tr/yardim-ve-kaynaklar/yararli-bilgiler/ozel-tuketim-vergisi-oran-ve-tutarlari';
const digitsOf = code => String(code ?? '').replace(/\D/g, '');
let known = null;
const kodVar = d => (known ??= new Set(TGTC_KODLARI.split('|').flatMap(g => { const [k, v] = g.split(':'); return v.split(',').map(s => k + s); }))).has(d);

function tablo(rows) {
  const t = [];
  for (const [onekler, sonuc, dayanak, liste] of rows) for (const p of onekler.split(/\s+/).filter(Boolean)) t.push([p, { sonuc, dayanak, liste }]);
  return t.sort((a, b) => b[0].length - a[0].length);
}
const KDV = tablo(KDV_SATIRLARI), OTV = tablo(OTV_SATIRLARI);
const bul = (t, d) => t.find(([p]) => d.startsWith(p))?.[1] ?? null;

function durum(sonuc) {
  if (typeof sonuc === 'string') return sonuc === 'yok' ? { durum: 'yok' } : { durum: 'oran', oran: sonuc };
  if (sonuc.secim) return { durum: 'secim', secenekler: sonuc.secim, not: sonuc.not, tibbi: Boolean(sonuc.tibbi) };
  return { durum: 'ozel', not: sonuc.ozel };
}

export function otvKarari(code) {
  const d = digitsOf(code);
  if (!/^\d{12}$/.test(d) || !kodVar(d)) return null;
  const s = bul(OTV, d);
  if (!s) return { durum: 'yok', dayanak: '(I)–(IV) sayılı listelerin hiçbirinde yer almıyor', liste: null };
  return { ...durum(s.sonuc), dayanak: s.dayanak, liste: s.liste };
}

export function kdvKarari(code) {
  const d = digitsOf(code);
  if (!/^\d{12}$/.test(d) || !kodVar(d)) return null;
  const s = bul(KDV, d);
  const k = s ? { ...durum(s.sonuc), dayanak: s.dayanak } : { durum: 'oran', oran: '20', dayanak: 'Karar m.1/1-a: indirimli listelerde yer almayan mallar (genel oran)' };
  const otv = otvKarari(d);
  const otvVar = otv?.durum === 'oran' && Number(otv.oran) > 0;
  // m.1/3: (I) sayılı listenin A bölümündeki gıdalardan ÖTV'ye tabi olanlarda KDV %10.
  if (k.durum === 'oran' && k.oran === '1' && /^\(I\) A/.test(k.dayanak) && otvVar) return { durum: 'oran', oran: '10', dayanak: k.dayanak + ' · m.1/3: ÖTV’ye tabi gıda' };
  // (II) 22: ÖTV'ye tabi mallar tıbbi cihaz indiriminden yararlanmaz.
  if (k.durum === 'secim' && k.tibbi && otvVar) return { durum: 'oran', oran: '20', dayanak: '(II) 22: ÖTV’ye tabi mallar tıbbi cihaz indirimi dışında' };
  return k;
}

const pencere = (start) => ({ start, ...KONTROL, verificationOnly: true });
const ici = (date, start) => typeof date === 'string' && date >= start && date <= KONTROL.checkedThrough;
const otvBaslangic = (d, liste) => liste ? KAYNAKLAR[liste].baslangic
  : OTV_YOK_GEC_FASILLAR.includes(d.slice(0, 2)) ? KAYNAKLAR.otv1.baslangic : KAYNAKLAR.otv4.baslangic;

// Otomatik doldurulabilen kayıt (yalnız 'oran' ve ÖTV 'yok' durumları). Diğer durumlar için null.
export function reviewedImportRate(kind, code, date) {
  const d = digitsOf(code);
  if (kind === 'KDV') {
    const k = kdvKarari(d), start = KAYNAKLAR.kdv.baslangic;
    if (k?.durum !== 'oran' || !ici(date, start)) return null;
    return { kind, gtip: code, method: 'nispi', percent: k.oran, source: KAYNAKLAR.kdv.url,
      authority: '2007/13033 sayılı Karar · ' + k.dayanak, ...pencere(start) };
  }
  if (kind !== 'ÖTV') return null;
  const o = otvKarari(d);
  if (!o || !['oran', 'yok'].includes(o.durum)) return null;
  const start = otvBaslangic(d, o.durum === 'yok' && !o.liste ? null : o.liste);
  if (!ici(date, start)) return null;
  const kaynak = o.liste ? KAYNAKLAR[o.liste] : KAYNAKLAR.otv4;
  if (o.durum === 'yok') return { kind, gtip: code, method: 'nispi', percent: '0', notApplicable: true, source: o.liste ? kaynak.url : OTV_LISTELERI,
    authority: '4760 sayılı Kanun · ' + o.dayanak, ...pencere(start) };
  return { kind, gtip: code, method: 'nispi', percent: o.oran, source: kaynak.url, authority: '4760 sayılı Kanun · ' + o.dayanak, ...pencere(start) };
}

// Seçim veya özel durum için kullanıcıya gösterilecek rehber. choices: [{percent,label}]; 'yok' seçeneği 0 olarak yazılır.
export function exciseGuidance(code, date) {
  const d = digitsOf(code), o = otvKarari(d);
  if (!o || !['secim', 'ozel'].includes(o.durum)) return null;
  const kaynak = KAYNAKLAR[o.liste] ?? KAYNAKLAR.otv4;
  if (!ici(date, kaynak.baslangic)) return null;
  const base = { source: kaynak.url, authority: 'GİB · ÖTV ' + o.dayanak };
  if (o.durum === 'ozel') return { ...base, message: o.not };
  return { ...base, message: o.not + ' GTİP tek başına yeterli değil; eşyanın niteliğine göre seç.',
    choices: o.secenekler.map(s => ({ percent: s.oran === 'yok' ? '0' : s.oran, label: s.etiket + (s.oran === 'yok' ? ' · ÖTV uygulanmaz' : '') })) };
}

export function vatGuidance(code, date) {
  const d = digitsOf(code), k = kdvKarari(d);
  if (!k || !['secim', 'ozel'].includes(k.durum) || !ici(date, KAYNAKLAR.kdv.baslangic)) return null;
  const base = { source: KAYNAKLAR.kdv.url, authority: 'GİB · 2007/13033 sayılı Karar · ' + k.dayanak };
  if (k.durum === 'ozel') return { ...base, message: k.not };
  return { ...base, message: k.not, choices: k.secenekler.map(s => ({ percent: s.oran, label: s.etiket })) };
}

// Tek oranlı standart matrah zinciriyle hesaplanmaması gereken ÖTV aileleri (maktu, dilimli, asgari maktu).
// Listede açıkça “özel” işaretli satırlar: alkol, tütün, akaryakıt, taşıtlar, cep telefonu.
export const requiresSpecialExcise = code => Boolean(bul(OTV, digitsOf(code))?.sonuc?.ozel);

// Kapsam raporu (test ve belgeler için): her durumda kaç GTİP var.
export function kapsam() {
  kodVar('');
  const say = { KDV: {}, ÖTV: {} };
  for (const d of known) {
    const k = kdvKarari(d).durum, o = otvKarari(d).durum;
    say.KDV[k] = (say.KDV[k] ?? 0) + 1; say.ÖTV[o] = (say.ÖTV[o] ?? 0) + 1;
  }
  return { toplam: known.size, ...say };
}
