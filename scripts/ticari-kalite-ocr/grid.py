# 2026/21 Ticari Kalite Tebliği ekleri (RG 31.12.2025 M4, taranmış): sayfa görüntüsünde tablo çizgilerini bulur, GTİP hücresini satır satır okur.
# Kullanım: pdfimages -png -f 9 -l 120 20251231M4-68.pdf img/i ; CETVEL=cetvel.txt python3 grid.py img/i-*.png > sonuc.json
# Okunan her kod görüntüyle ayrıca karşılaştırılmalıdır (aynı alt pozisyonda iki geçerli kod karışabilir: 0709.99.90.00.11/14).
import sys, re, json, subprocess, numpy as np
from PIL import Image, ImageOps
import os
# 2026 cetvelindeki 12 haneli kodlar, satır başına bir kod (CETVEL ortam değişkeni)
CET = set(open(os.environ.get('CETVEL', 'cetvel.txt')).read().split())
PRE = set(c[:n] for c in CET for n in (4, 6, 8, 10))
def ocr(img, wl=None, psm=6, lang='eng'):
    import os; f = '/tmp/tk/c%d.png' % os.getpid(); img.save(f)
    cmd = ['tesseract', f, '-', '--psm', str(psm), '-l', lang]
    if wl: cmd += ['-c', 'tessedit_char_whitelist=' + wl]
    return subprocess.run(cmd, capture_output=True, text=True).stdout
def gruplar(idx, gap=6):
    out = []
    for i in idx:
        if out and i - out[-1][-1] <= gap: out[-1].append(int(i))
        else: out.append([int(i)])
    return [(g[0], g[-1]) for g in out]
def kodlar(t):
    t = t.replace(' ', '').replace(',', '.')
    s = re.findall(r'\d[\d.]*\d', t)
    return s
def gecerli(s):
    d = re.sub(r'\D', '', s)
    if len(d) == 12: return d in CET
    if len(d) in (4, 6, 8, 10): return d in PRE
    return False
def isle(path, aci):
    im = Image.open(path).convert('L').rotate(aci, expand=True, fillcolor=255)
    a = np.array(im) < 128
    H, W = a.shape
    dv = a.copy()
    for k in (1, 2, 3, 4): dv[k:] |= a[:-k]; dv[:-k] |= a[k:]
    rows = np.where(dv.sum(1) > 0.6 * W)[0]
    hl = gruplar(rows)
    if len(hl) < 2: return ({'sayfa': path, 'hata': 'tablo yok'})
    top, bot = hl[0][0], hl[-1][1]
    dh = a[top:bot].copy()
    for k in (1, 2, 3, 4): dh[:, k:] |= a[top:bot, :-k]; dh[:, :-k] |= a[top:bot, k:]
    cols = np.where(dh.sum(0) > 0.7 * (bot - top))[0]
    vl = gruplar(cols)
    if len(vl) < 5: return ({'sayfa': path, 'hata': 'sütun %d' % len(vl)})
    # Tablonun alt sınırı: sol kenar çizgisinin bittiği yer (son yatay çizgi eğik olabilir)
    kenar = a[:, max(vl[0][0] - 4, 0):vl[0][1] + 5].any(1)
    y = top
    while y + 1 < H and (kenar[y + 1] or kenar[min(y + 6, H - 1)]): y += 1
    bot = max(bot, y)
    gx0, gx1 = vl[1][1] + 4, vl[2][0] - 4
    mx0, mx1 = vl[2][1] + 4, vl[3][0] - 4
    nx0, nx1 = vl[0][1] + 4, vl[1][0] - 4
    # GTİP sütunundaki yatay çizgiler
    band = a[max(top - 3, 0):bot + 4, gx0:gx1]
    dil = band.copy()
    for k in (1, 2, 3): dil[k:] |= band[:-k]; dil[:-k] |= band[k:]
    hrow = np.where(dil.mean(1) > 0.9)[0] + max(top - 3, 0)
    hg = gruplar(hrow, 8)
    if not hg or hg[-1][1] < bot - 15: hg.append((bot, bot))
    bas = Image.fromarray(np.where(a[:top], 0, 255).astype('uint8'))
    baslik = ocr(bas.resize((bas.width // 2, bas.height // 2)) if bas.height > 40 else bas, None, 6, 'tur') if top > 60 else ''
    satirlar = []
    for (y0a, y0b), (y1a, y1b) in zip(hg, hg[1:]):
        y0, y1 = y0b + 4, y1a - 4
        if y1 - y0 < 15: continue
        c = a[y0:y1, gx0:gx1]
        if c[:, 8:-8].mean() < 0.003: satirlar.append({'y': [int(y0), int(y1)], 'kod': [], 'bos': True}); continue
        bulunan, ham = [], []
        c = c[:, 8:-8]
        ink = np.where(c.sum(1) > 8)[0]
        for la, lb in gruplar(ink, 10):
            if lb - la < 14: continue
            sat = c[max(0, la - 3):lb + 4]
            g = ImageOps.expand(Image.fromarray(np.where(sat, 0, 255).astype('uint8')), border=25, fill=255)
            sec = None
            for k in (1, 2):
                gg = g.resize((g.width * k, g.height * k)) if k > 1 else g
                for psm in (7, 13, 8):
                    t = ocr(gg, '0123456789.', psm)
                    ks = kodlar(t)
                    if ks and all(gecerli(x) for x in ks): sec = (ks, t); break
                    if sec is None and ks: sec = (ks, t)
                if sec and all(gecerli(x) for x in sec[0]): break
            if sec: bulunan += sec[0]; ham.append(sec[1].strip())
        ham = ' | '.join(ham)
        m = a[y0:y1, mx0:mx1]
        madde = ocr(ImageOps.expand(Image.fromarray(np.where(m, 0, 255).astype('uint8')), border=20, fill=255), None, 6, 'tur').strip().replace('\n', ' ') if m.mean() > 0.003 else ''
        no = re.sub(r'\D', '', ocr(ImageOps.expand(Image.fromarray(np.where(a[y0:y1, nx0:nx1], 0, 255).astype('uint8')), border=20, fill=255), '0123456789', 6)) if a[y0:y1, nx0:nx1].mean() > 0.003 else ''
        satirlar.append({'y': [int(y0), int(y1)], 'no': no, 'kod': bulunan, 'gecerli': [gecerli(k) for k in bulunan], 'ham': ham.strip(), 'madde': madde})
    return {'sayfa': path, 'aci': aci, 'baslik': baslik.strip(), 'satirlar': satirlar}
out = []
for path in sys.argv[1:]:
    sec = []
    acilar = [-90, 90, -89.5, -90.5, -89, -91, 89.5, 90.5]
    for aci in acilar:
        if aci not in (-90, 90) and any(t[0] >= 10 for t in sec): break
        r = isle(path, aci)
        r = r[0] if isinstance(r, tuple) else r
        puan = sum(1 for x in r.get('satirlar', []) if x.get('kod') and all(x['gecerli'])) * 10 + sum(1 for x in r.get('satirlar', []) if re.search('Madde|Diğer|olanlar', x.get('madde') or ''))
        sec.append((puan, r))
    p, r = max(sec, key=lambda t: t[0])
    out.append(r)
    print(path, r.get('aci'), p, file=sys.stderr, flush=True)
json.dump(out, sys.stdout, ensure_ascii=False)
