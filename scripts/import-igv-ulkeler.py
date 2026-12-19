#!/usr/bin/env python3
"""3351 sayılı Karar (İthalatta İlave Gümrük Vergisi) Ek-1, Ek-2 ve Ek-3 tablolarının BÜTÜN ülke sütunlarını içeri alır.

Kaynak: Ticaret Bakanlığı İGV.zip (https://ticaret.gov.tr/data/63bd486013b8763b44f9da6c/%C4%B0GV.zip), kopyası scripts/veri/igv/.
Sütun başlıkları 3351 m.2/6 gereği İthalat Rejimi Kararındaki ülke gruplarıdır: Ek-1 numaralı sanayi sütunları (1 AB/EFTA/STA,
2 Katar, 3 BAE, 4–6 GTS, 7 Diğer Ülkeler); Ek-2 ve Ek-3 ad başlıklı. “Çalışma” sayfaları alınmaz. Dipnot numaraları satırda
saklanır, dipnot metinleri aynen (Pakistan, Azerbaycan, DTÖ üyesi olmayan ülkeler gibi ülkeye özgü oranlar dipnottadır;
otomatik uygulanmaz, gösterilir).

Kullanım: python3 scripts/import-igv-ulkeler.py scripts/veri/igv/3351-IGV.zip --baslangic 2026-07-11 --bitis 2026-12-31 --kontrol 2026-12-19
Çıktı: data/gumruk/igv-ulkeler.json (ulkeler.json ile aynı şema; tur = 'İGV'; satır: “sayfa|satır|değerler|dipnot”).
"""
import argparse, hashlib, importlib.util, io, json, re, zipfile
from pathlib import Path
import openpyxl

KOK = Path(__file__).resolve().parents[1]
spec = importlib.util.spec_from_file_location('gvu', KOK / 'scripts' / 'import-gv-ulkeler.py')
gvu = importlib.util.module_from_spec(spec); spec.loader.exec_module(gvu)
# Ek-2/Ek-3 başlıklarındaki kısaltmalar
gvu.ADLAR.update({'MLZY': 'MLZ', 'SİNG': 'SNG', 'İRAN': 'İRAN', 'E.A.G.Ü': 'EAGÜ', 'Ö.T.D.Ü': 'ÖTDÜ', 'G.Y.Ü': 'GYÜ', 'D.Ü': 'DÜ',
                  'F.ADA': 'F.ADA', 'B-HER': 'B-HER', 'KOS': 'KOS', 'SNG': 'SNG', 'G.KORE': 'G.KORE'})
_eski = gvu.gruplar
def gruplar(label, sanayi):
    label = gvu.cell(label)
    if not label: return None
    if sanayi: return _eski(label, sanayi)
    out = []
    for parca in re.split(r'[,\n]', label):
        k = parca.replace(' ', '').upper().rstrip('.')
        k = {'F.ADA': 'F.ADA', 'B-HER': 'B-HER', 'MLZY': 'MLZ', 'MLZ': 'MLZ'}.get(k, k)
        if not k: continue
        if k not in gvu.ADLAR: return None
        out.append(gvu.ADLAR[k])
    return out or None
gvu.gruplar = gruplar


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('zip3351')
    ap.add_argument('--baslangic', required=True); ap.add_argument('--bitis', required=True); ap.add_argument('--kontrol', required=True)
    a = ap.parse_args()
    z = zipfile.ZipFile(a.zip3351)
    sayfalar, satirlar, dipnotlar, log = [], {}, {}, []
    for name in sorted(z.namelist()):
        if not name.lower().endswith('.xlsx'): continue
        wb = openpyxl.load_workbook(io.BytesIO(z.read(name)), read_only=True, data_only=True)
        for ws in wb.worksheets:
            t = ws.title.strip()
            if t.lower().startswith('çalışma'): continue
            rows = [tuple(r) for r in ws.iter_rows(values_only=True)]
            ek = 'Ek-1' if 'EK-1' in name.upper() else ('Ek-2' if 'Ek 2' in t else 'Ek-3' if 'Ek 3' in t else t)
            cols, veri = gvu.sema(rows)
            cols = [(j, g, 'İGV') for j, g, _ in (cols or [])]
            if not cols or not any(g == ['DÜ'] for _, g, _ in cols):
                raise SystemExit(f'{name}/{t}: sütun başlıkları okunamadı: {cols}')
            idx = len(sayfalar)
            sayfalar.append({'liste': '3351 sayılı Karar ' + ek, 'dosya': name, 'sayfa': t,
                             'sutunlar': [{'sutun': j + 1, 'gruplar': g, 'tur': tur} for j, g, tur in cols]})
            dip = {}
            for r in rows:
                s = gvu.cell(r[0] if r else None)
                m = re.match(r'^\((\w{1,3})\)\s*(.+)$', s)
                if m and not gvu.code12(s): dip[m.group(1)] = m.group(2).strip()
            dipnotlar[idx] = dip
            for i, r in enumerate(rows[veri:], veri + 1):
                g = gvu.code12(r[0] if r else None)
                if not g: continue
                vals = [gvu.rate(r[j]) if j < len(r) else None for j, _, _ in cols]
                dn = gvu.cell(r[1] if len(r) > 1 else None).replace(' ', '')
                if g in satirlar:
                    log.append(f'{g}: {ek} içinde ikinci kez; ilk kayıt korunur'); continue
                satirlar[g] = (idx, i, vals, dn)
    paket = {g: f'{s}|{i}|' + ','.join('' if v is None else v for v in vals) + '|' + dn for g, (s, i, vals, dn) in sorted(satirlar.items())}
    meta = {'karar': '3351 sayılı Karar', 'dosya': Path(a.zip3351).name, 'sha256': hashlib.sha256(Path(a.zip3351).read_bytes()).hexdigest(),
            'url': 'https://ticaret.gov.tr/data/63bd486013b8763b44f9da6c/%C4%B0GV.zip', 'baslangic': a.baslangic, 'bitis': a.bitis, 'kontrol': a.kontrol}
    out = KOK / 'data' / 'gumruk' / 'igv-ulkeler.json'
    out.write_text(json.dumps({'meta': meta, 'sayfalar': sayfalar, 'satirlar': paket, 'dipnotlar': dipnotlar}, ensure_ascii=False, separators=(',', ':')), encoding='utf-8')
    print(len(paket), 'GTİP,', len(sayfalar), 'sayfa →', out.relative_to(KOK), out.stat().st_size // 1024, 'KB')
    for s in sayfalar: print('  ', s['liste'], [('+'.join(c['gruplar'])) for c in s['sutunlar']])
    for l in log[:10]: print('  ', l)


if __name__ == '__main__':
    main()
