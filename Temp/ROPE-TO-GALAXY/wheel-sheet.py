"""The stills on one sheet, four in a row, what each is under it: python3 wheel-sheet.py <folder> <out.png>"""
import json, sys
from PIL import Image, ImageDraw
S = sys.argv[1]; W = json.load(open(f"{S}/words.json")); a = Image.open(f"{S}/00.png"); w, h = a.size; C = 4; R = -(-len(W) // C)
o = Image.new("RGB", (C * (w + 6), R * (h + 18)), (45, 45, 45)); d = ImageDraw.Draw(o)
for i, t in enumerate(W):
    x, y = (i % C) * (w + 6), (i // C) * (h + 18)
    o.paste(Image.open(f"{S}/{i:02d}.png").convert("RGB"), (x, y)); d.text((x + 4, y + h + 3), t, fill=(255, 255, 255))
o.save(sys.argv[2], optimize=True)
