// Tarife çalışma bölümü: GTİP'i hane hane okuma ve resmî cetvelden alıştırma sorusu üretme.
// Bütün metinler 2026 TGTC resmî paketinden (data/tarife, data/tgtc) gelir; sorular ve cevaplar uydurulmaz.

export const dotted = d => d.length <= 4 ? d.slice(0, 2) + '.' + d.slice(2) : d.slice(0, 4) + '.' + d.slice(4).match(/../g).join('.');

// Hane düzeyleri: 2 fasıl · 4 pozisyon · 6 uluslararası alt pozisyon (HS) · 8 Kombine Nomenklatür · 12 ulusal istatistik pozisyonu.
export function kodOku(gtip, { genel, fasil, satir }) {
  const d = String(gtip).replace(/\D/g, '');
  if (d.length !== 12) throw new Error('12 haneli GTİP gerekli.');
  const bolum = genel.bolumler.find(b => b.fasillar.some(f => f.no === d.slice(0, 2)));
  const t = fasil?.tanimlar ?? {};
  return {
    bolum: bolum ? { no: bolum.bolum, baslik: bolum.baslik } : null,
    birim: fasil?.birimler?.[d] && fasil.birimler[d] !== '-' ? fasil.birimler[d] : null,
    duzeyler: [
      { hane: d.slice(0, 2), ad: 'Fasıl', aciklama: 'İlk 2 hane', metin: fasil?.baslik ?? null },
      { hane: dotted(d.slice(0, 4)), ad: 'Pozisyon', aciklama: 'İlk 4 hane', metin: t[d.slice(0, 4)] ?? null },
      { hane: dotted(d.slice(0, 6)), ad: 'Alt pozisyon (uluslararası)', aciklama: 'İlk 6 hane, Armonize Sistem', metin: t[d.slice(0, 6)] ?? null },
      { hane: dotted(d.slice(0, 8)), ad: 'Kombine Nomenklatür', aciklama: 'İlk 8 hane', metin: t[d.slice(0, 8)] ?? null },
      { hane: dotted(d), ad: 'Türkiye istatistik pozisyonu', aciklama: '12 hane', metin: satir ? [satir[2], satir[1]].filter(Boolean).join(' › ') : null },
    ],
  };
}

// Tekrarlanabilir rastgelelik (testlerde aynı sorular).
export function rastgele(seed = Date.now()) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const kisalt = (s, n = 110) => s.length > n ? s.slice(0, n - 1).trimEnd() + '…' : s;
const anlamli = r => r[1] && !/^diğer(leri)?$/i.test(r[1].trim()) && r[1].length >= 6;

// Soru: “Bu eşya hangi pozisyonda?” Doğru cevap eşyanın kendi 4 haneli pozisyonudur; çeldiriciler aynı fasıldan.
// rows: [[12 hane, tanım, üst bağlam]] · fasillar: { '85': { tanimlar } } · Dönüş: soru nesnesi veya null.
export function pozisyonSorusu(rows, fasillar, rnd) {
  const aday = rows.filter(r => anlamli(r) && fasillar[r[0].slice(0, 2)]);
  for (let deneme = 0; deneme < 50 && aday.length; deneme++) {
    const r = aday[Math.floor(rnd() * aday.length)];
    const fas = fasillar[r[0].slice(0, 2)], poz = r[0].slice(0, 4);
    const basliklar = Object.keys(fas.tanimlar).filter(k => k.length === 4);
    if (!fas.tanimlar[poz] || basliklar.length < 4) continue;
    const celdirici = basliklar.filter(k => k !== poz);
    const secilen = [];
    while (secilen.length < 3) { const k = celdirici[Math.floor(rnd() * celdirici.length)]; if (!secilen.includes(k)) secilen.push(k); }
    const secenekler = [poz, ...secilen].map(k => ({ kod: k, metin: dotted(k) + ' — ' + kisalt(fas.tanimlar[k]) }));
    for (let i = secenekler.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [secenekler[i], secenekler[j]] = [secenekler[j], secenekler[i]]; }
    return {
      gtip: r[0], esya: r[1], baglam: r[2] ?? '', secenekler, dogru: secenekler.findIndex(s => s.kod === poz),
      aciklama: dotted(r[0]) + ' satırı ' + dotted(poz) + ' pozisyonundadır: “' + kisalt(fas.tanimlar[poz], 160) + '”. Genel Kural 1: sınıflandırmayı pozisyon metni ve bölüm/fasıl notları belirler.',
    };
  }
  return null;
}

// Arama: rakamla başlıyorsa GTİP önekiyle, değilse ad aramasıyla (modules/gtip-ad-arama.js) yapılır.
export function kodlaAra(rows, q, limit = 20) {
  const p = String(q).replace(/[\s.]/g, '');
  if (!/^\d{2,12}$/.test(p)) return [];
  return rows.filter(r => r[0].startsWith(p)).slice(0, limit).map(r => ({ gtip: r[0], tanim: r[1], ust: r[2] ?? '' }));
}

// Genel Yorum Kurallarının yeni başlayanlar için kısa özeti (sawmua'nın kendi anlatımı; resmî metin ayrıca gösterilir).
export const KURAL_OZETI = Object.freeze([
  { kural: '1', ozet: 'Bölüm ve fasıl başlıkları yalnız yol gösterir. Eşyanın yeri pozisyon metinlerine ve bölüm/fasıl notlarına göre belirlenir; ancak bunlar yetmezse sonraki kurallara geçilir.' },
  { kural: '2 (a)', ozet: 'Bitmemiş veya eksik eşya, tamamlanmış eşyanın esas niteliğini taşıyorsa tamamlanmış eşya gibi sınıflandırılır. Sökülmüş veya monte edilmemiş getirilen eşya da aynı pozisyona girer.' },
  { kural: '2 (b)', ozet: 'Bir maddeye yapılan atıf, o maddenin karışımlarını ve tamamen ya da kısmen o maddeden yapılmış eşyayı da kapsar. Birden fazla maddeden oluşan eşya Kural 3 ile çözülür.' },
  { kural: '3', ozet: 'Eşya ilk bakışta iki pozisyona girebiliyorsa: (a) en özel tanımı yapan pozisyon seçilir; (b) olmazsa karışım, bileşik eşya veya takımda esas niteliği veren madde ya da parça belirleyicidir; (c) yine olmazsa uygun pozisyonlardan numarası en sonda olan seçilir.' },
  { kural: '4', ozet: 'Yukarıdaki kurallarla yer bulunamazsa eşya, en çok benzediği eşyanın pozisyonunda sınıflandırılır.' },
  { kural: '5', ozet: 'Belirli eşyaya özel yapılmış kutu, kılıf ve benzerleri ile normal ambalajlar, koşulları sağladıklarında eşyayla birlikte sınıflandırılır.' },
  { kural: '6', ozet: 'Alt pozisyonlarda da aynı kurallar uygulanır; yalnız aynı düzeydeki alt pozisyonlar karşılaştırılır.' },
]);
