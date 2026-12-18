// Ticaret politikası savunma araçları: damping, sübvansiyon (telafi edici vergi) ve korunma önlemleri.
// Veri: data/gumruk/tpsa.json (scripts/import-tpsa.py, Ticaret Bakanlığının yürürlükteki önlemler listeleri).
// Kurallar: önlem yoksa “yok”, liste dışı tarih veya cetvelde olmayan kod için açık uyarı; oran tahmin edilmez.
import { TGTC_KODLARI } from '../data/tgtc-kodlari.js';

let soz = null;
export const tpsaYukle = (url = new URL('../data/gumruk/tpsa.json', import.meta.url)) =>
  soz ??= fetch(url).then(r => { if (!r.ok) throw new Error(); return r.json(); }).catch(e => { soz = null; throw e; });

let tgtc = null;
const cetvelde = onek => {
  tgtc ??= TGTC_KODLARI.split('|').flatMap(g => { const [b, s] = g.split(':'); return s.split(',').map(x => b + x); });
  return tgtc.some(c => c.startsWith(onek));
};
const rakam = g => String(g ?? '').replace(/\D/g, '');
const kapsar = (r, d) => r.kodlar.some(k => d.startsWith(k)) && !(r.haric ?? []).some(k => d.startsWith(k));
// Listede 2026 cetvelinde bulunmayan kodlardan, GTİP ile aynı alt pozisyonda olanlar (eşleştirme tahmin edilmez).
const olasiKodlar = (r, d) => r.kodlar.filter(k => k.length > 6 && !cetvelde(k) && d.startsWith(k.slice(0, 6)));

export const trTarih = t => t ? t.split('-').reverse().join('.') : '';
export const noktali = k => k.length === 12 ? k.replace(/^(\d{4})(\d{2})(\d{2})(\d{2})(\d{2})$/, '$1.$2.$3.$4.$5') : k.replace(/^(\d{4})(\d+)$/, (m, a, b) => a + '.' + b.match(/.{1,2}/g).join('.'));

/** ulke: modules/mense.js ULKELER kaydı ({ ad, gruplar }) ya da null. */
export function ulkeUyar(r, ulke) {
  if (!ulke) return true;
  if (r.tumUlkeler) return true;
  if (r.ab) return ulke.gruplar.includes('AB') && !r.abHaric.includes(ulke.ad);
  return r.menseAdi === ulke.ad;
}

export function dampingBul(veri, gtip) {
  const d = rakam(gtip);
  if (d.length !== 12) return { kesin: [], olasi: [] };
  const kesin = veri.damping.filter(r => kapsar(r, d));
  const olasi = kesin.length ? [] : veri.damping.flatMap(r => olasiKodlar(r, d).map(kod => ({ ...r, kod })));
  return { kesin, olasi };
}

export function korunmaBul(veri, gtip) {
  const d = rakam(gtip);
  if (d.length !== 12) return { kesin: [], olasi: [] };
  const kesin = veri.korunma.filter(r => kapsar(r, d));
  const olasi = kesin.length ? [] : veri.korunma.flatMap(r => olasiKodlar(r, d).map(kod => ({ ...r, kod })));
  return { kesin, olasi };
}

export const korunmaDonemi = (r, tarih) => r.donemler.find(x => x.bas <= tarih && tarih <= x.bit) ?? null;

const ulkeMetni = r => r.ab ? 'Avrupa Birliği' + (r.abHaric.length ? ' (' + r.abHaric.join(', ') + ' hariç)' : '') : r.ulke;
const TUR = { DK: 'dampinge karşı', 'DK (ÖK)': 'dampinge karşı (önlemlerin etkisiz kılınması)', SK: 'sübvansiyona karşı (telafi edici)' };
const turMetni = t => TUR[t] ?? (t.startsWith('DK') ? 'dampinge karşı' : t);
const aralik = o => /\d\s*-\s*%?\s*\d/.test(o);

function dampingKalemi(r, tarih) {
  const notlar = [];
  if (r.firma || aralik(r.oran)) notlar.push('oran firmaya göre değişir, firma listesi tebliğde');
  if (r.gecici) notlar.push('geçici önlem (teminat)');
  if (r.bitis && r.bitis < tarih) notlar.push('normal süresi ' + trTarih(r.bitis) + '’de doldu; Bakanlık listesinde yürürlükte görünüyor (gözden geçirme sürebilir)');
  if (r.rgTarih && tarih < r.rgTarih) notlar.push('bu tebliğ ' + trTarih(r.rgTarih) + ' tarihli; önceki tarih için önceki tebliğe bak');
  return ulkeMetni(r) + ': ' + (r.oran || 'oran tabloda yok') + ' · ' + turMetni(r.tur) + ' · Tebliğ ' + r.teblig +
    (r.rgTarih ? ', RG ' + trTarih(r.rgTarih) + (r.rgNo ? '/' + r.rgNo : '') : '') + (notlar.length ? ' (' + notlar.join('; ') + ')' : '');
}

const gruplu = rows => {
  const m = new Map();
  for (const r of rows) {
    const g = m.get(r.dosya) ?? m.set(r.dosya, { madde: r.madde, gtipMetni: r.gtipMetni, aciklama: new Set(), rows: [] }).get(r.dosya);
    g.rows.push(r); for (const n of r.aciklama ?? []) g.aciklama.add(n);
  }
  return [...m.values()].map(g => ({ ...g, aciklama: [...g.aciklama] }));
};

/** GTİP araştırması ve GTİP kartı satırı: { durum, metin, liste?, kaynak }. */
export function dampingSatiri(veri, gtip, tarih, ulke = null) {
  const kaynak = { ad: veri.meta.damping.ad, url: veri.meta.damping.url };
  const listeNotu = 'Bakanlık listesi ' + trTarih(veri.meta.damping.listeTarihi) + ' tarihli; sonraki tebliğler için listeyi kontrol et.';
  const { kesin, olasi } = dampingBul(veri, gtip);
  if (!kesin.length) {
    if (olasi.length) return { durum: 'bilgi', kaynak,
      metin: 'Listede bu alt pozisyondan ' + [...new Set(olasi.map(r => noktali(r.kod) + ' (' + r.madde + ', ' + ulkeMetni(r) + ')'))].join(', ') +
        ' var; bu kod 2026 cetvelinde yok. Eşya o ürünse önlem uygulanabilir; yeni koda karşılığını tebliğden kontrol et.' };
    return { durum: 'yok', kaynak, metin: 'Yürürlükteki damping ve sübvansiyon önlemleri listesinde bu GTİP yok. ' + listeNotu };
  }
  const uyan = kesin.filter(r => ulkeUyar(r, ulke));
  const tumUlkeler = [...new Set(kesin.map(ulkeMetni))].join(', ');
  if (ulke && !uyan.length) return { durum: 'yok', kaynak,
    metin: ulke.ad + ' menşei için önlem yok. Bu GTİP’te önlem uygulanan menşeler: ' + tumUlkeler + '. ' + listeNotu };
  const liste = gruplu(uyan).map(g => g.madde + ' (' + g.gtipMetni + '): ' + g.rows.map(r => dampingKalemi(r, tarih)).join(' · ') +
    (g.aciklama.length ? ' · Not: ' + g.aciklama.join(' ') : ''));
  return { durum: 'var', kaynak, liste,
    metin: (ulke ? ulke.ad + ' menşeli eşyada önlem var. ' : 'Önlem menşe ülkeye ve firmaya göre uygulanır; menşe seçilirse yalnız o ülke gösterilir. ') +
      'Ürün tanımı tebliğin karar maddesindekidir; eşya tanıma uymuyorsa önlem uygulanmaz. ' + listeNotu };
}

export function korunmaSatiri(veri, gtip, tarih, ulke = null) {
  const kaynak = { ad: veri.meta.korunma.ad, url: veri.meta.korunma.url };
  const listeNotu = 'Bakanlık listesi ' + trTarih(veri.meta.korunma.listeTarihi) + ' tarihli.';
  const { kesin, olasi } = korunmaBul(veri, gtip);
  if (!kesin.length) {
    if (olasi.length) return { durum: 'bilgi', kaynak, metin: 'Listede bu alt pozisyondan ' + olasi.map(r => noktali(r.kod) + ' (' + r.madde + ')').join(', ') + ' var; bu kod 2026 cetvelinde yok.' };
    return { durum: 'yok', kaynak, metin: 'Yürürlükteki korunma önlemleri listesinde bu GTİP yok. ' + listeNotu };
  }
  const uyan = kesin.filter(r => ulkeUyar(r, ulke));
  if (ulke && !uyan.length) return { durum: 'yok', kaynak, metin: ulke.ad + ' menşei için önlem yok. Önlem yalnız ' + kesin.map(r => r.ulke).join(', ') + ' menşeine uygulanıyor. ' + listeNotu };
  let durum = 'bilgi';
  const liste = uyan.map(r => {
    const donem = korunmaDonemi(r, tarih);
    const teb = r.tebligler.filter(t => /Önlem Karar|Kapanış/.test(t.tur)).map(t => t.no + (t.rgTarih ? ' (RG ' + trTarih(t.rgTarih) + ')' : '')).join(', ');
    let bas;
    if (tarih > r.bitis) bas = 'önlemin bitişi ' + trTarih(r.bitis) + '; bu listede uzatma kaydı yok, resmî sayfadan kontrol et';
    else if (tarih < r.baslangic) bas = 'önlem ' + trTarih(r.baslangic) + '’de başlıyor';
    else if (!donem) bas = 'bu tarih için dönem tutarı tabloda yok';
    else { durum = 'var'; bas = donem.miktar + ' (' + trTarih(donem.bas) + '–' + trTarih(donem.bit) + ' dönemi)'; }
    return r.madde + ' · ' + (r.tumUlkeler ? 'tüm ülkeler' : r.ulke + ' menşeli') + ': ' + bas + ' · ' + r.asama + ', bitiş ' + trTarih(r.bitis) +
      (teb ? ' · ' + teb : '') + (r.kontenjan.length ? ' · Kontenjan: ' + r.kontenjan.join('; ') : '');
  });
  return { durum, kaynak, liste,
    metin: 'Ek gümrük vergisi olarak alınır. Muaf tutulan ülkeler ve kontenjan koşulları Kararda yazar. ' + listeNotu };
}
