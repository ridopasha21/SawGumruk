#!/usr/bin/env python3
"""İthalatta gözetim tebliğlerinden GTİP → gözetim kuralı verisi üretir.

Kaynak: Cumhurbaşkanlığı Mevzuat Bilgi Sistemi'ndeki (mevzuat.gov.tr) konsolide
"İthalatta Gözetim Uygulanmasına İlişkin Tebliğ" metinleri. Tablolar tarayıcıda
scripts/gozetim-tarayici.js ile çıkarılıp scripts/veri/gozetim/ altına yazılır;
bu betik onları okuyup data/gumruk/gozetim.json dosyasını üretir.

Kullanım:
  python3 scripts/import-gozetim.py --kontrol 2026-12-17

Kurallar:
- Mevzuat Bilgi Sistemi'nde listelenen ama başka bir yürürlükteki gözetim tebliğinin
  açıkça yürürlükten kaldırdığı tebliğler alınmaz (çıkarma anında yapılır).
- Kıymet, birim ve koşul tebliğde nasıl yazıyorsa öyle alınır; eksik değer tahmin edilmez.
- Konsolide metinde tablosu okunamayan tebliğler aşağıdaki EKLER sözlüğünde,
  her biri için kaynak belirtilerek elle girilmiştir.
"""
import argparse, datetime as dt, json, re
from pathlib import Path

KOK = Path(__file__).resolve().parent.parent
VERI = KOK / 'scripts' / 'veri' / 'gozetim'
CIKTI = KOK / 'data' / 'gumruk' / 'gozetim.json'
MBS = 'https://www.mevzuat.gov.tr/mevzuat?MevzuatNo={}&MevzuatTur=9&MevzuatTertip=5'

# Kayıt merkezleri (2022/1 EK 1 tablosunun ikinci sütunu, kısaltmasız)
ITKIB = 'İstanbul Tekstil ve Konfeksiyon İhracatçı Birlikleri Genel Sekreterliği'
MERKEZ = {
    'A': ITKIB + ', Akdeniz İhracatçı Birlikleri Genel Sekreterliği',
    'E': ITKIB + ', Ege İhracatçı Birlikleri Genel Sekreterliği',
    'O': ITKIB + ', Orta Anadolu İhracatçı Birlikleri Genel Sekreterliği',
    'I': ITKIB,
}

# Konsolide metinde tablosu bulunmayan veya ayrı ek dosyasında duran tebliğler.
EKLER = {
    '2024/4': dict(tur='kiymet', birim='kg-brut', kaynakNotu='Tablo Resmî Gazete 16.05.2024/32548 metninde görüntü olarak yayımlanmış; oradan okundu.',
                   ek='https://www.resmigazete.gov.tr/eskiler/2024/05/20240516-5.htm',
                   kurallar=[('6806.10.00.00.11', '2,5', ''), ('6806.10.00.00.12', '2,5', '')]),
    '2006/21': dict(tur='kiymet', birim='ton-brut', kiymet='CIF', kaynakNotu='Konsolide metin PDF; tablo Resmî Gazete 21.12.2006/26383 PDF’inden okundu.',
                    ek='https://www.resmigazete.gov.tr/eskiler/2006/12/20061221-7.pdf',
                    muafiyet='(2) Bir gümrük beyannamesi kapsamında ilgili gümrük tarife istatistik pozisyonundan brüt 20 kilogramdan daha az miktarda yapılacak olan ithalat, CIF kıymetine bakılmaksızın gözetim uygulamasından muaftır.',
                    kurallar=[('4823.70.10.00.00', '1.100', 'Yumurta ambalajlamada kullanılan kalıplanmış tepsiler ve kutular')]),
    '2007/4': dict(tur='kiymet', birim='kg-brut', kiymet='CIF', kaynakNotu='EK I konsolide metinde ayrı Word dosyası; liste Resmî Gazete 10.01.2007/26399 metninden okundu.',
                   ek='https://www.resmigazete.gov.tr/eskiler/2007/01/20070110-6.htm',
                   kurallar=[(k, v, '') for k, v in [
                       ('7323.10.00.00.00', '2,5'), ('7323.91.00.00.00', '6'), ('7323.92.00.00.00', '6'), ('7323.93.10.00.00', '8'),
                       ('7323.93.90.00.00', '8'), ('7323.94.10.00.00', '7'), ('7323.94.90.00.00', '7'), ('7323.99.10.00.00', '7'),
                       ('7323.99.91.00.00', '7'), ('7323.99.99.00.00', '7'), ('8215.10.20.00.11', '20'), ('8215.10.20.00.19', '20'),
                       ('8215.10.30.00.00', '8'), ('8215.10.80.00.00', '20'), ('8215.20.10.00.00', '8'), ('8215.20.90.00.00', '8'),
                       ('8215.91.00.10.00', '8'), ('8215.91.00.90.11', '20'), ('8215.91.00.90.19', '20'), ('8215.99.10.10.00', '7'),
                       ('8215.99.10.90.00', '8'), ('8215.99.90.10.00', '7'), ('8215.99.90.90.00', '8')]]),
    '2004/15': dict(tur='kiymet', birim='ton-brut', kiymet='CIF', kaynakNotu='Kıymet tabloda değil, 2 nci maddenin metninde (Değişik: RG-11/5/2023-32187).',
                    kurallar=[('6802.23', '500', ''), ('6802.93', '500', ''), ('6802.99', '500', '')]),
    '2004/5': dict(tur='belge', kaynakNotu='Kapsam 2 nci maddenin metninde; kıymet eşiği yok.',
                   kurallar=[('70.13', None, 'Sofra, mutfak, tuvalet, yazıhane, ev tezyinatı ve benzeri işler için cam eşya')]),
    '2004/4': dict(tur='belge', kaynakNotu='Kapsam 2 nci maddenin metninde (Değişik: RG-31/12/2004-25687); kıymet eşiği yok.',
                   kurallar=[('3802.90.00.90.13', None, 'Ağartma toprağı-Asit aktivasyonlu killer')]),
    '2011/8': dict(tur='kiymet', birim='adet', kiymet='CIF', kurallar=[
        ('8528.72.20.00.00', '45', 'Ekran köşegen uzunluğu 35 cm’yi geçmeyenler'),
        ('8528.72.20.00.00', '90', 'Ekran köşegen uzunluğu 35 cm’yi geçen fakat 45 cm’yi geçmeyenler'),
        ('8528.72.40.00.00', '140', 'Ekran köşegen uzunluğu 45 cm’yi geçen fakat 55 cm’yi geçmeyenler'),
        ('8528.72.40.00.00', '170', 'Ekran köşegen uzunluğu 55 cm’yi geçen fakat 65 cm’yi geçmeyenler'),
        ('8528.72.40.00.00', '230', 'Ekran köşegen uzunluğu 65 cm’yi geçen fakat 75 cm’yi geçmeyenler'),
        ('8528.72.60.00.00', '275', 'Ekran köşegen uzunluğu 75 cm’yi geçen fakat 92 cm’yi geçmeyenler'),
        ('8528.72.60.00.00', '415', 'Ekran köşegen uzunluğu 92 cm’yi geçen fakat 101 cm’yi geçmeyenler'),
        ('8528.72.60.00.00', '435', 'Ekran köşegen uzunluğu 101 cm’yi geçen fakat 105 cm’yi geçmeyenler'),
        ('8528.72.80.00.00', '470', 'Ekran köşegen uzunluğu 105 cm’yi geçen fakat 110 cm’yi geçmeyenler'),
        ('8528.72.80.00.00', '550', 'Ekran köşegen uzunluğu 110 cm’yi geçenler')]),
    '2018/7': dict(tur='kiymet', kurallar=[
        ('8512.30.90.00.11', '10', '', 'kg'), ('8512.30.90.00.12', '10', '', 'kg'), ('8512.30.90.00.19', '40', '', 'kg'),
        ('8517.69.10.00.00', '100', '', 'kg'), ('8517.69.20.00.00', '100', '', 'kg'), ('8531.10.30.00.19', '25', '', 'adet')]),
    '2020/9': dict(tur='kayit', kaynakNotu='EK 1 listesi Mevzuat Bilgi Sistemi’ndeki ek dosyadan okundu.',
                   merkez=ITKIB, ek='https://www.mevzuat.gov.tr/mevzuatmetin/yonetmelik/9.5.36094-EK.docx'),
    '2022/1': dict(tur='kayit', kaynakNotu='EK 1 listesi Mevzuat Bilgi Sistemi’ndeki ek dosyadan okundu.',
                   ek='https://www.mevzuat.gov.tr/mevzuatmetin/yonetmelik/9.5.39126-Ek.docx',
                   muafiyet='(2) Ek-1’deki tablodaki ürünlerin 4458 sayılı Gümrük Kanununun 168 ila 171 inci maddeleri kapsamında serbest dolaşıma girmesi halinde bu Tebliğ hükümleri uygulanmaz.'),
}
# Kıymet eşiği olmayan, gözetim belgesini her ithalatta arayan tebliğler (tabloları B satırı olarak gelir)
BELGE = {'2021/4', '2013/7', '2008/10', '2008/4', '2008/5', '2004/9'}
NOTLAR = {
    '2021/4': 'Başvuruya Tarım ve Orman Bakanlığının gözetim belgesine uygunluk veya kapsam dışı yazısı eklenir.',
    '2005/14': 'İran menşeli 7009.91 ürünlerinde, bu ülkeye miktar kısıtlaması yürürlükte olduğu sürece gözetim belgesi aranmaz, ithal lisansı aranır.',
    '2020/9': 'Kayıt belgesi “ithalat.ebirlik.org” üzerinden alınır; numarası beyannamenin 44 nolu kutusuna yazılır.',
    '2022/1': 'Kayıt belgesi “ithalat.ebirlik.org” üzerinden alınır; numarası beyannamenin 44 nolu kutusuna yazılır.',
}
for _t in ('2018/3', '2018/10', '2018/11', '2018/12'):
    NOTLAR[_t] = 'Tebliğe göre dolaşım belgesi eşliğinde ithal edilen ve AB üyesi ülke menşeli eşyada gözetim belgesi aranmaz.'
# Konsolide metinde yürürlük maddesi okunamayan tebliğler için yürürlük ifadesi
YURURLUK = {'2006/21': 'Bu Tebliğ yayımı tarihini takip eden 15 inci gün yürürlüğe girer'}

KOSUL = re.compile(r'yalnız|sadece|hariç|münhasır|kW|ekran', re.I)


def kod(s):
    """'8708.99.93.99.17', '73.06', '9603.40', '42. fasıl' → rakam öneki."""
    s = s.strip()
    m = re.match(r'^(\d{2})\.\s*fasıl', s, re.I)
    if m: return m.group(1)
    m = re.match(r'^(\d{2})\.(\d{2})(?!\d|\.\d)', s)
    if m: return m.group(1) + m.group(2)
    m = re.match(r'^(\d{4}(?:\.\d{2}){0,4})', s)
    return m.group(1).replace('.', '') if m else None


def sayi(s):
    """Türkçe sayı yazımı: nokta binlik, virgül ondalık."""
    s = s.strip().rstrip('*').strip()
    if not re.fullmatch(r'[\d.,]+', s): return None
    t = s.replace('.', '').replace(',', '.')
    if '.' in t: t = t.rstrip('0').rstrip('.')
    return t


def birim(s):
    s = (s or '').strip()
    yildiz = '*' in s or 'brüt' in s.lower()
    b = s.lower().replace('*', '').replace('brüt', '').strip()
    b = {'kilogram': 'kg', 'kg': 'kg', 'ton': 'ton', 'adet': 'adet', 'm2': 'm2', 'm3': 'm3', '': 'kg' if 'brüt' in s.lower() else ''}.get(b, b)
    if b in ('kg', 'ton') and yildiz: return b + '-brut'
    return b or None


def deger_birim(v, varsayilan):
    """'11.000 (ABD Doları/Ton*)' veya '2,5 $/Kg' gibi hücrelerden değer ve birim."""
    v = v.strip()
    m = re.match(r'^([\d.,]+)\s*\(\s*(?:ABD\s*)?Dolar[ıi]?\s*/\s*([^)]+)\)\s*\*?$', v, re.I) or re.match(r'^([\d.,]+)\s*\$\s*/\s*(\w+\*?)$', v)
    if m: return sayi(m.group(1)), birim(m.group(2))
    return sayi(v), varsayilan


def tarih(s):
    d, m, y = (int(x) for x in s.split('/'))
    return dt.date(y, m, d)


def yururluk(rg, metin):
    if not metin: return None
    m = re.search(r'(\d{1,2}/\d{1,2}/\d{4}) tarihinde', metin)
    if m: return tarih(m.group(1))
    if re.search(r'yayım\w* tarihinde', metin): return rg
    for desen, gun in ((r'otuzuncu gün|30 uncu gün|otuz gün sonra', 30), (r'15 inci gün', 15), (r'10 uncu gün', 10)):
        if re.search(desen, metin): return rg + dt.timedelta(days=gun)
    return None


def sayi_rg(s):
    """'33124 4.Mükerrer' ve '33124 (4. Mükerrer)' → '33124 (4. Mükerrer)'."""
    s = re.sub(r'\s+', ' ', s.strip())
    m = re.match(r'^(\d+)\s*\(?\s*(?:(\d+)\s*\.\s*)?Mükerrer\s*\)?$', s)
    if m: return m.group(1) + ' (' + (m.group(2) + '. ' if m.group(2) else '') + 'Mükerrer)'
    return s


def oku_tablolar():
    tebligler, satirlar, cur = {}, [], None
    for line in (VERI / 'tablolar.txt').read_text(encoding='utf-8').splitlines():
        p = line.split('|')
        if p[0] == 'T':
            tno = p[1]
            if tno in tebligler: cur = None; continue  # aynı tebliğin ikinci Mevzuat kaydı (2024/13)
            cur = tno
            tebligler[tno] = dict(no=int(p[2]), rg=p[3], sayi=sayi_rg(p[4]), yur=p[5], degisiklik=p[6], kaldirdigi=p[7], birim=p[8], basliklar=[])
        elif cur and p[0] == 'H':
            tebligler[cur]['basliklar'].append(line[2:])
        elif cur and p[0] in ('R', 'B'):
            satirlar.append((cur, p[0], p[1:]))
    return tebligler, satirlar


def oku_muafiyet():
    out = {}
    for line in (VERI / 'muafiyet.txt').read_text(encoding='utf-8').splitlines():
        tno, cif, muaf, _ = (line.split('|') + ['', '', ''])[:4]
        out[tno] = dict(cif=bool(cif), muafiyet=muaf.strip())
    return out


def tgtc_kodlari():
    js = (KOK / 'data' / 'tgtc-kodlari.js').read_text(encoding='utf-8')
    veri = re.search(r'"([^"]+)"', js).group(1)
    kodlar = set()
    for grup in veri.split('|'):
        bas, son = grup.split(':')
        kodlar.update(bas + x for x in son.split(','))
    return kodlar


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--kontrol', required=True, help='Kaynağın kontrol edildiği gün (YYYY-AA-GG)')
    a = ap.parse_args()

    tebligler, satirlar = oku_tablolar()
    muaf = oku_muafiyet()
    tgtc = tgtc_kodlari()
    kurallar, uyarilar = [], []
    ek_degisiklik = {}  # ek listelerdeki (Ek satır/Değişik satır: RG-…) tarihleri

    def ekle(k, tno, deger, br, kosul='', haric=()):
        if not k: uyarilar.append(f'{tno}: kod okunamadı'); return
        kurallar.append([k, tno, deger, br, kosul, sorted(set(haric)) or 0])

    for tno, tur, p in satirlar:
        t = tebligler[tno]
        if tno in EKLER and EKLER[tno].get('kurallar'): continue
        varsayilan = birim(t['birim'])
        if not varsayilan:
            m = re.search(r'Dolar[ıi]?\s*/\s*([^)\s]+)', ' '.join(t['basliklar']), re.I)
            varsayilan = birim(m.group(1)) if m else None
        if tur == 'B':
            hucre = [x.strip() for x in p[0].split('¦')]
            if tno in BELGE:
                ekle(kod(hucre[0]), tno, None, None, hucre[1] if len(hucre) > 1 and KOSUL.search(hucre[1]) else '')
            else:
                d, b = deger_birim(hucre[-1], varsayilan)
                ekle(kod(hucre[0]), tno, d, b, hucre[1] if KOSUL.search(hucre[1]) else '')
            continue
        ham, deger, aciklama = (p + ['', '', ''])[:3]
        haric = []
        if ham.startswith('~'):
            ham = ham[1:]
            m = re.search(r'\(([^)]*)hariç\)', ham)
            if m: haric = [x.replace('.', '') for x in re.findall(r'\d{4}(?:\.\d{2})+', m.group(1))]
        d, b = deger_birim(deger, varsayilan)
        if aciklama and len(aciklama) >= 219: aciklama = aciklama.rstrip() + '…'
        ekle(kod(ham), tno, d, b, aciklama if KOSUL.search(aciklama or '') else '', haric)

    for tno, e in EKLER.items():
        if tno == '2020/9':
            for s in (VERI / 'kayit-2020-9.txt').read_text(encoding='utf-8').split('\n'):
                if s.strip(): ekle(kod(s), tno, None, None, '')
                ek_degisiklik.setdefault(tno, set()).update(re.findall(r'RG-(\d{1,2}/\d{1,2}/\d{4})', s))
        elif tno == '2022/1':
            onceki = ''
            for s in (VERI / 'kayit-2022-1.txt').read_text(encoding='utf-8').split('\n'):
                if not s.strip(): continue
                ek_degisiklik.setdefault(tno, set()).update(re.findall(r'RG-(\d{1,2}/\d{1,2}/\d{4})', s))
                m = re.search(r':([AEOI])$', s)
                if m: onceki = m.group(1)
                ekle(kod(s), tno, None, None, '@' + onceki)
        elif e.get('kurallar'):
            for r in e['kurallar']:
                ekle(kod(r[0]), tno, sayi(r[1]) if r[1] else None, birim(r[3]) if len(r) > 3 else e.get('birim'), r[2])

    # Aynı satır tabloda birleştirilmiş hücre yüzünden iki kez gelebilir
    tekil, gorulen = [], set()
    for k in kurallar:
        anahtar = json.dumps(k, ensure_ascii=False)
        if anahtar not in gorulen: gorulen.add(anahtar); tekil.append(k)
    kurallar = sorted(tekil, key=lambda k: (k[0], k[1]))

    tgtc_disi = []
    for k in kurallar:
        var = k[0] in tgtc if len(k[0]) == 12 else any(c.startswith(k[0]) for c in tgtc)
        if not var: tgtc_disi.append(k[0])
        k.append(0 if var else 1)

    cikti_teblig = {}
    kullanilan = {k[1] for k in kurallar}
    for tno, t in tebligler.items():
        if tno not in kullanilan: uyarilar.append(f'{tno}: kural yok'); continue
        rg = dt.datetime.strptime(t['rg'], '%d.%m.%Y').date()
        e = EKLER.get(tno, {})
        m = muaf.get(tno, {})
        basliklar = ' '.join(t['basliklar'])
        yur = yururluk(rg, t['yur'] or YURURLUK.get(tno, ''))
        degisiklik = sorted({tarih(x) for x in t['degisiklik'].split(',') if x} | {tarih(x) for x in ek_degisiklik.get(tno, ())})
        tur = e.get('tur') or ('belge' if tno in BELGE else 'kiymet')
        kayit = dict(
            no=t['no'], url=MBS.format(t['no']), rg=rg.isoformat(), sayi=t['sayi'],
            yururluk=yur.isoformat() if yur else None,
            sonDegisiklik=degisiklik[-1].isoformat() if degisiklik else None,
            tur=tur,
        )
        if tur == 'kiymet': kayit['kiymet'] = 'CIF' if (e.get('kiymet') == 'CIF' or m.get('cif') or 'CIF' in basliklar) else 'gümrük'
        if e.get('muafiyet') or m.get('muafiyet'): kayit['muafiyet'] = e.get('muafiyet') or m['muafiyet']
        if NOTLAR.get(tno): kayit['not'] = NOTLAR[tno]
        if e.get('kaynakNotu'): kayit['kaynakNotu'] = e['kaynakNotu']
        if e.get('ek'): kayit['ek'] = e['ek']
        if e.get('merkez'): kayit['merkez'] = e['merkez']
        if tno == '2022/1': kayit['merkezler'] = MERKEZ
        if t['kaldirdigi']: kayit['kaldirdigi'] = t['kaldirdigi'].split(',')
        cikti_teblig[tno] = kayit
    for tno in EKLER:
        if tno not in tebligler: uyarilar.append(f'{tno}: tablolar.txt içinde başlık yok')

    eksik_birim = [k for k in kurallar if cikti_teblig.get(k[1], {}).get('tur') == 'kiymet' and (not k[2] or not k[3])]
    for k in eksik_birim: uyarilar.append(f'{k[1]} {k[0]}: değer veya birim eksik ({k[2]}, {k[3]})')

    veri = dict(
        meta=dict(
            kaynak='Cumhurbaşkanlığı Mevzuat Bilgi Sistemi, İthalatta Gözetim Uygulanmasına İlişkin Tebliğler (konsolide metin)',
            url='https://www.mevzuat.gov.tr/',
            kontrol=a.kontrol,
            tebligSayisi=len(cikti_teblig), kuralSayisi=len(kurallar), tgtcDisi=len(set(tgtc_disi)),
            alanlar=['kod', 'teblig', 'deger', 'birim', 'kosul (@X: kayıt merkezi)', 'haric', 'tgtcDisi'],
            not_='Yalnız Mevzuat Bilgi Sistemi’nde yürürlükte görünen tebliğler alınmıştır. Kıymet, birim ve koşullar tebliğde yazdığı gibidir. Listede olmamak gözetim olmadığı anlamına gelmez; TARA’dan da kontrol edilmelidir.',
        ),
        tebligler=cikti_teblig,
        kurallar=kurallar,
    )
    CIKTI.write_text(json.dumps(veri, ensure_ascii=False, separators=(',', ':')) + '\n', encoding='utf-8')
    print(f'{len(cikti_teblig)} tebliğ, {len(kurallar)} kural, TGTC dışı {len(set(tgtc_disi))} kod → {CIKTI.relative_to(KOK)} ({CIKTI.stat().st_size} bayt)')
    for u in uyarilar: print('UYARI', u)


if __name__ == '__main__':
    main()
