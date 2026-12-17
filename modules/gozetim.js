// İthalatta gözetim: GTİP → yürürlükteki gözetim tebliği kuralları.
// Veri data/gumruk/gozetim.json (scripts/import-gozetim.py, kaynak Mevzuat Bilgi Sistemi).
// Kural dizisi: [kod öneki, tebliğ no, eşik değeri|null, birim|null, koşul, hariç önekler|0, TGTC dışı 0/1]

const rakam = s => String(s ?? '').replace(/\D/g, '');

export const BIRIMLER = Object.freeze({
  'kg-brut': 'kg (brüt ağırlık)', kg: 'kg', 'ton-brut': 'ton (brüt ağırlık)', ton: 'ton', adet: 'adet', m2: 'm²', m3: 'm³',
});

export const TURLER = Object.freeze({
  kiymet: 'Kıymet eşikli gözetim',
  belge: 'Gözetim belgesi',
  kayit: 'Kayda alma',
});

export const tebligAdi = no => 'İthalatta Gözetim Uygulanmasına İlişkin Tebliğ (Tebliğ No: ' + no + ')';

// '1800' → '1.800', '2.5' → '2,5'
export function sayiTr(s) {
  if (s == null) return '';
  const [tam, ondalik] = String(s).split('.');
  return tam.replace(/\B(?=(\d{3})+(?!\d))/g, '.') + (ondalik ? ',' + ondalik : '');
}

export const trTarih = iso => iso ? iso.split('-').reverse().join('.') : '';

function kayit(veri, k) {
  const [kod, teblig, deger, birim, kosul, haric, tgtcDisi] = k;
  const t = veri.tebligler[teblig] ?? {};
  const merkez = kosul?.startsWith('@') ? t.merkezler?.[kosul.slice(1)] ?? null : t.merkez ?? null;
  return {
    kod, teblig, deger, birim, tur: t.tur ?? 'kiymet', kiymet: t.kiymet ?? null,
    kosul: kosul && !kosul.startsWith('@') ? kosul : '', merkez,
    haric: haric || [], tgtcDisi: Boolean(tgtcDisi), tb: t,
  };
}

/**
 * Bir GTİP için gözetim kuralları.
 * kesin: kodu kapsayan yürürlükteki kurallar (her tebliğden en özel satır).
 * olasi: 2026 cetvelinde artık bulunmayan ama aynı alt pozisyondaki (ilk 6 hane) kodlar; eşleşme tahmin edilmez, yalnız uyarı.
 */
export function gozetimBul(veri, gtip) {
  const d = rakam(gtip);
  if (!veri?.kurallar || d.length !== 12) return { kesin: [], olasi: [] };
  const eslesen = veri.kurallar.filter(([kod, , , , , haric, disi]) => !disi && d.startsWith(kod) && !(haric || []).some(h => d.startsWith(h)));
  const enOzel = new Map();
  for (const k of eslesen) enOzel.set(k[1], Math.max(enOzel.get(k[1]) ?? 0, k[0].length));
  const kesin = eslesen.filter(k => k[0].length === enOzel.get(k[1])).map(k => kayit(veri, k));
  // Cetvelde artık olmayan kodlardan, bu GTİP ile en uzun ortak başlangıcı (en az 6 hane) paylaşanlar
  const ortak = kod => { let i = 0; while (i < kod.length && kod[i] === d[i]) i++; return i; };
  const adaylar = veri.kurallar.filter(k => k[6] && !enOzel.has(k[1]) && ortak(k[0]) >= 6);
  const enUzun = Math.max(0, ...adaylar.map(k => ortak(k[0])));
  const olasi = adaylar.filter(k => ortak(k[0]) === enUzun).map(k => kayit(veri, k));
  const sira = (a, b) => (b.tb.rg ?? '').localeCompare(a.tb.rg ?? '') || a.kod.localeCompare(b.kod);
  return { kesin: kesin.sort(sira), olasi: olasi.sort(sira) };
}

// Eşik metni: "10 ABD $/kg (brüt ağırlık)"
export const esikMetni = k => k.deger == null ? '' : sayiTr(k.deger) + ' ABD $/' + (BIRIMLER[k.birim] ?? k.birim ?? '?');

export function kuralCumlesi(k) {
  if (k.tur === 'kayit') return 'İthalat kayda alınır: beyannameden önce Kayıt Belgesi alınmalıdır.';
  if (k.tur === 'belge') return 'Kıymet eşiği yok: bu eşyanın ithalatında gözetim belgesi aranır.';
  const kiymet = k.kiymet === 'CIF' ? 'birim CIF kıymeti' : 'birim gümrük kıymeti';
  return 'Beyan edilen ' + kiymet + ' ' + esikMetni(k) + ' altındaysa gözetim belgesi gerekir.';
}

/**
 * Beyan edilen birim kıymeti eşikle karşılaştırır.
 * Tebliğler "karşısında gösterilen kıymetin altında birim kıymetleri haiz olanlar" der: eşit veya üstü gözetime girmez.
 * Dönüş: 'alti' | 'ustu' | null (geçersiz giriş veya eşiksiz kural).
 */
export function esikKarsilastir(k, girilen) {
  if (k?.deger == null) return null;
  const n = kiymetOku(girilen);
  if (n === null) return null;
  return n < Number(k.deger) ? 'alti' : 'ustu';
}

// Türkçe yazım önceliklidir: "1.800" bin sekiz yüz, "2,5" iki buçuk; "2.5" gibi tek noktalı ve üç haneden kısa kesir ondalık sayılır.
export function kiymetOku(girilen) {
  const s = String(girilen ?? '').trim().replace(/\s/g, '');
  let t;
  if (/^\d{1,3}(\.\d{3})+(,\d+)?$/.test(s)) t = s.replace(/\./g, '').replace(',', '.');
  else if (/^\d+(,\d+)?$/.test(s)) t = s.replace(',', '.');
  else if (/^\d+\.\d+$/.test(s)) t = s;
  else return null;
  const n = Number(t);
  return Number.isFinite(n) ? n : null;
}

// Tarih yürürlükten önceyse uyarı
export function yururlukDurumu(k, tarih) {
  const y = k.tb?.yururluk;
  if (y && tarih && tarih < y) return 'Bu tebliğ ' + trTarih(y) + ' tarihinde yürürlüğe giriyor; seçili tarihte henüz uygulanmaz.';
  return '';
}

export const eskiMi = k => (k.tb?.rg ?? '9999') < '2015-01-01';

export function kaynakSatiri(k) {
  const t = k.tb;
  return [
    'RG ' + trTarih(t.rg) + (t.sayi ? '/' + t.sayi : ''),
    t.yururluk ? 'yürürlük ' + trTarih(t.yururluk) : null,
    t.sonDegisiklik ? 'son değişiklik ' + trTarih(t.sonDegisiklik) : null,
  ].filter(Boolean).join(' · ');
}

let yukleniyor = null;
export function gozetimYukle(url = new URL('../data/gumruk/gozetim.json', import.meta.url)) {
  return yukleniyor ??= fetch(url).then(r => { if (!r.ok) throw new Error('gozetim.json ' + r.status); return r.json(); })
    .catch(e => { yukleniyor = null; throw e; });
}
