import sys, numpy as np, subprocess, json, re
from PIL import Image
def lines(a, axis, frac):
    dark = (a < 160)
    s = dark.sum(axis=axis)
    L = s.shape[0]; other = a.shape[axis]
    idx = np.where(s > frac * other)[0]
    out = []
    for i in idx:
        if out and i - out[-1][-1] <= 8: out[-1].append(i)
        else: out.append([i])
    return [int(np.mean(g)) for g in out]
def ocr(img, wl=None, psm=7):
    img.save('/tmp/c.png')
    cmd = ['tesseract', '/tmp/c.png', '-', '--psm', str(psm), '-l', 'eng']
    if wl: cmd += ['-c', 'tessedit_char_whitelist=' + wl]
    return subprocess.run(cmd, capture_output=True, text=True).stdout.strip()
CETVEL = set(open('/home/claude/kaynak/kulcode/cetvel.txt').read().split())
from PIL import ImageOps
def gtip_oku(a, y0, y1, x0, x1):
    ilk = None
    for ml, mr in ((6, 5), (10, 5), (3, 3), (14, 8)):
        c = a[y0:y1, x0 + ml:x1 - mr]
        c = np.where(c < 150, 0, 255).astype('uint8')
        for k in (3, 2, 4):
            im = ImageOps.expand(Image.fromarray(c).resize((c.shape[1] * k, c.shape[0] * k)), border=30, fill=255)
            for psm in (7, 13):
                g = ocr(im, '0123456789.', psm).replace(' ', '')
                d = re.sub(r'\D', '', g)
                if re.fullmatch(r'\d{4}\.\d{2}\.\d{2}\.\d{2}\.\d{2}', g) and d in CETVEL: return g, True
                if len(d) == 12 and d in CETVEL: return d[:4] + '.' + d[4:6] + '.' + d[6:8] + '.' + d[8:10] + '.' + d[10:], True
                ilk = ilk or g
    return ilk, False
rows_out = []
for path in sys.argv[1:]:
    im = Image.open(path).convert('L'); a = np.array(im)
    hs = lines(a, 1, 0.25)   # horizontal lines: rows with many dark px
    if len(hs) < 3: continue
    band = (a[hs[len(hs)//3]:hs[-1]] < 160)
    cov = np.array([band[:, max(x - 2, 0):x + 3].any(axis=1).mean() for x in range(a.shape[1])])
    vs = []
    for x in np.where(cov > 0.85)[0]:
        if vs and x - vs[-1][-1] <= 8: vs[-1].append(int(x))
        else: vs.append([int(x)])
    vs = [int(np.mean(g)) for g in vs]
    if len(vs) != 9:
        sablon = [209, 446, 611, 775, 941, 1106, 1270, 1434, 1600]
        vs = [min((v for v in vs if abs(v - t) < 20), key=lambda v: abs(v - t), default=t) for t in sablon]
        print('sablon', path, vs, file=sys.stderr)
    for r in range(len(hs) - 1):
        y0, y1 = hs[r] + 9, hs[r + 1] - 9
        if y1 - y0 < 20: continue
        cells = [a[y0:y1, vs[c] + (6 if c == 0 else 12):vs[c + 1] - (5 if c == 0 else 12)] for c in range(8)]
        ink = [float((c < 128).mean()) for c in cells]
        if ink[0] < 0.01: continue
        g, ok = gtip_oku(a, y0, y1, vs[0], vs[1])
        if not g or not re.match(r'\d', g): continue  # başlık satırı
        dip = ocr(Image.fromarray(cells[1]).resize((cells[1].shape[1] * 3, cells[1].shape[0] * 3)), 'abcdefgh()*0123456789') if ink[1] > 0.004 else ''
        x = [ink[i] > 0.01 for i in (2, 3, 4)]
        txt = [ocr(Image.fromarray(cells[i]).resize((cells[i].shape[1] * 3, cells[i].shape[0] * 3)), None) if ink[i] > 0.004 else '' for i in (5, 6, 7)]
        rows_out.append({'sayfa': path, 'gtip': g, 'cetvelde': ok, 'dipnot': dip, 'g1': x[0], 'sivil': x[1], 'deniz': x[2], 'kiymet': txt[0], 'birim': txt[1], 'yas': txt[2]})
json.dump(rows_out, sys.stdout, ensure_ascii=False, indent=0)
