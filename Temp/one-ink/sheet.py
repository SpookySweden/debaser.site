# Pictures side by side with a line of words over and beside them.
import sys, json
from PIL import Image, ImageDraw, ImageFont
o = json.loads(sys.argv[2]); P = [Image.open(p) for p in o['pics']]; w, h = P[0].size; c = o['cols']; r = len(P) // c
left = 90 if o['sides'] else 0; top = 26; S = Image.new('RGB', (left + c * (w + 4), top + r * (h + 4)), (18, 19, 24)); D = ImageDraw.Draw(S)
try: F = ImageFont.load_default(16)
except TypeError: F = ImageFont.load_default()
for i, p in enumerate(P): S.paste(p, (left + (i % c) * (w + 4), top + (i // c) * (h + 4)))
for i, t in enumerate(o['tops']): D.text((left + i * (w + 4) + 6, 4), t, fill=(225, 225, 225), font=F)
for i, t in enumerate(o['sides']): D.text((6, top + i * (h + 4) + 8), t, fill=(225, 225, 225), font=F)
S.quantize(256, dither=0).save(sys.argv[1], optimize=True)
