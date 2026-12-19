import json, re, sys
CETVEL = set(open('/home/claude/kaynak/kulcode/cetvel.txt').read().split())
r = json.load(open(sys.argv[1]))
r.sort(key=lambda x: (x['sayfa'][-6:-4],))  # sayfa sırası; sayfa içi sıra korunur (stable)
for x in r: x['d'] = re.sub(r'\D', '', x['gtip'])
def adaylar(d):
    c = set()
    for s in {d, d[:12], d[-12:], d[:-1] if len(d) == 13 else d}:
        if len(s) == 12:
            c.add(s)
            for k in '0123456789': c.add(k + s[1:]); c.add(s[0] + k + s[2:])
    if len(d) == 11:
        for i in range(12):
            for k in '0123456789': c.add(d[:i] + k + d[i:])
    return c
ok = [x['d'] if x['cetvelde'] else None for x in r]
for i, x in enumerate(r):
    if x['cetvelde']: x['durum'] = 'okundu'; continue
    once = next((ok[j] for j in range(i - 1, -1, -1) if ok[j]), '000000000000')
    sonra = next((ok[j] for j in range(i + 1, len(r)) if ok[j]), '999999999999')
    c = sorted(a for a in adaylar(x['d']) if a in CETVEL and once <= a <= sonra)
    if len(c) == 1: x['d'] = c[0]; x['durum'] = 'duzeltildi'; ok[i] = c[0]
    else: x['durum'] = 'belirsiz'; x['aday'] = c
json.dump(r, open('/tmp/kul-d-birlesik.json', 'w'), ensure_ascii=False)
import collections
print(collections.Counter(x['durum'] for x in r))
print([(x['sayfa'][-6:-4], x['gtip'], x.get('aday')) for x in r if x['durum'] == 'belirsiz'])
# sıra kontrolü
dd = [x['d'] for x in r if x['durum'] != 'belirsiz']
print('sırasız', [(a, b) for a, b in zip(dd, dd[1:]) if a > b][:10])
