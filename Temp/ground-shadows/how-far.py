# How far a picture is from the truth: mean of the steps (of 255) a cell is off, and the share of cells clearly off (over 40 in all three colours together), before and now. python3 how-far.py [view ...]
import sys, os, numpy as np
from PIL import Image
o = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'out'); g = lambda n: np.asarray(Image.open(os.path.join(o, n + '.png')).convert('RGB')).astype(int)
for v in sys.argv[1:] or ['river', 'bank', 'over', 'high']:
    for s in ('60', '32', '12', '4', '14@225', '8@225'):
        if not all(os.path.exists(os.path.join(o, f'{v}-{s}-{w}.png')) for w in ('was', 'now', 'truth')): continue
        t = g(f'{v}-{s}-truth'); print(v.ljust(6), str(s).rjust(7), '  '.join(f"{w}: {np.abs(g(f'{v}-{s}-{w}') - t).mean():5.1f} steps, {100 * (np.abs(g(f'{v}-{s}-{w}') - t).sum(2) > 40).mean():5.1f} in 100, mean {(g(f'{v}-{s}-{w}') - t).mean((0, 1)).round(1)}" for w in ('was', 'now')))
