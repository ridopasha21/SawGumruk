#!/usr/bin/env python3
"""2026 Ürün Güvenliği ve Denetimi tebliğleri → data/gumruk/urun-guvenligi.json

Kaynak: Mevzuat Bilgi Sistemi (mevzuat.gov.tr) konsolide metinleri, MevzuatTur=9, 11.07 ve 28.07.2026
değişiklikleri işlenmiş hâliyle (scripts/veri/urun-guvenligi/<MevzuatNo>.pdf, indirme 19.12.2026).
Dizin ve değişiklik listesi: Maviş'in kaynak paketi (PR #68, kaynak/2026/urun-guvenligi/tebligler.json).

Kullanım: python3 scripts/import-urun-guvenligi.py --kontrol 2026-12-19   (pdftotext gerekir)

Kurallar:
- Her ekin GTİP'leri tablodan alınır: satırın ilk sözcüğü olan veya sıra numarasından hemen sonra gelen kod.
  Tanım sütunundaki atıflar (“(36.04 pozisyonundaki … hariç)”) alınmaz.
- “(Mülga satır: RG-…)” notu taşıyan satırlar alınmaz; dipnotta “… satırı eklenmiş” denen satırlar eklenir.
- Form, belge örneği ve yazı ekleri (“… FORMU”, “… YAZISI”, “… BELGESİ”) kod listesi sayılmaz; adları
  tebliğin belgeleri olarak listelenir.
- GTİP eşleşmesi denetimin kesin olduğu anlamına gelmez: tanım, istisna, rejim ve muafiyet koşulları tebliğdedir.
- 2026/21 (ticari kalite): ekler konsolide metinde yok, Resmî Gazete PDF'i taranmış. Kodlar görüntüden okundu ve tek tek
  karşılaştırıldı: scripts/veri/urun-guvenligi/42906-ek.tsv (scripts/ticari-kalite-ocr/grid.py).
"""
import argparse, collections, json, re, subprocess
from pathlib import Path

KOK = Path(__file__).resolve().parent.parent
VERI = KOK / 'scripts' / 'veri' / 'urun-guvenligi'
CIKTI = KOK / 'data' / 'gumruk' / 'urun-guvenligi.json'
MEVZUAT = 'https://www.mevzuat.gov.tr/mevzuat?MevzuatNo={}&MevzuatTur=9&MevzuatTertip=5'

# MevzuatNo → (tebliğ no, ad). Ad ve no her dosyanın başlığından ayrıca doğrulanır.
TEBLIGLER = {
    42867: ('2026/1', 'İthalatta Standartlara Uygunluk Denetimi Tebliği'),
    42868: ('2026/2', 'Karayolu Dışında Kullanılan Hareketli Makinaların İthalat Denetimi Tebliği'),
    42869: ('2026/3', 'Çevrenin Korunması Yönünden Kontrol Altında Tutulan Atıkların İthalat Denetimi Tebliği'),
    42870: ('2026/4', 'Sağlık Bakanlığının Özel İznine Tabi Maddelerin İthalat Denetimi Tebliği'),
    42872: ('2026/5', 'Tarım ve Orman Bakanlığının Kontrolüne Tabi Ürünlerin İthalat Denetimi Tebliği'),
    42873: ('2026/6', 'Çevrenin Korunması Yönünden Kontrol Altında Tutulan Kimyasalların İthalat Denetimi Tebliği'),
    42874: ('2026/7', 'Çevrenin Korunması Yönünden Kontrol Altında Tutulan Katı Yakıtların İthalat Denetimi Tebliği'),
    42876: ('2026/8', 'Telsiz Ekipmanlarının İthalat Denetimi Tebliği'),
    42879: ('2026/9', '“CE” İşareti Taşıması Gereken Bazı Ürünlerin İthalat Denetimi Tebliği'),
    42882: ('2026/10', 'Oyuncakların İthalat Denetimi Tebliği'),
    42884: ('2026/11', 'Kişisel Koruyucu Donanımların İthalat Denetimi Tebliği'),
    42886: ('2026/12', 'Tüketici Ürünlerinin İthalat Denetimi Tebliği'),
    42891: ('2026/14', 'Yapı Malzemelerinin İthalat Denetimi Tebliği'),
    42893: ('2026/15', 'Pil ve Akümülatörlerin İthalat Denetimi Tebliği'),
    42894: ('2026/16', 'Tıbbi Cihazların İthalat Denetimi Tebliği'),
    42898: ('2026/17', 'Anne ve Bebek Ürünlerinin İthalat Denetimi Tebliği'),
    42900: ('2026/18', 'Tekstil ve Deri Ürünlerinin İthalat Denetimi Tebliği'),
    42902: ('2026/19', 'Tütün, Tütün Mamulleri, Alkol ve Alkollü İçkilerin İthalat Denetimi Tebliği'),
    42904: ('2026/20', 'Sağlık Bakanlığınca Denetlenen Bazı Ürünlerin İthalat Denetimi Tebliği'),
    42907: ('2026/23', 'Çevrenin Korunması Yönünden Kontrol Altında Tutulan Metal Hurdaların İthalat Denetimi Tebliği'),
    42908: ('2026/25', 'Araç Parçalarının İthalat Denetimi Tebliği'),
    42910: ('2026/31', 'Karayolu Taşıt Araçlarının İthalat Denetimi Tebliği'),
    42911: ('2026/32', 'Makinaların İthalat Denetimi Tebliği'),
}

# Kapsamı ek tablo yerine madde metninde olan tebliğ (2026/31 madde 3, metindeki gibi).
MADDE_KAPSAMI = {
    42910: {'ek': 'Madde 3', 'baslik': 'Sanayi ve Teknoloji Bakanlığının Uygunluk Yazısına tabi eşya', 'tur': 'denetim',
            'satirlar': [[k, None] for k in ['870121', '870122', '870123', '870124', '870129', '87019110', '87019210', '87019310',
                                             '87019410', '87019510', '8702', '8703', '8704', '8705', '8711', '8716']],
            'haric': ['870310110000', '871680', '871690']},
}

DOGRULANMADI = [
    {'no': '2026/13', 'ad': '7223 Sayılı Kanun Kapsamındaki İdari Para Cezaları Tebliği', 'neden': 'GTİP listesi yok (usul ve ceza).'},
    {'no': '2026/30', 'ad': 'Uluslararası Gözetim Kuruluşu Statüsüne İlişkin Tebliğ', 'neden': 'GTİP listesi yok (kuruluş statüsü).'},
]

KOD = r'(\d{4}\.\d{2}(?:\.\d{2}){0,3}|\d{2}\.\d{2})'
SATIR = re.compile(r'^\s*(?:(\d{1,4})\s*[.)]?\s+)?' + KOD + r'(?![\d.])(.*)$')
EK = re.compile(r'\s*(EK|Ek)[- ]?(\d+(?:/[A-ZÇ])?)\s*')
FORM = re.compile(r'(FORMU|ÖRNEĞİ|YAZISI|BELGESİ|BELGELER:?|TAAHHÜTNAMESİ|TUTANA[GĞ]I|Başvuru Formu)\s*[\d()]*$', re.I)
EKLEME = re.compile(r'“' + KOD + r' - [^”]*” satırı eklenmiş')


def onek(k):
    """Sondaki “00” hane çiftleri o tarihte bölünmemiş düzeyi gösterir (0209.00 = 02.09'un tamamı); 4 haneye kadar atılır."""
    d = k.replace('.', '')
    while len(d) > 4 and d.endswith('00'):
        d = d[:-2]
    return d


def metin(yol):
    return subprocess.run(['pdftotext', '-layout', str(yol), '-'], capture_output=True, text=True, check=True).stdout.split('\n')


def ekler(L):
    bas = [i for i, l in enumerate(L) if EK.fullmatch(l)]
    for k, i in enumerate(bas):
        son = bas[k + 1] if k + 1 < len(bas) else len(L)
        baslik = next((re.sub(r'\s+', ' ', x).strip() for x in L[i + 1:i + 8] if x.strip() and not x.strip().startswith('(')), '')
        yield 'Ek-' + EK.fullmatch(L[i]).group(2), re.sub(r'\d+(\s\d+)*$', '', baslik).strip(), i, son


def tanim(L, j, son, sutun):
    """Kodun satırındaki ve altındaki girintili devam satırlarındaki tanım (iki sütunlu yasak/bildirim eklerinde)."""
    m = SATIR.match(L[j])
    parca = [m.group(3).strip()]
    for k in range(j + 1, min(son, j + 8)):
        x = L[k]
        if not x.strip() or SATIR.match(x) or EK.fullmatch(x) or len(x) - len(x.lstrip()) < sutun:
            break
        parca.append(x.strip())
    return re.sub(r'\s+', ' ', ' '.join(parca)).strip()


def satirlar(L, i, son, tanimli=False):
    out, sira = [], None
    # GTİP sütununun hizası: sıra numarasız satırda kod bu hizada değilse tanım sütunundan taşan metindir.
    hiza = collections.Counter(m.start(2) for j in range(i, son) if (m := SATIR.match(L[j]))).most_common(1)
    hiza = hiza[0][0] if hiza else 0
    for j in range(i, son):
        m = SATIR.match(L[j])
        if not m:
            continue
        if not m.group(1) and abs(m.start(2) - hiza) > 8:
            continue
        if m.group(1):
            sira = int(m.group(1))
        kalan = m.group(3)
        # Parantez içinden taşan atıf (“2710.99.00.00.00 “Diğerleri” hariç)”) veya “… pozisyonuna” cümlesi
        kapan = kalan.find(')')
        # (Sıra numaralı satır her zaman tablo satırıdır; yan sütunun metni onu elemez.)
        if not m.group(1) and ((kapan >= 0 and '(' not in kalan[:kapan] and 'hariç' in kalan[:kapan + 1]) or re.match(r'\s*(pozisyon|tarife|GTİP)', kalan)):
            continue
        if any('(Mülga satır' in x for x in L[j:j + 3]):
            continue
        # Sıra numarası yalnız kodla aynı satırdaysa tutulur (ayrı satırdaki numara komşu satıra kayabilir).
        out.append([onek(m.group(2)), int(m.group(1)) if m.group(1) else None] + ([tanim(L, j, son, m.end(2) + 2)] if tanimli else []))
    for j in range(i, son):
        for k in EKLEME.findall(L[j] + ' ' + (L[j + 1] if j + 1 < len(L) else '')):
            if not any(r[0] == onek(k) for r in out):
                out.append([onek(k), None])
    return out


# Helal (2026/35): ek RG'de taranmış tek sayfa (20260625-6-1.pdf, kopyası 46305-ek-rg.pdf); görüntüden elle aktarıldı,
# kodlar 2026 cetveliyle doğrulandı. Ana metin mevzuat.gov.tr (46305.txt). Yürürlük: yayımdan (25.6.2026) üç ay sonra.
HELAL = ('2026/35', 'Helal Uygunluk Belgeli Ürünlerin İthalat Denetimi Tebliği', 46305, [
    '1302.39.00.10.00', '1520.00.00.10.00', '1704.90.30.00.00', '1704.90.65.00.00', '1806.20.10.00.00', '1806.31.00.00.00',
    '1806.32.10.00.00', '1806.32.90.00.00', '1901.10.00.19.00', '1901.90.95.00.00', '1905.31.11.00.00', '1905.31.19.00.00',
    '1905.32.11.00.00', '1905.32.19.00.00', '2007.99.33.00.00', '2101.12.92.10.00', '2101.12.98.10.00', '2102.10.10.00.00',
    '2102.10.31.00.00', '2102.10.90.90.00', '2102.20.19.90.00', '2103.10.00.00.00', '2103.90.90.00.18', '2104.20.00.00.00',
    '2202.10.00.00.12', '2202.10.00.00.13', '2905.45.00.00.00', '2923.20.00.10.00', '3002.59.00.00.00', '3302.10.40.10.00',
    '3503.00.10.10.00', '3504.00.90.00.19', '3507.90.90.00.19', '3912.20.19.00.11'])


def helal():
    no, ad, mno, kodlar = HELAL
    t = (VERI / f'{mno}.txt').read_text(encoding='utf-8')
    if 'Ek’te yer alan ürünleri kapsamaktadır' not in t: raise SystemExit('helal: kapsam cümlesi yok')
    return {'no': no, 'ad': ad, 'mevzuatNo': mno, 'url': MEVZUAT.format(mno), 'tareks': 'TAREKS' in t, 'yururluk': '2026-09-25',
            'belgeler': [], 'notlar': ['Yürürlük 25.9.2026. Ek Resmî Gazete görüntüsünden aktarıldı.'],
            'ekler': [{'ek': 'Ek', 'baslik': 'HELAL UYGUNLUK BELGESİ KONTROL EDİLECEK ÜRÜNLER', 'tur': 'denetim',
                       'satirlar': [[k.replace('.', ''), i + 1] for i, k in enumerate(kodlar)]}]}


# Ticari kalite (2026/21): Ek-1/A–D (Türk standartlarına göre) ve Ek-2 (diğer ürünler); ithalatta da uygulanır (madde 2, 17).
TICARI_KALITE_BASLIK = {
    'Ek-1/A': 'TÜRK STANDARTLARINA GÖRE TİCARİ KALİTE DENETİMİNE TABİ ÜRÜNLER: Bitkisel Yemeklik Yağlar',
    'Ek-1/B': 'TÜRK STANDARTLARINA GÖRE TİCARİ KALİTE DENETİMİNE TABİ ÜRÜNLER: Kuru ve Kurutulmuş Ürünler',
    'Ek-1/C': 'TÜRK STANDARTLARINA GÖRE TİCARİ KALİTE DENETİMİNE TABİ ÜRÜNLER: Yaş Meyve ve Sebzeler',
    'Ek-1/D': 'TÜRK STANDARTLARINA GÖRE TİCARİ KALİTE DENETİMİNE TABİ ÜRÜNLER: Diğer Ürünler',
    'Ek-2': 'TİCARİ KALİTE DENETİMİNE TABİ DİĞER ÜRÜNLER',
}


def ticari_kalite():
    ekler = {}
    for l in (VERI / '42906-ek.tsv').read_text(encoding='utf-8').splitlines():
        if not l.startswith('Ek'): continue
        ek, _, kod = l.split('\t')
        if not re.fullmatch(r'\d{12}', kod): raise SystemExit('ticari kalite: ' + l)
        s = ekler.setdefault(ek, [])
        if not any(x[0] == onek(kod) for x in s): s.append([onek(kod), None])
    return {'no': '2026/21', 'ad': 'Bazı Tarım Ürünlerinin İhracatında ve İthalatında Ticari Kalite Denetimi Tebliği', 'mevzuatNo': 42906,
            'url': 'https://www.resmigazete.gov.tr/eskiler/2025/12/20251231M4-68.pdf', 'tareks': True, 'yururluk': '2026-01-01',
            'belgeler': ['Ek-5: Başvuru Formu', 'Ek-6: Uygunluk Belgesi'],
            'notlar': ['Ekler Resmî Gazete görüntüsünden aktarıldı (31.12.2025, 33124 4. mükerrer).',
                       'Ek-1/C sıra 48: 7. ve 8. fasılda karışık olarak 3 kg’a kadar ambalajlanmış yaş sebze ve meyveler de kapsamda (TS 13286); bu satır GTİP yerine fasıl yazdığı için kodlarla eşleştirilmedi.',
                       'Gıda güvenliği kontrolleri bu tebliğin kapsamında değildir (madde 2/2).'],
            'ekler': [{'ek': ek, 'baslik': TICARI_KALITE_BASLIK[ek], 'tur': 'denetim', 'satirlar': s} for ek, s in ekler.items()]}


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--kontrol', required=True)
    a = ap.parse_args()
    liste = []
    for mno, (no, ad) in TEBLIGLER.items():
        L = metin(VERI / f'{mno}.pdf')
        tam = '\n'.join(L)
        if f'DENETİMİ: {no})' not in tam.replace('DENETİMİ:' + no, 'DENETİMİ: ' + no):
            raise SystemExit(f'{mno}: başlıkta {no} yok')
        ekl, belgeler, notlar = [], [], []
        for ek, baslik, i, son in ekler(L):
            if any('ATIK KODU' in x for x in L[i:i + 8]):
                notlar.append(ek + ' (' + baslik + ') GTİP yerine atık kodu kullanıyor; GTİP ile eşleştirilmedi.')
                continue
            if FORM.search(baslik) and 'TABİ' not in baslik:
                belgeler.append(ek + ': ' + baslik)
                continue
            tur = 'yasak' if re.search(r'YASAK|EDİLEMEYECEK', baslik) else 'bildirim' if 'BİLDİRİM' in baslik else 'denetim'
            s = satirlar(L, i, son, tanimli=tur != 'denetim')
            if not s:
                continue
            ekl.append({'ek': ek, 'baslik': baslik, 'tur': tur, 'satirlar': s})
        if mno in MADDE_KAPSAMI:
            ekl.append(MADDE_KAPSAMI[mno])
        liste.append({'no': no, 'ad': ad, 'mevzuatNo': mno, 'url': MEVZUAT.format(mno), 'tareks': 'TAREKS' in tam,
                      'belgeler': belgeler, 'notlar': notlar, 'ekler': ekl})
        print(f'{no:8} {sum(len(e["satirlar"]) for e in ekl):4} kod, {len(ekl)} ek, belgeler: {len(belgeler)}')
    liste.append(ticari_kalite())
    liste.append(helal())
    veri = {'meta': {'kaynak': 'Mevzuat Bilgi Sistemi · 2026 Ürün Güvenliği ve Denetimi tebliğleri (konsolide)', 'kontrol': a.kontrol,
                     'tareks': 'https://ticaret.gov.tr/urun-guvenligi/tareks'},
            'tebligler': liste, 'dogrulanmadi': DOGRULANMADI}
    CIKTI.write_text(json.dumps(veri, ensure_ascii=False, separators=(',', ':')) + '\n', encoding='utf-8')
    print(sum(len(e['satirlar']) for t in liste for e in t['ekler']), 'satır,', CIKTI.stat().st_size // 1024, 'KB')


if __name__ == '__main__':
    main()
