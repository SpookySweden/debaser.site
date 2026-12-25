# A sheet out of single pictures: python3 sheet.py out.png columns label=file ...
import sys
from PIL import Image, ImageDraw
out, cols, items = sys.argv[1], int(sys.argv[2]), [a.split('=', 1) for a in sys.argv[3:]]
pics = [(l, Image.open(f).convert('RGB')) for l, f in items]; w, h = pics[0][1].size; rows = -(-len(pics) // cols); pad, top = 6, 18
S = Image.new('RGB', (cols * (w + pad), rows * (h + top + pad)), (40, 40, 40)); d = ImageDraw.Draw(S)
for k, (l, p) in enumerate(pics): x, y = (k % cols) * (w + pad), (k // cols) * (h + top + pad); d.text((x + 4, y + 3), l, fill=(255, 255, 255)); S.paste(p, (x, y + top))
S.save(out)
