# Pictures beside each other, in their own size: python3 beside.py out.png "BEFORE" "NOW" a.png b.png [a2.png b2.png ...]
import sys
from PIL import Image, ImageDraw, ImageFont
out, names, files = sys.argv[1], sys.argv[2:4], sys.argv[4:]; ims = [Image.open(f).convert('RGB') for f in files]; w, h = ims[0].size
o = Image.new('RGB', (2 * w + 8, 28 + (h + 8) * (len(ims) // 2)), (12, 12, 14)); d = ImageDraw.Draw(o); font = ImageFont.load_default(20)
for k, n in enumerate(names): d.text((6 + k * (w + 8), 2), n, fill=(240, 240, 240), font=font)
for k, im in enumerate(ims): o.paste(im, ((k % 2) * (w + 8), 28 + (k // 2) * (h + 8)))
o.save(out)
