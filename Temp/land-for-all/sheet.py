# Stills side by side, each twice as large: python3 sheet.py out.png columns still.png ...
import sys
from PIL import Image
o, c, f = sys.argv[1], int(sys.argv[2]), sys.argv[3:]; a = [Image.open(p).convert('RGB') for p in f]; w, h = a[0].size; s = 2 if w < 400 else 1
I = Image.new('RGB', (c * (w * s + 4), -(-len(a) // c) * (h * s + 4)))
for k, p in enumerate(a): I.paste(p.resize((w * s, h * s), 0), ((k % c) * (w * s + 4), (k // c) * (h * s + 4)))
I.save(o)
