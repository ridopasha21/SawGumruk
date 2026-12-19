#!/usr/bin/env python3
"""Resmî Gazete günlük fihristinden sawmua'yı ilgilendiren başlıkları bulur.

Kullanım: python3 scripts/rg-takip.py [--gun 2026-12-19] [--geri 1] [--json]
- Asıl sayı ve mükerrerler (M1–M9) okunur: https://www.resmigazete.gov.tr/eskiler/YYYY/MM/YYYYMMDD[Mn].htm
- Sunucudan yalnız tarayıcı User-Agent'ıyla açılır (CLAUDE.md, ağ notu).
- Eşleşme yalnız başlıkta aranır; sonuç bir ipucudur, kararın kendisi okunmadan veri değiştirilmez.
Çıktı: her ilgili başlık için tarih, sayı (asıl/mükerrer), konu, başlık, bağlantı ve etkilenen depo dosyaları.
"""
import argparse, datetime as dt, html, json, re, sys, urllib.request

UA = 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36'
TABAN = 'https://www.resmigazete.gov.tr/eskiler/'

# konu: (başlıkta aranan ifadeler, etkilenen dosyalar ve betikler)
KONULAR = {
    'Tarife cetveli': (['Gümrük Tarife Cetveli', 'İstatistik Pozisyonlarına Bölünmüş'], 'data/tgtc, data/tarife/agac, scripts/import-tgtc.py, import-tarife-agac.py'),
    'İthalat rejimi ve GV': (['İthalat Rejimi Kararı', 'İthalat Rejimi Kararına'], 'data/gumruk-2026.js, data/gumruk/ulkeler.json, scripts/import-gv-igv.py, import-gv-ulkeler.py'),
    'İlave gümrük vergisi': (['İlave Gümrük Vergisi'], 'data/gumruk/igv-ulkeler.json, scripts/import-igv-ulkeler.py'),
    'ÖTV': (['Özel Tüketim Vergisi'], 'data/rates.js, data/ucuncu-liste.js, modules/special.js'),
    'KDV': (['Katma Değer Vergisi'], 'data/rates.js'),
    'Gümrük mevzuatı': (['Gümrük Kanunu', 'Gümrük Yönetmeliği', 'Gümrük Genel Tebliği', 'Yolcu Beraberi'], 'data/mevzuat.js, scripts/import-mevzuat.py'),
    'İhtisas gümrüğü': (['İhtisas Gümrük', 'Gümrük İdarelerinin Belirlenmesi'], 'data/gumruk/ihtisas.json, scripts/import-ihtisas.py'),
    'Ürün güvenliği ve denetimi': (['Ürün Güvenliği ve Denetimi', 'İthalat Denetimi Tebliği', 'Ticari Kalite Denetimi'], 'data/gumruk/urun-guvenligi.json, scripts/import-urun-guvenligi.py'),
    'Gözetim': (['Gözetim Uygulanmasına', 'Gözetim Uygulamasına', 'İthalatta Gözetim'], 'data/gumruk/gozetim.json, scripts/import-gozetim.py'),
    'Damping ve korunma': (['Haksız Rekabet', 'Damping', 'Korunma Önlem', 'Telafi Edici'], 'data/gumruk/tpsa.json, scripts/import-tpsa.py'),
    'Tarife kontenjanı': (['Tarife Kontenjan', 'Kontenjan'], 'data/gumruk/kontenjan*.json, data/sanayi-kontenjan.js, scripts/import-kontenjan.py'),
    'Kullanılmış eşya': (['Kullanılmış', 'Yenileştirilmiş'], 'data/gumruk/kullanilmis.json, scripts/kullanilmis-ocr/'),
    'TRT bandrolü': (['Bandrol'], 'modules/special.js (TRT bandrol)'),
    'Serbest ticaret ve menşe': (['Serbest Ticaret Anlaşması', 'Menşe Kuralları', 'Tercihli Ticaret'], 'data/gumruk/ulkeler.json, modules/mense.js'),
    'Ek mali yükümlülük': (['Ek Mali Yükümlülük'], 'data/gumruk-2026.js (EMY)'),
}


def al(url):
    istek = urllib.request.Request(url, headers={'User-Agent': UA})
    try:
        with urllib.request.urlopen(istek, timeout=30) as r:
            ham = r.read()
    except Exception:
        return None
    for kod in ('utf-8', 'windows-1254'):
        try:
            return ham.decode(kod)
        except UnicodeDecodeError:
            pass
    return ham.decode('latin-1')


def basliklar(sayfa, url):
    out = []
    for m in re.finditer(r'<a[^>]+href="([^"]+)"[^>]*>(.*?)</a>', sayfa, re.S | re.I):
        metin = re.sub(r'\s+', ' ', html.unescape(re.sub(r'<[^>]+>', ' ', m.group(2)))).strip(' –-')
        if len(metin) < 15:
            continue
        out.append((metin, urllib.request.urljoin(url, m.group(1).replace(' ', '%20'))))
    return out


def gun_tara(gun):
    bulgu = []
    for ek in [''] + ['M%d' % i for i in range(1, 10)]:
        url = TABAN + gun.strftime('%Y/%m/%Y%m%d') + ek + '.htm'
        sayfa = al(url)
        if not sayfa or 'Resm' not in sayfa:
            if ek:
                break
            continue
        for metin, link in basliklar(sayfa, url):
            for konu, (ifadeler, dosyalar) in KONULAR.items():
                if any(i.lower() in metin.lower() for i in ifadeler):
                    bulgu.append({'tarih': gun.isoformat(), 'sayi': 'asıl' if not ek else ek[1:] + '. mükerrer', 'konu': konu,
                                  'baslik': metin, 'url': link, 'dosyalar': dosyalar, 'fihrist': url})
                    break
    return bulgu


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--gun', default=dt.datetime.now(dt.timezone(dt.timedelta(hours=3))).date().isoformat())
    ap.add_argument('--geri', type=int, default=1, help='bugünden geriye kaç gün daha (varsayılan 1: dün ve bugün)')
    ap.add_argument('--json', action='store_true')
    a = ap.parse_args()
    son = dt.date.fromisoformat(a.gun)
    hepsi = []
    for i in range(a.geri, -1, -1):
        hepsi += gun_tara(son - dt.timedelta(days=i))
    if a.json:
        json.dump(hepsi, sys.stdout, ensure_ascii=False, indent=1)
        print()
    else:
        for b in hepsi:
            print(f"{b['tarih']} ({b['sayi']}) [{b['konu']}] {b['baslik']}\n  {b['url']}\n  → {b['dosyalar']}")
        if not hepsi:
            print('İlgili başlık yok.')


if __name__ == '__main__':
    try:
        main()
    except BrokenPipeError:
        pass
