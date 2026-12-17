"""3350 (İthalat Rejimi) ve 3351 (İGV) konsolide tablolarından “Diğer Ülkeler” oranlarını içeri alır.

Kullanım:
  python3 scripts/import-gv-igv.py kaynak/2026/3350-konsolide.zip kaynak/2026/3351-konsolide.zip \
      --baslangic-gv 2026-08-27 --baslangic-igv 2026-07-11 --bitis 2026-12-31 --kontrol 2026-12-17

Çıktı: data/gumruk-2026.js (üretilmiş dosya; elle düzenlenmez).

Kurallar (proje sahibinin ve ortak notun kuralları):
- Yalnız resmî konsolide tablolar; ticari program veya üçüncü taraf kopyası kullanılmaz.
- GV: I, II ve IV sayılı listeler. IV sayılı listede (balıkçılık) Diğer Ülkeler EMY oranı ayrıca saklanır ve GV
  kaydının dayanağında gösterilir. III sayılı liste (tarım payı içeren bileşik yapı) otomatik alınmaz.
- Hücre sayı değilse (ör. özgül vergi) satır otomatik alınmaz. Aynı GTİP iki listede farklı oranla geçerse
  otomatik alınmaz. Bilinmeyen oran sıfır yazılmaz.
- Dipnot numaraları ve dipnot metinleri saklanır; arayüz oranla birlikte gösterir.
- İGV: Ek-1, Ek-2, Ek-3 (“Çalışma” sayfası hariç). Eklerde yer almayan eşya için İGV kaydı üretilmez;
  motor bunu “3351 eklerinde yok → uygulanmaz” olarak ayrıca ele alır.
Gerekli paket: openpyxl (xlsx okumak için).
"""
import argparse, hashlib, io, json, re, sys, zipfile
from pathlib import Path
import openpyxl

OUT = Path(__file__).resolve().parents[1] / 'data' / 'gumruk-2026.js'
NOTE = re.compile(r'^\s*\((\d+)\)\s*(.+)$', re.S)
NUM = re.compile(r'^\s*(\d+(?:[.,]\d+)?)\s*(?:\((\d+)\))?\s*$')


def sha256(path):
    return hashlib.sha256(Path(path).read_bytes()).hexdigest()


def code12(value):
    digits = re.sub(r'[\s.]', '', str(value or ''))
    return digits.zfill(12) if re.fullmatch(r'\d{11,12}', digits) else None


def rate(value):
    if value is None:
        return None, None
    if isinstance(value, (int, float)):
        text = repr(float(value))
    else:
        text = str(value).strip()
    m = NUM.match(text)
    if not m:
        return None, None
    num = float(m.group(1).replace(',', '.'))
    out = ('%.4f' % num).rstrip('0').rstrip('.')
    return out, m.group(2)


def sheets(zip_path, wanted):
    with zipfile.ZipFile(zip_path) as z:
        for name in z.namelist():
            if not name.lower().endswith('.xlsx'):
                continue
            label = wanted(name)
            if not label:
                continue
            wb = openpyxl.load_workbook(io.BytesIO(z.read(name)), read_only=True, data_only=True)
            for ws in wb.worksheets:
                yield label, name, ws


def find_du(rows):
    """İlk 7 satırda “Diğer Ülkeler” sütununu bulur: “DÜ”/“D.Ü.” başlığı ya da 1..7 numaralı sütunlardan 7."""
    for r in rows[:7]:
        cells = ['' if c is None else str(c).strip() for c in r]
        for i, c in enumerate(cells):
            if c.replace(' ', '') in ('DÜ', 'D.Ü.', 'D.Ü'):
                return i
        if '7' in cells and '1' in cells and '2' in cells:
            return cells.index('7')
    return None


def find_emy_du(rows):
    """IV sayılı listede “EK MALİ YÜKÜMLÜLÜK” bölümündeki ikinci “DÜ” sütunu."""
    for r in rows[:7]:
        cells = ['' if c is None else str(c).strip() for c in r]
        idx = [i for i, c in enumerate(cells) if c.replace(' ', '') in ('DÜ', 'D.Ü.', 'D.Ü')]
        if len(idx) >= 2:
            return idx[1]
    return None


def collect(zip_path, wanted, kind, log):
    out, notes, sources = {}, {}, []
    for label, fname, ws in sheets(zip_path, wanted):
        if ws.title.strip().lower().startswith('çalışma') or ws.title.strip().lower() == 'module1':
            continue
        rows = list(ws.iter_rows(values_only=True))
        du = find_du(rows)
        if du is None:
            log.append(f'{kind} {label}/{ws.title}: Diğer Ülkeler sütunu bulunamadı, sayfa atlandı')
            continue
        emy_du = find_emy_du(rows) if label == 'IV sayılı Liste' else None
        src = len(sources)
        sources.append({'liste': label, 'dosya': fname, 'sayfa': ws.title.strip(), 'sutun': du + 1})
        sheet_notes = {}
        for i, r in enumerate(rows, 1):
            cells = list(r) + [None] * 20
            first = '' if cells[0] is None else str(cells[0]).strip()
            if re.fullmatch(r'\(\d+\)', first):  # numara ve metin ayrı hücrelerde
                first = first + ' ' + ' '.join(str(c).strip() for c in cells[1:] if c is not None and str(c).strip())
            m = NOTE.match(first)
            if m and not code12(first):
                sheet_notes[m.group(1)] = ' '.join(m.group(2).split())
                continue
            gtip = code12(first)
            if not gtip:
                continue
            value, cell_note = rate(cells[du])
            foot = re.findall(r'\d+', str(cells[1] or ''))
            if cell_note:
                foot.append(cell_note)
            if value is None:
                log.append(f'{kind} {gtip}: “{cells[du]}” sayı değil ({label}/{ws.title} satır {i}), otomatik alınmadı')
                out.setdefault(gtip, []).append(None)
                continue
            emy = rate(cells[emy_du])[0] if emy_du is not None else None
            out.setdefault(gtip, []).append((value, src, i, sorted(set(foot), key=int), emy if emy not in (None, '0') else ''))
        notes[src] = sheet_notes
    final = {}
    for gtip, entries in out.items():
        good = [e for e in entries if e is not None]
        if None in entries or len({e[0] for e in good}) != 1:
            if len(entries) > 1 or None not in entries:
                log.append(f'{kind} {gtip}: tutarsız veya eksik kayıt {entries}, otomatik alınmadı')
            continue
        final[gtip] = good[0]
    return final, notes, sources


def pack(rows):
    return ';'.join(f'{g}|{v}|{s}|{i}|{".".join(f)}' + (f'|{e}' if e else '') for g, (v, s, i, f, *rest) in sorted(rows.items()) for e in [rest[0] if rest else ''])


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('zip3350'); ap.add_argument('zip3351')
    ap.add_argument('--baslangic-gv', required=True); ap.add_argument('--baslangic-igv', required=True)
    ap.add_argument('--bitis', required=True); ap.add_argument('--kontrol', required=True)
    a = ap.parse_args()
    log = []
    gv_lists = lambda n: 'I sayılı Liste' if re.search(r'(^|/)I say', n) else 'IV sayılı Liste' if re.search(r'(^|/)IV say', n) else (
        'II sayılı Liste' if re.search(r'II Say|II say', n) and not re.search(r'III|VII', n) else None)
    igv_lists = lambda n: '3351 Ekleri' if re.search(r'EK', n, re.I) else None
    gv, gv_notes, gv_src = collect(a.zip3350, gv_lists, 'GV', log)
    igv, igv_notes, igv_src = collect(a.zip3351, igv_lists, 'İGV', log)
    meta = {
        'uretildi': a.kontrol, 'kontrol': a.kontrol,
        'gv': {'karar': '3350 sayılı Karar', 'dosya': Path(a.zip3350).name, 'sha256': sha256(a.zip3350),
               'url': 'https://ticaret.gov.tr/data/68d2951f13b876c2509a480b/rejim%202026%20%2827-08-2026%29.zip',
               'baslangic': a.baslangic_gv, 'bitis': a.bitis, 'kaynaklar': gv_src, 'dipnotlar': gv_notes},
        'igv': {'karar': '3351 sayılı Karar', 'dosya': Path(a.zip3351).name, 'sha256': sha256(a.zip3351),
                'url': 'https://ticaret.gov.tr/data/63bd486013b8763b44f9da6c/%C4%B0GV.zip',
                'baslangic': a.baslangic_igv, 'bitis': a.bitis, 'kaynaklar': igv_src, 'dipnotlar': igv_notes},
    }
    body = ('// ÜRETİLMİŞ DOSYA — elle düzenlemeyin. Kaynak: scripts/import-gv-igv.py\n'
            '// Resmî 3350/3351 konsolide tabloları, “Diğer Ülkeler” sütunu. Otomatik kullanım penceresi hukuki tarih değildir.\n'
            f'export const META = Object.freeze({json.dumps(meta, ensure_ascii=False)});\n'
            f'export const GV = {json.dumps(pack(gv))};\n'
            f'export const IGV = {json.dumps(pack(igv))};\n')
    OUT.write_text(body, encoding='utf-8')
    print(f'GV {len(gv)} GTİP · İGV {len(igv)} GTİP → {OUT.name} ({OUT.stat().st_size // 1024} KB)')
    print(f'Otomatik alınmayan / uyarı: {len(log)}')
    for line in log:
        print('  ', ' '.join(line.split()))


if __name__ == '__main__':
    main()
