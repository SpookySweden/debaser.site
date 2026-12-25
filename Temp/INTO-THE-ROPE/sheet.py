"""The stills on one sheet: python3 Temp/INTO-THE-ROPE/sheet.py <folder of stills> <out.png>. Each galaxy two rows: unbent, bent; zoom 1, 4, 16, 48. The hairlines point at the one steered at."""
import sys
from PIL import Image
S, W, H, G = sys.argv[1], 600, 323, 4
o = Image.new("RGB", (4 * W + 3 * G, 8 * H + 7 * G + 3 * 10), (60, 60, 60))
for g in range(4):
    for r, n in enumerate(["unbent", "bent"]):
        for c, z in enumerate([1, 4, 16, 48]):
            im = Image.open(f"{S}/{g}-{z}-{n}.png").convert("RGB")
            if z > 1:
                for d in range(14, 22):
                    for a, b in ((d, 0), (-d, 0), (0, d), (0, -d)):
                        im.putpixel((W // 2 + a, H // 2 + b), (90, 255, 120))
            o.paste(im, (c * (W + G), (2 * g + r) * (H + G) + g * 10))
o.save(sys.argv[2], optimize=True)
