# The bar beside now, cell for cell, twice as large: python3 beside.py out.png "bar-ball1.png now-ball.png" ...   (pairs, a row each; bar left. The bar is 480 cells wide, a picture here 600: its middle 480 are shown.)
import sys
from PIL import Image
rows = [r.split() for r in sys.argv[2:]]; S = Image.new('RGB', (1926, len(rows) * 546 - 6), (10, 10, 12))
for y, (a, b) in enumerate(rows):
    for x, p in enumerate((a, b)):
        i = Image.open(p).convert('RGB')
        if i.width > 480: i = i.crop(((i.width - 480) // 2, (i.height - 270) // 2, (i.width + 480) // 2, (i.height + 270) // 2))
        S.paste(i.resize((960, 540), Image.NEAREST), (x * 966, y * 546))
S.save(sys.argv[1])
