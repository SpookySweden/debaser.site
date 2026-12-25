"""What a picture's light is made of, against the original's: python3 parts.py <nested cloths> <depth:angle>...   (gold and white cells, how they lie together; thickness; galaxies)"""
import sys, numpy as np, fall as F, look as L, sheet as H
def says(px):
    p = px.astype(float); grey = p@[.299, .587, .114]/255; gold = (p[..., 0] > 200) & (p[..., 1] > 150) & (p[..., 2] < 120); white = grey > .9
    n = lambda m: sum(np.roll(m, (j, i), (0, 1)) for j in (-1, 0, 1) for i in (-1, 0, 1) if i or j)
    return f'mean light {100*grey.mean():5.1f}, gold {1000*gold.mean():5.1f} in 1,000 ({n(gold)[gold].mean() if gold.any() else 0:.1f} of 8 beside), white {1000*white.mean():5.1f} ({n(white)[white].mean() if white.any() else 0:.1f} beside)'
if __name__ == '__main__':
    for k in (1, 2, 3, 4, 5): print(f'original {k}:   ', says(H.target(k)))
    c = F.Cloths(sys.argv[1])
    for v in sys.argv[2:]:
        d, a = map(float, v.split(':')); px, p = c.see(d, *c.side(a)); m = p.cells(p.m); st = np.concatenate(p.stars) if p.stars else np.zeros((0, 5)); print(f'{v:12s}   ', says(px), '; thickness', [float('%.2g' % np.quantile(m, q)) for q in (.5, .75, .9, .99, .9991)], len(st), 'galaxies', flush=True)
