"""A sheet of pictures with labels: sheet.py out.png cols width label=file ..."""
import sys
from PIL import Image, ImageDraw, ImageFont
out, cols, wide = sys.argv[1], int(sys.argv[2]), int(sys.argv[3])
items = [a.split('=', 1) for a in sys.argv[4:]]
ims = [Image.open(f).convert('RGB') for _, f in items]
tall = round(wide * ims[0].height / ims[0].width)
size = max(20, wide // 18)
try: font = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', size)
except OSError: font = ImageFont.load_default(size)
bar = int(size * 1.5)
sheet = Image.new('RGB', (cols * wide, -(-len(ims) // cols) * (tall + bar)), 'black')
d = ImageDraw.Draw(sheet)
for n, (im, (label, _)) in enumerate(zip(ims, items)):
    x, y = n % cols * wide, n // cols * (tall + bar)
    sheet.paste(im.resize((wide, tall), Image.LANCZOS), (x, y + bar))
    d.text((x + 8, y + size * .2), label, font=font, fill='white')
sheet.save(out)
