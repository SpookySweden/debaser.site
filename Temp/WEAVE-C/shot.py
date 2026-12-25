import sys, time, numpy as np
import look as L
def rim(shape, part=.07):
    """A cloth has no end in the web, only in what was gathered of it: towards that it thins out."""
    f = lambda n: np.clip(np.minimum(np.arange(n)+.5, n-.5-np.arange(n))/(part*n), 0, 1)
    a, b = f(shape[0]), f(shape[1]); a, b = a*a*(3-2*a), b*b*(3-2*b); return np.outer(a, b).astype('f4')
def shot(cloths, right, down, ahead, depth, shares=None, cells=384, stars=True, own=False, layer=None, at=(0, 0, 0), zoom=1., soft=True):
    """Cloths (P, V, hot) seen along `ahead`. `layer`: half the depth in full light, in picture widths (it dies away over as much again)."""
    p = L.Pic(cells); rng = np.random.default_rng(5); at = np.asarray(at, 'f4')
    for c, share in zip(cloths, shares or [1]*len(cloths)):
        P, V, hot, gap = c; X = ((P-at)@np.asarray(right, 'f4')*zoom+.5)*p.w; Y = (P-at)@np.asarray(down, 'f4')*zoom*p.w+p.h/2
        there = share*rim(X.shape)
        if layer: z = np.abs((P-at)@np.asarray(ahead, 'f4')); there *= np.clip(2-z/layer, 0, 1)
        L.lay(X, Y, X, V, hot, there, p.w, p.h, (gap*p.w*zoom)**2, p.m, p.mv, p.mm)
        if stars and depth >= 4:
            thick = p.m[np.clip(Y.astype(int), 0, p.h-1), np.clip(X.astype(int), 0, p.w-1)]; left = np.clip(.8-.075*np.log2(thick+.02), .1, .9)
            p.stars.append(L.deal(rng, X/p.f, Y/p.f, there, (gap*4.**(1-depth))**2/(12/93000)**2, p.cw, p.ch, left))
    return L.paint(p, depth, own, stars), p
def turn(a, b, deg): t = np.deg2rad(deg); return a*np.cos(t)+b*np.sin(t), b*np.cos(t)-a*np.sin(t)
