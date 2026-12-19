import json, sys, re, numpy as np
from PIL import Image, ImageOps
sys.argv = ['x']
exec(open('/home/claude/kaynak/kulcode/grid.py').read().split('rows_out = []')[0])
def oku(cell, wl, lang='eng'):
    c = np.where(cell < 150, 0, 255).astype('uint8')
    if (c == 0).mean() < 0.004: return ''
    im = ImageOps.expand(Image.fromarray(c).resize((c.shape[1] * 3, c.shape[0] * 3)), border=40, fill=255)
    im.save('/tmp/c.png')
    import subprocess
    return subprocess.run(['tesseract', '/tmp/c.png', '-', '--psm', '7', '-l', lang, '-c', 'tessedit_char_whitelist=' + wl], capture_output=True, text=True).stdout.strip()
r = json.load(open('/tmp/kul-d-birlesik.json'))
from collections import defaultdict
sayfa = defaultdict(list)
for i, x in enumerate(r): sayfa[x['sayfa']].append(i)
for path, idxs in sayfa.items():
    a = np.array(Image.open(path).convert('L'))
    hs = lines(a, 1, 0.25)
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
    rows = []
    for k in range(len(hs) - 1):
        y0, y1 = hs[k] + 9, hs[k + 1] - 9
        if y1 - y0 < 20: continue
        if (a[y0:y1, vs[0] + 6:vs[1] - 5] < 128).mean() < 0.01: continue
        rows.append((y0, y1))
    rows = rows[len(rows) - len(idxs):]
    for i, (y0, y1) in zip(idxs, rows):
        cell = lambda c: a[y0:y1, vs[c] + 12:vs[c + 1] - 12]
        r[i]['kiymet2'] = oku(cell(5), '0123456789.,')
        r[i]['yas2'] = oku(cell(7), '0123456789')
        r[i]['dipnot2'] = oku(cell(1), '()abcç', 'tur')
json.dump(r, open('/tmp/kul-d2.json', 'w'), ensure_ascii=False)
import collections
print(collections.Counter(x['kiymet2'] for x in r).most_common(30))
print(collections.Counter(x['yas2'] for x in r))
print(collections.Counter(x['dipnot2'] for x in r))
print('fark', [(i, x['kiymet'], x['kiymet2']) for i, x in enumerate(r) if x['kiymet'] != x['kiymet2']][:60])
