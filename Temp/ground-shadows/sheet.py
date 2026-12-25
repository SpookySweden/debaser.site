# Pictures side by side: python3 sheet.py out.png scale "caption=file" ...  , rows parted by --
import sys
from PIL import Image, ImageDraw
out, s = sys.argv[1], int(sys.argv[2]); rows = [[]]
for a in sys.argv[3:]:
    if a == '--': rows.append([])
    else: rows[-1].append(a.split('=', 1))
W, H, B = 600 * s, 323 * s, 20; n = max(map(len, rows)); im = Image.new('RGB', (n * (W + 4), len(rows) * (H + B + 4)), (17, 19, 26)); d = ImageDraw.Draw(im)
for r, row in enumerate(rows):
    for c, (say, f) in enumerate(row):
        x, y = c * (W + 4), r * (H + B + 4); d.text((x + 6, y + 5), say, fill=(235, 230, 215)); im.paste(Image.open(f).convert('RGB').resize((W, H), Image.NEAREST), (x, y + B))
im.save(out, optimize=True)
