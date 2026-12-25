"""All rolls on one sheet: python3 rows.py <out.png> <columns> <cells wide> <today:new> [<today:new> ...]. Today above, new below; a grey bar between, a thicker one between ages."""
import sys, glob, os
from PIL import Image
out, cols, wide, pairs = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]), [p.split(":") for p in sys.argv[4:]]
of = lambda d: sorted(glob.glob(os.path.join(d, "[0-9]*.png")))
w, h = Image.open(of(pairs[0][-1])[0]).size
high = round(h * wide / w)
blocks = []
for p in pairs:
    lists = [of(d) for d in p]
    n = max(map(len, lists)); rows = -(-n // cols)
    b = Image.new("RGB", (cols * (wide + 3) - 3, rows * (len(p) * (high + 2) + 8)), (70, 70, 70))
    for k, l in enumerate(lists):
        for i, f in enumerate(l):
            im = Image.open(f).convert("RGB")
            if wide != w: im = im.resize((wide, high), Image.BOX)
            b.paste(im, ((i % cols) * (wide + 3), (i // cols) * (len(p) * (high + 2) + 8) + k * (high + 2)))
    blocks.append(b)
o = Image.new("RGB", (blocks[0].width, sum(b.height + 14 for b in blocks)), (150, 150, 150)); y = 0
for b in blocks: o.paste(b, (0, y)); y += b.height + 14
o.save(out, optimize=True)
