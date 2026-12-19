import json, re
r = json.load(open('/tmp/kul-d2.json'))
M = {}
def m(spec):
    for part in spec.split(';'):
        part = part.strip()
        if not part: continue
        i, *v = part.split(' ')
        d = k = y = None
        for t in v:
            if t in ('a', 'b', 'c', 'ç', 'b+c'): d = t
            elif t.startswith('y'): y = t[1:]
            else: k = t
        M[int(i)] = (d, k, y)
m("15 a;36 a;42 a;44 a;92 a;104 10;118 a;119 a;158 30;263 25;266 25;283 15;285 30;286 b 15 y10;290 b 20 y10;298 20;305 15;308 b 25 y10")
m("312 25;320 20;327 b 40 y10;332 25;333 25;334 25;339 25;342 25;345 25;358 b 15 y10;361 b 15 y10;362 c 10;368 b 20 y10;375 b 20 y10;377 b 20 y10;383 b 20 y10;386 b 15 y10;387 b 15 y10")
m("389 b 30 y10;392 c 10;398 c 20;403 b 20 y10;404 b+c 20 y10;409 b 10 y5;411 b 10 y10;414 b 30 y10;423 b 10 y10;426 b 30 y10;435 b 15 y10;437 b 15 y10;438 b 15 y10;440 b 15 y10;447 b 30 y10;452 b 30 y10;453 b 30 y10;465 10")
m("471 50;482 5;489 5;492 5;493 5;498 5;505 10;510 10;516 5;533 10;544 15;551 15;552 35;553 40;554 35;555 25;568 c 10;569 c 10")
m("571 c 15;575 c 10;603 c 15;606 c 15;607 c 15;610 c 15;612 c 15;614 c 15;622 c 10;627 c 15;634 c 15;642 c 15;647 c 15;655 c 15;659 c 15;660 c 15;661 c 15;662 c 15")
m("663 c 15;664 c 15;665 c 15;683 20;691 30;737 15;739 15;745 25;749 20;790 15;792 15;807 25;808 25;957 b 25 y10;959 25;960 25;961 25;962 25")
m("966 25;977 35;988 a;1039 a;1041 a;1080 a;1081 a;1087 500;1104 ç;1291 ;1292 20;1293 20;1296 a;1297 a;1298 a;1299 a")
supheli = set(json.load(open('/tmp/supheli.json')))
DIP = {'(a)': 'a', '(b)': 'b', '(c)': 'c', '(ç)': 'ç', '(b)(c)': 'b+c', '': ''}
out, sorun = [], []
for i, x in enumerate(r):
    if x['sayfa'].endswith('31.png') and (i >= 1310 or not re.fullmatch(r'\d{12}', x['d'])): continue
    if not re.fullmatch(r'\d{12}', x['d']): sorun.append((i, x['gtip'])); continue
    if i in M:
        d, k, y = M[i]; d = d or ''; k = k or ''; y = y or ''
    elif i in supheli:
        sorun.append((i, x['d'], x['kiymet'], x['kiymet2'])); continue
    else:
        d = DIP.get(x['dipnot2'], None); k = x['kiymet2']; y = x['yas2']
        if d is None: sorun.append((i, 'dip', x['dipnot2'])); continue
    birim = '' if not k else ('Adet' if x['birim'].startswith('Ad') else 'Kilogram')
    if k and not re.fullmatch(r'\d+(\.\d{3})*', k): sorun.append((i, 'k', k)); continue
    out.append([x['d'], d, int(x['g1']), int(x['sivil']), int(x['deniz']), k, birim, y, int(x['sayfa'][-6:-4])])
print(len(out), 'sorun', sorun)
json.dump(out, open('/tmp/kul-son.json', 'w'), ensure_ascii=False)
import collections
print(collections.Counter(o[1] for o in out), collections.Counter(o[5] for o in out).most_common(20), collections.Counter(o[7] for o in out), collections.Counter(o[6] for o in out))
