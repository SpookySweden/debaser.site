# How far two pictures differ: python3 diff.py a.png b.png ...
import sys
from PIL import Image, ImageChops
a = sys.argv[1:]
for p, q in zip(a[::2], a[1::2]):
    d = ImageChops.difference(Image.open(p).convert('RGB'), Image.open(q).convert('RGB')); m = [max(v) for v in d.getdata()]; n = len(m)
    print(p, q, 'cells that differ', round(100 * sum(v > 0 for v in m) / n, 3), '% by over 8:', round(100 * sum(v > 8 for v in m) / n, 3), '% most', max(m))
