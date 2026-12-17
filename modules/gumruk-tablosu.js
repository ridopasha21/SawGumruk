// 3350/3351 konsolide tablolarından üretilmiş “Diğer Ülkeler” oranları (data/gumruk-2026.js).
// Elle doğrulanmış kayıtlar (data/rates.js) her zaman önceliklidir; bu tablo yalnız onlarda olmayan GTİP'ler için kullanılır.
// Bilinmeyen oran sıfır sayılmaz: tabloda olmayan veya sayı olmayan (bileşik/maktu) GV için kayıt dönmez.
// İGV: 3351 eklerinde yer almayan eşyaya İGV uygulanmaz; bu durum ayrı bir “uygulanmaz” kaydıyla gösterilir
// (yalnız GTİP'in GV kaydı varsa, yani 2026 rejiminde geçerli bir kod olduğu bilindiğinde).
import { META, GV, IGV } from '../data/gumruk-2026.js';

export const DIGER_ULKELER = 'Diğer Ülkeler';
let parsed = null;
function parse(packed) {
  const map = new Map();
  for (const line of packed.split(';')) {
    if (!line) continue;
    const [gtip, oran, kaynak, satir, dipnot, emy] = line.split('|');
    map.set(gtip, { oran, kaynak: +kaynak, satir: +satir, dipnot: dipnot ? dipnot.split('.') : [], emy: emy || null });
  }
  return map;
}
function tables() { return parsed ??= { GV: parse(GV), 'İGV': parse(IGV) }; }

const digits = gtip => String(gtip ?? '').replace(/\D/g, '');
const dotted = d => d.slice(0, 4) + '.' + d.slice(4).match(/../g).join('.');
const inWindow = (m, date) => date >= m.baslangic && date <= m.bitis;

function record(kind, d, row) {
  const m = kind === 'GV' ? META.gv : META.igv;
  const src = m.kaynaklar[row.kaynak];
  const notes = row.dipnot.map(n => ({ no: n, metin: m.dipnotlar[row.kaynak]?.[n] ?? '' }));
  return Object.freeze({
    kind, gtip: dotted(d), percent: row.oran, source: m.url, column: DIGER_ULKELER,
    authority: m.karar + ', ' + src.liste + ' · ' + src.sayfa + ' · satır ' + row.satir + (notes.length ? ' · dipnot ' + row.dipnot.join(', ') : '') +
      (row.emy ? ' · ayrıca Ek Mali Yükümlülük %' + row.emy.replace('.', ',') + ' (Diğer Ülkeler)' : ''),
    ...(row.emy ? { emy: row.emy } : {}),
    start: m.baslangic, checkedThrough: m.bitis, verifiedOn: m.kontrol, verificationOnly: true,
    table: true, sha256: m.sha256, footnotes: Object.freeze(notes),
  });
}

// Tablodan oran. Dönüş: kayıt, ya da null (kayıt yok / pencere dışı / 12 hane değil).
export function tabloOrani(kind, gtip, date) {
  const d = digits(gtip);
  if (d.length !== 12 || !['GV', 'İGV'].includes(kind)) return null;
  const meta = kind === 'GV' ? META.gv : META.igv;
  if (!inWindow(meta, date)) return null;
  const row = tables()[kind].get(d);
  if (row) return record(kind, d, row);
  if (kind === 'İGV' && tables().GV.has(d) && inWindow(META.gv, date)) {
    return Object.freeze({
      kind, gtip: dotted(d), percent: '0', source: meta.url, column: DIGER_ULKELER, notApplicable: true,
      authority: '3351 sayılı Karar eklerinde (Ek-1, Ek-2, Ek-3) yer almıyor; İGV uygulanmaz',
      start: meta.baslangic, checkedThrough: meta.bitis, verifiedOn: meta.kontrol, verificationOnly: true,
      table: true, sha256: meta.sha256, footnotes: Object.freeze([]),
    });
  }
  return null;
}

export const tabloKapsami = () => ({ GV: tables().GV.size, 'İGV': tables()['İGV'].size, meta: META });
