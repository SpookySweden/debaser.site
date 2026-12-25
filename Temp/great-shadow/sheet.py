# A sheet of rows, each a word and pictures side by side: sheet.py out.png "word" a.png b.png [-- "word" c.png d.png ...]; the first row may be "heads" "h1" "h2"
import sys
from PIL import Image, ImageDraw, ImageFont
rows, row = [], []
for a in sys.argv[2:] + ['--']:
    if a == '--': rows.append(row); row = []
    else: row.append(a)
heads = rows.pop(0)[1:] if rows[0][0] == 'heads' else []
f = ImageFont.load_default(20); w = max(len(r) - 1 for r in rows) * 608 - 8; W = Image.new('RGB', (w, (30 if heads else 0) + len(rows) * 353), (10, 10, 12)); d = ImageDraw.Draw(W); y = 0
for k, h in enumerate(heads): d.text((k * 608 + 6, 4), h, (240, 210, 90), f)
y = 30 if heads else 0
for r in rows:
    d.text((6, y + 2), r[0], (230, 226, 215), f)
    for k, p in enumerate(r[1:]):
        im = Image.open(p).convert('RGB'); im = im.resize((600, 323), 1) if im.size != (600, 323) else im; W.paste(im, (k * 608, y + 26))
    y += 353
W.save(sys.argv[1])
