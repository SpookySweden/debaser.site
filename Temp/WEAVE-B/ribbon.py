"""IS A ROPE ROUND OR A RIBBON, in the coarse web itself, at places by dice? python3 ribbon.py <depth> <web>...
At each thick place that is no round knot (broad ones are not thrown out: else no ribbon could be found): its cross-section (a slice 0.06 of a picture long, the half of its matter nearest its middle): how many times broader than thick; and on a ring at two and a half times its own size: how many walls, and what share of the ring's matter over its ground the strongest brings."""
import sys, numpy as np
from scipy.spatial import cKDTree
from scipy.ndimage import gaussian_filter1d as G
rng = np.random.default_rng(11); depth = int(sys.argv[1]); P = 4.**(1-depth); flat, walls, first, two = [], [], [], []; tried = 0; kinds = []
for d in sys.argv[2:]:
    X = np.fromfile(d+'/dots.f32', 'f4').reshape(-1, 4)[:, :3]/P; X = X[np.linalg.norm(X, axis=1) < .75]; T = cKDTree(X); here = 0
    for i in rng.permutation(np.flatnonzero(np.linalg.norm(X, axis=1) < .45))[:4000]:
        if here >= 70: break
        near = T.query_ball_point(X[i], .05); tried += 1
        if len(near) < 12*len(X)*(.05/.75)**3: continue
        c = X[near].mean(0); near = X[T.query_ball_point(c, .1)]; w, v = np.linalg.eigh(np.cov((near-near.mean(0)).T)); 
        kinds.append(0 if w[2] < 2.2*w[0] else 1 if w[2] >= 2.2*w[1] else 2)          # a knot, a rope, or something broad (a ribbon or a wall)
        if kinds[-1] == 0: continue
        es, e1, e2 = v[:, 2], v[:, 1], v[:, 0]; far = X[T.query_ball_point(c, .5)]-c; cut = far[np.abs(far@es) < .03]; Y = np.column_stack([cut@e1, cut@e2])
        for _ in range(4): r = np.linalg.norm(Y, axis=1); s = r < .06; Y = Y-Y[s].mean(0) if s.sum() > 8 else Y
        r = np.linalg.norm(Y, axis=1); inn = Y[r < .15]; q = np.median(np.linalg.norm(inn, axis=1)); half = inn[np.linalg.norm(inn, axis=1) < 2*q]
        if len(half) < 40: continue
        w2 = np.linalg.eigvalsh(np.cov(half.T)); flat.append(np.sqrt(w2[1]/max(w2[0], 1e-12))); here += 1
        ring = (r > 2*q) & (r < 3.5*q); an = np.degrees(np.arctan2(Y[ring, 1], Y[ring, 0])) % 360
        if ring.sum() < 40: continue
        h = G(np.bincount((an/5).astype(int), minlength=72).astype(float), 1.6, mode='wrap'); g = np.quantile(h, .25); up = np.maximum(0, h-2*np.median(h)); tops = [j for j in range(72) if h[j] >= h[j-1] and h[j] > h[(j+1) % 72] and h[j] > 2*np.median(h) and h[j] > .15*h.max()]; walls.append(len(tops))
        if tops: near_ = lambda j: sum(h[(j+k) % 72] for k in range(-4, 5)); s = sorted((near_(j) for j in tops), reverse=True); first.append(s[0]/h.sum()); two.append(sum(s[:2])/h.sum())
f = np.array(flat); q = lambda a: ' '.join('%.2f' % x for x in np.quantile(a, (.1, .5, .9)))
n = np.bincount(kinds, minlength=3)/len(kinds); print(f'depth {depth}, {len(f)} thick places by dice, knots left out: broader than thick (one in ten, middle, nine in ten): {q(f)}; over 2 times: {(f > 2).mean():.0%}, over 3 times: {(f > 3).mean():.0%}\n  of all thick places: knots {n[0]:.0%}, ropes {n[1]:.0%}, broad ones (ribbon or wall) {n[2]:.0%}\n  walls on the ring: {np.bincount(walls)} (0, 1, 2 ...); the strongest brings {q(first)} of all that lies on the ring, the two strongest {q(two)}')
