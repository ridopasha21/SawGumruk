// Mevzuat, madde metni ve rehber araması. Tarayıcıdan bağımsızdır; testlenebilir.
export const fold = v => String(v ?? '').normalize('NFC').toLocaleLowerCase('tr-TR')
  .replaceAll('ı', 'i').replace(/[’'`]/g, '').replace(/\s+/g, ' ').trim();

export const ESKIME_GUN = 30;
export function gunFarki(tarih, bugun) {
  const a = Date.parse(tarih + 'T00:00:00Z'), b = Date.parse(bugun + 'T00:00:00Z');
  return Number.isFinite(a) && Number.isFinite(b) ? Math.round((b - a) / 86_400_000) : null;
}
export const eskimis = (tarih, bugun, gun = ESKIME_GUN) => { const f = gunFarki(tarih, bugun); return f === null || f > gun; };

const words = q => fold(q).split(' ').filter(w => w.length > 1 || /\d/.test(w));
function score(haystack, terms) {
  const h = fold(haystack);
  let s = 0;
  for (const t of terms) { if (!h.includes(t)) return 0; s += h.startsWith(t) ? 3 : 1; }
  return s;
}
// metinler: { [belgeId]: { maddeler: [{no, baslik, metin}] } } — içe aktarılmış resmî metinler (isteğe bağlı).
export function ara(q, { belgeler = [], rehberler = [], metinler = {} } = {}, limit = 40) {
  const terms = words(q);
  if (!terms.length) return [];
  const out = [];
  for (const b of belgeler) {
    const s = score([b.ad, b.no, b.tur, ...(b.konu ?? [])].join(' '), terms);
    if (s) out.push({ tur: 'belge', puan: s + 5, belge: b });
    for (const m of b.maddeler ?? []) {
      const ms = score([b.ad, b.no, 'madde ' + m.no, 'm.' + m.no, m.konu].join(' '), terms);
      if (ms) out.push({ tur: 'madde', puan: ms + 4, belge: b, madde: m });
    }
    for (const m of metinler[b.id]?.maddeler ?? []) {
      const ms = score([b.no, 'madde ' + m.no, m.baslik, m.metin].join(' '), terms);
      if (ms) out.push({ tur: 'metin', puan: ms, belge: b, madde: m });
    }
  }
  for (const r of rehberler) {
    const s = score([r.baslik, r.ozet].join(' '), terms);
    if (s) out.push({ tur: 'rehber', puan: s + 4, rehber: r });
    r.adimlar.forEach((a, i) => { const as = score(a.metin, terms); if (as) out.push({ tur: 'adim', puan: as + 2, rehber: r, adim: a, sira: i + 1 }); });
  }
  return out.sort((a, b) => b.puan - a.puan).slice(0, limit);
}
// Metin önizlemesi: ilk eşleşen terimin çevresinden kısa parça.
export function parca(metin, q, uzunluk = 220) {
  const t = String(metin ?? ''), f = fold(t), term = words(q)[0] ?? '';
  const at = Math.max(0, (term ? f.indexOf(term) : 0) - 60);
  return (at ? '…' : '') + t.slice(at, at + uzunluk).trim() + (at + uzunluk < t.length ? '…' : '');
}
