# HOW CRISP A PICTURE IS: of the places where it changes, how many are done with it within one cell. python3 edges.py a.png ...
# A run is four steps along a row or column whose ends differ by over 40 of 255 (the mean of three colours): an edge; crisp if one step holds nine tenths of it. Also the share of neighbours that differ by over 24.
import sys
import numpy as np
from PIL import Image
def edges(p):
    a = np.asarray(Image.open(p).convert('RGB')).astype(float) if isinstance(p, str) else p.astype(float); out = []; steps = []
    for v in (a, a.transpose(1, 0, 2)):
        d = np.abs(np.diff(v, axis=1)).mean(2); lit = (v[:, 1:].max(2) > 12) & (v[:, :-1].max(2) > 12); steps.append((d[lit] > 24).mean() * 100)
        s = np.lib.stride_tricks.sliding_window_view(d, 4, axis=1); far = np.abs(v[:, 4:] - v[:, :-4]).mean(2); on = (far > 40) & (np.lib.stride_tricks.sliding_window_view(lit, 4, axis=1).all(2)); top = s.max(2) / np.maximum(1e-6, s.sum(2)); out.append((top[on] > 0.9).mean() * 100)
    return round(float(np.mean(out)), 1), round(float(np.mean(steps)), 1)
if __name__ == '__main__':
    for p in sys.argv[1:]: print(p.split('/')[-1].ljust(22), 'crisp of 100 edges %5.1f   neighbours apart in 100 %5.1f' % edges(p))
