# Pictures side by side: python3 Temp/ball-map/sheet.py out.png columns scale a.png b.png ... (nearest cells, a thin dark line between)
import sys
from PIL import Image
out, cols, k = sys.argv[1], int(sys.argv[2]), float(sys.argv[3]); ims = [Image.open(p).convert('RGB') for p in sys.argv[4:]]
ims = [i.resize((round(i.width * k), round(i.height * k)), Image.NEAREST) for i in ims]; w = max(i.width for i in ims); h = max(i.height for i in ims); rows = -(-len(ims) // cols)
S = Image.new('RGB', (cols * w + (cols - 1) * 6, rows * h + (rows - 1) * 6), (10, 10, 12))
for n, i in enumerate(ims): S.paste(i, ((n % cols) * (w + 6), (n // cols) * (h + 6)))
S.save(out)
