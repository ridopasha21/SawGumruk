#!/usr/bin/env python3
"""Tarım ürünleri tarife kontenjanları → data/gumruk/kontenjan.json

Kaynak: Ticaret Bakanlığı, ticaret.gov.tr > İthalat > Askıya Alma ve Tarife Kontenjanı > Tarım Ürünlerinde Açılan
Tarife Kontenjanları. Bakanlığın yayımladığı konsolide Karar metinleri (.doc/.docx) scripts/veri/kontenjan/NN.docx
olarak durur (.doc olanlar LibreOffice ile .docx'e çevrildi, içerik değiştirilmedi); NN.txt: başlık ve adres.

Kullanım: python3 scripts/import-kontenjan.py --kontrol 2026-12-19

Kurallar:
- Satırlar Karar tablosundan aynen alınır (GTİP metni, madde ismi, miktar, dönem, ithalat vergisi).
- Miktar/dönem/vergi hücresi boşsa satır, üstteki satırın kontenjanını paylaşır (tabloda birleşik hücre); “ortak” işaretlenir.
- Dipnotlar (i, ii, …) tablonun altındaki metinden aynen alınır.
- GTİP eşleşmesi: hücredeki kodlar önek olarak; parantez içinde “hariç” geçen kodlar dışarıda.
"""
import argparse, html, json, re, zipfile
from pathlib import Path

KOK = Path(__file__).resolve().parent.parent
VERI = KOK / 'scripts' / 'veri' / 'kontenjan'
CIKTI = KOK / 'data' / 'gumruk' / 'kontenjan.json'
SAYFA = 'https://ticaret.gov.tr/ithalat/askiya-alma-ve-tarife-kontenjani/tarim-urunlerinde-acilan-tarife-kontenjanlari'
KOD = re.compile(r'\d{4}(?:\.\d{2}){0,4}|\d{2}\.\d{2}(?:\.\d{2}){0,4}')

# Dosya no → sitedeki menşe ülke adları (modules/mense.js). AB: üye ülkeler grupla eşleşir.
ULKE = {1: ['Arnavutluk'], 2: ['@AB'], 3: ['@AB'], 4: ['Azerbaycan'], 5: ['Birleşik Arap Emirlikleri'], 6: ['Venezuela'],
        7: ['Bosna-Hersek'], 8: ['Birleşik Krallık'], 9: ['Fas'], 10: ['Filistin'], 11: ['Gürcistan'], 12: ['Gürcistan'],
        13: ['İran'], 14: ['İsrail'], 15: ['İsrail'], 16: ['İsviçre', 'Lihtenştayn'], 17: ['Karadağ'], 18: ['Kuzey Makedonya'],
        19: ['Maldivler'], 20: ['Mısır'], 21: ['Moldova'], 22: ['Morityus'], 23: ['Özbekistan'], 24: ['Pakistan'],
        25: ['Sırbistan'], 26: ['Şili'], 27: ['Tunus']}


def hucre(c):
    ps = [html.unescape(''.join(re.findall(r'<w:t(?:\s[^>]*)?>(.*?)</w:t>', p, re.S))).strip() for p in re.findall(r'<w:p[ >].*?</w:p>', c, re.S)]
    return re.sub(r'\s+', ' ', ' '.join(x for x in ps if x)).strip()


def oku(yol):
    x = zipfile.ZipFile(yol).read('word/document.xml').decode('utf-8')
    tablolar = [[[hucre(c) for c in re.findall(r'<w:tc>.*?</w:tc>', r, re.S)] for r in re.findall(r'<w:tr[ >].*?</w:tr>', t, re.S)]
                for t in re.findall(r'<w:tbl>.*?</w:tbl>', x, re.S)]
    govde = re.sub(r'<w:tbl>.*?</w:tbl>', '', x, flags=re.S)
    paragraflar = [re.sub(r'\s+', ' ', html.unescape(''.join(re.findall(r'<w:t(?:\s[^>]*)?>(.*?)</w:t>', p, re.S)))).strip()
                   for p in re.findall(r'<w:p[ >].*?</w:p>', govde, re.S)]
    return tablolar, [p for p in paragraflar if p]


def onek(k):
    """Sondaki “00” hane çiftleri o tarihte bölünmemiş düzeyi gösterir (ör. 0407.00 = 04.07 pozisyonunun tamamı); 4 haneye kadar atılır."""
    d = k.replace('.', '')
    while len(d) > 4 and d.endswith('00'):
        d = d[:-2]
    return d


def kodlar(metin):
    haric = []
    for p in re.findall(r'\(([^()]*(?:\[[^\]]*\][^()]*)*)\)', metin):
        if 'hariç' in p:
            haric += [onek(k) for k in KOD.findall(re.sub(r'\[[^\]]*\]', ' ', p))]
    dis = re.sub(r'\([^()]*(?:\[[^\]]*\][^()]*)*hariç[^()]*\)', ' ', metin)
    fasil = [f'{int(m):02d}' for m in re.findall(r'Fas[ıi]l\s+(\d{1,2})\b', dis)]
    return list(dict.fromkeys(fasil + [onek(k) for k in KOD.findall(dis)])), list(dict.fromkeys(haric))


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--kontrol', required=True)
    a = ap.parse_args()
    kararlar = []
    for no, ulkeler in ULKE.items():
        ad, url = (VERI / f'{no:02d}.txt').read_text(encoding='utf-8').splitlines()[:2]
        tablolar, paragraflar = oku(VERI / f'{no:02d}.docx')
        tablo = next(t for t in tablolar if t and any(x in c for c in t[0] for x in ('G.T.İ.P', 'GTİP', 'G.T.P')))
        kucuk = lambda c: c.replace('İ', 'i').replace('I', 'ı').lower()
        ust, ilk = tablo[0], 1
        if len(tablo) > 1 and len(tablo[1]) > len(ust) and not tablo[1][0]:
            # İki satırlı başlık: “Uygulanacak” → “Gümrük Vergisi (%)” ve “Ek Mali Yükümlülük”
            ust, ilk = [tablo[1][i] or (tablo[0][i] if i < len(tablo[0]) else '') for i in range(len(tablo[1]))], 2
        bas = [kucuk(c) for c in ust]
        sutun = lambda *ad_: next((i for i, c in enumerate(bas) if any(x in c for x in ad_)), None)
        si = {'gtip': sutun('g.t.i.p', 'gtip', 'g.t.p'), 'madde': sutun('madde', 'eşya', 'ürün'), 'miktar': sutun('miktar'), 'donem': sutun('dönem'),
              'vergi': sutun('gümrük vergisi', 'ithalat vergi', 'uygulanacak', 'oran'), 'emy': sutun('ek mali')}
        satirlar, onceki = [], None
        for r in tablo[ilk:]:
            if len(r) != len(bas) or not (KOD.search(r[si['gtip']] or '') or re.search(r'Fas[ıi]l\s+\d', r[si['gtip']] or '')):
                continue
            al = lambda k: r[si[k]] if si[k] is not None and si[k] < len(r) else ''
            s = {'gtipMetni': al('gtip'), 'madde': al('madde'), 'miktar': al('miktar'), 'donem': al('donem'), 'vergi': al('vergi'), 'emy': al('emy'), 'ortak': False}
            if onceki and not s['miktar'] and si['miktar'] is not None:
                s.update(miktar=onceki['miktar'], donem=s['donem'] or onceki['donem'], vergi=s['vergi'] or onceki['vergi'], emy=s['emy'] or onceki['emy'], ortak=True)
            s['vergiBaslik'] = ust[si['vergi']] if si['vergi'] is not None else ''
            birim = re.search(r'\((ton|kg|adet)\)', bas[si['miktar']]) if si['miktar'] is not None else None
            if birim and re.fullmatch(r'[\d.,]+', s['miktar']):
                s['miktar'] += ' ' + birim[1]  # birim tablo başlığında: “Tarife Kontenjanı Miktarı (Ton)”
            s['kodlar'], s['haric'] = kodlar(s['gtipMetni'])
            if not s['kodlar']:
                raise SystemExit(f'{no}: GTİP ayıklanamadı: {s["gtipMetni"]!r}')
            satirlar.append(s)
            onceki = s
        dipnot = {}
        for p in paragraflar:
            m = re.match(r'^\(?\s*(i{1,3}|iv|v|vi{1,3}|ix|x)\s*\)?\s*:\s*(.+)$', p)
            if m:
                dipnot.setdefault(m[1], m[2])
        rg = next(([t[i + 1][0], t[i + 1][1]] for t in tablolar for i, r in enumerate(t[:-1]) if r[:2] == ['Tarihi', 'Sayısı'] and len(t[i + 1]) >= 2), None)
        kararlar.append({'no': no, 'ad': ad.strip(), 'url': url.strip(), 'ulkeler': ulkeler, 'rg': rg, 'dipnotlar': dipnot, 'satirlar': satirlar})
        print(f'{no:02d} {ad[:50]:50} {len(satirlar):3} satır, dipnot {",".join(dipnot)}')
    veri = {'meta': {'kaynak': 'Ticaret Bakanlığı · Tarım ürünlerinde açılan tarife kontenjanları', 'url': SAYFA, 'kontrol': a.kontrol}, 'kararlar': kararlar}
    CIKTI.write_text(json.dumps(veri, ensure_ascii=False, separators=(',', ':')) + '\n', encoding='utf-8')
    print(sum(len(k['satirlar']) for k in kararlar), 'satır,', CIKTI.stat().st_size // 1024, 'KB')


if __name__ == '__main__':
    main()
