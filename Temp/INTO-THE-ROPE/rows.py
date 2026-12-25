"""Rolls on one sheet: python3 rows.py <out.png> <columns> <folder> [folder ...] ; a folder a block of rows, in turns."""
import sys, glob, os
from PIL import Image
out, cols, dirs = sys.argv[1], int(sys.argv[2]), sys.argv[3:]
lists = [sorted(glob.glob(os.path.join(d, "[0-9]*.png"))) for d in dirs]
n = max(map(len, lists)); w, h = Image.open(lists[0][0]).size; rows = -(-n // cols)
o = Image.new("RGB", (cols * (w + 4), rows * (len(dirs) * (h + 4) + 8)), (60, 60, 60))
for k, l in enumerate(lists):
    for i, f in enumerate(l):
        o.paste(Image.open(f).convert("RGB"), ((i % cols) * (w + 4), (i // cols) * (len(dirs) * (h + 4) + 8) + k * (h + 4)))
o.save(out, optimize=True)
