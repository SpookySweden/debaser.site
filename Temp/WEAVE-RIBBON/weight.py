"""IS THE MATTER THERE? A fan's picture against the coarse web's own dots, laid on the same cells through the same layer (even = 1 for a layer 0.6 deep: 0.2 before and behind in full, dying away over as much again). python3 weight.py <n>..."""
import sys, json, numpy as np, ribbon as R, draw, fan
from scipy.ndimage import gaussian_filter as G
def web_laid(n, seen=0, layer=.2):
    d = f'{fan.W}/f{n}'; j = json.load(open(d+'/n4/web.json'))['runs'][-1]; at = np.array(json.load(open(d+'/place.json'))['places'][3]); X = (np.fromfile(d+'/n4/dots.f32', 'f4').reshape(-1, 4)[:, :3]+np.array(j['middle'])-at)/fan.P4; r, dn, ah = fan.eye(n, seen); w = np.clip(2-np.abs(X@ah)/layer, 0, 1)
    h, _, _ = np.histogram2d(X@dn, X@r, bins=[72, 128], range=[[-.28125, .28125], [-.5, .5]], weights=w); return h*(j['d']/fan.P4)**3/(3*layer)*128**2      # on squares of three cells
def told(n, px, p, seen=0):
    a = web_laid(n, seen); b = p.cells(p.m).reshape(72, 3, 128, 3).mean((1, 3)); k = R.measure(px)['mask'].reshape(72, 3, 128, 3).mean((1, 3)) > .5; a_, b_ = G(a, 1), G(b, 1); hol = a_ < np.quantile(a_, .4); q = lambda x, m: np.quantile(x[m], (.1, .5, .9)).round(2).tolist()
    return f"fan {n}: whole {b.mean()/a.mean():.2f} of the web's; ribbon: web {q(a_, k)}, drawn {q(b_, k)}, sum {b[k].sum()/a[k].sum():.2f}; hollow: web {q(a_, hol)}, drawn {q(b_, hol)}, sum {b[hol].sum()/a[hol].sum():.2f}"
if __name__ == '__main__':
    for n in map(int, sys.argv[1:]): px, p = draw.drawn(n); print(told(n, px, p), flush=True)
