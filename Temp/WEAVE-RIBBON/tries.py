"""Several ways of drawing the same fans, side by side in four hands: tries.show(out, fans, [(name, kw)...], by)"""
import numpy as np, draw, weight, ribbon as R, sheet as H
from multiprocessing import get_context
def one(a):
    n, name, kw = a; px, p = draw.drawn(n, **kw); m = R.measure(px); k = m['mask']; t = p.cells(p.m); return n, name, px, R.words(f'{n} {name}', m)+f"\n     body {np.quantile(t[k], (.1, .5, .9)).round(1).tolist()} (2.5, 8.7, 28), beside it {np.median(t[~k]):.2f}, {k.mean():.2f} of the picture (0.29), galaxies {sum(map(len, p.stars))} (50663), {'' if 'angles' in kw else weight.told(n, px, p).split(':', 1)[1]}"
def show(out, fans, ways, by=2, wide=3):
    r = [('the original', H.target(4))]; print(R.words('the original', R.measure(r[0][1])))
    with get_context('fork').Pool(4) as pool:
        for n, name, px, w in pool.imap(one, [(n, name, kw) for n in fans for name, kw in ways]): print(w, flush=True); r.append((f'fan {n}: {name}', px))
    H.named([r[i:i+wide] for i in range(0, len(r), wide)], out, by=by)
