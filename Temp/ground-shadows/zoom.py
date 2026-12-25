# A piece of some pictures, enlarged: python3 zoom.py out.png x y w h times file ...
import sys
from PIL import Image
x, y, w, h, s = map(int, sys.argv[2:7]); F = sys.argv[7:]; im = Image.new('RGB', ((w * s + 4) * min(3, len(F)), (h * s + 4) * ((len(F) + 2) // 3)))
for k, f in enumerate(F): im.paste(Image.open(f).convert('RGB').crop((x, y, x + w, y + h)).resize((w * s, h * s), Image.NEAREST), ((k % 3) * (w * s + 4), (k // 3) * (h * s + 4)))
im.save(sys.argv[1])
