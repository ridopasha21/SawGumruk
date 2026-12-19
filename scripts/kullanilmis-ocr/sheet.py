import json, sys, numpy as np
from PIL import Image, ImageDraw
sys.argv = ['x']
src = open('/home/claude/kaynak/kulcode/grid.py').read().split('rows_out = []')[0]
exec(src)
r = json.load(open('/tmp/kul-d2.json')); s = json.load(open('/tmp/supheli.json'))
from collections import defaultdict
sayfa_satir = defaultdict(list)
for i, x in enumerate(r): sayfa_satir[x['sayfa']].append(i)
strips = []
for path, idxs in sayfa_satir.items():
    if not any(i in s for i in idxs): continue
    a = np.array(Image.open(path).convert('L'))
    hs = lines(a, 1, 0.25)
    rows = []
    for k in range(len(hs) - 1):
        y0, y1 = hs[k] + 9, hs[k + 1] - 9
        if y1 - y0 < 20: continue
        if (a[y0:y1, 215:440] < 128).mean() < 0.01: continue
        rows.append((hs[k], hs[k + 1]))
    rows = rows[len(rows) - len(idxs):]
    for i, (y0, y1) in zip(idxs, rows):
        if i in s: strips.append((i, Image.fromarray(a[y0 - 2:y1 + 2, 200:1610])))
per = 18
for b in range(0, len(strips), per):
    grp = strips[b:b + per]; W = 1410; H = sum(im.height + 4 for _, im in grp)
    sh = Image.new('L', (W + 80, H), 255); d = ImageDraw.Draw(sh); y = 0
    for i, im in grp:
        sh.paste(im, (80, y)); d.text((5, y + 10), str(i), fill=0); y += im.height + 4
    sh.save(f'/tmp/sheet{b // per}.png'); print(f'/tmp/sheet{b // per}.png', [i for i, _ in grp])
