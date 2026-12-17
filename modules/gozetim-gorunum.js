// Gözetim sonuçlarını çizer: GTİP kartında ayrıntılı, GTİP araştırmasında kısa.
import { gozetimBul, esikMetni, kuralCumlesi, esikKarsilastir, kiymetOku, yururlukDurumu, eskiMi, kaynakSatiri, tebligAdi, sayiTr, TURLER, BIRIMLER, trTarih } from './gozetim.js';

const el = (tag, text = '', cls = '') => { const n = document.createElement(tag); if (text) n.textContent = text; if (cls) n.className = cls; return n; };
const dis = (text, href) => Object.assign(el('a', text), { href, target: '_blank', rel: 'noopener noreferrer' });
const sayiYaz = n => new Intl.NumberFormat('tr-TR', { maximumFractionDigits: 6 }).format(n);
const muafiyetMetni = s => s.replace(/^\(\d+\)\s*/, '');
const noktali = k => k.replace(/^(\d{4})(\d{2})(\d{2})(\d{2})(\d{2})$/, '$1.$2.$3.$4.$5');
let sayac = 0;

// Aynı tebliğin satırlarını bir arada tutar (koşula bağlı eşikler tek blokta gösterilir).
function grupla(kurallar) {
  const m = new Map();
  for (const k of kurallar) (m.get(k.teblig) ?? m.set(k.teblig, []).get(k.teblig)).push(k);
  return [...m.values()];
}

// Tek giriş, her eşik satırı için ayrı sonuç
function karsilastirma(satirlar, sonucYeri) {
  const id = 'gozetim-kiymet-' + (++sayac), k = satirlar[0];
  const kutu = el('div', '', 'gozetim-karsilastir');
  const label = el('label', 'Beyan edilen birim kıymet (ABD $/' + (BIRIMLER[k.birim] ?? k.birim) + ')');
  label.htmlFor = id;
  const input = Object.assign(el('input'), { id, type: 'text', inputMode: 'decimal', autocomplete: 'off', placeholder: 'Örn. ' + sayiTr(k.deger) });
  const ozet = el('p', '', 'gozetim-sonuc'); ozet.setAttribute('role', 'status');
  input.addEventListener('input', () => {
    const bos = !input.value.trim(), n = kiymetOku(input.value);
    satirlar.forEach((s, i) => {
      const durum = esikKarsilastir(s, input.value), hucre = sonucYeri[i];
      if (!hucre) return;
      hucre.className = 'gozetim-hucre' + (durum ? ' gozetim-' + durum : '');
      hucre.textContent = bos || !durum ? '' : durum === 'alti' ? 'altında: belge gerekir' : 'altında değil';
    });
    ozet.className = 'gozetim-sonuc';
    if (bos) { ozet.textContent = ''; return; }
    if (n === null) { ozet.textContent = 'Sayı okunamadı. Örnek: 2,5 veya 1.800'; return; }
    if (satirlar.length > 1) { ozet.textContent = sayiYaz(n) + ' için sonuç her satırın yanında; eşyanın girdiği satıra bak.'; return; }
    const durum = esikKarsilastir(k, input.value);
    ozet.className = 'gozetim-sonuc gozetim-' + durum;
    ozet.textContent = durum === 'alti'
      ? sayiYaz(n) + ' eşiğin altında: gözetim belgesi gerekir.'
      : sayiYaz(n) + ' eşiğin altında değil: bu satıra göre gözetim belgesi gerekmez.';
  });
  kutu.append(label, input, ozet);
  return kutu;
}

function tebligBlok(satirlar, { tarih, karsilastir }) {
  const k = satirlar[0], tb = k.tb, cok = satirlar.length > 1;
  const b = el('div', '', 'gozetim-kural gozetim-' + k.tur);
  const ust = el('p', '', 'gozetim-ust');
  ust.append(el('span', TURLER[k.tur] ?? k.tur, 'gozetim-tur'));
  if (eskiMi(k)) ust.append(el('span', 'eski tebliğ', 'gozetim-eski'));
  b.append(ust);
  const sonucYeri = [];
  if (k.tur === 'kiymet' && !cok) {
    const esik = el('p', '', 'gozetim-esik');
    esik.append(el('strong', esikMetni(k), 'num'), el('span', k.kiymet === 'CIF' ? 'birim CIF kıymeti eşiği' : 'birim gümrük kıymeti eşiği', 'muted'));
    b.append(esik, el('p', kuralCumlesi(k)));
    if (k.kosul) b.append(el('p', 'Kapsam: ' + k.kosul, 'gozetim-kosul'));
  } else if (k.tur === 'kiymet') {
    b.append(el('p', 'Beyan edilen ' + (k.kiymet === 'CIF' ? 'birim CIF kıymeti' : 'birim gümrük kıymeti') + ', eşyanın girdiği satırdaki eşiğin altındaysa gözetim belgesi gerekir.'));
    const tablo = el('table', '', 'gozetim-tablo'), govde = el('tbody');
    const bas = el('thead'), tr0 = el('tr');
    tr0.append(el('th', 'Kapsam'), el('th', 'Eşik'), el('th', '')); bas.append(tr0);
    for (const s of satirlar) {
      const tr = el('tr'), sonuc = el('td', '', 'gozetim-hucre');
      tr.append(el('td', s.kosul || 'Bu GTİP'), el('td', esikMetni(s), 'num'), sonuc);
      sonucYeri.push(sonuc); govde.append(tr);
    }
    tablo.append(bas, govde); b.append(tablo);
  } else {
    b.append(el('p', kuralCumlesi(k)));
    for (const s of satirlar) if (s.kosul) b.append(el('p', 'Kapsam: ' + s.kosul, 'gozetim-kosul'));
    if (k.merkez) b.append(el('p', 'Kayıt merkezi: ' + k.merkez, 'gozetim-kosul'));
  }
  if (tb.muafiyet) b.append(el('p', 'Muafiyet: ' + muafiyetMetni(tb.muafiyet), 'gozetim-ek'));
  if (tb.not) b.append(el('p', tb.not, 'gozetim-ek'));
  const y = yururlukDurumu(k, tarih);
  if (y) b.append(el('p', y, 'degisim'));
  if (eskiMi(k)) b.append(el('p', 'Eski tebliğ: Mevzuat Bilgi Sistemi’nde yürürlükte görünüyor. Uygulamadan önce TARA’dan teyit et.', 'gozetim-ek'));
  const tekBirim = new Set(satirlar.map(s => s.birim)).size === 1;
  if (k.tur === 'kiymet' && karsilastir && tekBirim) b.append(karsilastirma(satirlar, sonucYeri));
  const kaynak = el('p', '', 'kaynak');
  kaynak.append(dis(tebligAdi(k.teblig), tb.url), el('span', ' · ' + kaynakSatiri(k)));
  if (tb.ek) kaynak.append(' · ', dis('ek', tb.ek));
  b.append(kaynak);
  if (tb.kaynakNotu) b.append(el('p', tb.kaynakNotu, 'gozetim-ek'));
  return b;
}

function olasiListe(olasi, acik) {
  const d = el('details', '', 'gozetim-olasi'), ul = el('ul');
  d.open = acik;
  d.append(el('summary', 'Kodu değişmiş olabilecek gözetim satırları (' + olasi.length + ')'));
  for (const k of olasi.slice(0, 12)) {
    const li = el('li');
    li.append(el('span', noktali(k.kod) + ' · ' + (k.deger ? esikMetni(k) + ' · ' : '') + 'Tebliğ ' + k.teblig + (k.kosul ? ' · ' + k.kosul : '') + ' · '), dis('tebliğ', k.tb.url));
    ul.append(li);
  }
  if (olasi.length > 12) ul.append(el('li', '… ve ' + (olasi.length - 12) + ' satır daha.', 'muted'));
  d.append(ul, el('p', 'Bu kodlar 2026 cetvelinde yok. Eşyanın yeni koduna karşılık gelip gelmediği tahmin edilmez; tebliği ve korelasyon tablosunu kontrol et.', 'muted'));
  return d;
}

// Ayrıntılı görünüm (GTİP kartı)
export function gozetimCiz(kap, veri, gtip, { tarih = '', karsilastir = true } = {}) {
  const sonuc = gozetimBul(veri, gtip);
  kap.replaceChildren();
  if (!sonuc.kesin.length) kap.append(el('p', sonuc.olasi.length
    ? 'Bu GTİP için doğrudan kayıt yok; ancak aynı alt pozisyonda kodu 2026 cetvelinde bulunmayan gözetim satırları var.'
    : 'Yürürlükteki gözetim tebliğlerinde bu GTİP için kayıt yok.', 'gozetim-yok'));
  for (const g of grupla(sonuc.kesin)) kap.append(tebligBlok(g, { tarih, karsilastir }));
  if (sonuc.olasi.length) kap.append(olasiListe(sonuc.olasi, !sonuc.kesin.length));
  kap.append(el('p', 'Kaynak: Mevzuat Bilgi Sistemi’nde yürürlükte görünen gözetim tebliğleri, kontrol ' + trTarih(veri.meta.kontrol) + '. Listede olmamak önlem olmadığı anlamına gelmez; TARA’dan da kontrol et.', 'muted gozetim-kaynak'));
  return sonuc;
}

// Kısa görünüm (GTİP araştırması sonuç satırları)
export function gozetimSatirlari(veri, gtip, { tarih = '' } = {}) {
  const { kesin, olasi } = gozetimBul(veri, gtip);
  const satirlar = grupla(kesin).map(g => {
    const k = g[0], p = el('p', '', 'gozetim-satir');
    const esikler = g.map(s => esikMetni(s) + (g.length > 1 && s.kosul ? ' (' + s.kosul + ')' : '')).join('; ');
    const ozet = k.tur === 'kiymet'
      ? (k.kiymet === 'CIF' ? 'birim CIF kıymeti ' : 'birim gümrük kıymeti ') + esikler + ' altındaysa gözetim belgesi' + (g.length === 1 && k.kosul ? ' (' + k.kosul + ')' : '')
      : k.tur === 'kayit' ? 'kayda alma, Kayıt Belgesi gerekir' : 'kıymet eşiği yok, gözetim belgesi aranır';
    p.append('Gözetim · ' + ozet + ' · ', dis('Tebliğ ' + k.teblig, k.tb.url));
    const y = yururlukDurumu(k, tarih);
    if (y) p.append(el('small', y));
    return p;
  });
  if (!kesin.length) satirlar.push(el('p', 'Gözetim · yürürlükteki gözetim tebliğlerinde kayıt yok (Mevzuat Bilgi Sistemi, kontrol ' + trTarih(veri.meta.kontrol) + ').' + (olasi.length ? ' Aynı alt pozisyonda kodu değişmiş ' + olasi.length + ' gözetim satırı var; GTİP kartında bak.' : ''), 'gozetim-satir muted'));
  return satirlar;
}
