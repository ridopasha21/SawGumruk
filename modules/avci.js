// GTİP Saptırması Avcısı: beyan edilen GTİP'i eşya bilgileriyle karşılaştıran kural tabanlı ön inceleme.
// Kesin sınıflandırma kararı veya kasıt tespiti DEĞİLDİR. Yalnız sitedeki resmî kaynaklı veriler kullanılır:
// 2026 TGTC (11507 değişikliği işli) tanımları ve ağacı, bölüm ve fasıl notları, GV/İGV/ÖTV/KDV, EMY, gözetim, damping,
// korunma, ihtisas gümrüğü, ürün güvenliği tebliğleri, TRT bandrolü ve özel ÖTV. Kaydı olmayan oran sıfır sayılmaz.
// Yapay zekâ katmanı yoktur (modules/avci-yz.js kapalıdır); hiçbir bilgi dışarı gönderilmez.
import { fold, kok, adaGoreAra } from './gtip-ad-arama.js';
import { kodProfili, avantaj } from './saptirma.js';
import { agacYolu } from './gtip-karti.js';

const rakam = g => String(g ?? '').replace(/\D/g, '');
export const noktali = d => d.length === 12 ? d.replace(/^(\d{4})(\d{2})(\d{2})(\d{2})(\d{2})$/, '$1.$2.$3.$4.$5') : d.length === 4 ? d.slice(0, 2) + '.' + d.slice(2) : d;

// Anlamsız (sınıflandırmayı ayırt etmeyen) kelimeler
const DOLGU = new Set(['için', 'diğer', 'diğerleri', 'yalnız', 'şu', 'olmasın', 'hariç', 'dahil', 'türde', 've', 'veya', 'ile', 'icin', 'olan', 'olanlar', 'olsun', 'olmasin', 'bir', 'bu', 'su', 'de', 'da', 'diger', 'digerleri', 'yalniz',
  'hariç', 'haric', 'dahil', 'gibi', 'mahsus', 'turden', 'tipi', 'tip', 'model', 'marka', 'adet', 'kg', 'cm', 'mm', 'olarak', 'cok', 'daha', 'en', 'her', 'ait',
  'urun', 'urunu', 'urunler', 'esya', 'cihaz', 'cihazi', 'alet', 'diğer', 'kullanilan', 'kullanilmak', 'uzere', 'kendi', 'ozellikli', 'ozelligi']);
export const kelimeler = s => [...new Set(fold(s).split(' ').filter(w => w.length > 2 && !DOLGU.has(w) && !/^\d+$/.test(w)).map(kok).filter(k => !DOLGU.has(k) && !k.startsWith('diğer')))];
// Kök eşleşmesi: tam önek ya da uzun köklerde ilk 5 harf (kurutma ~ kurutucu, ısıtma ~ ısıtıcı).
const kokUyar = (w, k) => w.startsWith(k) || (k.length >= 6 && w.startsWith(k.slice(0, 5))) || (k.length >= 5 && w.includes(k));

/** Metnin bir tanıma (kod yolu) ne kadar uyduğu: eşleşen kök sayısı / metindeki kök sayısı. */
export function uyum(metinKokleri, tanim) {
  if (!metinKokleri.length) return { oran: 0, eslesen: [] };
  const t = fold(tanim).split(' ');
  const eslesen = metinKokleri.filter(k => t.some(w => kokUyar(w, k)));
  return { oran: eslesen.length / metinKokleri.length, eslesen };
}

/** Bütün cetvel satırlarında kök eşleşmesine göre arama (kurutma ~ kurutucular gibi ek farklarını tolere eder). */
export function benzerAra(idx, kokler, limit = 8) {
  if (kokler.length < 2) return [];
  const out = [];
  for (const x of idx) {
    if (!/^\d{12}$/.test(x.r[0])) continue;
    // Pozisyon başlığı (çoğu zaman bütün örnekleri sayan uzun metin) ayırt etmez: kodun kendi tanımı ve bir üst basamağı sayılır
    const ust = String(x.r[2] ?? '').split(' › ').at(-1) ?? '';
    const kendi = x.ownW.filter(Boolean), yakin = kendi.concat(ust.length > 200 ? [] : fold(ust).split(' ').filter(Boolean));
    let n = 0, kendinde = 0;
    for (const k of kokler) { if (yakin.some(w => kokUyar(w, k))) { n++; if (kendi.some(w => kokUyar(w, k))) kendinde++; } }
    if (n >= 2) out.push({ gtip: x.r[0], n, kendinde, uz: x.own.length });
  }
  return out.sort((a, b) => b.n - a.n || a.uz - b.uz).slice(0, limit);
}

/** Ağaçta kodun yolu (pozisyon → alt pozisyon → kod) metin olarak. */
export function kodYolu(agac, d) {
  const s = agac?.satirlar ?? [], i = s.findIndex(r => r[0] === d);
  if (i < 0) return null;
  const yol = [...agacYolu(s, i)].sort((a, b) => a - b).map(j => s[j]);
  return { satirlar: yol, metin: yol.map(r => r[2]).join(' › ') };
}

// Malzemeye göre sınıflandırılan fasıllar ve o malzemeyi anlatan kelimeler (Tarife cetveli fasıl başlıklarından).
const MALZEME = [
  { ad: 'plastik', fasil: ['39'], kelime: ['plastik', 'polietilen', 'polipropilen', 'pvc', 'polimer', 'akrilik', 'naylon', 'poliamid', 'abs', 'polikarbonat', 'silikon'] },
  { ad: 'kauçuk', fasil: ['40'], kelime: ['kaucuk', 'lastik'] },
  { ad: 'deri', fasil: ['41', '42'], kelime: ['deri', 'derisi'] },
  { ad: 'ahşap', fasil: ['44'], kelime: ['ahsap', 'agac', 'kontrplak', 'mdf', 'sunta', 'tahta'] },
  { ad: 'kâğıt ve karton', fasil: ['48'], kelime: ['kagit', 'karton', 'mukavva'] },
  { ad: 'pamuk', fasil: ['52'], kelime: ['pamuk', 'pamuklu'] },
  { ad: 'sentetik lif', fasil: ['54', '55'], kelime: ['polyester', 'sentetik', 'viskon', 'elastan'] },
  { ad: 'seramik', fasil: ['69'], kelime: ['seramik', 'porselen', 'fayans'] },
  { ad: 'cam', fasil: ['70'], kelime: ['cam', 'kristal'] },
  { ad: 'demir veya çelik', fasil: ['72', '73'], kelime: ['celik', 'demir', 'paslanmaz', 'dokum'] },
  { ad: 'bakır', fasil: ['74'], kelime: ['bakir', 'pirinc'] },
  { ad: 'alüminyum', fasil: ['76'], kelime: ['aluminyum', 'alüminyum'] },
];
const PARCA = ['parca', 'parçasi', 'aksam', 'yedek', 'aksesuar', 'kart', 'modul', 'kapak', 'govde', 'gövde'];
const KOMPLE = ['komple', 'cihaz', 'makina', 'makine', 'set', 'takim', 'kit'];
const SET = ['set', 'takim', 'kit', 'paket', 'kombin'];

/** Bölüm ve fasıl notlarındaki “… (85.16 pozisyonu)” gibi atıfları, eşya metniyle örtüşüyorsa alternatif pozisyon olarak döndürür. */
export function notAtiflari(notlar, kaynakAdi, metinKokleri, beyanPoz) {
  const out = [];
  for (const [i, satir] of (notlar ?? []).entries()) {
    const pozlar = [...satir.matchAll(/(\d{2})\.(\d{2})(?:\.\d{2})?\s*(?:ila\s*\d{2}\.\d{2}\s*)?(?:pozisyon|alt pozisyon|tarife pozisyon)/gi)].map(m => m[1] + m[2]);
    if (!pozlar.length) continue;
    const u = uyum(metinKokleri, satir);
    if (u.eslesen.length < Math.min(2, metinKokleri.length) || u.oran < 0.2) continue;
    for (const p of new Set(pozlar)) if (p !== beyanPoz) out.push({ poz: p, dayanak: kaynakAdi + ', not satırı ' + (i + 1), metin: satir, eslesen: u.eslesen });
  }
  return out;
}

/**
 * Ana analiz.
 * girdi: { gtip, tarih, ulke (mense.js kaydı|null), ad, aciklama, marka, malzeme, islev, amac, belge, kiymet (TL sayı|null), miktar, birim }
 * kaynak: { idx (cetvel indeksi), kodlar (12 haneli, sıralı), agaclar: {NN: agac}, fasillar: {NN: fasil}, genel, veri: {gozetim,tpsa,ihtisas,ugd}, degisiklik }
 */
// Menşe seçiliyse GV ve İGV ülkenin oranıyla değiştirilir (kaynak.menseVergi kod → {GV, İGV}; bilinmeyen null kalır, genel oran korunur).
export function menseUygula(p, m) {
  if (!p || !m) return p;
  const vergi = { ...p.vergi };
  for (const t of ['GV', 'İGV']) if (m[t] != null && Number.isFinite(Number(m[t]))) vergi[t] = Number(m[t]);
  const { GV: g, 'İGV': i, 'ÖTV': o, KDV: k } = vergi;
  const yuk = [g, i, o, k].every(x => x !== null) ? g + i + o * (100 + g + i) / 100 + k * (100 + g + i + o * (100 + g + i) / 100) / 100 : null;
  return { ...p, vergi, yuk, mense: true };
}

export function analiz(girdi, kaynak) {
  const profilAl = kod => menseUygula(kodProfili(kod, tarih, kaynak.veri, girdi.ulke), kaynak.menseVergi?.(kod));
  const d = rakam(girdi.gtip), tarih = girdi.tarih;
  const sonuc = { gtip: d, tarih, eksikler: [], kaynaklar: [], alternatifler: [], sinyaller: [], kontroller: [], risk: null };
  if (d.length !== 12) return { ...sonuc, risk: { duzey: 'yetersiz', gerekce: ['12 haneli GTİP girilmedi.'] } };
  const beyanSatir = kaynak.idx.find(x => x.r[0] === d)?.r;
  if (!beyanSatir) {
    const yeni = kaynak.degisiklik?.kaldirilan?.[d];
    return { ...sonuc, risk: { duzey: 'yetersiz', gerekce: [noktali(d) + (yeni ? ' 11.07.2026’da cetvelden kaldırıldı; yeni kodlar: ' + yeni.map(noktali).join(', ') + '.' : ' 2026 cetvelinde yok.')] } };
  }
  const fasil = d.slice(0, 2), agac = kaynak.agaclar[fasil], beyanYol = kodYolu(agac, d) ?? { satirlar: [], metin: beyanSatir[2] + ' › ' + beyanSatir[1] };
  const bolum = kaynak.genel?.bolumler?.find(b => b.fasillar.some(f => f.no === fasil));
  sonuc.beyan = { kod: d, tanim: beyanSatir[1], yol: beyanYol.metin, profil: profilAl(d) };
  const metin = [girdi.ad, girdi.aciklama, girdi.malzeme, girdi.islev, girdi.amac].filter(Boolean).join(' ');
  const kokler = kelimeler(metin);
  const bilgiVar = kokler.length >= 2;
  sonuc.bilgiVar = bilgiVar;
  if (!girdi.ad && !girdi.aciklama) sonuc.eksikler.push('Eşyanın ticari adı ve teknik açıklaması yok: yalnız GTİP üzerinden ön tarama yapıldı; tarife uyuşmazlığı değerlendirilemedi.');
  if (!girdi.malzeme) sonuc.eksikler.push('Malzeme veya bileşim yok.');
  if (!girdi.islev) sonuc.eksikler.push('Temel işlev yok.');
  if (girdi.kiymet == null) sonuc.eksikler.push('Kıymet yok: vergi farkı TL olarak hesaplanmadı, 100 TL kıymet üzerinden gösterildi.');
  if (!sonuc.beyan.profil) sonuc.eksikler.push('Beyan edilen kodun vergi profili bu tarih için çıkarılamadı.');
  const beyanUyum = uyum(kokler, beyanYol.metin);
  sonuc.beyan.uyum = beyanUyum;

  // 1) Aday kodlar
  const adaylar = new Map();
  const ekle = (kod, neden, puan, ek = {}) => {
    if (kod === d || !/^\d{12}$/.test(kod)) return;
    const a = adaylar.get(kod) ?? { kod, nedenler: [], puan: 0, dayanaklar: [] };
    if (!a.nedenler.includes(neden)) { a.nedenler.push(neden); a.puan += puan; } if (ek.dayanak) a.dayanaklar.push(ek.dayanak); if (ek.not) a.not = ek.not;
    adaylar.set(kod, a);
  };
  if (bilgiVar) {
    // Her alan ayrı ayrı ve birlikte aranır (uzun metinde bütün kelimeler bir tanımda geçmeyebilir)
    for (const q of new Set([girdi.ad, girdi.islev, girdi.aciklama, [girdi.ad, girdi.malzeme].filter(Boolean).join(' '), metin].filter(x => x && fold(x).length >= 3)))
      for (const s of adaGoreAra(kaynak.idx, q, 8)) if (/^\d{12}$/.test(s.gtip)) ekle(s.gtip, 'Eşya bilgisi bu kodun cetvel tanımıyla örtüşüyor', 1.5, { dayanak: 'TGTC tanımı (GYK 1: pozisyon metni)' });
    for (const s of benzerAra(kaynak.idx, kokler, 12)) ekle(s.gtip, 'Eşya bilgisindeki ' + s.n + ' kelime bu kodun tanım yolunda geçiyor', 1 + s.n / 2, { dayanak: 'TGTC tanımı (GYK 1: pozisyon metni)' });
    // Bölüm ve fasıl notlarındaki atıflar (GYK 1: notlar)
    const notlar = [...notAtiflari(kaynak.fasillar[fasil]?.notlar, 'Fasıl ' + fasil + ' notları', kokler, d.slice(0, 4)),
      ...notAtiflari(bolum?.notlar, 'Bölüm ' + (bolum?.bolum ?? '') + ' notları', kokler, d.slice(0, 4))];
    for (const n of notlar) {
      const pozda = kaynak.idx.filter(x => x.r[0].startsWith(n.poz) && /^\d{12}$/.test(x.r[0]));
      const enIyi = adaGoreAra(pozda, metin, 1)[0] ?? (pozda[0] ? { gtip: pozda[0].r[0] } : null);
      if (enIyi) ekle(enIyi.gtip, 'Not atfı: ' + noktali(n.poz) + ' pozisyonu (' + n.eslesen.join(', ') + ')', 4, { dayanak: n.dayanak + ': “' + n.metin.slice(0, 220) + (n.metin.length > 220 ? '…' : '') + '”' });
    }
  }
  // Aynı pozisyondaki ve alt pozisyondaki kodlar: beyan bu kodlara göre bir yükümlülükten kaçırıyorsa
  for (const c of kaynak.kodlar) {
    if (!c.startsWith(d.slice(0, 4)) || c === d) continue;
    ekle(c, c.slice(0, 6) === d.slice(0, 6) ? 'Aynı alt pozisyonda komşu kod' : 'Aynı pozisyonda komşu kod', c.slice(0, 6) === d.slice(0, 6) ? 1 : 0.5, { dayanak: 'TGTC, ' + noktali(d.slice(0, 4)) + ' pozisyonu' });
  }

  // 2) Adayları değerlendir
  const liste = [];
  for (const a of adaylar.values()) {
    const satir = kaynak.idx.find(x => x.r[0] === a.kod)?.r;
    if (!satir) continue;
    const yol = kodYolu(kaynak.agaclar[a.kod.slice(0, 2)], a.kod)?.metin ?? (satir[2] + ' › ' + satir[1]);
    const u = uyum(kokler, yol);
    // Teknik uyum farkı ortak üst basamaklar çıkarılarak ölçülür (pozisyon metni iki kodda da aynıysa ayırt etmez)
    const altSatir = kodYolu(kaynak.agaclar[a.kod.slice(0, 2)], a.kod)?.satirlar ?? [];
    const ortak = new Set(altSatir.filter(r => beyanYol.satirlar.some(b => b[0] === r[0] && b[2] === r[2])).map(r => r[2]));
    const altOzel = altSatir.length ? altSatir.filter(r => !ortak.has(r[2])).map(r => r[2]).join(' ') : yol;
    const beyanOzel = beyanYol.satirlar.filter(r => !ortak.has(r[2])).map(r => r[2]).join(' ') || beyanYol.metin;
    const profil = profilAl(a.kod);
    const av = profil && sonuc.beyan.profil ? avantaj(profil, sonuc.beyan.profil) : { puan: 0, maddeler: [], vergiFarki: null };
    // Ters yön: alternatifin beyana göre kaçtığı yükümlülükler (beyan daha ağırsa saptırma yönü yoktur)
    av.ters = profil && sonuc.beyan.profil ? avantaj(sonuc.beyan.profil, profil).maddeler : [];
    const teknik = bilgiVar ? uyum(kokler, altOzel).oran - uyum(kokler, beyanOzel).oran : 0;
    // Sıralama: önce teknik uyum, sonra kaynak gücü, en son avantaj (yüksek vergili kod sırf vergisi için öne çıkmaz)
    // Kodun kendi tanımında eşya bilgisinde geçmeyen özellik varsa (ör. “kurutma başlıkları”) daha özel ama uymayan tanım geriye düşer
    const kendi = kelimeler(satir[1]), uymayan = bilgiVar && kendi.length ? kendi.filter(w => !kokler.some(k => kokUyar(w, k) || kokUyar(k, w))).length / kendi.length : 0;
    const skor = teknik * 10 + Math.min(a.puan, 6) - uymayan * 3 + (bilgiVar ? 0 : Math.min(av.puan, 30) / 10);
    if (!bilgiVar && !av.maddeler.length) continue;              // bilgi yoksa yalnız fark yaratan komşular
    if (bilgiVar && u.oran === 0 && !av.maddeler.length && a.puan < 3) continue;
    // Ayırt edici özellik: iki kodun ortak olmayan tanım basamakları, okunur hâliyle (kök değil)
    const ayiriciMetin = altSatir.length ? altSatir.filter(r => !ortak.has(r[2])).map(r => r[2]).filter(t => !/^diğerleri$/i.test(t.trim())) : [satir[1]];
    const beyanKokleri = kelimeler(beyanOzel);
    const ayirici = ayiriciMetin.filter(t => kelimeler(t).some(k => !beyanKokleri.includes(k))).slice(-3);
    const gorunenTanim = /^diğerleri$/i.test(satir[1].trim()) && altSatir.length > 1 ? altSatir.at(-2)[2] + ' › ' + satir[1] : satir[1];
    const belirsizlik = !bilgiVar ? 'yüksek' : teknik >= 0.25 && a.puan >= 3 ? 'düşük' : teknik > 0 ? 'orta' : 'yüksek';
    liste.push({ kod: a.kod, tanim: gorunenTanim, yol, nedenler: [...new Set(a.nedenler)], dayanaklar: [...new Set(a.dayanaklar)], uyum: u, teknik, skor, profil, avantaj: av, ayirici, belirsizlik });
  }
  liste.sort((x, y) => y.skor - x.skor || y.avantaj.puan - x.avantaj.puan || x.kod.localeCompare(y.kod));
  sonuc.alternatifler = liste.slice(0, 5);

  // 3) Vergi farkı (TL)
  for (const a of sonuc.alternatifler) {
    const f = a.avantaj.vergiFarki;
    a.tlFark = f !== null && girdi.kiymet != null ? Math.round(f * girdi.kiymet) / 100 : null;
  }

  // 4) Tarife tanımı uyuşmazlığı sinyalleri
  const enIyi = sonuc.alternatifler[0];
  if (bilgiVar && enIyi && enIyi.teknik >= 0.25 && enIyi.uyum.eslesen.length >= 2)
    sonuc.sinyaller.push({ tur: 'tanim', agirlik: 2, metin: 'Eşya bilgisi, iki kodu ayıran tanım basamaklarında beyan edilen koddan çok ' + noktali(enIyi.kod) + ' (' + enIyi.tanim + ') ile örtüşüyor (eşleşen kelimeler: ' + enIyi.uyum.eslesen.join(', ') + ').' });
  if (bilgiVar && beyanUyum.oran === 0)
    sonuc.sinyaller.push({ tur: 'tanim', agirlik: 1, metin: 'Eşya bilgisindeki kelimelerin hiçbiri beyan edilen kodun tanım yolunda geçmiyor.' });
  if (/^diğerleri$/i.test(beyanSatir[1].trim()) && bilgiVar) {
    const ozel = sonuc.alternatifler.find(a => a.kod.slice(0, 6) === d.slice(0, 6) && a.uyum.oran > beyanUyum.oran);
    if (ozel) sonuc.sinyaller.push({ tur: 'digerleri', agirlik: 2, metin: '“Diğerleri” beyan edilmiş; aynı alt pozisyonda eşya bilgisine daha özel uyan ' + noktali(ozel.kod) + ' (' + ozel.tanim + ') var. GYK 3(a): en özel tanım tercih edilir.' });
  }
  const mk = fold(metin), yolF = fold(beyanYol.metin);
  const parcaMetin = PARCA.some(w => mk.includes(w)), parcaKod = /aksam|parca|parça/.test(yolF);
  if (bilgiVar && parcaMetin && !parcaKod) sonuc.sinyaller.push({ tur: 'parca', agirlik: 1, metin: 'Eşya bilgisi parça veya aksam olduğunu düşündürüyor; beyan edilen kod komple eşya tanımında.' });
  if (bilgiVar && !parcaMetin && parcaKod && KOMPLE.some(w => mk.includes(w))) sonuc.sinyaller.push({ tur: 'parca', agirlik: 1, metin: 'Eşya bilgisi komple cihaz düşündürüyor; beyan edilen kod aksam ve parça tanımında.' });
  if (SET.some(w => mk.split(' ').includes(w))) sonuc.sinyaller.push({ tur: 'set', agirlik: 0.5, metin: 'Set veya takım olabilir: GYK 3(b) uyarınca esas karakteri veren eşyaya göre sınıflandırılır.' });
  const beyanMalzeme = MALZEME.find(m => m.fasil.includes(fasil));
  const metinMalzeme = MALZEME.filter(m => m.kelime.some(w => fold(girdi.malzeme || metin).split(' ').some(x => x.startsWith(w))));
  if (beyanMalzeme && metinMalzeme.length && !metinMalzeme.includes(beyanMalzeme))
    sonuc.sinyaller.push({ tur: 'malzeme', agirlik: 2, metin: 'Beyan edilen fasıl (' + fasil + ') ' + beyanMalzeme.ad + ' eşyası içindir; eşya bilgisinde ' + metinMalzeme.map(m => m.ad).join(', ') + ' geçiyor.' });

  // 5) Risk
  const teknikAg = sonuc.sinyaller.reduce((t, s) => t + s.agirlik, 0);
  const avantajli = sonuc.alternatifler.filter(a => a.avantaj.maddeler.length && (!bilgiVar || a.teknik > 0));
  const onemli = avantajli.some(a => (a.avantaj.vergiFarki ?? 0) >= 5 || a.avantaj.maddeler.some(m => /kaçar|çıkar/.test(m)));
  const gerekce = [];
  let duzey;
  if (!sonuc.beyan.profil) { duzey = 'yetersiz'; gerekce.push('Beyan edilen kodun vergi ve önlem verisi bu tarih için doğrulanamadı.'); }
  else if (!bilgiVar) {
    duzey = avantajli.length ? 'orta' : 'dusuk';
    gerekce.push(avantajli.length ? 'Eşya bilgisi girilmedi. Aynı pozisyonda beyana göre daha ağır yükümlülüğü olan ' + avantajli.length + ' kod var; eşya bunlardan birine giriyorsa beyan avantaj sağlar. Teknik bilgi olmadan uyuşmazlık değerlendirilemez.'
      : 'Eşya bilgisi girilmedi. Aynı pozisyondaki kodlar beyana göre ek yükümlülük getirmiyor.');
  } else if (teknikAg >= 2 && onemli) { duzey = 'yuksek'; gerekce.push('Teknik bilgiyle desteklenen tarife uyuşmazlığı göstergesi ve buna bağlı önemli vergi veya belge farkı var.'); }
  else if (teknikAg >= 1 || avantajli.length) { duzey = 'orta'; gerekce.push(teknikAg >= 1 ? 'Tarife tanımıyla uyuşmazlık göstergesi var; belirleyici teknik özellikler doğrulanmalı.' : 'Makul bir alternatif kod var ve beyan ona göre avantaj sağlıyor; belirleyici özellikler eksik.'); }
  else { duzey = 'dusuk'; gerekce.push('Mevcut bilgilerle beyan edilen kod uyumlu; anlamlı bir uyuşmazlık göstergesi bulunamadı.'); }
  for (const s of sonuc.sinyaller) gerekce.push(s.metin);
  sonuc.risk = { duzey, gerekce };

  // 6) Muayene kontrol önerileri
  const a1 = sonuc.alternatifler[0], a1Satir = a1 ? kodYolu(kaynak.agaclar[a1.kod.slice(0, 2)], a1.kod)?.satirlar ?? [] : [];
  const beyanOzelSatirlar = beyanYol.satirlar.filter(b => !a1Satir.some(r => r[0] === b[0] && r[2] === b[2]));
  const k = sonuc.kontroller;
  for (const a of sonuc.alternatifler.slice(0, 3)) if (a.ayirici.length)
    k.push(noktali(a.kod) + ' şu tanımı gerektirir: “' + a.ayirici.join(' › ') + '”. Eşya bu tanıma uyuyor mu? Katalog, etiket ve teknik föyle doğrula.');
  sonuc.beyan.ayirici = beyanOzelSatirlar.map(r => r[2]);
  if (beyanOzelSatirlar.length) k.push('Beyan edilen kod şu tanımı gerektirir: “' + sonuc.beyan.ayirici.join(' › ') + '”. Eşya bu basamakların her birini karşılıyor mu?');
  if (sonuc.sinyaller.some(s => s.tur === 'parca')) k.push('Parça mı komple mi: eşyanın tek başına işlev görüp görmediğine, hangi cihaza ait olduğuna bak. Makina ve cihaz parçalarında Bölüm XVI not 2 ve ilgili fasıl notu uygulanır.');
  if (sonuc.sinyaller.some(s => s.tur === 'set')) k.push('Set içeriğini tek tek say; esas karakteri veren eşyayı (kıymet, ağırlık, kullanım) belirle (GYK 3(b)). Perakende satışa hazır set mi bak.');
  if (sonuc.sinyaller.some(s => s.tur === 'malzeme') || MALZEME.some(m => m.fasil.includes(fasil))) k.push('Malzeme: etiket ve katalogdaki bileşim beyanını kontrol et; şüphede numune alıp laboratuvar analizi iste.');
  const profilFark = (alan, ad, oneri) => { if (sonuc.alternatifler.some(a => a.profil?.[alan]?.length) || sonuc.beyan.profil?.[alan]?.length) k.push(oneri); };
  profilFark('gozetim', 'Gözetim', 'Gözetim: alternatif kodlarda gözetim varsa birim kıymeti ve gözetim belgesini kontrol et.');
  if (sonuc.alternatifler.some(a => a.profil?.ugd?.denetim?.length && !sonuc.beyan.profil?.ugd?.denetim?.length))
    k.push('Ürün güvenliği: alternatif kod TAREKS denetiminde. Eşyada CE işareti, uygunluk beyanı ve kullanım kılavuzu var mı? Tebliğin kapsam ve istisna maddelerini kontrol et.');
  if (sonuc.alternatifler.some(a => a.profil?.ihtisas?.length && !sonuc.beyan.profil?.ihtisas?.length)) k.push('İhtisas gümrüğü: alternatif kod ihtisas kapsamında; işlemin yetkili idarede yapılıp yapılmadığına bak.');
  if (sonuc.alternatifler.some(a => a.profil?.ozelOtv && !sonuc.beyan.profil?.ozelOtv)) k.push('Özel ÖTV: alkol veya tütün içeriği var mı? Etiketteki alkol derecesi veya tütün içeriği beyanı.');
  k.push('Marka ve model üzerinden üreticinin teknik föyünü incele; Bakanlığın Bağlayıcı Tarife Bilgisi (BTB) kayıtlarında aynı eşya için karar olup olmadığına bak.');
  if (duzey === 'yuksek' || duzey === 'orta') k.push('Kesinleşmezse eşyanın tanımı, fotoğrafı ve teknik dokümanıyla tarife ve sınıflandırma birimine danış; gerekirse bilirkişi incelemesi iste.');

  sonuc.kaynaklar = ['2026 TGTC (10781 sayılı Karar, 11507 değişikliği işli)', 'Bölüm ve fasıl notları, Genel Yorum Kuralları', '3350 ve 3351 sayılı Kararlar (GV, İGV, EMY)', 'ÖTV (I–IV) ve KDV listeleri',
    'Gözetim, damping ve korunma (Ticaret Bakanlığı)', '2026 Ürün Güvenliği ve Denetimi tebliğleri', 'İhtisas gümrüğü tebliğleri'];
  return sonuc;
}
