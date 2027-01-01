# Pictures side by side on a dark ground, a word over each: python3 -I sheet.py out.png columns "word=file" ...
import sys
from PIL import Image, ImageDraw, ImageFont
out, cols, items = sys.argv[1], int(sys.argv[2]), [a.split('=', 1) for a in sys.argv[3:]]
P = [Image.open(f).convert('RGB') for _, f in items]; w, h = P[0].size; rows = -(-len(P) // cols)
S = Image.new('RGB', (cols * (w + 6) - 6, rows * (h + 26)), (14, 16, 20)); d = ImageDraw.Draw(S)
try: font = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', 14)
except Exception: font = ImageFont.load_default()
for k, p in enumerate(P):
    x, y = (k % cols) * (w + 6), (k // cols) * (h + 26); d.text((x + 6, y + 5), items[k][0], fill=(225, 225, 225), font=font); S.paste(p, (x, y + 24))
S.save(out)
