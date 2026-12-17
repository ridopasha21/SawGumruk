import { adaGoreAra, cetvelIndeksi } from '../modules/gtip-ad-arama.js';
import { KURAL_OZETI, dotted, kodOku, kodlaAra, pozisyonSorusu, rastgele } from '../modules/tarife-calisma.js';
import { gtipTaxes, taxGuidance, taxRateText } from '../modules/gtip-tax.js';

const $ = id => document.getElementById(id);
const el = (tag, text = '', cls = '') => { const n = document.createElement(tag); if (text) n.textContent = text; if (cls) n.className = cls; return n; };
const link = (text, href) => Object.assign(el('a', text), { href, target: '_blank', rel: 'noopener noreferrer' });
const bugun = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Istanbul' }).format(new Date());
const base = new URL('../data/tarife/', import.meta.url);

let genel = null, idx = null, rows = null;
const fasillar = new Map();
const genelYukle = () => genel ? Promise.resolve(genel) : fetch(new URL('genel.json', base)).then(r => { if (!r.ok) throw new Error('genel'); return r.json(); }).then(g => (genel = g));
const fasilYukle = no => fasillar.has(no) ? fasillar.get(no) : fasillar.set(no, fetch(new URL('fasil/' + no + '.json', base)).then(r => r.ok ? r.json() : null).catch(() => null)).get(no);
async function cetvel() { if (!idx) { idx = await cetvelIndeksi(); rows = idx.map(x => x.r); } return rows; }

function notParagraflari(list) {
  const box = el('div', '', 'notlar');
  for (const p of list) box.append(el('p', p, /^(alt pozisyon|tali fas|bölüm|ek) not/i.test(p) ? 'ara-baslik' : ''));
  return box;
}

async function detayGoster(gtip) {
  const d = gtip.replace(/\D/g, ''), host = $('detay');
  host.hidden = false; host.replaceChildren(el('p', 'Yükleniyor…', 'muted'));
  await genelYukle(); const r = await cetvel();
  const satir = r.find(x => x[0] === d), fas = await fasilYukle(d.slice(0, 2));
  const k = kodOku(d, { genel, fasil: fas, satir });
  host.replaceChildren();
  host.append(el('h3', dotted(d) + ' · ' + (satir?.[1] ?? 'Cetvelde bulunamadı')));
  if (k.bolum) host.append(el('p', 'Bölüm ' + k.bolum.no + ' · ' + k.bolum.baslik, 'muted'));
  const t = el('table', '', 'kod-oku'), head = el('tr');
  for (const h of ['Hane', 'Düzey', 'Resmî metin']) { const th = el('th', h); th.scope = 'col'; head.append(th); }
  t.append(head);
  for (const z of k.duzeyler) { const tr = el('tr'); tr.append(el('td', z.hane), el('td', z.ad + ' (' + z.aciklama + ')'), el('td', z.metin ?? 'Cetvelde bu düzey için ayrı satır yok')); t.append(tr); }
  host.append(el('h4', 'Kodu oku'), t);
  if (k.birim) host.append(el('p', 'İstatistik ölçü birimi: ' + k.birim));
  const tarih = $('tarih').value || bugun, vb = el('div');
  vb.append(el('h4', 'Vergiler (Diğer Ülkeler · ' + tarih.split('-').reverse().join('.') + ')'));
  const rates=gtipTaxes(dotted(d),tarih);
  for (const kind of ['GV', 'İGV', 'ÖTV', 'KDV']) {
    const v = rates.find(r=>r.kind===kind), p = el('p', '', 'vergi-satir');
    const g = !v && taxGuidance(dotted(d), tarih).find(x => x.kind === kind);
    if (g) {
      p.append(el('strong', kind + ': ' + (g.choices ? 'eşyanın niteliğine bağlı (' + g.choices.map(c => '%' + c.percent.replace('.', ',')).join(' / ') + ')' : 'özel hesap')), ' · ' + g.message + ' ', link(g.authority, g.source));
    } else if (!v) p.textContent = kind + ': bu tarih için otomatik kayıt yok (bileşik veya maktu oran ya da kapsam dışı). Sıfır sayılmaz; TARA’dan kontrol et.';
    if (v) {
      p.append(el('strong', kind + ': ' + taxRateText(v)), ' · ', link(v.authority, v.source));
      for (const f of v.footnotes ?? []) p.append(el('small', ' Dipnot (' + f.no + '): ' + f.metin));
    }
    vb.append(p);
  }
  vb.append(el('p', 'ÖTV ve KDV GİB’in güncel listelerinden gelir; KDV oranı standart, vergiye tabi ithalat içindir. Muafiyet, istisna ve özel matrahlar ayrıca kontrol edilir.', 'muted'));
  host.append(vb);
  const bolum = genel.bolumler.find(b => b.no === k.bolum?.no || b.bolum === k.bolum?.no);
  if (bolum?.notlar?.length) { const de = el('details'); de.append(el('summary', 'Bölüm ' + bolum.bolum + ' notları'), notParagraflari(bolum.notlar)); host.append(de); }
  if (fas?.notlar?.length) { const de = el('details'); de.append(el('summary', 'Fasıl ' + fas.fasil + ' notları'), notParagraflari(fas.notlar)); host.append(de); }
  const l = el('p', '', 'refs'); l.append(Object.assign(el('a', 'GTİP kartında aç'), { href: '../kart/?gtip=' + d }), ' ', link('TARA’da güncel kodu ve önlemleri kontrol et', 'https://uygulama.gtb.gov.tr/Tara/TarifeBasitArama'), ' ', link('Bağlayıcı Tarife Bilgisi', 'https://uygulama.gtb.gov.tr/BTBBasvuru/BtbWebArama'));
  host.append(l);
  history.replaceState(null, '', '?gtip=' + d + '#ara');
  host.focus();
}

let aramaNo = 0;
async function ara() {
  const q = $('q').value.trim(), out = $('sonuclar'), no = ++aramaNo;
  out.replaceChildren();
  if (q.length < 2) { $('durum').textContent = ''; return; }
  $('durum').textContent = 'Aranıyor…';
  let sonuc;
  try { const r = await cetvel(); sonuc = /^[\d.\s]+$/.test(q) ? kodlaAra(r, q, 20) : adaGoreAra(idx, q, 12); }
  catch { $('durum').textContent = 'Cetvel yüklenemedi. Bağlantını kontrol et veya TARA’yı kullan.'; return; }
  if (no !== aramaNo) return;
  $('durum').textContent = sonuc.length ? sonuc.length + ' sonuç. Ayrıntı için birine dokun.' : 'Sonuç yok. Başka bir kelime ya da daha kısa bir GTİP dene.';
  for (const s of sonuc) {
    const li = el('li'), b = el('button'); b.type = 'button';
    b.append(el('span', dotted(s.gtip), 'kod'), s.tanim, el('small', s.ust + (s.esanlam ? ' · arama: ' + s.esanlam : '')));
    b.addEventListener('click', () => detayGoster(s.gtip));
    li.append(b); out.append(li);
  }
}

async function gezinti() {
  const host = $('bolumler'); await genelYukle();
  for (const b of genel.bolumler) {
    const de = el('details'), ul = el('ul', '', 'fasil-liste');
    de.append(el('summary', 'Bölüm ' + b.bolum + ' · ' + b.baslik));
    if (b.notlar?.length) { const n = el('details'); n.append(el('summary', 'Bölüm notları'), notParagraflari(b.notlar)); de.append(n); }
    for (const f of b.fasillar) {
      const li = el('li'), btn = el('button', 'Fasıl ' + f.no + ' · ' + f.baslik); btn.type = 'button';
      const alan = el('div');
      btn.addEventListener('click', async () => {
        if (alan.childElementCount) { alan.replaceChildren(); return; }
        const fas = await fasilYukle(f.no), r = await cetvel();
        if (!fas) { alan.append(el('p', 'Bu fasıl cetvelde kullanılmıyor.', 'muted')); return; }
        if (fas.notlar.length) { const n = el('details'); n.append(el('summary', 'Fasıl notları'), notParagraflari(fas.notlar)); alan.append(n); }
        const pz = el('ul', '', 'pozlar');
        for (const k of Object.keys(fas.tanimlar).filter(k => k.length === 4).sort()) {
          const pli = el('li'), pb = el('button'); pb.type = 'button';
          pb.append(el('span', dotted(k), 'kod'), fas.tanimlar[k]);
          const sat = el('ul', '', 'satirlar');
          pb.addEventListener('click', () => {
            if (sat.childElementCount) { sat.replaceChildren(); return; }
            for (const x of r.filter(x => x[0].startsWith(k))) {
              const sl = el('li'), sb = el('button'); sb.type = 'button';
              sb.append(el('span', dotted(x[0]), 'kod'), x[1]); sb.addEventListener('click', () => { detayGoster(x[0]); $('ara').scrollIntoView(); });
              sl.append(sb); sat.append(sl);
            }
          });
          pli.append(pb, sat); pz.append(pli);
        }
        alan.append(pz);
      });
      li.append(btn, alan); ul.append(li);
    }
    de.append(ul); host.append(de);
  }
}

async function kurallar() {
  for (const k of KURAL_OZETI) { const li = el('li'); li.append(el('strong', 'Kural ' + k.kural + ': '), k.ozet); $('kural-ozet').append(li); }
  await genelYukle();
  for (const p of genel.genelKurallar) $('kural-metin').append(el('p', p));
  $('kural-metin').append(el('p', 'Kaynak: ' + genel.kaynak.karar + ', RG ' + genel.kaynak.rg + '.', 'muted'));
}

// Alıştırma
let durum = null;
async function soruGetir() {
  await genelYukle(); const r = await cetvel();
  const kullanilabilir = genel.bolumler.flatMap(b => b.fasillar.map(f => f.no));
  for (let i = 0; i < 20; i++) {
    const no = kullanilabilir[Math.floor(durum.rnd() * kullanilabilir.length)];
    const fas = await fasilYukle(no); if (!fas) continue;
    const s = pozisyonSorusu(r.filter(x => x[0].startsWith(no)), { [no]: fas }, durum.rnd);
    if (s) return s;
  }
  return null;
}
async function soruGoster() {
  const host = $('soru');
  if (durum.no >= 10) {
    host.replaceChildren(el('p', 'Alıştırma bitti: 10 sorudan ' + durum.dogru + ' doğru.', 'result-ok'));
    return;
  }
  host.replaceChildren(el('p', 'Soru hazırlanıyor…', 'muted'));
  const s = await soruGetir();
  if (!s) { host.replaceChildren(el('p', 'Soru üretilemedi; tekrar dene.')); return; }
  const kart = el('div', '', 'soru-kart'), fs = el('fieldset');
  fs.append(el('legend', 'Soru ' + (durum.no + 1) + ' / 10'), el('p', '“' + s.esya + '”'), el('p', 'Üst başlıklar: ' + (s.baglam || '—'), 'muted'));
  const fb = el('div'); fb.setAttribute('aria-live', 'polite');
  s.secenekler.forEach((o, j) => {
    const l = el('label'), radio = Object.assign(el('input'), { type: 'radio', name: 'soru-' + durum.no, value: String(j) });
    radio.addEventListener('change', () => {
      for (const x of fs.querySelectorAll('input')) x.disabled = true;
      const ok = j === s.dogru; if (ok) durum.dogru++;
      fb.replaceChildren(el('p', (ok ? '✓ Doğru. ' : '✗ Doğrusu: ' + s.secenekler[s.dogru].metin + '. '), ok ? 'result-ok' : 'result-bad'), el('p', s.aciklama));
      const ileri = el('button', durum.no < 9 ? 'Sonraki soru' : 'Sonucu gör'); ileri.type = 'button'; ileri.className = 'primary';
      ileri.addEventListener('click', () => { durum.no++; soruGoster(); });
      const ac = el('button', 'Bu satırı aramada aç'); ac.type = 'button'; ac.addEventListener('click', () => { detayGoster(s.gtip); $('ara').scrollIntoView(); });
      const bt = el('div', '', 'buttons'); bt.append(ileri, ac); fb.append(bt);
    });
    l.append(radio, o.metin); fs.append(l);
  });
  kart.append(fs, fb); host.replaceChildren(kart);
}
$('yeni-alistirma').addEventListener('click', () => { durum = { no: 0, dogru: 0, rnd: rastgele() }; soruGoster(); });

$('tarih').value = bugun;
let zamanlayici;
$('q').addEventListener('input', () => { clearTimeout(zamanlayici); zamanlayici = setTimeout(ara, 250); });
$('tarih').addEventListener('change', () => { const g = new URLSearchParams(location.search).get('gtip'); if (g && !$('detay').hidden) detayGoster(g); });
gezinti(); kurallar();
const ilk = new URLSearchParams(location.search).get('gtip');
if (ilk && /^\d{12}$/.test(ilk)) detayGoster(ilk);
