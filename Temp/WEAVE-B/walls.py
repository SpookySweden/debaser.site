"""HOW MANY WALLS MEET IN A ROPE. Rings round it in the coarse web, on twenty cuts, at two and three times its thickness: how many places on a ring lie at least twice as thick as the ring's middle, at what angles, and where that matter began.
python3 walls.py <web> <depth> <list.json>"""
import sys, json, numpy as np
from collections import Counter
from scipy.ndimage import gaussian_filter1d as G1
d, depth, its = sys.argv[1], int(sys.argv[2]), json.load(open(sys.argv[3])); P = 4.**(1-depth); X = np.fromfile(d+'/dots.f32', 'f4').reshape(-1, 4)[:, :3]/P; mid = np.array(json.load(open(d+'/web.json'))['runs'][-1]['middle']); q = np.fromfile(d+'/q.f32', 'f4').reshape(-1, 3)
root, a, b = (np.array(its[k]) for k in ('middle', 'a', 'b')); fell = np.degrees(np.arctan2((q+mid-root)@b, (q+mid-root)@a)) % 360
# the rope's way as it lies now: of the thick, near the middle
m = np.linalg.norm(X, axis=1) < .12; c = np.median(X[m], 0); w, v = np.linalg.eigh(np.cov((X[m]-c).T)); es = v[:, 2]; e1 = v[:, 1]; e2 = np.cross(es, e1); at = c.copy(); cuts = []
S = np.linspace(-.3, .3, 20); s = X@es; cen = {}
for order in (range(10, 20), range(9, -1, -1)):
    here = np.array([c@e1, c@e2])
    for i in order:
        k = np.abs(s-c@es-S[i]) < .02; Y = np.column_stack([X[k]@e1, X[k]@e2])
        for r in (.12, .08, .05): near = np.linalg.norm(Y-here, axis=1) < r; here = Y[near].mean(0) if near.sum() > 20 else here
        cen[i] = here.copy()
half = []
for i in range(20): k = np.abs(s-c@es-S[i]) < .02; r = np.sort(np.linalg.norm(np.column_stack([X[k]@e1, X[k]@e2])-cen[i], axis=1)); r = r[r < .25]; half.append(r[len(r)//2] if len(r) else np.nan)
thick = np.nanmedian(half); print(f'the rope: half its matter within {thick:.3f} pictures of its middle ({thick*384:.0f} cells); its cuts from {S[0]} to {S[-1]} pictures along'); far = []
for times in (2, 3):
    many, wide = [], []
    for i in range(20):
        k = np.abs(s-c@es-S[i]) < .03; Y = np.column_stack([X[k]@e1, X[k]@e2])-cen[i]; r = np.linalg.norm(Y, axis=1); ring = (r > (times-.5)*thick) & (r < (times+.5)*thick); an = np.degrees(np.arctan2(Y[ring, 1], Y[ring, 0])) % 360; h = G1(np.bincount((an/5).astype(int), minlength=72).astype(float), 1.6, mode='wrap'); f = fell[k][ring]; mid_ = np.median(h)
        tops = [j for j in range(72) if h[j] >= h[j-1] and h[j] > h[(j+1) % 72] and h[j] > 2*mid_ and h[j] > .15*h.max()]; many.append(len(tops))
        for j in tops:
            near = np.abs((an-j*5-2.5+180) % 360-180) < 10; z = np.exp(1j*np.radians(f[near])).mean(); wide.append((j*5+2, np.degrees(np.angle(z)) % 360, abs(z), h[j]/max(mid_, 1e-9)))
    print(f'ring at {times} times: walls on a cut {many}: middle {int(np.median(many))}, most often {Counter(many).most_common(3)}'); w = np.array(wide); hist = np.histogram(w[:, 0], np.arange(0, 361, 30))[0]; print('   they stand at (30 degrees a step)', hist, '; their matter began at', np.histogram(w[:, 1] % 180, np.arange(0, 181, 15))[0], '(15 a step, of a half turn), and that from one side for', f'{(w[:, 2] > .8).mean():.0%}')
