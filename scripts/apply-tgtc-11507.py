#!/usr/bin/env python3
"""11507 sayılı Cumhurbaşkanı Kararı (RG 11.07.2026, 33307) TGTC değişikliğini site verisine işler.

Kaynaklar:
- Giren kodlar: scripts/veri/tgtc-11507/yeni-kodlar.tsv (kod kümesi 3350 sayılı Kararın 27.08.2026 konsolide listeleriyle
  birebir; tire ve tanım Karar görüntüsünden). 846229000000, 2026 TGTC paketinin içeri alınmasında düşmüş satırdır.
- Çıkan kodlar: cetvelde olup 3350 konsolide listesinde olmayan ve yeni kodlarla aynı 8 haneli alt pozisyonda kalan kodlar.

İşlenenler: data/tgtc/N.json, data/tarife/agac/NN.json, data/tarife/fasil/NN.json (birimler), data/tgtc-degisiklik.js.
Ardından: node scripts/export-tgtc-kodlari.mjs
Ağaçta bölünen kodun eski satırı kodsuz ara başlık olur (aynı metin ve tire), yeni kodlar altına girer.
"""
import json, re
from pathlib import Path
KOK = Path(__file__).resolve().parent.parent
TSV = KOK / 'scripts/veri/tgtc-11507/yeni-kodlar.tsv'

yeni = {}
for l in TSV.read_text(encoding='utf-8').splitlines():
    if l and l[0].isdigit():
        k, t, m = l.split('\t'); yeni[k] = (int(t), m)
gv = (KOK / 'data/gumruk-2026.js').read_text(encoding='utf-8')
gvk = set(re.findall(r'(\d{12})\|', re.search(r'export const GV = "(.*?)";', gv).group(1)))
assert set(yeni) <= gvk, 'yeni kodlar 3350 listesinde olmalı'
eski = set()
for i in range(10):
    eski |= {r[0] for r in json.loads((KOK / f'data/tgtc/{i}.json').read_text(encoding='utf-8'))}
if set(yeni) & eski: raise SystemExit('Zaten işlenmiş görünüyor.')
p8 = {k[:8] for k in yeni}
cikan = sorted(k for k in eski if re.fullmatch(r'\d{12}', k) and k[:8] in p8 and k not in gvk)
bolunen = {k for k in cikan if any(n[:10] == k[:10] for n in yeni)}
print(len(yeni), 'giren,', len(cikan), 'çıkan,', len(bolunen), 'bölünen')

# data/tgtc: [kod, kısa, bağlam]
for i in range(10):
    p = KOK / f'data/tgtc/{i}.json'; rows = json.loads(p.read_text(encoding='utf-8'))
    byk = {r[0]: r for r in rows}
    out = [r for r in rows if r[0] not in cikan]
    for k, (t, m) in yeni.items():
        if k[0] != str(i): continue
        if k[:10] + '00' in byk and k[:10] + '00' in bolunen:
            o = byk[k[:10] + '00']; ctx = (o[2] + ' › ' if o[2] else '') + o[1]
        else:
            sib = next((byk[c] for c in cikan if c[:8] == k[:8] and c in byk), None) or next((r for r in rows if r[0][:8] == k[:8]), None) \
                or next((r for r in rows if r[0][:6] == k[:6]), None)
            ctx = sib[2] if sib else ''
        out.append([k, m, ctx])
    out.sort(key=lambda r: r[0])
    p.write_text(json.dumps(out, ensure_ascii=False, separators=(',', ':')), encoding='utf-8')

# ağaç ve birimler
for fas in sorted({k[:2] for k in yeni}):
    p = KOK / f'data/tarife/agac/{fas}.json'; a = json.loads(p.read_text(encoding='utf-8')); s = a['satirlar']
    f = KOK / f'data/tarife/fasil/{fas}.json'; fd = json.loads(f.read_text(encoding='utf-8')) if f.exists() else None
    out = []
    eklenecek = sorted(k for k in yeni if k[:2] == fas)
    for kod, tire, metin in s:
        if kod in cikan:
            if kod in bolunen:
                out.append([kod[:10], tire, metin])    # ara başlık
                for k in [k for k in eklenecek if k[:10] == kod[:10]]:
                    out.append([k, yeni[k][0], yeni[k][1]]); eklenecek.remove(k)
            else:
                for k in [k for k in eklenecek if k[:8] == kod[:8] and k <= kod or (k[:8] == kod[:8] and not any(c[:8] == k[:8] and c > kod and c not in bolunen for c in cikan))]:
                    if k in eklenecek: out.append([k, yeni[k][0], yeni[k][1]]); eklenecek.remove(k)
            continue
        out.append([kod, tire, metin])
    # kalanlar: sıraya göre en yakın kodlu satırdan sonra
    for k in eklenecek:
        j = max((i for i, r in enumerate(out) if r[0] and len(r[0]) == 12 and r[0] < k), default=len(out) - 1)
        out.insert(j + 1, [k, yeni[k][0], yeni[k][1]])
    # çocuğu kalmayan ara başlıklar (eski alt grubun başlığı) düşer
    out = [r for i, r in enumerate(out) if len(r[0]) == 12 or i + 1 >= len(out) or out[i + 1][1] > r[1] or r[1] == 0]
    a['satirlar'] = out
    p.write_text(json.dumps(a, ensure_ascii=False, separators=(',', ':')), encoding='utf-8')
    if fd:
        for k in cikan:
            if k[:2] == fas: fd['birimler'].pop(k, None)
        for k in yeni:
            if k[:2] == fas: fd['birimler'][k] = '-'
        f.write_text(json.dumps(fd, ensure_ascii=False, separators=(',', ':')), encoding='utf-8')

harita = {c: sorted(k for k in yeni if k[:8] == c[:8]) for c in cikan}
(KOK / 'data/tgtc-degisiklik.js').write_text(
    '// scripts/apply-tgtc-11507.py ile üretilir. 2026 TGTC yıl içi değişikliği.\n'
    'export const TGTC_DEGISIKLIK = ' + json.dumps({
        'karar': '11507 sayılı Cumhurbaşkanı Kararı', 'rg': '11.07.2026/33307', 'yururluk': '2026-07-11',
        'url': 'https://www.resmigazete.gov.tr/eskiler/2026/07/20260711-8.pdf',
        'kaldirilan': harita, 'eklenen': sorted(yeni)}, ensure_ascii=False) + ';\n', encoding='utf-8')
