// GTİP araştırması ve GTİP kartı için tam liste: dört vergi dışındaki mali yükümlülükler ve ticaret politikası önlemleri.
// Her satırın durumu açıkça yazılır: kayıt var, kayıt yok ya da bu sitede henüz işlenmedi (resmî listeye bağlantıyla).
// KEMT bu modülü kullanmaz; KEMT'in vergi düzeni ayrıdır.
import { gtipTaxes } from './gtip-tax.js';
import { kosulluUyarilar } from './mense.js';
import { gozetimYukle, gozetimBul } from './gozetim.js';
import { gozetimSatirlari } from './gozetim-gorunum.js';

const TB = 'https://ticaret.gov.tr/ithalat/';
export const RESMI = Object.freeze({
  trt: { ad: '3093 sayılı Kanun ve ekli liste', url: 'https://www.trt.net.tr/bandrol/mevzuat/3093-sayili-turkiye-radyo-televizyon-kurumu-gelirleri-kanunu' },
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
 * Dönüş: [{ bolum: 'vergi'|'onlem', id, ad, durum: 'var'|'yok'|'islenmedi'|'bilgi', metin, kaynak? }]
 */
export function digerSatirlar(gtip, tarih, { kosullu = null } = {}) {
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
    { bolum: 'vergi', id: 'trt', ad: 'TRT bandrol ücreti', durum: 'islenmedi',
      metin: 'Ticari ithalatta 3093 sayılı Kanunun ekli listesindeki cihazlardan alınır. ' + ISLENMEDI, kaynak: RESMI.trt },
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
    { bolum: 'onlem', id: 'damping', ad: 'Damping ve telafi edici vergi', durum: 'islenmedi', metin: ISLENMEDI + ' Önlem menşe ülkeye ve firmaya göre değişir.', kaynak: RESMI.damping },
    { bolum: 'onlem', id: 'korunma', ad: 'Korunma önlemi (ek gümrük vergisi)', durum: 'islenmedi', metin: ISLENMEDI, kaynak: RESMI.korunma },
    { bolum: 'onlem', id: 'denetim', ad: 'Ürün güvenliği ve denetimi (TAREKS)', durum: 'islenmedi', metin: ISLENMEDI, kaynak: RESMI.denetim },
    { bolum: 'onlem', id: 'kota', ad: 'Tarife kontenjanı ve kota', durum: 'islenmedi', metin: ISLENMEDI, kaynak: RESMI.kota },
    { bolum: 'onlem', id: 'kullanilmis', ad: 'Kullanılmış veya yenileştirilmiş eşya', durum: 'islenmedi', metin: ISLENMEDI, kaynak: RESMI.kullanilmis },
  );
  return satirlar;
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
export async function vergiOnlemCiz(kap, gtip, tarih, { atla = [], gozetim = false, gecerli = () => true } = {}) {
  let kosullu = null, gzVeri = null;
  try { kosullu = await kosulluYukle(); } catch {}
  if (gozetim) { try { gzVeri = await gozetimYukle(); } catch {} }
  if (!gecerli()) return;
  const satirlar = digerSatirlar(gtip, tarih, { kosullu }).filter(s => !atla.includes(s.id));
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
