// Menşe ülkeye göre gümrük vergisi (3350 sayılı Karar, I, II ve IV sayılı listelerin bütün sütunları).
// Ülke grupları resmî “İçindekiler ve Kısaltmalar” belgesinden ve EK-1'den (GTS ülkeleri) alınmıştır.
// Tercihli oran yalnız geçerli dolaşım veya menşe belgesiyle uygulanır; belge yoksa Diğer Ülkeler oranı geçerlidir.

export const GRUP_ADLARI = Object.freeze({
  S1: 'AB, EFTA ve serbest ticaret anlaşması ülkeleri (sanayi listesi 1. sütun)', KATAR: 'Katar (sanayi listesi 2. sütun)', BAE: 'Birleşik Arap Emirlikleri',
  EAGÜ: 'En Az Gelişmiş Ülkeler (GTS)', ÖTDÜ: 'Özel Teşvik Düzenlemesi Ülkeleri (GTS)', GYÜ: 'Gelişme Yolundaki Ülkeler (GTS)', DÜ: 'Diğer Ülkeler',
  AB: 'Avrupa Birliği', BK: 'Birleşik Krallık', EFTA: 'EFTA', 'B-HER': 'Bosna-Hersek', 'F.ADA': 'Faroe Adaları', 'G.KORE': 'Güney Kore', MLZ: 'Malezya',
  KOS: 'Kosova', İRAN: 'İran (yalnız İGV Ek-3)', SNG: 'Singapur', VNZ: 'Venezuela', GÜR: 'Gürcistan', 'TPS-OIC': 'TPS-OIC (İİT tercihli ticaret sistemi)', 'D-8': 'D-8 (Gelişen Sekiz Ülke)',
});

const AB = ['Almanya', 'Avusturya', 'Belçika', 'Bulgaristan', 'Çekya', 'Danimarka', 'Estonya', 'Finlandiya', 'Fransa', 'Güney Kıbrıs Rum Yönetimi', 'Hırvatistan',
  'Hollanda', 'İrlanda', 'İspanya', 'İsveç', 'İtalya', 'Letonya', 'Litvanya', 'Lüksemburg', 'Macaristan', 'Malta', 'Polonya', 'Portekiz', 'Romanya', 'Slovakya', 'Slovenya', 'Yunanistan'];
const EAGU = ['Afganistan', 'Angola', 'Benin', 'Burkina Faso', 'Burundi', 'Butan', 'Çad', 'Cibuti', 'Ekvatoryal Gine', 'Eritre', 'Gambiya', 'Gine', 'Gine-Bissau',
  'Güney Sudan', 'Haiti', 'Kiribati', 'Komorlar', 'Kongo Demokratik Cumhuriyeti', 'Laos', 'Lesotho', 'Liberya', 'Madagaskar', 'Malavi', 'Mali', 'Moğolistan', 'Moritanya',
  'Mozambik', 'Myanmar', 'Nijer', 'Orta Afrika Cumhuriyeti', 'Ruanda', 'Sao Tome ve Principe', 'Senegal', 'Sierra Leone', 'Solomon Adaları', 'Somali', 'Sudan',
  'Tanzanya', 'Timor-Leste', 'Togo', 'Tuvalu', 'Uganda', 'Yemen', 'Zambiya'];
const GYU = ['Bolivya', 'Cape Verde', 'Cook Adaları', 'Filipinler', 'Kenya', 'Kırgızistan', 'Kongo', 'Mikronezya', 'Niue', 'Özbekistan', 'Tacikistan'];
const DIGER = ['ABD', 'Arjantin', 'Avustralya', 'Azerbaycan', 'Belarus', 'Brezilya', 'Çin', 'Hindistan', 'Hong Kong', 'Japonya', 'Kanada', 'Kazakistan',
  'Meksika', 'Rusya Federasyonu', 'Güney Afrika', 'Tayland', 'Tayvan', 'Türkmenistan', 'Ukrayna', 'Vietnam', 'Yeni Zelanda', 'Irak', 'Lübnan', 'Suriye', 'Libya', 'Cezayir'];

// [ülke, gruplar, GTS hariç sektörleri]
const LISTE = [
  ...AB.map(a => [a, ['AB', 'S1']]),
  ['Birleşik Krallık', ['BK', 'S1']],
  ...['İsviçre', 'Norveç', 'İzlanda', 'Lihtenştayn'].map(a => [a, ['EFTA', 'S1']]),
  ['Arnavutluk', ['S1']], ['Bosna-Hersek', ['B-HER', 'S1']], ['Faroe Adaları', ['F.ADA', 'S1']], ['Filistin', ['S1']], ['Gürcistan', ['GÜR', 'S1']],
  ['Güney Kore', ['G.KORE', 'S1']], ['İsrail', ['S1']], ['Karadağ', ['S1']], ['Kosova', ['KOS', 'S1']], ['Kuzey Makedonya', ['S1']], ['Mısır', ['S1']],
  ['Morityus', ['S1']], ['Moldova', ['S1']], ['Sırbistan', ['S1']], ['Singapur', ['SNG', 'S1']], ['Şili', ['S1']], ['Tunus', ['S1']], ['Venezuela', ['VNZ', 'S1']],
  ['Malezya', ['MLZ', 'S1', 'TPS-OIC', 'D-8']], ['Fas', ['S1', 'TPS-OIC']],
  ['Katar', ['KATAR', 'TPS-OIC']], ['Birleşik Arap Emirlikleri', ['BAE', 'TPS-OIC']],
  ...['Bahreyn', 'Kuveyt', 'Suudi Arabistan', 'Umman', 'Ürdün'].map(a => [a, ['TPS-OIC']]),
  ['İran', ['TPS-OIC', 'D-8', 'İRAN']], ['Endonezya', ['D-8']],
  ['Pakistan', ['TPS-OIC', 'D-8', 'GYÜ'], 'S-8b, S-11a, S-11b'], ['Bangladeş', ['TPS-OIC', 'D-8', 'EAGÜ'], 'S-11a, S-11b'],
  ['Nijerya', ['D-8', 'GYÜ']], ['Sri Lanka', ['GYÜ'], 'S-11b'],
  ...GYU.map(a => [a, ['GYÜ']]),
  ...EAGU.map(a => [a, ['EAGÜ'], { Etiyopya: 'S-11a (yalnız 5209.42)', Kamboçya: 'S-8b (yalnız 42. fasıl), S-11b, S-12a', Nepal: 'S-11a (yalnız 5509.21, 5509.22, 5509.51)' }[a]]),
  ['Etiyopya', ['EAGÜ'], 'S-11a (yalnız 5209.42)'], ['Kamboçya', ['EAGÜ'], 'S-8b (yalnız 42. fasıl), S-11b, S-12a'], ['Nepal', ['EAGÜ'], 'S-11a (yalnız 5509.21, 5509.22, 5509.51)'],
  ...DIGER.map(a => [a, []]),
];
export const ULKELER = Object.freeze([...new Map(LISTE.map(([ad, gruplar, haric]) => [ad, { ad, gruplar: ['DÜ', ...gruplar], haric: haric ?? null }])).values()]
  .sort((a, b) => a.ad.localeCompare(b.ad, 'tr')));
export const ulkeBul = ad => ULKELER.find(u => u.ad === ad) ?? null;

// ulkeler.json satırını çöz: [{gruplar, tur, oran}]
export function satirCoz(veri, gtip) {
  const d = String(gtip).replace(/\D/g, ''), s = veri?.satirlar?.[d];
  if (!s) return null;
  const [sayfa, satir, degerler] = s.split('|'), sema = veri.sayfalar[+sayfa], v = degerler.split(',');
  return { sayfa: sema, satir: +satir, sutunlar: sema.sutunlar.map((c, i) => ({ ...c, oran: v[i] === '' ? null : v[i] })) };
}

// EK-1 hariç sektör metni → kurallar. "S-8b (yalnız 42. fasıl), S-11b" → [{sektor:'S-8b', yalniz:['42']}, {sektor:'S-11b', yalniz:null}]
export function haricCoz(metin) {
  if (!metin) return [];
  return [...metin.matchAll(/(S-\d+[a-z]?)(?:\s*\(yalnız\s*([^)]*)\))?/gi)].map(m => ({
    sektor: m[1].replace(/^s/, 'S'),
    yalniz: m[2] ? [...m[2].matchAll(/(\d{2})\.\s*fasıl|(\d{4}(?:\.\d{2})*)/gi)].map(x => x[1] ?? x[2].replace(/\D/g, '')) : null,
  }));
}

const ogeEslesir = (d, o) => {
  if (!o.includes('-')) return d.startsWith(o);
  const [a, b] = o.split('-'), p = d.slice(0, a.length);
  return p >= a && p <= b;
};

// Bu GTİP, ülkenin hariç sektörlerinden birine giriyorsa o GTS grubunun (GYÜ/EAGÜ) tercihi uygulanmaz.
// Sektörler 3350 EK-2 (GYÜ) ve EK-4 (EAGÜ) listelerinden gelir (ulkeler.json → gtsSektor).
export function gtsHaricGruplar(veri, gtip, ulke) {
  const d = String(gtip).replace(/\D/g, '');
  const kurallar = haricCoz(ulke?.haric);
  if (!kurallar.length || !veri?.gtsSektor) return null;
  const out = [];
  for (const grup of ['GYÜ', 'EAGÜ']) {
    if (!ulke.gruplar.includes(grup)) continue;
    const liste = veri.gtsSektor[grup] ?? {};
    const vuran = kurallar.filter(k => k.yalniz ? k.yalniz.some(p => d.startsWith(p)) : (liste[k.sektor] ?? []).some(o => ogeEslesir(d, o)));
    if (vuran.length) out.push({ grup, sektorler: vuran.map(k => k.sektor) });
  }
  return out;
}

const kucuk = (a, b) => a === null ? b : b === null ? a : (Number(b.oran) < Number(a.oran) ? b : a);

// Seçilen ülke için GV ve EMY: uyan sütunlardan en düşük oran; Diğer Ülkeler karşılaştırma için ayrıca verilir.
export const gtsDisiMetni = (ulke, gtsDisi) => gtsDisi?.length
  ? 'Bu GTİP ' + ulke.ad + ' için GTS hariç sektöründe (' + gtsDisi.map(h => h.sektorler.join(', ') + ' · ' + h.grup).join('; ') + '): bu grubun indirimi uygulanmadı.'
  : '';

export function menseOrani(veri, gtip, ulke) {
  const c = satirCoz(veri, gtip);
  if (!c || !ulke) return null;
  const sonuc = {};
  // GTS hariç sektörü: sektör listeleri varsa çözülür, o grup bu GTİP için hesaba katılmaz
  const haric = gtsHaricGruplar(veri, gtip, ulke);
  const disla = new Set((haric ?? []).map(h => h.grup));
  const gruplar = ulke.gruplar.filter(g => !disla.has(g));
  for (const tur of ['GV', 'EMY']) {
    const sutun = c.sutunlar.filter(s => s.tur === tur);
    if (!sutun.length) continue;
    const du = sutun.find(s => s.gruplar.length === 1 && s.gruplar[0] === 'DÜ') ?? null;
    const uyan = sutun.filter(s => s.oran !== null && s.gruplar.some(g => gruplar.includes(g)));
    const en = uyan.reduce((a, s) => kucuk(a, s), null);
    sonuc[tur] = { oran: en?.oran ?? null, gruplar: en?.gruplar ?? [], digerUlkeler: du?.oran ?? null, uyanlar: uyan.map(s => ({ gruplar: s.gruplar, oran: s.oran })),
      tercihli: Boolean(en && du && en !== du && Number(en.oran) < Number(du.oran)) };
  }
  const gts = ['EAGÜ', 'ÖTDÜ', 'GYÜ'];
  return { ...sonuc, liste: c.sayfa.liste, sayfa: c.sayfa.sayfa, satir: c.satir, kaynak: veri.meta.url, karar: veri.meta.karar,
    // Sektör listesi yoksa (eski veri) eski davranış: uyarı ver, GV'yi otomatik doldurma
    gtsHaric: haric === null && ulke.haric && sonuc.GV?.gruplar.some(g => gts.includes(g)) ? ulke.haric : null,
    gtsDisi: haric?.length ? haric : null,
    tarimdaSutunYok: c.sayfa.liste !== 'II sayılı Liste' || !c.sayfa.sutunlar.some(s => s.gruplar.includes('S1')) ?
      ulke.gruplar.length > 1 && !c.sutunlar.some(s => s.gruplar.some(g => g !== 'DÜ' && ulke.gruplar.includes(g))) : false };
}

// V (askıya alınan), VI ve VII (nihai kullanım) sayılı listeler: eşya tanımına veya kullanıma bağlı uyarılar.
// İGV (3351 Ek-1/2/3): seçilen ülke için uyan sütunlardan en düşük oran; GTS hariç sektörü GV'deki gibi dışlanır.
// Satırdaki dipnot (Pakistan, Azerbaycan, DTÖ üyesi olmayanlar gibi ülkeye özgü oranlar) otomatik uygulanmaz, metniyle döner.
export function menseIgv(igvVeri, gvVeri, gtip, ulke) {
  const d = String(gtip).replace(/\D/g, ''), s = igvVeri?.satirlar?.[d];
  if (!s || !ulke) return null;
  const [sayfa, satir, degerler, dipnot] = s.split('|'), sema = igvVeri.sayfalar[+sayfa], v = degerler.split(',');
  const sutun = sema.sutunlar.map((c, i) => ({ ...c, oran: v[i] === '' ? null : v[i] }));
  const disla = new Set((gtsHaricGruplar(gvVeri, gtip, ulke) ?? []).map(h => h.grup));
  const gruplar = ulke.gruplar.filter(g => !disla.has(g));
  const du = sutun.find(c => c.gruplar.length === 1 && c.gruplar[0] === 'DÜ') ?? null;
  const en = sutun.filter(c => c.oran !== null && c.gruplar.some(g => gruplar.includes(g))).reduce((a, c) => kucuk(a, c), null);
  const dipnotlar = (dipnot || '').split(/[,;.]/).map(x => x.replace(/[()]/g, '').trim()).filter(Boolean)
    .map(n => ({ no: n, metin: igvVeri.dipnotlar?.[sayfa]?.[n] ?? null }));
  // Dipnot ülkeyi adıyla anıyorsa (“Pakistan İslam Cumhuriyeti menşeli olanlar için %19,09 uygulanır”) o oran uygulanır.
  const ozel = dipnotlar.map(x => x.metin?.match(/^(.+?) menşeli olanlar için %\s*([\d,]+) uygulanır\.?$/)).find(m => m && m[1].startsWith(ulke.ad));
  if (ozel) return { oran: ozel[2].replace(',', '.'), gruplar: [], dipnotUygulandi: true, digerUlkeler: du?.oran ?? null, ek: sema.liste, satir: +satir, dipnotlar,
    tercihli: Boolean(du && Number(ozel[2].replace(',', '.')) < Number(du.oran)) };
  return { oran: en?.oran ?? null, gruplar: en?.gruplar ?? [], digerUlkeler: du?.oran ?? null, ek: sema.liste, satir: +satir, dipnotlar,
    tercihli: Boolean(en && du && en !== du && Number(en.oran) < Number(du.oran)) };
}

// Bütün ülkeler için GV, İGV ve EMY; aynı oranları alan ülkeler bir satırda toplanır (en düşük toplam önce).
export function menseTablosu(gvVeri, igvVeri, gtip) {
  const satirlar = new Map();
  for (const u of ULKELER) {
    const m = menseOrani(gvVeri, gtip, u), i = menseIgv(igvVeri, gvVeri, gtip, u);
    const gv = m?.GV?.oran ?? null, emy = m?.EMY?.oran ?? null, igv = i ? i.oran : (igvVeri ? '0' : null);
    const anahtar = [gv, igv, emy].join('|');
    if (!satirlar.has(anahtar)) satirlar.set(anahtar, { gv, igv, emy, ulkeler: [], tercihli: false, gtsDisi: [] });
    const s = satirlar.get(anahtar);
    s.ulkeler.push(u.ad);
    s.tercihli ||= Boolean(m?.GV?.tercihli || i?.tercihli);
    if (m?.gtsDisi?.length) s.gtsDisi.push(u.ad);
  }
  const top = s => (s.gv === null ? 999 : Number(s.gv)) + (s.igv === null ? 0 : Number(s.igv));
  return [...satirlar.values()].sort((a, b) => top(a) - top(b));
}

export function kosulluUyarilar(kosullu, gtip) {
  const d = String(gtip).replace(/\D/g, '');
  if (!kosullu?.onekler || d.length !== 12) return [];
  const out = [];
  for (const [onek, kayitlar] of Object.entries(kosullu.onekler)) if (d.startsWith(onek)) out.push(...kayitlar.map(k => ({ ...k, onek })));
  return out.sort((a, b) => b.onek.length - a.onek.length);
}
