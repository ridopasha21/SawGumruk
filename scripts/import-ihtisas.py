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
    for no, (ad, bakanlik, teblig) in UYGULAMALAR.items():
        p = metin(VERI / f'{no:02d}.docx')
        idareler = list(dict.fromkeys(x for x in p if x.endswith('Gümrük Müdürlüğü') and not x.startswith(('Yetkili', 'Serbest', 'Türkiye'))))
        ozet = next((x for x in p if len(x) > 60), '')
        if not idareler:
            # İdareler tablo yerine cümle içinde yazılmış (ör. “… Rize Gümrük Müdürlüğünden gerçekleştirilir”)
            idareler = list(dict.fromkeys(m + ' Gümrük Müdürlüğü' for m in re.findall(r'((?:[A-ZÇĞİÖŞÜ][\wçğıöşüÇĞİÖŞÜ]*\s)*?[A-ZÇĞİÖŞÜ][\wçğıöşüÇĞİÖŞÜ]*) Gümrük Müdürlüğü', ozet)))
        kurallar = [{'onekler': o, 'kosul': k, 'metin': m} for o, k, m in KAPSAM.get(no, [])]
        for kural in kurallar:
            # Metindeki cümle dosyada gerçekten geçmeli (elle girilen kapsamın kaynağa bağlılığı)
            parca = kural['metin'].split('…')[-1].strip(' “”')[:30]
            if not any(parca in x for x in p):
                raise SystemExit(f'{no}: kapsam cümlesi dosyada bulunamadı: {parca!r}')
        liste.append({'no': no, 'ad': ad, 'bakanlik': bakanlik, 'teblig': teblig, 'ozet': ozet, 'idareler': idareler, 'kurallar': kurallar})
    veri = {'meta': {'kaynak': 'Ticaret Bakanlığı · İhtisas gümrükleri', 'url': SAYFA, 'kontrol': a.kontrol}, 'uygulamalar': liste}
    CIKTI.write_text(json.dumps(veri, ensure_ascii=False, separators=(',', ':')) + '\n', encoding='utf-8')
    print(len(liste), 'uygulama,', sum(1 for u in liste if u['kurallar']), 'GTİP kapsamlı,', CIKTI.stat().st_size // 1024, 'KB')


if __name__ == '__main__':
    main()
