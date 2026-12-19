// Tarım ürünlerinde açılan tarife kontenjanları (serbest ticaret anlaşmaları; Ticaret Bakanlığı konsolide Karar metinleri).
// Veri: data/gumruk/kontenjan.json (scripts/import-kontenjan.py). Oran ve miktar Karar tablosundaki gibi; dipnotlar aynen.
import { SANAYI_KONTENJAN, SANAYI_KAYNAK } from '../data/sanayi-kontenjan.js';

let soz = null;
export const kontenjanYukle = (url = new URL('../data/gumruk/kontenjan.json', import.meta.url)) =>
  soz ??= fetch(url).then(r => { if (!r.ok) throw new Error(); return r.json(); }).catch(e => { soz = null; throw e; });

const rakam = g => String(g ?? '').replace(/\D/g, '');
const kapsar = (r, d) => r.kodlar.some(k => d.startsWith(k)) && !r.haric.some(k => d.startsWith(k));
// ulke: mense.js kaydı ({ ad, gruplar }); '@AB' AB üyeleriyle eşleşir.
export const ulkeKararda = (karar, ulke) => karar.ulkeler.some(u => u === '@AB' ? ulke.gruplar.includes('AB') : u === ulke.ad);
const ulkeAdi = karar => karar.ulkeler.map(u => u === '@AB' ? 'Avrupa Birliği' : u).join(' / ');

export function kontenjanBul(veri, gtip, ulke = null) {
  const d = rakam(gtip);
  if (d.length !== 12 || !veri) return [];
  return veri.kararlar.filter(k => !ulke || ulkeKararda(k, ulke))
    .flatMap(k => k.satirlar.filter(r => kapsar(r, d)).map(r => ({ ...r, karar: k })));
}

/** Sanayi ürünleri kontenjanı (erga omnes): GTP öneki eşleşen ve tarihte geçerli satırlar. Tarih yoksa hepsi. */
export function sanayiBul(gtip, tarih = null) {
  const d = rakam(gtip);
  if (d.length !== 12) return [];
  return SANAYI_KONTENJAN.filter(r => r.kodlar.some(k => d.startsWith(rakam(k))) && (!tarih || (r.karar.baslangic <= tarih && tarih <= r.karar.bitis)));
}
const trT = t => t.split('-').reverse().join('.');
const DIPNOT = { '*': 'yalnız tanımdaki özellikteki ürün', '*,a': 'yalnız tanımdaki ürün ve amaç; nihai kullanım hükümlerine tabi' };
const sanayiMetni = r => 'Sanayi: ' + r.tanim + ' · ' + r.miktar + ' ' + r.birim + ' · ' + r.karar.vergi + ' %' + r.oran + ' · ' + trT(r.karar.baslangic) + '–' + trT(r.karar.bitis) +
  (DIPNOT[r.dipnot] ? ' · ' + DIPNOT[r.dipnot] : '') + (r.karar.kosul ? ' · ' + r.karar.kosul : '') + (r.not ? ' · ' + r.not : '') + ' · ' + r.karar.ad + ' (RG ' + r.karar.rg + ')';

export function vergiMetni(r) {
  const dip = r.karar.dipnotlar?.[r.vergi];
  const v = dip ? 'dipnot (' + r.vergi + '): ' + dip : !r.vergi ? 'tabloda yok' : /^\d+([.,]\d+)?$/.test(r.vergi) ? 'GV %' + r.vergi : r.vergi;
  return v + (r.emy && r.emy !== '-' ? ' · EMY ' + (/^\d/.test(r.emy) ? '%' + r.emy : r.emy) : '');
}

export function kontenjanSatiri(veri, gtip, ulke = null, tarih = null) {
  const kaynak = { ad: veri ? veri.meta.kaynak : 'Ticaret Bakanlığı · Askıya alma ve tarife kontenjanı', url: veri ? veri.meta.url : 'https://ticaret.gov.tr/ithalat/askiya-alma-ve-tarife-kontenjani' };
  const sanayi = sanayiBul(gtip, tarih);
  const sanayiNot = 'Sanayi kontenjanı her menşede, yalnız tanımdaki eşyada, kontenjan miktarı içinde ve Ticaret Bakanlığının ithal lisansıyla uygulanır; kontenjan dışında İthalat Rejimi Kararındaki vergi alınır.';
  if (!veri) return sanayi.length ? { durum: 'var', kaynak: SANAYI_KAYNAK, metin: sanayiNot + ' Tarım kontenjanı listesi yüklenemedi.', liste: sanayi.map(sanayiMetni) }
    : { durum: 'bilgi', metin: 'Kontenjan listesi yüklenemedi; resmî listeden kontrol et.', kaynak };
  const hepsi = kontenjanBul(veri, gtip), uyan = ulke ? hepsi.filter(r => ulkeKararda(r.karar, ulke)) : hepsi;
  const korunma = ' Korunma önlemi kapsamındaki kontenjanlar korunma satırında.';
  if (!hepsi.length && !sanayi.length) return { durum: 'yok', kaynak, metin: 'Tarım ürünlerindeki ' + veri.kararlar.length + ' tarife kontenjanı kararında ve ' + new Set(SANAYI_KONTENJAN.map(r => r.kararNo)).size + ' sanayi kontenjanı kararında' + (tarih ? ' (bu tarihte geçerli olanlar)' : '') + ' bu GTİP yok.' + korunma };
  if (!uyan.length && !sanayi.length) return { durum: 'yok', kaynak, metin: ulke.ad + ' menşei için tarım kontenjanı yok. Bu GTİP’te kontenjan açılan menşeler: ' + [...new Set(hepsi.map(r => ulkeAdi(r.karar)))].join(', ') + '.' };
  if (!uyan.length) return { durum: 'var', kaynak: SANAYI_KAYNAK, metin: sanayiNot, liste: sanayi.map(sanayiMetni) };
  return { durum: 'var', kaynak,
    metin: 'İndirimli vergi yalnız Kararda yazılan menşede, kontenjan miktarı içinde ve kontenjan belgesiyle uygulanır; kontenjan dışında İthalat Rejimi Kararındaki vergi alınır.' + (ulke ? '' : ' Menşe seçilirse yalnız o ülke gösterilir.') + (sanayi.length ? ' ' + sanayiNot : ''),
    liste: [...sanayi.map(sanayiMetni), ...uyan.map(r => ulkeAdi(r.karar) + ': ' + (r.madde || '—') + ' (' + r.gtipMetni + ') · ' + (r.miktar || 'miktar tabloda yok') + (r.donem ? ' · ' + r.donem : '') +
      ' · ' + vergiMetni(r) + (r.ortak ? ' · üst satırla ortak kontenjan' : '') + (r.karar.rg ? ' · Karar RG ' + r.karar.rg[0] + '/' + r.karar.rg[1] : ''))] };
}
