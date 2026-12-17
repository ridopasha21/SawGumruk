"""Resmî mevzuat metnini madde madde JSON'a çevirir (yalnız Python standart kütüphanesi).

Kullanım:
  python3 scripts/import-mevzuat.py 4458 GUMRUK-KANUNU.pdf https://www.mevzuat.gov.tr/mevzuatmetin/1.5.4458.pdf

Girdi: mevzuat.gov.tr veya Resmî Gazete'den indirilen .pdf (pdftotext gerekir), .docx ya da sayfadan
kaydedilmiş .txt. Çıktı: data/mevzuat/<kimlik>.json. Ardından data/mevzuat.js içindeki belgeye
metin: 'data/mevzuat/<kimlik>.json' eklenir.

Telif: 5846 sayılı FSEK m.31 uyarınca resmen yayımlanan mevzuat serbestçe çoğaltılabilir. Bu betiği
YALNIZ resmî kaynaktan alınmış dosyalarla kullanın. Ticari mevzuat programlarının (külliyat yazılımları,
yayınevi derlemeleri) dışa aktarımları, açıklamaları veya düzenlenmiş metinleri girdi olarak kullanılmaz;
kaynak adresi resmî alan adlarından biri değilse betik durur.
"""
import json
import re
import subprocess
import sys
import unicodedata
import zipfile
from datetime import date
from pathlib import Path
from urllib.parse import urlparse
from xml.etree import ElementTree

OUT = Path(__file__).resolve().parents[1] / 'data' / 'mevzuat'
RESMI = {'mevzuat.gov.tr', 'www.mevzuat.gov.tr', 'resmigazete.gov.tr', 'www.resmigazete.gov.tr',
         'ticaret.gov.tr', 'www.ticaret.gov.tr', 'gib.gov.tr', 'www.gib.gov.tr', 'cdn.gib.gov.tr',
         'mevzuat.adalet.gov.tr'}
# "MADDE 1 –", "Madde 12-", "EK MADDE 3 –", "GEÇİCİ MADDE 2 –", "MADDE 4/A –"
HEAD = re.compile(r'^\s*((?:EK|Ek|GEÇİCİ|Geçici)\s+)?(?:MADDE|Madde)\s+(\d+(?:/[A-ZÇĞİÖŞÜa-zçğıöşü])?)\s*[-–—]\s*(.*)$')
NOISE = re.compile(r'^\s*(?:\d+\s*)?$')  # yalnız sayfa numarası satırları


def read_text(path: Path) -> str:
    suffix = path.suffix.lower()
    if suffix == '.txt':
        return path.read_text(encoding='utf-8-sig')
    if suffix == '.pdf':
        try:
            return subprocess.run(['pdftotext', '-layout', '-enc', 'UTF-8', str(path), '-'],
                                  check=True, capture_output=True, text=True).stdout
        except FileNotFoundError:
            sys.exit('pdftotext bulunamadı. PDF yerine .docx veya .txt kullanın.')
    if suffix == '.docx':
        ns = {'w': 'http://schemas.openxmlformats.org/wordprocessingml/2006/main'}
        with zipfile.ZipFile(path) as z:
            root = ElementTree.fromstring(z.read('word/document.xml'))
        return '\n'.join(''.join(t.text or '' for t in p.iter('{%s}t' % ns['w'])) for p in root.iter('{%s}p' % ns['w']))
    sys.exit('Desteklenen biçimler: .pdf, .docx, .txt (eski .doc dosyasını .docx olarak kaydedin).')


def articles(text: str):
    text = unicodedata.normalize('NFC', text).replace('\r\n', '\n').replace('\f', '\n')
    lines = [ln.rstrip() for ln in text.split('\n')]
    out, current, prev = [], None, ''
    for ln in lines:
        m = HEAD.match(ln)
        if m:
            if current:
                out.append(current)
            prefix = (m.group(1) or '').strip()
            # Türkçe büyük harf: capitalize() 'GEÇİCİ'yi bozar, bu yüzden sabit adlar kullanılır.
            no = (('Ek ' if prefix[0] in 'Ee' else 'Geçici ') if prefix else '') + m.group(2)  # HEAD yalnız EK/GEÇİCİ önekini kabul eder
            # Başlık genellikle maddeden önceki kısa satırdır (ör. "Amaç ve kapsam").
            title = prev if prev and len(prev) <= 120 and not prev.endswith(('.', ':', ';', ',')) else ''
            if current and title and current['metin'].endswith(title):
                current['metin'] = current['metin'][: -len(title)].rstrip()
            current = {'no': no, 'baslik': title, 'metin': m.group(3).strip()}
        elif current is not None and not NOISE.match(ln):
            current['metin'] = (current['metin'] + '\n' + ln.strip()).strip()
        if ln.strip() and not NOISE.match(ln):
            prev = ln.strip()
    if current:
        out.append(current)
    seen = set()
    for a in out:
        a['metin'] = re.sub(r'[ \t]+', ' ', a['metin']).strip()
        if a['no'] in seen:
            raise ValueError('Aynı madde numarası iki kez bulundu: ' + a['no'] + '. Girdi dosyasını kontrol edin.')
        seen.add(a['no'])
    return out


def main(argv):
    if len(argv) != 4:
        sys.exit(__doc__)
    ident, path, source = argv[1], Path(argv[2]), argv[3]
    if not re.fullmatch(r'[a-z0-9-]{2,40}', ident):
        sys.exit('Kimlik küçük harf, rakam ve tire olmalı (ör. 4458, gumruk-yonetmeligi).')
    host = urlparse(source).hostname or ''
    if urlparse(source).scheme != 'https' or host not in RESMI:
        sys.exit('Kaynak adresi resmî bir alan adı olmalı: ' + ', '.join(sorted(RESMI)))
    items = articles(read_text(path))
    if len(items) < 2:
        sys.exit('Madde bulunamadı. Dosyanın resmî metin olduğundan ve "MADDE 1 –" biçimini içerdiğinden emin olun.')
    OUT.mkdir(parents=True, exist_ok=True)
    data = {'id': ident, 'kaynak': source, 'alindi': date.today().isoformat(),
            'not': '5846 sayılı Kanun m.31 kapsamında resmî metin. Dipnot ve değişiklik işaretleri kaynaktaki gibidir.',
            'maddeler': items}
    target = OUT / (ident + '.json')
    target.write_text(json.dumps(data, ensure_ascii=False, indent=1) + '\n', encoding='utf-8')
    print(len(items), 'madde →', target.relative_to(OUT.parents[1]))


if __name__ == '__main__':
    main(sys.argv)
