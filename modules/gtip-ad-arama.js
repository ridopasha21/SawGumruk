// Eşya adından GTİP önerisi: resmî 2026 TGTC tanımları (data/tgtc) üzerinde metin araması.
// Sonuç bir ÖNERİDİR, sınıflandırma kararı değildir; kullanıcı seçer. Ticari program verisi kullanılmaz.

export const fold = s => String(s ?? '').normalize('NFC').toLocaleLowerCase('tr-TR').replaceAll('ı', 'i')
  .replace(/[^\p{L}\p{N}\s]/gu, ' ').replace(/\s+/g, ' ').trim()
  // Cetveldeki yazım farkları: makine/makina, tıraş/traş.
  .replace(/makine/g, 'makina').replace(/tiraş/g, 'traş');

// Günlük dil → cetvel ifadesi. SAW/sawmua'nın kendi kısa sözlüğüdür; yalnız aramaya yön verir, sınıflandırma kararı değildir.
export const ESANLAM = Object.freeze([
  { anahtar: ['cep telefonu', 'akıllı telefon', 'mobil telefon', 'iphone'], terim: 'telefon cihazları hücresel ağlar' },
  { anahtar: ['laptop', 'dizüstü', 'notebook', 'tablet'], terim: 'portatif otomatik bilgi işlem' },
  { anahtar: ['bilgisayar'], terim: 'otomatik bilgi işlem makinaları' },
  { anahtar: ['bira'], terim: 'malttan üretilen biralar' },
  { anahtar: ['kahve makina', 'çay makina'], terim: 'kahve veya çay yapmaya mahsus' },
  { anahtar: ['saç şekillendir', 'saç düzleştir', 'saç maşası', 'airwrap'], terim: 'saç kıvırma' },
  { anahtar: ['akıllı saat'], terim: 'akıllı saatler' },
  { anahtar: ['kol saati'], terim: 'kol saatleri' },
  { anahtar: ['çanta'], terim: 'el çantaları' },
  { anahtar: ['kot pantolon'], terim: 'denimden' },
  { anahtar: ['makyaj', 'kozmetik'], terim: 'makyaj müstahzarları' },
  { anahtar: ['traş makina'], terim: 'traş makinaları' },
].map(e => Object.freeze({ anahtar: e.anahtar.map(a => fold(a)), terim: e.terim })));

const SUFFIXES = ['lari', 'leri', 'lar', 'ler', 'si', 'su', 'sü', 'i', 'u', 'ü', 'a', 'e'];
// Türkçe ekleri kırparak kök: “ayakkabılar” → “ayakkabi”, “saati” → “saat”. En az 3 harf kalır.
export function kok(w) {
  for (const s of SUFFIXES) if (w.length - s.length >= 3 && w.endsWith(s)) return w.slice(0, -s.length);
  return w;
}
const words = q => fold(q).split(' ').filter(w => w.length > 1 || /\d/.test(w));

export function indeks(rows) {
  return rows.map(r => {
    const own = fold(r[1]), ctx = fold(r[2] ?? '');
    return { r, own, ctx, ownW: own.split(' '), ctxW: ctx.split(' ') };
  });
}
function tokenScore(x, t) {
  const k = kok(t);
  if (x.ownW.some(w => w.startsWith(k))) return 4;
  if (x.own.includes(k)) return 3;
  if (x.ctxW.some(w => w.startsWith(k))) return 2;
  if (x.ctx.includes(k)) return 1.5;
  return 0;
}
// Bütün kelimeler bulunan satırlar önce; hiç yoksa en çok kelimesi eşleşenler. Eşitlikte kısa ve özgül tanım önce.
function ara(idx, q, limit) {
  const terms = words(q), phrase = fold(q);
  const scored = [];
  for (const x of idx) {
    let s = 0, hit = 0;
    for (const t of terms) { const v = tokenScore(x, t); if (v) { s += v; hit++; } }
    if (hit && (x.own + ' ' + x.ctx).includes(phrase)) s += 4; // tam ifade
    if (hit) scored.push({ x, s, hit });
  }
  const full = scored.filter(e => e.hit === terms.length);
  const pool = full.length ? full : scored.filter(e => e.hit === Math.max(0, ...scored.map(e => e.hit)));
  return pool.sort((a, b) => b.s - a.s || a.x.own.length - b.x.own.length || a.x.r[0].localeCompare(b.x.r[0]))
    .slice(0, limit).map(e => ({ gtip: e.x.r[0], tanim: e.x.r[1], ust: e.x.r[2] ?? '', tam: full.length > 0 }));
}
// Önce sözlükteki cetvel ifadesiyle, sonra yazılan kelimelerle arar; tekrar eden GTİP bir kez gösterilir.
export function adaGoreAra(idx, q, limit = 6) {
  const f = fold(q);
  if (f.length < 3 || !words(q).length) return [];
  const es = ESANLAM.find(e => e.anahtar.some(a => (' ' + f).includes(' ' + a)));
  const seen = new Set(), out = [];
  for (const [list, via] of [[es ? ara(idx, es.terim, limit) : [], es?.terim], [ara(idx, q, limit), null]])
    for (const r of list) if (!seen.has(r.gtip) && out.length < limit) { seen.add(r.gtip); out.push({ ...r, esanlam: via ?? null }); }
  return out;
}

let loading = null;
// Tarayıcıda 10 cetvel dosyasını bir kez yükler (önbelleğe alınır).
export function cetvelIndeksi(base = new URL('../data/tgtc/', import.meta.url)) {
  return loading ??= Promise.all('0123456789'.split('').map(d => fetch(new URL(d + '.json', base)).then(r => {
    if (!r.ok) throw new Error('Tarife cetveli yüklenemedi');
    return r.json();
  }))).then(parts => indeks(parts.flat())).catch(e => { loading = null; throw e; });
}
