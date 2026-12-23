"""Packs the pictures of the flight deck on their sheet (game/kit.js, table PK).
Run the game, type JSON.stringify(Kt.sizes) in the console, save the answer to a file, then:  python3 sheet.py sizes.json
Without it the game still works, but pictures may not all find a place."""
import json, sys, re, os
N = 4096
def pack(R, key):
    # maximal rectangles, best short side first
    free = [(0, 0, N, N)]; out = []
    for w, h in sorted(R, key=key, reverse=True):
        pw, ph = w + 8, h + 8
        pw += pw & 1; ph += ph & 1
        best = None
        for (x, y, fw, fh) in free:
            if pw <= fw and ph <= fh:
                s = (y + ph, min(fw - pw, fh - ph)) if MODE else (min(fw - pw, fh - ph), max(fw - pw, fh - ph))
                if best is None or s < best[0]: best = (s, x, y)
        if best is None: return None
        _, x, y = best; out.append((w, h, x, y)); nf = []
        for (a, b, c, d) in free:
            if x >= a + c or x + pw <= a or y >= b + d or y + ph <= b: nf.append((a, b, c, d)); continue
            if x > a: nf.append((a, b, x - a, d))
            if x + pw < a + c: nf.append((x + pw, b, a + c - x - pw, d))
            if y > b: nf.append((a, b, c, y - b))
            if y + ph < b + d: nf.append((a, y + ph, c, b + d - y - ph))
        nf = sorted(set(nf), key=lambda q: -q[2] * q[3]); free = []
        for q in nf:
            if not any(q[0] >= p[0] and q[1] >= p[1] and q[0] + q[2] <= p[0] + p[2] and q[1] + q[3] <= p[1] + p[3] for p in free): free.append(q)
    return out
R = [tuple(r) for r in json.load(open(sys.argv[1]))]
area = sum((w + 8) * (h + 8) for w, h in R)
print(len(R), 'pictures,', round(area / N / N, 3), 'of the sheet')
best = None
for MODE in (0, 1):
    for key in (lambda r: r[1], lambda r: r[0] * r[1], lambda r: max(r), lambda r: r[0] + r[1], lambda r: (min(r), max(r))):
        o = pack(R, key)
        if o:
            t = max(y + h for w, h, x, y in o)
            if best is None or t < best[0]: best = (t, o)
if not best: raise SystemExit('they do not fit: draw something with fewer pixels')
f = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'game', 'kit.js')
s = open(f).read()
s = re.sub(r'/\*PK\*/.*?/\*KP\*/', lambda m: '/*PK*/ ' + ', '.join(str(v) for q in best[1] for v in q) + ' /*KP*/', s, flags=re.S)
open(f, 'w').write(s)
print('filled up to', best[0])
