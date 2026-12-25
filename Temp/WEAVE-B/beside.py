# The original on the left, ours on the right, whole; below each the same rope enlarged (a cut of 120 x 75 cells). python3 beside.py <out.png> <depth=ours.png[:cx,cy]> ...
import sys
from PIL import Image, ImageDraw, ImageFont
CUT = {1: (150, 60), 2: (125, 112), 3: (225, 100), 4: (205, 140), 5: (190, 112)}; font = ImageFont.load_default(26)
def cells(f): im = Image.open(f).convert('RGB'); return im.resize((384, im.height * 384 // im.width), 0)
rows = []
for v in sys.argv[2:]:
    k, f = v.split('='); k = int(k); f, _, at = f.partition(':'); a, b = cells(f'../../docs/lanes/web-fidelity/target/fall-{k}.png'), cells(f); mid = tuple(map(int, at.split(','))) if at else (192, 108)
    def near(im, c): x = max(0, min(im.width - 120, c[0] - 60)); y = max(0, min(im.height - 75, c[1] - 37)); return im.crop((x, y, x + 120, y + 75)).resize((960, 600), 0)
    s = Image.new('RGB', (1940, 40 + 540 + 20 + 600 + 20)); d = ImageDraw.Draw(s); d.text((8, 5), f'the original, depth {k}', (255, 210, 120), font); d.text((988, 5), 'threads of their own (B), at rest', (255, 210, 120), font)
    for i, (im, c) in enumerate(((a, CUT[k]), (b, mid))): s.paste(im.resize((960, im.height * 960 // 384), 0), (i * 980, 40)); s.paste(near(im, c), (i * 980, 600))
    rows.append(s)
o = Image.new('RGB', (1940, sum(r.height for r in rows))); y = 0
for r in rows: o.paste(r, (0, y)); y += r.height
o.save(sys.argv[1])
