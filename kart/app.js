import { adaGoreAra, cetvelIndeksi } from '../modules/gtip-ad-arama.js';
import { TGTC_DEGISIKLIK } from '../data/tgtc-degisiklik.js';
import { kodOku, kodlaAra } from '../modules/tarife-calisma.js';
import { komsular, vergiOzeti, oranImzasi, takipFarki, guncellik, noktali, agacYolu } from '../modules/gtip-karti.js';
import { ULKELER, GRUP_ADLARI, ulkeBul, menseOrani, menseIgv, menseTablosu, kosulluUyarilar, gtsDisiMetni } from '../modules/mense.js';
import { gozetimYukle } from '../modules/gozetim.js';
import { kapsamUyarisi } from '../modules/veri-kapsami.js';
import { vergiOnlemCiz } from '../modules/vergi-onlem.js';
import { saptirmaRiski, ihtisasYukle } from '../modules/saptirma.js';
import { tpsaYukle } from '../modules/tpsa.js';
import { ugdYukle } from '../modules/urun-guvenligi.js';
import { gozetimCiz } from '../modules/gozetim-gorunum.js';
import { BELGELER } from '../data/mevzuat.js';
import { REHBERLER } from '../data/rehberler.js';
import { ara as mevzuatAra, parca } from '../modules/mevzuat-search.js';

const $ = id => document.getElementById(id);
const el = (tag, text = '', cls = '') => { const n = document.createElement(tag); if (text) n.textContent = text; if (cls) n.className = cls; return n; };
const dis = (text, href) => Object.assign(el('a', text), { href, target: '_blank', rel: 'noopener noreferrer' });
const bugun = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Istanbul' }).format(new Date());
const tr = s => s.split('-').reverse().join('.');
const tarifeVeri = new URL('../data/tarife/', import.meta.url);

let genel = null, idx = null, satirlar = null, kodlar = null, aktif = null;
const gumrukVeri = new URL('../data/gumruk/', import.meta.url);
let menseVeri = null, kosulluVeri = null, igvVeri = null;
const yukle = ad => fetch(new URL(ad, gumrukVeri)).then(r => { if (!r.ok) throw new Error(ad); return r.json(); });
const fasillar = new Map();
const genelYukle = async () => genel ??= await fetch(new URL('genel.json', tarifeVeri)).then(r => r.json());
const fasilYukle = no => fasillar.get(no) ?? fasillar.set(no, fetch(new URL('fasil/' + no + '.json', tarifeVeri)).then(r => r.ok ? r.json() : null).catch(() => null)).get(no);
async function cetvel() {
  if (!idx) { idx = await cetvelIndeksi(); satirlar = idx.map(x => x.r); kodlar = satirlar.map(r => r[0]).filter(c => /^\d{12}$/.test(c)).sort(); }
  return satirlar;
}

// Takip listesi yalnız bu tarayıcıda tutulur (kişisel veya dosya bilgisi içermez).
const TAKIP = 'sawmua-takip-v1';
const takipOku = () => { try { return JSON.parse(localStorage.getItem(TAKIP)) ?? {}; } catch { return {}; } };
const takipYaz = v => { try { localStorage.setItem(TAKIP, JSON.stringify(v)); return true; } catch { return false; } };

const DUZEYLER = [['Fasıl', 0, 2], ['Pozisyon', 2, 4], ['Alt pozisyon', 4, 6], ['Kombine Nomenklatür', 6, 8], ['Türkiye', 8, 12]];

function notKutusu(baslik, liste) {
  const d = el('details'), box = el('div', '', 'notlar');
  for (const p of liste) box.append(el('p', p, /^(alt pozisyon|tali fas|bölüm|ek) not/i.test(p) ? 'ara-baslik' : ''));
  d.append(el('summary', baslik), box);
  return d;
}

function vergiSatiri(tur, v) {
  const dt = el('dt', tur), dd = el('dd', '', 'vergi vergi-' + v.durum);
  const deger = v.durum === 'oran' ? v.metin : v.durum === 'uygulanmaz' ? 'Uygulanmaz' : v.durum === 'secim' ? 'Seçim gerekir' : v.durum === 'ozel' ? 'Özel hesap' : 'Kayıt yok';
  dd.append(el('span', deger, 'vergi-deger num'));
  const ac = el('div', '', 'vergi-aciklama');
  if (v.durum === 'secim') {
    const ul = el('ul', '', 'secenekler');
    for (const s of v.secenekler) ul.append(el('li', s.label + ' · %' + s.percent.replace('.', ',')));
    ac.append(el('p', v.aciklama), ul);
  } else if (v.aciklama) ac.append(el('p', v.aciklama));
  if (v.dayanak) { const p = el('p', '', 'kaynak'); p.append(v.kaynak ? dis(v.dayanak, v.kaynak) : v.dayanak); if (v.sure) p.append(el('span', ' · ' + v.sure)); ac.append(p); }
  for (const f of v.dipnotlar ?? []) ac.append(el('p', 'Dipnot ' + f.no + ': ' + f.metin, 'dipnot'));
  dd.append(ac);
  return [dt, dd];
}

async function kartGoster(gtip, { gecmis = true } = {}) {
  const d = String(gtip).replace(/\D/g, '');
  await cetvel(); await genelYukle();
  const satir = satirlar.find(r => r[0] === d);
  if (!satir || d.length !== 12) {
    $('bos').hidden = false; $('icerik').hidden = true;
    const yeni = TGTC_DEGISIKLIK.kaldirilan[d];
    $('bos').querySelector('p').textContent = !d ? '' : yeni
      ? noktaliGuvenli(d) + ' ' + TGTC_DEGISIKLIK.rg.split('/')[0] + ' tarihli ' + TGTC_DEGISIKLIK.karar + 'yla cetvelden kaldırıldı. Aynı alt pozisyondaki yeni kodlar: ' + yeni.map(noktaliGuvenli).join(', ') + '. Eşyaya uyanı seç.'
      : noktaliGuvenli(d) + ' 2026 cetvelinde yok. Kodu kontrol et veya eşya adıyla ara.';
    return;
  }
  aktif = d;
  const fas = await fasilYukle(d.slice(0, 2)), k = kodOku(d, { genel, fasil: fas, satir }), tarih = $('tarih').value || bugun;
  $('bos').hidden = true; $('icerik').hidden = false;

  // Kod şeridi: her hane grubunun cetveldeki düzeyi ve metni.
  const serit = $('kod-serit'); serit.replaceChildren();
  DUZEYLER.forEach(([ad, a, b], i) => {
    const parca = el('span', '', 'kod-parca kod-d' + i), metin = k.duzeyler[i]?.metin ?? 'Bu düzey için ayrı satır yok';
    parca.title = ad + ': ' + metin;
    parca.append(el('span', d.slice(a, b), 'kod-hane num'), el('span', ad, 'kod-duzey'));
    serit.append(parca);
  });
  $('tanim').textContent = satir[1];
  $('ust').textContent = [k.bolum ? 'Bölüm ' + k.bolum.no : null, 'Fasıl ' + d.slice(0, 2) + (fas?.baslik ? ': ' + fas.baslik : ''), satir[2] || null].filter(Boolean).join(' · ');

  const { onceki, sonraki } = komsular(kodlar, d);
  for (const [id, kod, yon] of [['onceki', onceki, '‹ '], ['sonraki', sonraki, '']]) {
    const a = $(id); a.hidden = !kod;
    if (kod) { a.textContent = id === 'onceki' ? yon + noktali(kod) : noktali(kod) + ' ›'; a.href = '?gtip=' + kod; a.onclick = e => { e.preventDefault(); kartGoster(kod); }; }
  }

  const ozet = vergiOzeti(d, tarih);
  $('vergi-not').textContent = 'Diğer Ülkeler sütunu · vergiye esas tarih ' + tr(tarih) + '. Kayıt yoksa vergi sıfır sayılmaz.';
  const kapsam = kapsamUyarisi(tarih);
  $('kapsam-uyari').textContent = kapsam; $('kapsam-uyari').hidden = !kapsam;
  $('vergiler').replaceChildren(...Object.entries(ozet).flatMap(([t, v]) => vergiSatiri(t, v)));
  ekBilgiler(d, tarih, ozet);
  menseHazirla(d);
  gozetimGoster(d, tarih);
  vergiOnlemCiz($('onlemler'), d, tarih, { atla: ['emy', 'askiya', 'nihai'], mense: $('mense').value, gecerli: () => aktif === d });
  saptirmaHazirla(d, tarih);

  $('okunus').replaceChildren(...k.duzeyler.map((z, i) => { const tr_ = el('tr'); tr_.append(el('td', z.hane, 'num'), el('td', DUZEYLER[i][0]), el('td', z.metin ?? 'Bu düzey için ayrı satır yok')); return tr_; }));
  $('birim').textContent = k.birim ? 'İstatistik ölçü birimi: ' + k.birim : '';

  const bolum = genel.bolumler.find(b => b.bolum === k.bolum?.no), notlar = [];
  if (bolum?.notlar?.length) notlar.push(notKutusu('Bölüm ' + bolum.bolum + ' notları', bolum.notlar));
  if (fas?.notlar?.length) notlar.push(notKutusu('Fasıl ' + fas.fasil + ' notları', fas.notlar));
  $('notlar').replaceChildren(...(notlar.length ? notlar : [el('p', 'Bu bölüm ve fasıl için not yok.', 'muted')]));
  $('notlar-bolum').hidden = false;

  const li = (...c) => { const l = el('li'); l.append(...c); return l; };
  $('baglantilar').replaceChildren(
    li(dis('TARA’da güncel tarife ve önlemler', 'https://uygulama.gtb.gov.tr/Tara/TarifeBasitArama')),
    li(dis('Bağlayıcı Tarife Bilgisi araması', 'https://uygulama.gtb.gov.tr/BTBBasvuru/BtbWebArama')),
    li(Object.assign(el('a', 'Tarife çalışmada aç'), { href: '../tarife/?gtip=' + d })),
    li(Object.assign(el('a', 'Mevzuat ve rehberler'), { href: '../mevzuat/' })),
  );

  takipDugmesi(); await agacCiz(d);
  if (gecmis) history.replaceState(null, '', '?gtip=' + d + (tarih !== bugun ? '&tarih=' + tarih : '') + ($('mense').value ? '&mense=' + encodeURIComponent($('mense').value) : ''));
  document.title = noktali(d) + ' · GTİP kartı · sawmua';
}
// Menşeye göre vergiler: katlanmış bölüm açılınca bütün ülkeler için GV, İGV ve EMY hesaplanır.
let menseIcin = null;
function menseHazirla(d) {
  menseIcin = d; $('mense-tablo').replaceChildren(el('p', 'Açınca hesaplanır.', 'muted')); delete $('mense-tablo').dataset.kod;
  if ($('mense-kap').open) menseTabloCiz();
}
$('mense-kap').addEventListener('toggle', () => { if ($('mense-kap').open && $('mense-tablo').dataset.kod !== menseIcin + $('mense').value) menseTabloCiz(); });
async function menseTabloCiz() {
  const d = menseIcin, host = $('mense-tablo'); if (!d) return;
  host.dataset.kod = d + $('mense').value;
  try { menseVeri ??= await yukle('ulkeler.json'); igvVeri ??= await yukle('igv-ulkeler.json'); }
  catch { host.replaceChildren(el('p', 'Ülke oranları yüklenemedi.', 'muted')); return; }
  if (menseIcin !== d) return;
  const satirlar = menseTablosu(menseVeri, igvVeri, d), secili = $('mense').value;
  const yuzde = v => v === null ? '—' : '%' + v.replace('.', ',');
  const emyVar = satirlar.some(s => s.emy !== null && Number(s.emy) > 0);
  const t = el('table', '', 'mense-tablo'), bas = el('tr');
  for (const [h, c] of [['GV', 'num'], ['İGV', 'num'], ...(emyVar ? [['EMY', 'num']] : []), ['Menşe ülkeler', '']]) bas.append(el('th', h, c));
  t.append(el('thead')); t.tHead.append(bas);
  const tb = el('tbody');
  for (const s of satirlar) {
    const tr = el('tr', '', s.ulkeler.includes(secili) ? 'secili' : '');
    tr.append(el('td', yuzde(s.gv), 'num'), el('td', yuzde(s.igv), 'num'));
    if (emyVar) tr.append(el('td', yuzde(s.emy), 'num'));
    const td = el('td', '', 'mense-ulkeler');
    const du = s.ulkeler.includes('ABD') ? 'Diğer Ülkeler (ör. ' : '';
    if (s.ulkeler.length > 8) {
      const det = el('details'); det.append(el('summary', (du ? 'Diğer Ülkeler ve ' : '') + s.ulkeler.length + ' ülke' + (s.ulkeler.includes(secili) ? ' · ' + secili + ' dahil' : '')), el('span', s.ulkeler.join(', ')));
      td.append(det);
    } else td.append(el('span', s.ulkeler.join(', ')));
    if (s.gtsDisi.length) td.append(el('p', 'GTS hariç sektörü nedeniyle indirimsiz: ' + s.gtsDisi.join(', '), 'muted'));
    tr.append(td); tb.append(tr);
  }
  t.append(tb);
  const notlar = [el('p', 'Listede adı geçmeyen ülkeler Diğer Ülkeler satırındadır. İndirimli oranlar yalnız geçerli dolaşım veya menşe belgesiyle (A.TR, EUR.1, EUR-MED, menşe beyanı, GTS belgesi) uygulanır; belge yoksa Diğer Ülkeler oranı alınır.', 'muted')];
  if (satirlar.some(s => s.gv === null)) notlar.push(el('p', '“—”: bu GTİP için tabloda sayısal oran yok (ör. bileşime göre hesaplanan tarım ürünü); sıfır sayılmaz.', 'muted'));
  const k = el('p', '', 'kaynak'); k.append(dis('3350 sayılı Karar (GV, EMY)', menseVeri.meta.url), ' · ', dis('3351 sayılı Karar (İGV)', igvVeri.meta.url));
  host.replaceChildren(t, ...notlar, k);
}

// Menşe ülke, Ek Mali Yükümlülük ve V/VI/VII sayılı liste uyarıları (veriler ilk ihtiyaçta yüklenir).
async function ekBilgiler(d, tarih, ozet) {
  const ulke = ulkeBul($('mense').value), gvDd = $('vergiler').querySelector('dd');
  if (ulke && !menseVeri) { try { menseVeri = await yukle('ulkeler.json'); } catch { gvDd?.append(el('p', 'Ülke oranları yüklenemedi.', 'muted')); } }
  if (aktif !== d) return;
  const m = ulke && menseVeri ? menseOrani(menseVeri, d, ulke) : null;
  if (ulke && gvDd) {
    const blok = el('div', '', 'mense-blok');
    if (!m?.GV || m.GV.oran === null) blok.append(el('p', ulke.ad + ': bu GTİP için tabloda sayısal oran yok; Diğer Ülkeler oranını ve anlaşmayı kontrol et.'));
    else {
      const grup = m.GV.gruplar.map(g => GRUP_ADLARI[g] ?? g).join(', ');
      blok.append(el('p', 'Menşe ' + ulke.ad + ': GV %' + m.GV.oran.replace('.', ',') + ' · ' + grup + ' sütunu' + (m.GV.digerUlkeler !== null ? ' · Diğer Ülkeler %' + m.GV.digerUlkeler.replace('.', ',') : '')));
      blok.append(el('p', m.GV.tercihli ? 'Tercihli oran yalnız geçerli dolaşım veya menşe belgesiyle uygulanır (A.TR, EUR.1, EUR-MED, menşe beyanı, GTS belgesi).' : 'Bu GTİP’te bu ülke için GV indirimi yok.', 'muted'));
      if (m.gtsHaric) blok.append(el('p', 'GTS hariç sektörleri: ' + m.gtsHaric + '. Eşya bu sektördeyse tercih uygulanmaz.', 'degisim'));
      if (m.gtsDisi) blok.append(el('p', gtsDisiMetni(ulke, m.gtsDisi), 'degisim'));
      if (m.tarimdaSutunYok) blok.append(el('p', 'Tarım ürünlerinde bu ülke için tabloda ayrı sütun yok; anlaşmadaki kota ve tavizleri ayrıca kontrol et.', 'muted'));
      const k = el('p', '', 'kaynak'); k.append(dis(m.karar + ', ' + m.liste + ' · ' + m.sayfa + ' · satır ' + m.satir, m.kaynak)); blok.append(k);
    }
    gvDd.append(blok);
  }
  // Seçilen menşe için İGV (3351 Ek-1/2/3 ülke sütunları)
  if (ulke && !igvVeri) { try { igvVeri = await yukle('igv-ulkeler.json'); } catch {} }
  if (aktif !== d) return;
  const igvDd = [...$('vergiler').querySelectorAll('dt')].find(x => /^İGV/.test(x.textContent))?.nextElementSibling;
  const iv = ulke && igvVeri ? menseIgv(igvVeri, menseVeri, d, ulke) : null;
  if (ulke && igvDd && igvVeri) {
    const blok = el('div', '', 'mense-blok');
    if (!iv) blok.append(el('p', 'Menşe ' + ulke.ad + ': bu GTİP İGV eklerinde yok; İGV uygulanmaz.'));
    else {
      blok.append(el('p', 'Menşe ' + ulke.ad + ': İGV %' + iv.oran.replace('.', ',') + (iv.dipnotUygulandi ? ' (dipnot)' : ' · ' + iv.gruplar.map(g => GRUP_ADLARI[g] ?? g).join(', ') + ' sütunu') +
        (iv.digerUlkeler !== null ? ' · Diğer Ülkeler %' + iv.digerUlkeler.replace('.', ',') : '')));
      if (iv.tercihli) blok.append(el('p', 'İndirimli İGV yalnız tercihli menşeinin belgelendirilmesiyle uygulanır; A.TR ile gelen AB ve Türk menşeli olmayan eşyada Diğer Ülkeler oranı alınır (3351 m.2/2).', 'muted'));
      for (const n of iv.dipnotlar) if (n.metin) blok.append(el('p', 'Dipnot (' + n.no + '): ' + n.metin, 'muted'));
      const k = el('p', '', 'kaynak'); k.append(dis('3351 sayılı Karar, ' + iv.ek.replace('3351 sayılı Karar ', '') + ' · satır ' + iv.satir, igvVeri.meta.url)); blok.append(k);
    }
    igvDd.append(blok);
  }
  // Ek Mali Yükümlülük satırı: ülke seçiliyse o ülkenin, değilse Diğer Ülkeler EMY'si
  const emy = m?.EMY?.oran ?? (await duEmy(d));
  if (emy && Number(emy) > 0 && aktif === d) {
    const [dt, dd] = vergiSatiri('EMY', { durum: 'oran', metin: '%' + emy.replace('.', ','), aciklama: 'Ek Mali Yükümlülük gümrük vergisine ek olarak alınır' + (ulke ? ' (' + ulke.ad + ')' : ' (Diğer Ülkeler)') + '.',
      dayanak: '3350 sayılı Karar, IV sayılı Liste', kaynak: menseVeri?.meta.url ?? null });
    $('vergiler').insertBefore(dd, $('vergiler').children[2] ?? null); $('vergiler').insertBefore(dt, dd);
  }
  // V, VI, VII sayılı listeler
  if (!kosulluVeri) { try { kosulluVeri = await yukle('kosullu.json'); } catch { return; } }
  if (aktif !== d) return;
  const uy = kosulluUyarilar(kosulluVeri, d);
  if (uy.length && gvDd) {
    const det = el('details', '', 'kosullu'), ul = el('ul');
    det.append(el('summary', 'Eşya tanımına veya kullanıma bağlı indirim olabilir (' + uy.length + ')'));
    for (const u of uy.slice(0, 12)) ul.append(el('li', u.liste + (u.kayit ? ' · kayıt ' + u.kayit : '') + ' · GV %' + u.oran.replace('.', ',') + ': ' + u.tanim + (u.gozden ? ' · gözden geçirme ' + tr(u.gozden) : '')));
    if (uy.length > 12) ul.append(el('li', '… ve ' + (uy.length - 12) + ' kayıt daha.', 'muted'));
    det.append(ul, el('p', 'Bu oranlar yalnız eşya tanımı tutarsa (V) veya nihai kullanım izniyle (VI, VII) uygulanır; otomatik kullanılmaz.', 'muted'));
    gvDd.append(det);
  }
}
// Gözetim: kıymet eşikli gözetim, gözetim belgesi ve kayda alma (veri ilk ihtiyaçta yüklenir).
async function gozetimGoster(d, tarih) {
  const kap = $('gozetim');
  try {
    const veri = await gozetimYukle();
    if (aktif === d) gozetimCiz(kap, veri, d, { tarih });
  } catch {
    if (aktif === d) kap.replaceChildren(el('p', 'Gözetim verisi yüklenemedi. Önlemleri TARA’dan kontrol et.', 'muted'));
  }
}
async function duEmy(d) {
  const { gtipTaxes } = await import('../modules/gtip-tax.js');
  return gtipTaxes(noktali(d), $('tarih').value || bugun).find(r => r.kind === 'GV')?.emy ?? null;
}
const noktaliGuvenli = d => d.length === 12 ? noktali(d) : d;

// Tarife ağacı: resmî cetveldeki satır sırası ve tire düzeyi (data/tarife/agac, scripts/import-tarife-agac.py).
// Bölüm › fasıl › pozisyon gezintisi; seçili kodun pozisyonu açık, üst satırları (yolu) vurgulu.
const agacVeri = new URL('../data/tarife/agac/', import.meta.url), agaclar = new Map();
const agacYukle = no => agaclar.get(no) ?? agaclar.set(no, fetch(new URL(no + '.json', agacVeri)).then(r => r.ok ? r.json() : null).catch(() => null)).get(no);
const agacKod = k => k.length === 4 ? k.slice(0, 2) + '.' + k.slice(2) : k.length === 12 ? noktali(k) : k.replace(/^(\d{4})(\d+)$/, (m, a, b) => a + '.' + b.match(/.{1,2}/g).join('.'));
function bolumGezgini(fasilNo, acik = false) {
  const det = el('details', '', 'agac-bolumler'), sum = el('summary', 'Bölüm ve fasıllar');
  det.append(sum);
  det.addEventListener('toggle', () => {
    if (!det.open || det.childElementCount > 1) return;
    const ul = el('ul');
    for (const b of genel.bolumler) {
      const li = el('li'), bd = el('details'); bd.open = b.fasillar.some(f => f.no === fasilNo);
      const bs = el('summary'); bs.append(el('span', 'Bölüm ' + b.bolum, 'num agac-kod'), el('span', b.baslik, 'agac-metin')); bd.append(bs);
      const fl = el('ul');
      for (const f of b.fasillar) {
        const fb = el('button', '', 'agac-fasil-sec'); fb.type = 'button';
        fb.append(el('span', f.no, 'num agac-kod'), ' ', f.baslik);
        if (f.no === fasilNo) fb.setAttribute('aria-current', 'true');
        fb.addEventListener('click', () => agacCiz(aktif ?? '', f.no));
        const fli = el('li'); fli.append(fb); fl.append(fli);
      }
      bd.append(fl); li.append(bd); ul.append(li);
    }
    det.append(ul);
  });
  det.open = acik;
  return det;
}
async function agacCiz(d, fasilNo = d.slice(0, 2)) {
  const host = $('agac'); await genelYukle();
  const [agac, fas] = await Promise.all([agacYukle(fasilNo), fasilYukle(fasilNo)]);
  const bolum = genel.bolumler.find(b => b.fasillar.some(f => f.no === fasilNo));
  $('agac-baslik').replaceChildren(el('span', 'Tarife ağacı · ' + (bolum ? 'Bölüm ' + bolum.bolum + ' › ' : '') + 'Fasıl ' + fasilNo), el('span', fas?.baslik ?? '', 'agac-metin agac-fasil'));
  if (!agac) { host.replaceChildren(bolumGezgini(fasilNo), el('p', 'Bu fasılın ağacı yüklenemedi.', 'muted')); return; }
  const s = agac.satirlar, sec = s.findIndex(r => r[0] === d), yol = sec >= 0 ? agacYolu(s, sec) : new Set();
  const liste = el('ul', '', 'agac-pozlar');
  // Pozisyon grupları tire 0 satırlarından başlar; pozisyon satırı cetvelde yazılmamışsa ilk kodlu satır grubun başıdır.
  let i = 0;
  while (i < s.length) {
    let j = i + 1; while (j < s.length && s[j][1] !== 0) j++;
    const bas = i, son = j, item = el('li');
    i = j;
    if (s[bas][0].length === 12 && son === bas + 1) { item.append(pozisyonSatirlari(s, bas, son, d, yol)); liste.append(item); continue; }
    const det = el('details');
    det.open = sec >= bas && sec < son;
    const sum = el('summary'); sum.append(el('span', agacKod(s[bas][0]), 'num agac-kod'), el('span', s[bas][2], 'agac-metin')); sum.title = s[bas][2];
    det.append(sum);
    const doldur = () => { if (det.childElementCount === 1) det.append(pozisyonSatirlari(s, bas + 1, son, d, yol)); };
    det.addEventListener('toggle', () => { if (det.open) doldur(); });
    if (det.open) doldur();
    item.append(det); liste.append(item);
  }
  const arac = el('p', '', 'agac-arac'), hepsi = el('button', 'Tümünü aç'); hepsi.type = 'button';
  hepsi.addEventListener('click', () => { const ac = hepsi.textContent === 'Tümünü aç'; liste.querySelectorAll(':scope > li > details').forEach(x => { x.open = ac; }); hepsi.textContent = ac ? 'Tümünü kapat' : 'Tümünü aç'; });
  arac.append(hepsi);
  host.replaceChildren(bolumGezgini(fasilNo), arac, liste);
  // Yalnız ağaç kutusunun içinde kaydır; sayfanın kendisi yerinde kalır.
  const kutu = host.closest('.kart-agac'), secili = host.querySelector('[aria-current="true"]:not(.agac-fasil-sec)');
  if (matchMedia('(max-width: 959px)').matches) { if (fasilNo === d.slice(0, 2)) $('agac-kap').open = false; }
  else if (kutu && secili) kutu.scrollTop = secili.getBoundingClientRect().top - kutu.getBoundingClientRect().top + kutu.scrollTop - kutu.clientHeight / 3;
}
// Alt açılımlar iç içe gruplar: her tire düzeyi kendi rengindeki kenar çizgisi ve zemin tonuyla ayrılır.
function pozisyonSatirlari(s, bas, son, d, yol) {
  const grup = (a, b, duzey) => {
    const ul = el('ul', '', 'agac-kodlar' + (duzey ? ' agac-grup agac-d' + Math.min(duzey, 5) : ''));
    let k = a;
    while (k < b) {
      const [kod, tire, metin] = s[k];
      let e = k + 1; while (e < b && s[e][1] > tire) e++;
      const li = el('li', '', 'agac-d' + Math.min(Math.max(tire, 1), 5) + (yol.has(k) ? ' agac-yol' : ''));
      const ic = [...(kod ? [el('span', agacKod(kod), 'num agac-kod'), ' '] : []), el('span', metin, 'agac-yazi')];
      if (kod.length === 12) {
        const a2 = Object.assign(el('a'), { href: '?gtip=' + kod }); a2.append(...ic);
        if (kod === d) a2.setAttribute('aria-current', 'true');
        a2.addEventListener('click', ev => { ev.preventDefault(); kartGoster(kod); window.scrollTo({ top: 0 }); });
        li.append(a2);
      } else { const sp = el('span', '', 'agac-ara'); sp.append(...ic); li.append(sp); }
      if (e > k + 1) li.append(grup(k + 1, e, s[k + 1][1]));
      ul.append(li);
      k = e;
    }
    return ul;
  };
  return grup(bas, son, 0);
}

// Tarife saptırması riski: katlanmış bölüm açılınca hesaplanır (aynı pozisyondaki bütün kodlar karşılaştırılır).
let saptirmaIcin = null;
function saptirmaHazirla(d, tarih) {
  saptirmaIcin = { d, tarih, mense: $('mense').value };
  $('saptirma').replaceChildren(el('p', 'Açınca hesaplanır.', 'muted'));
  if ($('saptirma-kap').open) saptirmaCiz();
}
$('saptirma-kap').addEventListener('toggle', () => { if ($('saptirma-kap').open && $('saptirma').dataset.kod !== saptirmaIcin?.d + saptirmaIcin?.tarih + saptirmaIcin?.mense) saptirmaCiz(); });
async function saptirmaCiz() {
  const is = saptirmaIcin; if (!is) return;
  const host = $('saptirma'); host.dataset.kod = is.d + is.tarih + is.mense;
  host.replaceChildren(el('p', 'Hesaplanıyor…', 'muted'));
  const veri = {};
  await Promise.all([['gozetim', gozetimYukle], ['tpsa', tpsaYukle], ['ihtisas', ihtisasYukle], ['ugd', ugdYukle]].map(([k, f]) => f().then(v => { veri[k] = v; }).catch(() => { veri[k] = null; })));
  await cetvel();
  await new Promise(r => setTimeout(r, 0));
  if (saptirmaIcin !== is) return;
  const ulke = ulkeBul(is.mense), r = saptirmaRiski(is.d, is.tarih, kodlar, veri, { ulke, limit: 8 });
  const tanim = kod => satirlar.find(x => x[0] === kod);
  const liste = (baslik, aciklama, kalemler) => {
    const kap = el('div', '', 'saptirma-grup');
    kap.append(el('h3', baslik), el('p', aciklama, 'muted'));
    if (!kalemler.length) { kap.append(el('p', 'Aynı pozisyonda bu yönde avantaj sağlayan kod yok.', 'muted')); return kap; }
    const ol = el('ol', '', 'saptirma-liste');
    for (const x of kalemler) {
      const li = el('li'), t = tanim(x.kod), a = Object.assign(el('a'), { href: '?gtip=' + x.kod });
      a.append(el('span', noktali(x.kod), 'num agac-kod'), ' ', t?.[1] ?? '');
      a.addEventListener('click', e => { e.preventDefault(); kartGoster(x.kod); window.scrollTo({ top: 0 }); });
      li.append(a);
      if (t?.[2] || x.ayniAlt) li.append(el('small', [x.ayniAlt ? 'aynı alt pozisyon' : '', t?.[2] ?? ''].filter(Boolean).join(' · '), 'muted saptirma-ust'));
      const ul = el('ul'); for (const m of x.maddeler) ul.append(el('li', m)); li.append(ul);
      ol.append(li);
    }
    kap.append(ol); return kap;
  };
  host.replaceChildren(
    el('p', 'Yalnız resmî kaynaklı verilerle (GV, İGV, ÖTV, KDV, EMY, TRT, gözetim, damping, korunma, ihtisas gümrüğü, ürün güvenliği denetimi ve ithal yasakları, özel ÖTV) aynı pozisyondaki kodlar karşılaştırılır.' +
      (ulke ? ' Damping ve korunma ' + ulke.ad + ' menşeine göre.' : ' Menşe seçilirse damping ve korunma o ülkeye göre süzülür.') +
      ' Kaydı olmayan vergi karşılaştırılmaz. Sınıflandırma eşyanın tanımına göre yapılır; bu liste muayenede nereye bakılacağını gösterir.', 'muted'),
    liste('Bu eşya şu kodlara saptırılabilir', 'Eşya gerçekten ' + noktali(is.d) + ' ise, aşağıdaki kodlarla beyan edildiğinde yükümlülük azalır.', r.asagi),
    liste('Bu kod beyan edildiyse eşya aslında şu olabilir', noktali(is.d) + ' beyan edilen eşya aşağıdaki kodlardan birine giriyorsa, doğru beyanda yükümlülük daha yüksektir.', r.yukari),
  );
}

function takipDugmesi() {
  const var_ = Boolean(takipOku()[aktif]), b = $('takip');
  b.textContent = var_ ? 'Takipten çıkar' : 'Takibe al';
  b.setAttribute('aria-pressed', String(var_));
}
$('takip').addEventListener('click', () => {
  const t = takipOku();
  if (t[aktif]) delete t[aktif];
  else t[aktif] = { eklendi: bugun, son: oranImzasi(vergiOzeti(aktif, bugun)) };
  if (!takipYaz(t)) { $('takip').textContent = 'Bu tarayıcı kayda izin vermiyor'; return; }
  takipDugmesi(); takipCiz();
});

async function takipCiz() {
  const t = takipOku(), ul = $('takip-liste'); ul.replaceChildren();
  const kayitlar = Object.entries(t);
  if (!kayitlar.length) { ul.append(el('li', 'Henüz takip ettiğin kod yok. Bir kartı açıp “Takibe al”a dokun.', 'muted')); return; }
  await cetvel();
  for (const [kod, kayit] of kayitlar) {
    const simdi = oranImzasi(vergiOzeti(kod, bugun)), fark = takipFarki(kayit.son, simdi);
    const li = el('li', '', fark.length ? 'degisti' : '');
    const a = Object.assign(el('a'), { href: '?gtip=' + kod }); a.append(el('span', noktali(kod), 'num agac-kod'), ' ', satirlar.find(r => r[0] === kod)?.[1] ?? '');
    a.addEventListener('click', e => { e.preventDefault(); kartGoster(kod); window.scrollTo({ top: 0 }); });
    li.append(a, el('span', ' ' + ['GV', 'İGV', 'ÖTV', 'KDV'].map(k => k + ' ' + simdi[k].replace('uygulanmaz (eklerde yok)', '—').replace('uygulanmaz (ÖTV listelerinde yok)', '—').replace('secim', 'seçim').replace('ozel', 'özel').replace(/^yok$/, '?')).join(' · '), 'muted num'));
    if (fark.length) {
      const not = el('p', 'Değişti: ' + fark.map(f => f.tur + ' ' + f.eski + ' → ' + f.yeni).join('; '), 'degisim');
      const gordum = el('button', 'Gördüm'); gordum.type = 'button';
      gordum.addEventListener('click', () => { const x = takipOku(); x[kod].son = simdi; takipYaz(x); takipCiz(); });
      li.append(not, gordum);
    }
    ul.append(li);
  }
}

// Arama (tek kutu): rakamla başlıyorsa GTİP öneki; kelimeyse eşya adıyla GTİP ve ayrıca mevzuat. Sonuçlar türüne göre ayrı başlık altında.
let aramaNo = 0, zaman;
const metinler = {};
let metinSoz = null;
const metinYukle = () => metinSoz ??= Promise.all(BELGELER.filter(b => b.metin).map(async b => {
  try { const r = await fetch(new URL('../' + b.metin, import.meta.url)); if (r.ok) metinler[b.id] = await r.json(); } catch {}
}));
const grupBasligi = (ad, sayi) => el('li', ad + (sayi ? ' · ' + sayi : ''), 'oneri-grup');
function mevzuatSatiri(h, q) {
  const li = el('li', '', 'oneri-mevzuat'), tur = { belge: 'Belge', madde: 'Madde', metin: 'Metin', rehber: 'Rehber', adim: 'Rehber adımı' }[h.tur];
  if (h.tur === 'rehber' || h.tur === 'adim') {
    const b = el('button'); b.type = 'button';
    b.append(el('span', tur, 'oneri-tur'), ' ', h.rehber.baslik, el('small', h.tur === 'adim' ? h.adim.metin : h.rehber.ozet));
    b.addEventListener('click', () => { $('oneriler').hidden = true; const d = $('rehber-' + h.rehber.id); d.open = true; d.scrollIntoView({ block: 'start' }); });
    li.append(b);
  } else {
    const ad = h.belge.ad + (h.madde ? ' m.' + h.madde.no + (h.madde.baslik ? ' · ' + h.madde.baslik : '') : '');
    const a = dis('', h.tur === 'madde' ? h.madde.url : h.belge.url);
    a.append(el('span', tur, 'oneri-tur'), ' ', ad, el('small', h.tur === 'metin' ? parca(h.madde.metin, q) : h.tur === 'madde' ? h.madde.konu : h.belge.tur));
    li.append(a);
  }
  return li;
}
async function ara() {
  const q = $('q').value.trim(), ol = $('oneriler'), no = ++aramaNo;
  if (q.length < 2) { ol.hidden = true; return; }
  const kodla = /^[\d.\s]+$/.test(q);
  await Promise.all([cetvel(), kodla ? null : metinYukle()]); if (no !== aramaNo) return;
  const sonuc = kodla ? kodlaAra(satirlar, q, 12) : adaGoreAra(idx, q, 5);
  const gtipSatirlari = sonuc.map(s => {
    const li = el('li'), b = el('button'); b.type = 'button';
    b.append(el('span', noktali(s.gtip), 'num agac-kod'), ' ', s.tanim, el('small', s.ust));
    b.addEventListener('click', () => { ol.hidden = true; $('q').value = noktali(s.gtip); kartGoster(s.gtip); });
    li.append(b); return li;
  });
  const mevzuat = kodla ? [] : mevzuatAra(q, { belgeler: BELGELER, rehberler: REHBERLER, metinler }, 6);
  const parcalar = [];
  if (!kodla) parcalar.push(grupBasligi('GTİP', gtipSatirlari.length));
  parcalar.push(...(gtipSatirlari.length ? gtipSatirlari : [el('li', kodla ? 'Bu önekle kod yok. Daha kısa bir kod dene.' : 'Cetvel tanımlarında eşleşme yok.', 'muted')]));
  if (!kodla) parcalar.push(grupBasligi('Mevzuat ve rehberler', mevzuat.length), ...(mevzuat.length ? mevzuat.map(h => mevzuatSatiri(h, q)) : [el('li', 'Mevzuatta eşleşme yok.', 'muted')]));
  ol.replaceChildren(...parcalar);
  ol.hidden = false;
}
$('q').addEventListener('input', () => { clearTimeout(zaman); zaman = setTimeout(ara, 220); });
$('q').addEventListener('keydown', e => { if (e.key === 'Escape') $('oneriler').hidden = true; });
$('arama').addEventListener('submit', e => {
  e.preventDefault();
  const d = $('q').value.replace(/\D/g, '');
  if (d.length === 12) { $('oneriler').hidden = true; kartGoster(d); } else ara();
});
$('tarih').addEventListener('change', () => { if (aktif) kartGoster(aktif); });
$('kopyala').addEventListener('click', async () => {
  const b = $('kopyala');
  try { await navigator.clipboard.writeText(noktali(aktif)); b.textContent = 'Kopyalandı'; } catch { b.textContent = 'Kopyalanamadı; kodu elle seç'; }
  setTimeout(() => { b.textContent = 'GTİP’i kopyala'; }, 2500);
});
// Rehberler ve mevzuat dizini (eski “Mevzuat ve rehberler” sayfasının içeriği, burada katlanmış).
const trT = d => d ? d.split('-').reverse().join('.') : '';
const belgeById = new Map(BELGELER.map(b => [b.id, b]));
$('rehberler').replaceChildren(...REHBERLER.map(r => {
  const box = el('details', '', 'rehber'); box.id = 'rehber-' + r.id;
  const sum = el('summary'); sum.append(el('strong', r.baslik)); box.append(sum, el('p', r.ozet, 'muted'));
  const ol = el('ol');
  for (const a of r.adimlar) {
    const li = el('li', a.metin), refs = el('span', '', 'refs');
    for (const d of a.dayanak) { const b = belgeById.get(d.belge); if (b) refs.append(' ', dis((b.no ? b.no + ' ' : '') + (d.madde ? 'm.' + d.madde : b.ad), (d.madde && b.maddeler?.find(m => m.no === d.madde)?.url) || b.url)); }
    li.append(refs); ol.append(li);
  }
  box.append(ol, el('small', 'Son kontrol: ' + trT(r.kontrol), 'muted'));
  return box;
}));
$('dizin').replaceChildren(...BELGELER.map(b => { const li = el('li'); li.append(dis(b.ad, b.url), el('small', ' ' + b.tur + (b.no ? ' · ' + b.no : '') + (b.kontrol ? ' · kontrol ' + trT(b.kontrol) : ''), 'muted')); return li; }));
for (const u of ULKELER) { const o = el('option', u.ad); o.value = u.ad; $('mense').append(o); }
$('mense').addEventListener('change', () => { if (aktif) kartGoster(aktif); });

const params = new URLSearchParams(location.search);
$('tarih').value = /^\d{4}-\d{2}-\d{2}$/.test(params.get('tarih') ?? '') ? params.get('tarih') : bugun;
$('mense').value = ulkeBul(params.get('mense') ?? '')?.ad ?? '';
genelYukle().then(g => $('guncellik').replaceChildren(...guncellik(g.kaynak).map(s => { const li = el('li'); li.append(el('strong', s.ad + ': ')); li.append(s.url ? dis(s.metin, s.url) : s.metin); return li; })));
takipCiz();
const ilk = (params.get('gtip') ?? '').replace(/\D/g, '');
if (!ilk && params.get('q')) { $('q').value = params.get('q').slice(0, 100); ara(); }
if (ilk) kartGoster(ilk, { gecmis: false });
else genelYukle().then(() => { if (!aktif) $('agac').replaceChildren(bolumGezgini('', true)); });
