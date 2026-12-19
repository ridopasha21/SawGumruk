#!/usr/bin/env python3
"""İhtisas gümrüğü uygulamaları → data/gumruk/ihtisas.json

Kaynak: Ticaret Bakanlığı, ticaret.gov.tr > Gümrük İşlemleri > Gümrük İdareleri > İhtisas Gümrükleri Uygulaması
(her uygulamanın Bakanlıkça yayımlanan .docx özeti; anlık görüntüler scripts/veri/ihtisas/ altında, NN.docx).

Kullanım: python3 scripts/import-ihtisas.py --kontrol 2026-12-19

Kurallar:
- Yetkili gümrük müdürlükleri dosyalardan aynen alınır.
- GTİP kapsamı yalnız Bakanlık metninde tarife pozisyonu açıkça yazılmışsa (KAPSAM sözlüğü, metindeki cümleyle) eşleştirilir.
  Kapsamı tebliğin ekine bırakılmış uygulamalar listede durur ama GTİP ile eşleştirilmez (tahmin edilmez).
"""
import argparse, json, re, zipfile, html
from pathlib import Path

KOK = Path(__file__).resolve().parent.parent
VERI = KOK / 'scripts' / 'veri' / 'ihtisas'
CIKTI = KOK / 'data' / 'gumruk' / 'ihtisas.json'
SAYFA = 'https://ticaret.gov.tr/gumruk-islemleri/gumruk-idareleri/ihtisas-gumrukleri-uygulamasi/ihtisas-gumrukleri'
TARIM = 'Tarım ve Orman Bakanlığı Kontrolüne Tabi Belirli Ürünlerin Girişine Yetkili Gümrük İdareleri ile Resmi Kontrollerini Yapmaya Yetkili İl Tarım ve Orman Müdürlüklerinin Belirlenmesine Dair Tebliğ (RG 05.10.2013/28786)'
ABBK = 'Avrupa Birliği veya Birleşik Krallık menşeli olmayan'

# Sıra no → (ad, bakanlık, tebliğ, dosya adı)
UYGULAMALAR = {
    1: ('Tekstil', 'Ticaret', 'Gümrük Genel Tebliği (Gümrük İşlemleri) Seri No: 105'),
    2: ('Otomotiv', 'Ticaret', 'Gümrük Genel Tebliği (Gümrük İşlemleri) Seri No: 94'),
    3: ('Ham petrol ve akaryakıt', 'Ticaret', 'Gümrük Genel Tebliği (Gümrük İşlemleri) Seri No: 99'),
    4: ('LPG', 'Ticaret', 'Gümrük Genel Tebliği (Gümrük İşlemleri) Seri No: 98'),
    5: ('Solvent ve bazı petrol ürünleri (petrokimya)', 'Ticaret', 'Gümrük Genel Tebliği (Gümrük İşlemleri) Seri No: 100'),
    6: ('Boru hatları veya elektrik telleri ile taşınan eşya', 'Ticaret', 'Gümrük Genel Tebliği (Serbest Dolaşıma Giriş) Seri No: 15'),
    7: ('Oyun aletleri ve makineleri', 'Ticaret', 'Gümrük Genel Tebliği (Serbest Dolaşıma Giriş) Seri No: 13'),
    8: ('Gübre', 'Ticaret', 'Gümrük Genel Tebliği (Gümrük İşlemleri) Seri No: 95'),
    9: ('Atıklar ve metal hurdalar', 'Ticaret', 'Gümrük Genel Tebliği (Gümrük İşlemleri) Seri No: 104'),
    10: ('Telsiz ve telekomünikasyon terminal ekipmanları', 'Ticaret', 'Gümrük Genel Tebliği (Gümrük İşlemleri) Seri No: 103'),
    11: ('Pil ve akümülatörler', 'Ticaret', 'Gümrük Genel Tebliği (Gümrük İşlemleri) Seri No: 102'),
    12: ('Halı', 'Ticaret', 'Gümrük Genel Tebliği (Gümrük İşlemleri) Seri No: 93'),
    13: ('Ozon tabakasını incelten maddeler ve florlu sera gazları', 'Ticaret', 'Gümrük Genel Tebliği (Gümrük İşlemleri) Seri No: 114'),
    14: ('Deri ve deriden mamul eşya ile ayakkabı', 'Ticaret', 'Gümrük Genel Tebliği (Gümrük İşlemleri) Seri No: 96'),
    15: ('Mobilya', 'Ticaret', 'Gümrük Genel Tebliği (Gümrük İşlemleri) Seri No: 90'),
    16: ('Çakmak', 'Ticaret', 'Gümrük Genel Tebliği (Gümrük İşlemleri) Seri No: 92'),
    17: ('Cam', 'Ticaret', 'Gümrük Genel Tebliği (Gümrük İşlemleri) Seri No: 97'),
    18: ('Oyuncak', 'Ticaret', 'Gümrük Genel Tebliği (Gümrük İşlemleri) Seri No: 164'),
    19: ('Saat', 'Ticaret', 'Gümrük Genel Tebliği (Gümrük İşlemleri) Seri No: 167'),
    20: ('Kozmetik', 'Ticaret', 'Gümrük Genel Tebliği (Gümrük İşlemleri) Seri No: 166'),
    21: ('Güneş paneli', 'Ticaret', 'Gümrük Genel Tebliği (Gümrük İşlemleri) Seri No: 188'),
    22: ('Çay', 'Tarım ve Orman', TARIM),
    23: ('Zirai karantina kontrolüne tabi diğer bitki ve bitkisel ürünler', 'Tarım ve Orman', TARIM + ', ek-4'),
    24: ('Canlı hayvanlar ve hayvansal ürünler', 'Tarım ve Orman', TARIM + ', ek-1'),
    25: ('Alkollü içkiler', 'Tarım ve Orman', TARIM + ', ek-6'),
    26: ('Üretim ve çoğaltım materyali (tohum, fide, fidan vb.)', 'Tarım ve Orman', TARIM + ', ek-3'),
    27: ('Orman ürünleri (ahşap ambalaj materyali hariç)', 'Tarım ve Orman', TARIM + ', ek-2'),
    28: ('Porselen ve seramikten sofra ve mutfak eşyası', 'Tarım ve Orman', TARIM),
}

# GTİP kapsamı Bakanlık metninde açıkça yazılanlar: sıra no → [(önekler, koşul, metindeki cümle)]
KAPSAM = {
    14: [(['41', '42'], ABBK, '… menşeli olmayan 41. ve 42. Fasıllardaki Eşya'),
         (['64'], 'Avrupa Birliği menşeli olmayan', 'AB Menşeli olmayan 64. Fasıldaki Eşya')],
    16: [(['9613'], ABBK, '96.13 tarife pozisyonunda yer alan “çakmaklar ve diğer ateşleyiciler … (çakmak taşları ve fitilleri hariç)”')],
    22: [(['0902', '0903'], None, '09.02 ve 09.03 tarife pozisyonunda yer alan Çay cinsi eşya')],
    25: [(['2203', '2204', '2205', '220600', '2207', '2208'], 'Mamul hâldeki alkollü içkiler; transit işlemleri ve kumanya hariç',
          '22.03, 22.04, 22.05, 2206.00, 22.07, 22.08 tarife pozisyonunda yer alan mamul haldeki alkollü içkiler')],
    27: [(['4401', '4403', '4404', '4406', '4407', '4415', '4416'], 'Zirai karantina kontrolüne tabi olanlar',
          '44.01, 44.03, 44.04, 44.06, 44.07, 44.15 ve 44.16 tarife pozisyonlarında yer alan zirai karantina kontrolüne tabi orman ürünleri')],
    28: [(['691200'], 'Yalnız seramikten sofra ve mutfak eşyası (porselenden sofra ve mutfak eşyası da kapsamda; GTİP metinde yazılmamış)',
          '6912.00 gümrük tarife alt pozisyonunda yer alan yalnızca “seramikten sofra ve mutfak eşyası”')],
}


# Kapsamı Bakanlık sayfasında değil, tebliğin kendisinde yazan uygulamalar (mevzuat.gov.tr konsolide metni, scripts/veri/ihtisas/teblig/).
# (no, dosya, önekler, hariç, koşul, metindeki cümle parçası, olası mı)
# olası=True: tebliğ GTİP değil tanım veriyor (ör. “trafik tescil plakası zorunlu motorlu kara taşıtları”); pozisyon tanıma göre eklendi, kartta “olası” yazar.
TEBLIG_KAPSAM = [
    (1, '105', [str(f) for f in range(50, 64)] + ['392620'], [], 'Ek-1’deki eşya kapsam dışı (ek listesi işlenmedi); pamuk, yün, sanayici hammaddesi gibi istisnalar m.3/4’te',
     '50 ila 63 üncü (50 ve 63 dâhil) fasılları kapsamındaki tekstil eşyası', False),
    (2, '94', ['8701', '8702', '8703', '8704', '8705', '8711'], [], 'Yalnız trafik tescil plakası zorunlu motorlu kara taşıtları; tebliğ GTİP yazmıyor',
     'trafik tescil plakasına sahip olma zorunluluğu bulunan motorlu kara taşıtlarının', True),
    (3, '99', ['2709', '2710'], [], 'Yalnız 5015 sayılı Kanundaki ham petrol ve akaryakıt tanımına girenler; tebliğ GTİP yazmıyor',
     'Petrol Piyasası Kanununun 2 nci maddesinde tanımlanan ham petrol ve akaryakıt', True),
    (4, '98', ['271112', '271113'], [], 'Yalnız LPG (propan, bütan); tebliğ GTİP yazmıyor', 'sıvılaştırılmış petrol gazlarının (LPG) serbest dolaşıma', True),
    (7, 'S13', ['950430100000', '950430200000', '950430900000', '950450000000', '950490800000'], [], 'Kanun kapsamı dışında kalan ve m.6/2 koşullarını taşıyan oyun alet ve makineleri',
     '9504.30.10.00.00, 9504.30.20.00.00, 9504.30.90.00.00, 9504.50.00.00.00 ve 9504.90.80.00.00', False),
    (8, '95', ['310230', '310240', '310250', '310260'], [], '3102.30’da narkoz gazı imaline mahsus saf amonyum nitrat hariç', '3102.40 Amonyum nitratın kalsiyum karbonatla', False),
    (12, '93', [], [], None, '5701.10 (Tarife Alt Pozisyonunun Tamamı)', False),
    (15, '90', ['9401', '9402', '9403', '940410', '940421', '940429'], ['940130', '940190', '940310', '940330', '940360300000'], ABBK,
     '9401.30, 9401.90 tarife alt pozisyonlarında yer alan eşya hariç', False),
    (17, '97', ['7004', '7005', '7007', '7013', '7020'], ['700530000000'], ABBK, '70.04, 70.05, 70.07, 70.13 ve 70.20 tarife pozisyonunda', False),
    (19, '167', ['9101', '9102'], [], 'Avrupa Birliği, EFTA veya Birleşik Krallık menşeli olmayan', '91.01 ve 91.02 tarife pozisyonlarında yer alan eşyanın', False),
    (21, '188', ['854143000000'], [], ABBK, '8541.43.00.00.00 Gümrük Tarife İstatistik Pozisyonunda', False),
]
# Halı (Seri No: 93) listesi metinden okunur: 12 haneli kodlar ve “(Tarife Alt Pozisyonunun Tamamı)” yazan 6 haneliler.
# Ürün güvenliği tebliğine atıf yapan uygulamalar: kapsam data/gumruk/urun-guvenligi.json'daki ekten alınır.
# (no, dosya, [(ÜG tebliğ no, ek)], hariç, koşul, metindeki cümle parçası)
UG_KAPSAM = [
    (9, '104', [('2026/3', 'Ek-1'), ('2026/23', 'Ek-1')], [], 'Atık ve metal hurda ithalat denetimi tebliğleri kapsamındakiler (ÜG 2026/3 ve 2026/23 Ek-1)',
     'Atıkların ve Metal Hurdaların İthalat Denetimi Tebliğleri kapsamı'),
    (10, '103', [('2026/8', 'Ek-1')], ['851713'], 'Cep telefonu hariç; tebliğ eski “Telsiz ve Telekomünikasyon Terminal Ekipmanları” tebliğine atıf yapıyor, yerini alan ÜG 2026/8 Ek-1 kullanıldı',
     'cep telefonu hariç'),
    (11, '102', [('2026/15', 'Ek-1')], [], 'Pil ve Akümülatörlerin İthalat Denetimi Tebliği (ÜG 2026/15) kapsamındakiler', 'Pil ve Akümülatörlerin İthalat Denetimi Tebliği kapsamı'),
    (13, '114', [('2026/6', 'Ek-1/A'), ('2026/6', 'Ek-1/B'), ('2026/6', 'Ek-1/C'), ('2026/6', 'Ek-2')], [],
     'Tebliğ İthalat 2023/14’e atıf yapıyor; yerini alan ÜG 2026/6 Ek-1 ve Ek-2 kullanıldı', 'Ek-1 ve Ek-2 listelerinde GTİP ve tanımı yer alan eşyanın'),
    (18, '164', [('2026/10', 'Ek-1')], ['9609'], ABBK + '; 96.09 hariç', 'Oyuncak Güvenliği Yönetmeliği Kapsamında İthalatta Denetime Tabi Ürünlerin Listesinde'),
]
# Tarım ve Orman uygulamaları: kontrol listeleri ÜG 2026/5 eklerinde.
UG_TARIM = [
    (23, [('2026/5', 'Ek-7')], 'Zirai karantina kontrolüne tabi ürünler (ÜG 2026/5 Ek-7)'),
    (24, [('2026/5', 'Ek-1/A'), ('2026/5', 'Ek-1/B')], 'Veteriner kontrollerine tabi hayvan ve ürünler (ÜG 2026/5 Ek-1/A ve Ek-1/B)'),
    (26, [('2026/5', 'Ek-3')], 'Tohum, fide, fidan ve çiçek soğanları gibi üretim materyali (ÜG 2026/5 Ek-3)'),
]


def ug_kodlar(eks):
    v = json.loads((KOK / 'data' / 'gumruk' / 'urun-guvenligi.json').read_text(encoding='utf-8'))
    out = []
    for no, ek in eks:
        t = next(t for t in v['tebligler'] if t['no'] == no)
        e = next(e for e in t['ekler'] if e['ek'] == ek)
        out += [s[0] for s in e['satirlar']]
    return sorted(set(out))


def teblig_kurallari():
    k = {}
    def metni(dosya):
        return (VERI / 'teblig' / f'{dosya}.txt').read_text(encoding='utf-8')
    for no, dosya, onek, haric, kosul, parca, olasi in TEBLIG_KAPSAM:
        t = metni(dosya)
        if parca not in t: raise SystemExit(f'{no}: tebliğ cümlesi bulunamadı: {parca!r}')
        if no == 12:
            i = t.find('MADDE 3'); j = t.find('(2)', i)
            bolum = t[i:j]
            onek = sorted({x.replace('.', '') for x in re.findall(r'\b\d{4}\.\d{2}\.\d{2}\.\d{2}\.\d{2}\b', bolum)} |
                          {m.replace('.', '') for m in re.findall(r'(\d{4}\.\d{2}) \(Tarife Alt Pozisyonunun Tamamı\)', bolum)})
            kosul = ABBK + '; listede olmayan 57. fasıl halıları tekstil ihtisas gümrüklerinden'
        k.setdefault(no, []).append({'onekler': onek, 'haric': haric, 'kosul': kosul, 'metin': parca, 'olasi': olasi, 'kaynak': 'tebliğ m.3'})
    for no, dosya, eks, haric, kosul, parca in UG_KAPSAM:
        if parca not in metni(dosya): raise SystemExit(f'{no}: tebliğ cümlesi bulunamadı: {parca!r}')
        k.setdefault(no, []).append({'onekler': ug_kodlar(eks), 'haric': haric, 'kosul': kosul, 'metin': parca, 'olasi': False, 'kaynak': 'ürün güvenliği eki'})
    for no, eks, kosul in UG_TARIM:
        k.setdefault(no, []).append({'onekler': ug_kodlar(eks), 'haric': [], 'kosul': kosul, 'metin': kosul, 'olasi': False, 'kaynak': 'ürün güvenliği eki'})
    for no, dosya, kosul, parca in EK_KAPSAM:
        if parca not in re.sub(r'\s+', ' ', metni(dosya)): raise SystemExit(f'{no}: tebliğ cümlesi bulunamadı: {parca!r}')
        kesin, olasi, karsiliksiz = ek_kodlari(dosya)
        nokta = lambda d: '.'.join([d[:4], d[4:6], d[6:8], d[8:10], d[10:]])
        ek_not = ('. Ekteki ' + ', '.join(map(nokta, karsiliksiz)) + ' kodlarının 2026 cetvelinde doğrudan karşılığı yok; eşya ekteki tanıma uyuyorsa tebliğden kontrol et') if karsiliksiz else ''
        k.setdefault(no, []).append({'onekler': kesin, 'haric': [], 'kosul': kosul + ek_not, 'metin': parca, 'olasi': False, 'kaynak': 'tebliğ eki (Resmî Gazete)'})
        if olasi:
            k[no].append({'onekler': olasi, 'haric': [], 'kosul': kosul + '. Ekteki kod 2026 cetvelinde bölünmüş veya değişmiş; eşya ekteki tanıma uyuyorsa kapsamda',
                          'metin': parca, 'olasi': True, 'kaynak': 'tebliğ eki (Resmî Gazete)'})
        if karsiliksiz:
            print(f'  {no}: 2026 cetvelinde karşılığı bulunamayan ek kodları:', ', '.join(karsiliksiz))
    return k


# Ek listesi Resmî Gazete'de görüntü olarak yayımlanan uygulamalar: kodlar scripts/veri/ihtisas/ek/<seri>.tsv'de (elle aktarıldı).
# Ekteki kod 2026 cetvelinde varsa kesin; yoksa aynı 8 haneli alt pozisyon “olası”; o da yoksa yalnız raporlanır.
EK_KAPSAM = [
    (5, '100', 'Ticari nitelikli ithalat; sanayici kendi ihtiyacı, gıda sanayii, 25 kg/25 litreye kadar ticari olmayan ve petrol arama hâlleri m.3’te ayrı',
     'Ekli listede Gümrük Tarife İstatistik Pozisyonu ve tanımı yer alan eşyanın'),
    (20, '166', 'Avrupa Birliği veya Birleşik Krallık menşeli olmayan; dahilde işleme, yatırım teşviki, geri gelen ve ticari nitelik arz etmeyen eşya m.3/2’de ayrı',
     'Ek-1’deki Gümrük Tarife İstatistik Pozisyonunda yer alan eşyanın'),
]


def ek_kodlari(dosya):
    tgtc = set()
    for i in range(10):
        tgtc |= {r[0] for r in json.loads((KOK / 'data' / 'tgtc' / f'{i}.json').read_text(encoding='utf-8')) if re.fullmatch(r'\d{12}', r[0])}
    kesin, olasi, yok = set(), set(), []
    for l in (VERI / 'ek' / f'{dosya}.tsv').read_text(encoding='utf-8').splitlines():
        if not l.strip() or l.startswith('#'): continue
        d = l.split('\t')[0].replace('.', '').strip()
        if len(d) < 12 or d in tgtc: kesin.add(d)
        else:
            # En uzun ortak önek (10 ya da 8 hane) olası sayılır: 3304.99.00.90.13 → 3304.99.00.90
            n = next((n for n in (10, 8) if any(c.startswith(d[:n]) for c in tgtc)), None)
            if n: olasi.add(d[:n])
            else: yok.append(d)
    return sorted(kesin), sorted(olasi), yok


def metin(yol):
    x = zipfile.ZipFile(yol).read('word/document.xml').decode('utf-8')
    out = []
    for p in re.findall(r'<w:p[ >].*?</w:p>', x, re.S):
        t = html.unescape(''.join(re.findall(r'<w:t(?:\s[^>]*)?>(.*?)</w:t>', p, re.S))).strip()
        if t:
            out.append(re.sub(r'\s+', ' ', t))
    return out


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--kontrol', required=True)
    a = ap.parse_args()
    liste = []
    tk = teblig_kurallari()
    for no, (ad, bakanlik, teblig) in UYGULAMALAR.items():
        p = metin(VERI / f'{no:02d}.docx')
        idareler = list(dict.fromkeys(x for x in p if x.endswith('Gümrük Müdürlüğü') and not x.startswith(('Yetkili', 'Serbest', 'Türkiye'))))
        ozet = next((x for x in p if len(x) > 60), '')
        if not idareler:
            # İdareler tablo yerine cümle içinde yazılmış (ör. “… Rize Gümrük Müdürlüğünden gerçekleştirilir”)
            idareler = list(dict.fromkeys(m + ' Gümrük Müdürlüğü' for m in re.findall(r'((?:[A-ZÇĞİÖŞÜ][\wçğıöşüÇĞİÖŞÜ]*\s)*?[A-ZÇĞİÖŞÜ][\wçğıöşüÇĞİÖŞÜ]*) Gümrük Müdürlüğü', ozet)))
        kurallar = [{'onekler': o, 'haric': [], 'kosul': k, 'metin': m, 'olasi': False, 'kaynak': 'Bakanlık sayfası'} for o, k, m in KAPSAM.get(no, [])]
        for kural in kurallar:
            # Metindeki cümle dosyada gerçekten geçmeli (elle girilen kapsamın kaynağa bağlılığı)
            parca = kural['metin'].split('…')[-1].strip(' “”')[:30]
            if not any(parca in x for x in p):
                raise SystemExit(f'{no}: kapsam cümlesi dosyada bulunamadı: {parca!r}')
        kurallar += tk.get(no, [])
        liste.append({'no': no, 'ad': ad, 'bakanlik': bakanlik, 'teblig': teblig, 'ozet': ozet, 'idareler': idareler, 'kurallar': kurallar})
    veri = {'meta': {'kaynak': 'Ticaret Bakanlığı · İhtisas gümrükleri', 'url': SAYFA, 'kontrol': a.kontrol}, 'uygulamalar': liste}
    CIKTI.write_text(json.dumps(veri, ensure_ascii=False, separators=(',', ':')) + '\n', encoding='utf-8')
    print(len(liste), 'uygulama,', sum(1 for u in liste if u['kurallar']), 'GTİP kapsamlı,', CIKTI.stat().st_size // 1024, 'KB')


if __name__ == '__main__':
    main()
