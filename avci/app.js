// GTİP Saptırması Avcısı: arayüz. Analiz motoru modules/avci.js; veriler sitedeki resmî kaynaklı dosyalardır.
// Girilen bilgiler kaydedilmez ve gönderilmez (localStorage, sunucu veya harici servis yok). Yalnız GTİP adres satırından okunabilir.
import { cetvelIndeksi } from '../modules/gtip-ad-arama.js';
import { analiz, noktali } from '../modules/avci.js';
import { YZ_DURUM } from '../modules/avci-yz.js';
import { TGTC_DEGISIKLIK } from '../data/tgtc-degisiklik.js';
import { ULKELER, ulkeBul, menseOrani, menseIgv } from '../modules/mense.js';
import { gozetimYukle } from '../modules/gozetim.js';
import { tpsaYukle } from '../modules/tpsa.js';
import { ugdYukle } from '../modules/urun-guvenligi.js';
import { ihtisasYukle } from '../modules/saptirma.js';
import { kapsamUyarisi } from '../modules/veri-kapsami.js';

const $ = id => document.getElementById(id);
const el = (tag, text = '', cls = '') => { const n = document.createElement(tag); if (text) n.textContent = text; if (cls) n.className = cls; return n; };
const bugun = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Istanbul' }).format(new Date());
const trTarih = s => s.split('-').reverse().join('.');
const para = n => n.toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' TL';
const yuzde = v => v === null || v === undefined ? 'Kayıt yok' : '%' + String(Math.round(v * 100) / 100).replace('.', ',');
const sayi = s => { const t = String(s ?? '').trim().replace(/\s/g, ''); if (!t) return null; const n = Number(t.includes(',') ? t.replace(/\./g, '').replace(',', '.') : t); return Number.isFinite(n) ? n : null; };
const kartLinki = kod => Object.assign(el('a', noktali(kod), 'num'), { href: '../kart/?gtip=' + kod });

const veriUrl = ad => new URL('../data/' + ad, import.meta.url);
const json = ad => fetch(veriUrl(ad)).then(r => { if (!r.ok) throw new Error(ad); return r.json(); });
const agaclar = {}, fasillar = {};
let genel = null, idx = null, kodlar = null, menseVeri = null, igvVeri = null;

// Tarihi kendiliğinden doldur (elle yazılan ezilmez); menşe listesi
$('tarih').value = bugun;
for (const u of ULKELER) if (u.ad !== 'Diğer Ülkeler') $('mense').append(Object.assign(el('option', u.ad), { value: u.ad }));
$('yz-durum').textContent = YZ_DURUM.metin;
const ilk = new URLSearchParams(location.search).get('gtip');
if (ilk && /^[\d.\s]{4,}$/.test(ilk)) $('gtip').value = noktali(ilk.replace(/\D/g, ''));

async function veriler() {
  const [i, g, gz, tp, ih, ug] = await Promise.all([
    cetvelIndeksi(), genel ?? json('tarife/genel.json').catch(() => null),
    gozetimYukle().catch(() => null), tpsaYukle().catch(() => null), ihtisasYukle().catch(() => null), ugdYukle().catch(() => null)]);
  idx = i; genel = g; kodlar ??= idx.map(x => x.r[0]).filter(c => /^\d{12}$/.test(c)).sort();
  return { gozetim: gz, tpsa: tp, ihtisas: ih, ugd: ug };
}

// Motor ağaç ve notlara eşzamanlı erişir: eksik fasıllar kaydedilir, yüklenir, analiz yeniden çalışır.
async function calistir(girdi, veri) {
  const eksik = new Set(), menseVergi = girdi.ulke && menseVeri ? kod => {
    const m = menseOrani(menseVeri, kod, girdi.ulke), i = igvVeri ? menseIgv(igvVeri, menseVeri, kod, girdi.ulke) : null;
    return { GV: m && !m.gtsHaric ? m.GV?.oran ?? null : null, 'İGV': i?.oran ?? null };
  } : null;
  const vekil = (depo, klasor) => new Proxy({}, { get: (_, n) => { if (typeof n !== 'string') return undefined; if (!(n in depo)) eksik.add(klasor + '/' + n); return depo[n] ?? null; } });
  const kaynak = { idx, kodlar, genel, veri, degisiklik: TGTC_DEGISIKLIK, menseVergi, agaclar: vekil(agaclar, 'agac'), fasillar: vekil(fasillar, 'fasil') };
  for (let tur = 0; tur < 4; tur++) {
    eksik.clear();
    const s = analiz(girdi, kaynak);
    if (!eksik.size) return s;
    await Promise.all([...eksik].map(async yol => {
      const [klasor, no] = yol.split('/'), depo = klasor === 'agac' ? agaclar : fasillar;
      depo[no] = await json('tarife/' + yol + '.json').catch(() => null);
    }));
  }
  return analiz(girdi, kaynak);
}

const DUZEY = { yuksek: ['Yüksek risk', 'İnceleme gerekli'], orta: ['Orta risk', 'Kontrol önerilir'], dusuk: ['Düşük risk', 'Belirgin gösterge yok'], yetersiz: ['Yetersiz veri', 'Değerlendirilemedi'] };

function belgeFarki(a) {
  return (a?.avantaj.maddeler ?? []).filter(m => /Gözetim|Uygunluk|İhtisas|yasağ|TRT|Damping|Korunma/i.test(m));
}

function vergiKarti(a, kiymet) {
  const k = el('div', '', 'avci-fark');
  k.append(el('p', 'Vergi farkı', 'eyebrow'));
  const f = a?.avantaj.vergiFarki;
  if (!a) k.append(el('strong', '—'));
  else if (f === null || f === undefined) k.append(el('strong', 'Hesaplanamadı'), el('p', 'Oranlardan biri kayıtlı değil; sıfır sayılmadı.', 'muted'));
  else if (Math.abs(f) < 0.005) k.append(el('strong', 'Fark yok'));
  else {
    const tl = a.tlFark;
    k.append(el('strong', tl !== null ? para(Math.abs(tl)) : String(Math.round(Math.abs(f) * 100) / 100).replace('.', ',') + ' TL / 100 TL', 'num'));
    k.append(el('p', f > 0 ? 'Beyan edilen kodla bu kadar az vergi ödenir (olası avantaj, kanıt değildir).' : 'Beyan edilen kod daha çok vergi doğuruyor; vergi yönünde avantaj yok.', 'muted'));
    if (tl === null) k.append(el('p', 'Kıymet girilmediği için 100 TL kıymet üzerinden.', 'muted'));
  }
  return k;
}

function belgeKarti(a) {
  const k = el('div', '', 'avci-fark');
  k.append(el('p', 'Belge ve önlem farkı', 'eyebrow'));
  const b = belgeFarki(a);
  if (!a) k.append(el('strong', '—'));
  else if (!b.length) k.append(el('strong', 'Fark yok'), el('p', a.avantaj.ters.length ? 'Alternatif kodun yükümlülüğü daha hafif: ' + a.avantaj.ters.join('; ') : 'Gözetim, TAREKS, ihtisas ve önlemler aynı.', 'muted'));
  else { k.append(el('strong', 'Kontrol')); const ul = el('ul'); for (const m of b) ul.append(el('li', m)); k.append(ul); }
  return k;
}

const satirlar = [
  ['GV', p => yuzde(p?.vergi.GV)], ['İGV', p => yuzde(p?.vergi['İGV'])], ['ÖTV', p => yuzde(p?.vergi['ÖTV'])], ['KDV', p => yuzde(p?.vergi.KDV)],
  ['EMY', p => p ? (p.emy ? yuzde(p.emy) : 'Yok') : '—'],
  ['Toplam vergi (100 TL)', p => p?.yuk == null ? 'Hesaplanamadı' : String(Math.round(p.yuk * 100) / 100).replace('.', ',') + ' TL'],
  ['Gözetim', p => p?.gozetim == null ? 'Veri yok' : p.gozetim.length ? p.gozetim.join('; ') : 'Yok'],
  ['Damping / telafi', p => p?.damping == null ? 'Veri yok' : p.damping.length ? p.damping.join('; ') : 'Yok'],
  ['Korunma', p => p?.korunma == null ? 'Veri yok' : p.korunma.length ? p.korunma.join('; ') : 'Yok'],
  ['TAREKS / ÜG', p => p?.ugd == null ? 'Veri yok' : p.ugd.denetim.length ? p.ugd.denetim.join('; ') : 'Yok'],
  ['İthal yasağı', p => p?.ugd == null ? 'Veri yok' : p.ugd.yasak.length ? p.ugd.yasak.join('; ') : 'Yok'],
  ['İhtisas gümrüğü', p => p?.ihtisas == null ? 'Veri yok' : p.ihtisas.length ? p.ihtisas.join('; ') : 'Yok'],
  ['TRT bandrolü', p => p ? (p.trt ? 'Var' : 'Yok') : '—'],
  ['Özel ÖTV (III sayılı liste)', p => p ? (p.ozelOtv ? 'Var' : 'Yok') : '—'],
];

function tablo(s) {
  const kap = el('div', '', 'avci-tablo-kap'), t = el('table', '', 'avci-tablo'), thead = el('thead'), hr = el('tr');
  const kolon = [{ kod: s.beyan.kod, ad: 'Beyan', p: s.beyan.profil }, ...s.alternatifler.map((a, i) => ({ kod: a.kod, ad: 'Alt. ' + String.fromCharCode(65 + i), p: a.profil }))];
  hr.append(el('th', ''));
  for (const k of kolon) { const th = el('th'); th.append(el('span', k.ad, 'avci-kolon'), kartLinki(k.kod)); hr.append(th); }
  thead.append(hr); t.append(thead);
  const tb = el('tbody');
  for (const [ad, f] of satirlar) {
    const tr = el('tr'), ilk = f(kolon[0].p);
    tr.append(el('th', ad));
    kolon.forEach((k, i) => { const v = f(k.p); tr.append(el('td', v, i && v !== ilk ? 'farkli' : '')); });
    tb.append(tr);
  }
  t.append(tb); kap.append(t);
  return kap;
}

function alternatifKart(a, i, s) {
  const d = el('details', '', 'panel avci-alt');
  if (i === 0) d.open = true;
  const sm = el('summary');
  sm.append(el('span', 'Alternatif ' + String.fromCharCode(65 + i), 'avci-kolon'), ' ', el('span', noktali(a.kod), 'num'), ' ', el('span', a.tanim, 'avci-alt-ad'), el('span', 'Belirsizlik: ' + a.belirsizlik, 'avci-belirsiz avci-b-' + (a.belirsizlik === 'düşük' ? 'd' : a.belirsizlik === 'orta' ? 'o' : 'y')));
  d.append(sm);
  const dl = el('dl', '', 'avci-dl');
  const ekle = (dt, dd) => { if (!dd) return; const x = el('dd'); typeof dd === 'string' ? x.textContent = dd : x.append(dd); dl.append(el('dt', dt), x); };
  ekle('Tanım yolu', a.yol);
  ekle('Neden aday', a.nedenler.join('; '));
  ekle('Ayırt edici tanım', a.ayirici.length ? a.ayirici.join(' › ') : 'Tanımlar arasında belirgin kelime farkı yok; teknik föyle karşılaştır.');
  ekle('Teknik uyum', s.bilgiVar ? (a.teknik > 0 ? 'Eşya bilgisi bu kodun ayırıcı basamaklarıyla beyandan daha çok örtüşüyor.' : a.teknik < 0 ? 'Eşya bilgisi beyan edilen kodla daha çok örtüşüyor.' : 'Ayırıcı basamaklarda fark çıkmadı.') : 'Eşya bilgisi girilmedi.');
  ekle('Beyanın avantajı', a.avantaj.maddeler.length ? a.avantaj.maddeler.join('; ') : 'Yok');
  if (a.avantaj.ters.length) ekle('Alternatifin avantajı', a.avantaj.ters.join('; '));
  if (a.tlFark !== null && a.tlFark !== undefined) ekle('Vergi farkı', a.tlFark > 0 ? para(a.tlFark) + ' (beyan lehine)' : a.tlFark < 0 ? para(-a.tlFark) + ' (alternatif lehine)' : 'Yok');
  ekle('Dayanak', a.dayanaklar.join(' · ') || 'Aynı pozisyondaki cetvel satırı');
  d.append(dl);
  const git = Object.assign(el('a', 'Araştırmada aç →', 'action'), { href: '../kart/?gtip=' + a.kod });
  d.append(git);
  return d;
}

function ciz(s, girdi) {
  const host = $('sonuc');
  host.replaceChildren();
  host.hidden = false;
  const [baslik, rozet] = DUZEY[s.risk.duzey];

  // Yazdırma başlığı
  const bas = el('header', '', 'avci-rapor-bas');
  bas.append(el('h1', 'GTİP Saptırması Ön İnceleme Raporu'));
  bas.append(el('p', 'Tarih: ' + trTarih(girdi.tarih) + (girdi.ulke ? ' · Menşe: ' + girdi.ulke.ad : '') + (girdi.kiymet != null ? ' · Kıymet: ' + para(girdi.kiymet) : ''), 'muted'));
  bas.append(el('p', 'Bu rapor risk göstergesidir; kesin idari tespit, tahakkuk veya saptırma kanıtı değildir. Sınıflandırma kararı eşyanın muayenesi ve yetkili birimin değerlendirmesiyle verilir.', 'avci-uyari'));
  host.append(bas);
  const kapsam = kapsamUyarisi(girdi.tarih);
  if (kapsam) host.append(el('p', kapsam, 'panel avci-hata'));

  if (!s.beyan) {
    const p = el('section', '', 'panel avci-risk avci-yetersiz');
    p.append(el('h2', 'Yetersiz veri'), ...s.risk.gerekce.map(g => el('p', g)));
    if (/kaldırıldı/.test(s.risk.gerekce[0] ?? '')) p.append(el('p', 'Yeni kodlardan birini girerek analizi yeniden çalıştır.', 'muted'));
    host.append(p);
    return;
  }

  // Özet: beyan → alternatif, uyuşmazlık, iki fark kartı (proje sahibinin örnek ekranı)
  const ozet = el('section', '', 'panel avci-ozet avci-' + s.risk.duzey);
  const ust = el('div', '', 'avci-ozet-ust');
  ust.append(el('h2', 'Analiz sonucu'), el('span', rozet, 'avci-rozet'));
  ozet.append(ust);
  const a0 = s.alternatifler[0];
  const kar = el('div', '', 'avci-karsi');
  const kutu = (etiket, kod, tanim) => { const k = el('div'); k.append(el('p', etiket, 'eyebrow')); kod ? k.append(kartLinki(kod), el('p', tanim, 'avci-tanim')) : k.append(el('p', tanim, 'muted')); return k; };
  kar.append(kutu('Beyan edilen', s.beyan.kod, s.beyan.tanim), el('span', '→', 'avci-ok'), kutu('Alternatif A', a0?.kod, a0 ? a0.tanim : 'Makul bir alternatif bulunamadı.'));
  ozet.append(kar);
  const risk = el('div', '', 'avci-risk');
  risk.append(el('h3', baslik + (s.sinyaller.length ? ' · Muhtemel tarife uyuşmazlığı' : '')));
  const ul = el('ul'); for (const g of s.risk.gerekce) ul.append(el('li', g)); risk.append(ul);
  ozet.append(risk);
  const kartlar = el('div', '', 'avci-farklar');
  kartlar.append(vergiKarti(a0, girdi.kiymet), belgeKarti(a0));
  ozet.append(kartlar);
  host.append(ozet);

  // Muayene memuruna önerilen kontrol
  const kontrol = el('section', '', 'panel avci-kontrol');
  kontrol.append(el('h2', 'Muayene memuruna önerilen kontrol'));
  const ol = el('ol'); for (const k of s.kontroller) ol.append(el('li', k)); kontrol.append(ol);
  host.append(kontrol);

  // Alternatifler
  const alt = el('section', '', 'avci-bolum');
  alt.append(el('h2', 'Alternatif GTİP’ler'));
  if (!s.alternatifler.length) alt.append(el('p', s.bilgiVar ? 'Eşya bilgisiyle örtüşen başka bir cetvel kodu bulunamadı.' : 'Aynı pozisyonda beyana göre ek yükümlülüğü olan kod yok.', 'muted'));
  s.alternatifler.forEach((a, i) => alt.append(alternatifKart(a, i, s)));
  host.append(alt);

  // Karşılaştırma tablosu
  const kt = el('section', '', 'avci-bolum');
  kt.append(el('h2', 'Karşılaştırma'));
  kt.append(el('p', (girdi.ulke ? 'GV ve İGV ' + girdi.ulke.ad + ' menşei için; ' : 'GV ve İGV Diğer Ülkeler için; ') + 'beyandan farklı değerler vurgulu. “Veri yok” sıfır demek değildir.', 'muted'));
  kt.append(tablo(s));
  host.append(kt);

  // Beyan
  const by = el('section', '', 'avci-bolum');
  by.append(el('h2', 'Beyan'));
  const dl = el('dl', '', 'avci-dl');
  const satir = (dt, dd) => { if (dd) dl.append(el('dt', dt), el('dd', dd)); };
  satir('GTİP', noktali(s.beyan.kod) + ' · ' + s.beyan.tanim);
  satir('Tanım yolu', s.beyan.yol);
  satir('Ticari ad', girdi.ad); satir('Açıklama', girdi.aciklama); satir('Malzeme', girdi.malzeme); satir('İşlev', girdi.islev); satir('Kullanım amacı', girdi.amac);
  satir('Marka / model', girdi.marka); satir('Miktar', girdi.miktar != null ? girdi.miktar + ' ' + (girdi.birim ?? '') : ''); satir('Belge notu', girdi.belge);
  by.append(dl);
  host.append(by);

  if (s.eksikler.length) {
    const e = el('section', '', 'avci-bolum');
    e.append(el('h2', 'Eksik bilgiler'));
    const u = el('ul'); for (const x of s.eksikler) u.append(el('li', x)); e.append(u);
    host.append(e);
  }
  const ky = el('section', '', 'avci-bolum avci-kaynak');
  ky.append(el('h2', 'Kaynaklar'));
  const ku = el('ul'); for (const x of s.kaynaklar) ku.append(el('li', x)); ky.append(ku);
  host.append(ky);

  const yaz = Object.assign(el('button', 'Raporu yazdır veya PDF kaydet', 'no-print'), { type: 'button' });
  yaz.addEventListener('click', () => window.print());
  host.append(yaz);
}

// Yazdırırken kapalı bölümler de rapora girsin
addEventListener('beforeprint', () => { for (const d of document.querySelectorAll('#sonuc details')) d.open = true; });

$('avci-form').addEventListener('submit', async e => {
  e.preventDefault();
  const d = $('gtip').value.replace(/\D/g, '');
  const host = $('sonuc');
  host.hidden = false;
  if (d.length !== 12) { host.replaceChildren(el('p', '12 haneli GTİP gir (örn. 8516.32.00.00.11).', 'panel avci-hata')); $('gtip').focus(); return; }
  const dugme = $('analiz-dugme');
  dugme.disabled = true; dugme.textContent = 'İnceleniyor…';
  host.replaceChildren(el('p', 'Cetvel, notlar ve önlem verileri yükleniyor…', 'muted'));
  try {
    const veri = await veriler();
    const ulke = ulkeBul($('mense').value);
    if (ulke && !menseVeri) { menseVeri = await json('gumruk/ulkeler.json').catch(() => null); igvVeri = await json('gumruk/igv-ulkeler.json').catch(() => null); }
    const deger = id => $(id).value.trim() || null;
    const girdi = { gtip: d, tarih: $('tarih').value || bugun, ulke, ad: deger('ad'), aciklama: deger('aciklama'), malzeme: deger('malzeme'), islev: deger('islev'), amac: deger('amac'),
      marka: deger('marka'), belge: deger('belge'), kiymet: sayi($('kiymet').value), miktar: sayi($('miktar').value), birim: deger('birim') };
    await new Promise(r => setTimeout(r, 0));
    const s = await calistir(girdi, veri);
    ciz(s, girdi);
    host.scrollIntoView({ behavior: 'smooth', block: 'start' });
  } catch (err) {
    host.replaceChildren(el('p', 'Veriler yüklenemedi: ' + err.message + '. Bağlantını kontrol edip yeniden dene.', 'panel avci-hata'));
  } finally { dugme.disabled = false; dugme.textContent = 'Saptırma Analizi Yap'; }
});
