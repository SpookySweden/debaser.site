# The five heights one below the other, this drawer on the left, the bench's on the right: python3 Temp/round-ground/sheet.py      into docs/lanes/round-ground/stills/five.png
import os
from PIL import Image, ImageDraw
here = os.path.dirname(os.path.abspath(__file__)); out = os.path.join(here, 'out'); ups = [('400000', '400 km'), ('40000', '40 km'), ('4000', '4 km'), ('160', '160 m'), ('1.7', '1.7 m')]
sheet = Image.new('RGB', (1206, 5 * 329 + 22), (17, 19, 26)); d = ImageDraw.Draw(sheet); d.text((6, 5), 'ROUND GROUND', fill=(230, 226, 214)); d.text((612, 5), "THE BENCH'S OWN DRAWER, the same land, eye and inks", fill=(230, 226, 214))
for k, (u, say) in enumerate(ups):
    y = 22 + k * 329
    for x, n in ((0, 'five'), (606, 'bench')): sheet.paste(Image.open(os.path.join(out, f'{n}-{u}.png')), (x, y))
    d.text((6, y + 5), say, fill=(255, 255, 255))
sheet.save(os.path.join(here, '..', '..', 'docs/lanes/round-ground/stills/five.png'), optimize=True)
