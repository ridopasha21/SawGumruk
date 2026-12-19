// GTİP araştırması ve GTİP kartı için tam liste: dört vergi dışındaki mali yükümlülükler ve ticaret politikası önlemleri.
// Her satırın durumu açıkça yazılır: kayıt var, kayıt yok ya da bu sitede henüz işlenmedi (resmî listeye bağlantıyla).
// KEMT bu modülü kullanmaz; KEMT'in vergi düzeni ayrıdır.
import { gtipTaxes } from './gtip-tax.js';
import { kosulluUyarilar, ulkeBul } from './mense.js';
import { tpsaYukle, dampingSatiri, korunmaSatiri } from './tpsa.js';
import { ihtisasYukle, ihtisasBul } from './ihtisas.js';
import { kontenjanYukle, kontenjanSatiri } from './kontenjan.js';
import { ugdYukle, ugdSatiri } from './urun-guvenligi.js';
import { kullanilmisYukle, kullanilmisSatiri } from './kullanilmis.js';
import { gozetimYukle, gozetimBul } from './gozetim.js';
import { gozetimSatirlari } from './gozetim-gorunum.js';
import { TRT_BANDROL } from '../data/trt-bandrol.js';

import { TGTC_KODLARI } from '../data/tgtc-kodlari.js';

// Listedeki kod → önek. "8517.13.00.00.00" gibi ulusal hanesi sıfır olan kod, o tarihte bölünmemiş alt pozisyonun tamamıdır (851713).
export const trtOnek = k => { let d = k.replace(/\D/g, ''); if (d.length === 12) d = d.replace(/(00)+$/, ''); return d.length < 6 ? k.replace(/\D/g, '') : d; };
let tgtc = null;
const tgtcte = onek => {
  tgtc ??= TGTC_KODLARI.split('|').flatMap(g => { const [b, s] = g.split(':'); return s.split(',').map(x => b + x); });
  return tgtc.some(c => c.startsWith(onek));
};

// TRT bandrol listesinde bu GTİP'i kapsayan satırlar (aynı kod birden çok cihaz satırında olabilir; eşyaya uyan seçilir).
export function trtBandrolSatirlari(gtip) {
  const d = String(gtip ?? '').replace(/\D/g, '');
  if (d.length !== 12) return [];
  return TRT_BANDROL.satirlar.filter(s => s.kodlar.some(k => d.startsWith(trtOnek(k))));
}
// Listede 2022 cetveline göre yazılmış, 2026 cetvelinde artık bulunmayan kodlardan aynı alt pozisyondakiler (eşleştirme tahmin edilmez).
export function trtOlasi(gtip) {
  const d = String(gtip ?? '').replace(/\D/g, '');
  if (d.length !== 12) return [];
  return TRT_BANDROL.satirlar.flatMap(s => s.kodlar.filter(k => { const o = trtOnek(k); return o.length > 6 && !tgtcte(o) && d.startsWith(o.slice(0, 6)); }).map(k => ({ ...s, kod: k })));
}

const TB = 'https://ticaret.gov.tr/ithalat/';
export const RESMI = Object.freeze({
  trt: { ad: 'TRT Bandrol · 2022/5610 sayılı Cumhurbaşkanı Kararı', url: 'https://www.trt.net.tr/bandrol/mevzuat/2022-5610-sayili-cumhurbaskani-karari' },
  damping: { ad: 'Ticaret Bakanlığı · Damping ve sübvansiyon önlemleri', url: TB + 'ticaret-politikasi-savunma-araclari/damping-ve-subvansiyon' },
  korunma: { ad: 'Ticaret Bakanlığı · Yürürlükteki korunma önlemleri', url: TB + 'ticaret-politikasi-savunma-araclari/korunma-onlemleri/yururlukteki-onlemler' },
  denetim: { ad: 'Ticaret Bakanlığı · 2026 ithalat tebliğleri', url: TB + 'ithalat-mevzuati/ithalat-rejimi-karari-igv-karari-ve-ithalat-tebligleri/3-ithalat-tebligleri-2026-yili' },
  kota: { ad: 'Ticaret Bakanlığı · Askıya alma ve tarife kontenjanı', url: TB + 'askiya-alma-ve-tarife-kontenjani' },
  kullanilmis: { ad: 'Ticaret Bakanlığı · Kullanılmış veya yenileştirilmiş eşya ithalatı', url: TB + 'kullanilmis-veya-yenilestirilmis-esya-ithalati' },
  tara: { ad: 'TARA · Türk Gümrük Tarifesi', url: 'https://uygulama.gtb.gov.tr/Tara/TarifeBasitArama' },
});

const ISLENMEDI = 'Bu sitede henüz işlenmedi; resmî listeden kontrol et.';

/**
 * Dört vergi dışındaki satırlar. kosullu: data/gumruk/kosullu.json (yoksa V–VII satırı “yüklenemedi” der).
 * tpsa: data/gumruk/tpsa.json (yoksa damping ve korunma satırı “yüklenemedi” der). ulke: mense.js ULKELER kaydı ya da null.
 * Dönüş: [{ bolum: 'vergi'|'onlem', id, ad, durum: 'var'|'yok'|'islenmedi'|'bilgi', metin, liste?, kaynak? }]
 */
export function digerSatirlar(gtip, tarih, { kosullu = null, tpsa = null, ulke = null, ihtisas = null, kontenjan = undefined, ugd = undefined, kullanilmis = undefined } = {}) {
  const d = String(gtip ?? '').replace(/\D/g, '');
  if (d.length !== 12) return [];
  const gv = gtipTaxes(d.replace(/^(\d{4})(\d{2})(\d{2})(\d{2})(\d{2})$/, '$1.$2.$3.$4.$5'), tarih).find(r => r.kind === 'GV');
  const emy = gv?.emy && Number(gv.emy) > 0 ? gv.emy : null;
  const cay = d.startsWith('0902');
  const satirlar = [
    { bolum: 'vergi', id: 'emy', ad: 'Ek Mali Yükümlülük',
      ...(emy ? { durum: 'var', metin: '%' + emy.replace('.', ',') + ' (Diğer Ülkeler), gümrük vergisine ek olarak alınır.' }
        : cay ? { durum: 'var', metin: 'Çayda kilogram başına ABD doları olarak alınır; hesap için Özel vergi hesabı sayfasını kullan.' }
          : { durum: gv ? 'yok' : 'bilgi', metin: gv ? 'Diğer Ülkeler sütununda Ek Mali Yükümlülük yok.' : 'GV kaydı olmadığı için kontrol edilemedi.' }),
      kaynak: gv ? { ad: gv.authority, url: gv.source } : null },
    trtSatiri(d),
    { bolum: 'vergi', id: 'kkdf', ad: 'KKDF', durum: 'bilgi',
      metin: 'Kaynak Kullanımını Destekleme Fonu GTİP’e değil ödeme şekline bağlıdır (ör. vadeli ithalat); GTİP’ten belirlenmez.' },
  ];
  const kos = kosullu ? kosulluUyarilar(kosullu, d) : null;
  const liste = ad => (kos ?? []).filter(u => u.liste === ad);
  const askiya = liste('V sayılı Liste'), nihai = [...liste('VI sayılı Liste'), ...liste('VII sayılı Liste')];
  const kosMetin = u => u.map(x => x.liste + ' satır ' + x.satir + (x.oran != null ? ', GV %' + String(x.oran).replace('.', ',') : '') + ': ' + x.tanim.slice(0, 160)).join(' · ');
  satirlar.push(
    { bolum: 'onlem', id: 'askiya', ad: 'Askıya alma (V sayılı liste)',
      ...(kos === null ? { durum: 'bilgi', metin: 'Liste yüklenemedi.' } : askiya.length ? { durum: 'var', metin: kosMetin(askiya) + ' · Eşya tanımına bağlıdır; uyuyorsa indirimli GV uygulanır.' } : { durum: 'yok', metin: 'Bu GTİP için askıya alma satırı yok.' }) },
    { bolum: 'onlem', id: 'nihai', ad: 'Nihai kullanım (VI ve VII sayılı listeler)',
      ...(kos === null ? { durum: 'bilgi', metin: 'Liste yüklenemedi.' } : nihai.length ? { durum: 'var', metin: kosMetin(nihai) + ' · Nihai kullanım koşuluna bağlıdır.' } : { durum: 'yok', metin: 'Bu GTİP için nihai kullanım satırı yok.' }) },
    { bolum: 'onlem', id: 'damping', ad: 'Damping ve telafi edici vergi',
      ...(tpsa ? dampingSatiri(tpsa, d, tarih, ulke) : { durum: 'bilgi', metin: 'Önlem listesi yüklenemedi; resmî listeden kontrol et.', kaynak: RESMI.damping }) },
    { bolum: 'onlem', id: 'korunma', ad: 'Korunma önlemi (ek gümrük vergisi)',
      ...(tpsa ? korunmaSatiri(tpsa, d, tarih, ulke) : { durum: 'bilgi', metin: 'Önlem listesi yüklenemedi; resmî listeden kontrol et.', kaynak: RESMI.korunma }) },
    { bolum: 'onlem', id: 'ihtisas', ad: 'İhtisas gümrüğü', ...ihtisasSatiri(d, ihtisas) },
    { bolum: 'onlem', id: 'denetim', ad: 'Ürün güvenliği ve denetimi', ...(ugd === undefined ? { durum: 'islenmedi', metin: ISLENMEDI, kaynak: RESMI.denetim } : ugdSatiri(ugd, d)) },
    { bolum: 'onlem', id: 'kota', ad: 'Tarife kontenjanı ve kota', ...(kontenjan === undefined ? { durum: 'islenmedi', metin: ISLENMEDI, kaynak: RESMI.kota } : kontenjanSatiri(kontenjan, d, ulke, tarih)) },
    { bolum: 'onlem', id: 'kullanilmis', ad: 'Kullanılmış veya yenileştirilmiş eşya', ...(kullanilmis === undefined ? { durum: 'islenmedi', metin: ISLENMEDI, kaynak: RESMI.kullanilmis } : kullanilmisSatiri(kullanilmis, d)) },
  );
  return satirlar;
}

function ihtisasSatiri(d, veri) {
  const kaynak = { ad: 'Ticaret Bakanlığı · İhtisas gümrükleri', url: 'https://ticaret.gov.tr/gumruk-islemleri/gumruk-idareleri/ihtisas-gumrukleri-uygulamasi/ihtisas-gumrukleri' };
  if (!veri) return { durum: 'bilgi', metin: 'İhtisas listesi yüklenemedi; resmî sayfadan kontrol et.', kaynak };
  const k = ihtisasBul(veri, d);
  const acik = veri.uygulamalar.filter(u => u.kurallar.length).map(u => u.ad.toLocaleLowerCase('tr-TR')).join(', ');
  const kapali = veri.uygulamalar.filter(u => !u.kurallar.length).map(u => u.ad.toLocaleLowerCase('tr-TR')).join(', ');
  if (k.length) return { durum: 'var', kaynak, metin: 'Serbest dolaşıma giriş yalnız yetkili gümrük müdürlüklerinden yapılır.',
    liste: k.map(x => x.ad + (x.kosul ? ' (' + x.kosul + ')' : '') + ': ' + (x.idareler.length ? x.idareler.join(', ') : 'idareler için tebliğe bak') + ' · ' + x.teblig) };
  return { durum: 'bilgi', kaynak, metin: 'GTİP kapsamı Bakanlık metninde açık olan uygulamalarda (' + acik + ') bu kod yok. Kapsamı tebliğ ekinde olan uygulamalar henüz GTİP ile eşleştirilmedi: ' + kapali + '. Eşya bunlardan birine giriyorsa tebliğe bak.' };
}

function trtSatiri(d) {
  const s = trtBandrolSatirlari(d), oran = o => '%' + o.replace('.', ',');
  const ortak = { bolum: 'vergi', id: 'trt', ad: 'TRT bandrol ücreti', kaynak: RESMI.trt };
  if (!s.length) {
    const o = trtOlasi(d);
    if (o.length) return { ...ortak, durum: 'bilgi', metin: 'Listede bu alt pozisyondan ' + o.map(x => x.kod + ' (' + x.cihaz + ' ' + oran(x.oran) + ')').join(', ') +
      ' var; bu kod 2026 cetvelinde yok. Eşya o cihazsa satır uygulanabilir; yeni koda karşılığını kontrol et.' };
    return { ...ortak, durum: 'yok', metin: 'Bandrole tabi cihaz listesinde bu GTİP yok. Listede adı geçmeyen ve yayın alabilen diğer cihazlarda oran %0.' };
  }
  return { ...ortak, durum: 'var',
    metin: s.map(x => x.cihaz + ' ' + oran(x.oran)).join(' · ') + (s.length > 1 ? ' (eşyaya uyan satır uygulanır)' : '') +
      '. Yalnız yayın alabilen cihazda ve ticari ithalatta alınır; matrah ' + TRT_BANDROL.matrah.charAt(0).toLowerCase() + TRT_BANDROL.matrah.slice(1) + '.' };
}

export const DURUMLAR = Object.freeze({ var: 'Var', yok: 'Yok', islenmedi: 'İşlenmedi', bilgi: 'Bilgi' });

let kosulluSoz = null;
export const kosulluYukle = (url = new URL('../data/gumruk/kosullu.json', import.meta.url)) =>
  kosulluSoz ??= fetch(url).then(r => { if (!r.ok) throw new Error(); return r.json(); }).catch(e => { kosulluSoz = null; throw e; });

const el = (tag, text = '', cls = '') => { const n = document.createElement(tag); if (text) n.textContent = text; if (cls) n.className = cls; return n; };

function satirCiz(s) {
  const li = el('li', '', 'onlem-satir onlem-' + s.durum);
  const bas = el('p', '', 'onlem-bas');
  bas.append(el('strong', s.ad), el('span', DURUMLAR[s.durum], 'onlem-durum'));
  li.append(bas, el('p', s.metin, 'onlem-metin'));
  if (s.liste?.length) { const ul = el('ul', '', 'onlem-alt'); for (const x of s.liste) ul.append(el('li', x)); li.append(ul); }
  if (s.kaynak?.url) {
    const a = Object.assign(el('a', s.kaynak.ad), { href: s.kaynak.url, target: '_blank', rel: 'noopener noreferrer' });
    const k = el('p', '', 'kaynak'); k.append(a); li.append(k);
  }
  return li;
}

/**
 * kap içine iki başlık altında tam listeyi çizer. atla: gösterilmeyecek satır kimlikleri (kartta ayrı bölümü olanlar).
 * gozetim: true ise önlemler başına gözetim satırları eklenir (GTİP araştırması).
 */
export async function vergiOnlemCiz(kap, gtip, tarih, { atla = [], gozetim = false, mense = '', gecerli = () => true } = {}) {
  let kosullu = null, gzVeri = null, tpsa = null, ihtisas = null;
  try { kosullu = await kosulluYukle(); } catch {}
  try { tpsa = await tpsaYukle(); } catch {}
  try { ihtisas = await ihtisasYukle(); } catch {}
  let kontenjan = null, ugd = null, kullanilmis = null;
  try { kontenjan = await kontenjanYukle(); } catch {}
  try { ugd = await ugdYukle(); } catch {}
  try { kullanilmis = await kullanilmisYukle(); } catch {}
  if (gozetim) { try { gzVeri = await gozetimYukle(); } catch {} }
  if (!gecerli()) return;
  const satirlar = digerSatirlar(gtip, tarih, { kosullu, tpsa, ihtisas, kontenjan, ugd, kullanilmis, ulke: ulkeBul(mense) }).filter(s => !atla.includes(s.id));
  kap.replaceChildren();
  if (!satirlar.length) return;
  for (const [bolum, baslik] of [['vergi', 'Diğer vergi ve yükümlülükler'], ['onlem', 'Ticaret politikası önlemleri']]) {
    const ul = el('ul', '', 'onlem-liste');
    if (bolum === 'onlem' && gozetim) {
      const durum = gzVeri ? (gozetimBul(gzVeri, gtip).kesin.length ? 'var' : 'yok') : 'bilgi';
      const li = el('li', '', 'onlem-satir onlem-' + durum);
      const bas = el('p', '', 'onlem-bas'); bas.append(el('strong', 'Gözetim'), el('span', DURUMLAR[durum], 'onlem-durum'));
      li.append(bas, ...(gzVeri ? gozetimSatirlari(gzVeri, gtip, { tarih }) : [el('p', 'Gözetim verisi yüklenemedi.', 'onlem-metin')]));
      ul.append(li);
    }
    for (const s of satirlar.filter(x => x.bolum === bolum)) ul.append(satirCiz(s));
    kap.append(el('h3', baslik, 'onlem-baslik'), ul);
  }
  kap.append(el('p', '“İşlenmedi” satırları için kaynak bu siteye eklenene kadar resmî listeyi veya TARA’yı kontrol et. Kayıt yoksa vergi sıfır sayılmaz.', 'muted onlem-dipnot'));
}
