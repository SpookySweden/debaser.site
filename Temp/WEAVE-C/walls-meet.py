"""HOW MANY WALLS MEET AT THE ROPE, and at what angles: rings round it in the coarse web, at two and three times its thickness, on twenty cuts. python3 walls-meet.py <webs> <depth> [--fault]
A wall: a peak round the ring that stands out by half over the gaps on both sides. --fault: the same dots dealt evenly round, which must show none that hold from cut to cut."""
import sys, numpy as np
from scipy.ndimage import gaussian_filter1d
import nested as D
D.W, k = sys.argv[1], int(sys.argv[2]); P = 4.**(1-k); X = np.fromfile(f'{D.W}/n{k}/dots.f32', 'f4').reshape(-1, 4)[:, :3]/P; _, V = D.goal(); u, a, b = X@V[0], X@V[1], X@V[2]; rng = np.random.default_rng(1); many, where, thick = {2: [], 3: []}, {2: [], 3: []}, []; ca = cb = 0.
S = 0.03
for q in np.linspace(-.4, .4, 20):
    m = np.abs(u-q) < S; x, y = a[m], b[m]; best = None
    for r in (.25, .15, .1, .06, .06, .06): n = np.hypot(x-ca, y-cb) < r; ca, cb = (np.median(x[n]), np.median(y[n])) if n.sum() > 20 else (ca, cb)
    d = np.hypot(x-ca, y-cb); near = np.sort(d[d < .15]); t = near[len(near)//2]; thick.append(t); th = np.degrees(np.arctan2(y-cb, x-ca)) % 360
    if '--fault' in sys.argv: th = rng.random(len(th))*360
    for f in (2, 3):
        n = np.abs(d-f*t) < .5*t; h = gaussian_filter1d(np.histogram(th[n], 72, (0, 360))[0].astype(float), 2, mode='wrap'); found = []
        for i in range(72):
            if h[i] < h[i-1] or h[i] <= h[(i+1) % 72]: continue
            lows = []
            for s in (1, -1):
                j, low = i, h[i]
                for _ in range(71):
                    j = (j+s) % 72
                    if h[j] > h[i]: break
                    low = min(low, h[j])
                lows.append(low)
            if h[i] > 1.5*max(lows) and h[i] > 1.2*h.mean(): found.append(i*5+2)
        many[f].append(len(found)); where[f] += found
print(f'depth {k}: half its matter lies within {np.median(thick)*384:.1f} cells')
for f in (2, 3): h = np.histogram(where[f], 12, (0, 360))[0]; print(f'  at {f} times: walls on a cut {sorted(many[f])}, middle {np.median(many[f]):.0f}; where, in steps of 30 degrees from the first plane: {h.tolist()}')
