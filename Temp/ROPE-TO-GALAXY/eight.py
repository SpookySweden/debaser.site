"""Eight of a folder's stills at twice their size: python3 eight.py <folder> <out.png> 5,7,9,11,13,16,18,21"""
import sys
from PIL import Image
n = [int(v) for v in sys.argv[3].split(',')]; o = Image.new('RGB', (1548, 438 * ((len(n) + 1) // 2) - 6))
for i, k in enumerate(n): o.paste(Image.open(f'{sys.argv[1]}/{k:02d}.png').convert('RGB').resize((768, 432), 0), ((i % 2) * 776, (i // 2) * 438))
o.save(sys.argv[2])
