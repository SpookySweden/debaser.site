# Pictures on one sheet, plain words under each: python3 sheet.py out.png across file=words ...
import sys, glob
from PIL import Image, ImageDraw, ImageFont
out, across, rest = sys.argv[1], int(sys.argv[2]), [a.split('=', 1) for a in sys.argv[3:]]
ims = [Image.open(f).convert('RGB') for f, _ in rest]; w, h = ims[0].size; bar, gap = 56, 6; rows = (len(ims) + across - 1) // across
fonts = glob.glob('/usr/share/fonts/**/*Sans-Bold.ttf', recursive=True) + glob.glob('/usr/share/fonts/**/*.ttf', recursive=True); font = ImageFont.truetype(fonts[0], 34)
sheet = Image.new('RGB', (w * across + gap * (across - 1), (h + bar) * rows), (0, 0, 0)); d = ImageDraw.Draw(sheet)
for i, (im, (_, words)) in enumerate(zip(ims, rest)):
    x, y = (i % across) * (w + gap), (i // across) * (h + bar); sheet.paste(im, (x, y)); d.text((x + 16, y + h + 6), words, fill=(255, 216, 74), font=font)
sheet.save(out, optimize=True)
