"""FROM ONE DEPTH TO THE NEXT: every dot of the finer cloth is a dot of the coarser one too, so it goes from its place there to its own, and nothing is there twice. Beyond the finer cloth's piece the coarser goes on.
python3 glide.py <out.png> <coarser> <finer> <depth> [angle] [ways]      ways: glide,fade,..."""
import sys, numpy as np, lists as K, look as L, shot as S, sheet as H
from scipy.ndimage import map_coordinates as mc
class Table(list):
    """A number a depth; between two depths, between them."""
    def __getitem__(t, d): i = min(int(d), len(t)-2); return list.__getitem__(t, int(d)) if d == int(d) else list.__getitem__(t, i)*(1-d+i)+list.__getitem__(t, i+1)*(d-i)
for n in ('THIN', 'THICK', 'GLOW'): setattr(L, n, Table(getattr(L, n)))
ease = lambda t: (lambda u: u*u*(3-2*u))(np.clip(t, 0, 1))
def looked_up(a, b):
    """The coarser cloth where the finer one's dots began."""
    nt, ns = b['P'].shape[:2]; sa, sb = a['gap']*a['wide'], b['gap']*b['wide']; T, Sx = np.meshgrid((np.arange(nt)+.5-nt/2)*sb+b['at'][1], (np.arange(ns)+.5-ns/2)*sb+b['at'][0], indexing='ij'); mt, ms = a['P'].shape[:2]; c = np.stack([(T-a['at'][1])/sa+mt/2-.5, (Sx-a['at'][0])/sa+ms/2-.5])
    inside = ease(np.minimum(np.minimum(c[0], mt-1-c[0])/(.07*mt), np.minimum(c[1], ms-1-c[1])/(.07*ms))); get = lambda v: mc(v, c, order=3 if v.shape[0] < 3000 else 1, mode='nearest', prefilter=True).astype('f4')
    return np.stack([get(a['P'][..., k]) for k in range(3)], -1), np.stack([get(a['V'][..., k]) for k in range(3)], -1), np.maximum(0, get(a['hot'])), inside
def covered(a, b):
    """How far the finer piece has taken a coarser dot over: by where it began."""
    mt, ms = a['P'].shape[:2]; sa, sb = a['gap']*a['wide'], b['gap']*b['wide']; nt, ns = b['P'].shape[:2]; t, s = (np.arange(mt)+.5-mt/2)*sa+a['at'][1]-b['at'][1], (np.arange(ms)+.5-ms/2)*sa+a['at'][0]-b['at'][0]; f = lambda u, n: ease(1/.07*np.minimum(.5+u/(n*sb), .5-u/(n*sb))); return np.outer(f(t, nt), f(s, ns)).astype('f4')
if __name__ == '__main__':
    out, a, b, d = sys.argv[1], K.load(sys.argv[2]), K.load(sys.argv[3]), float(sys.argv[4]); angle = float((sys.argv+[0]*6)[5] or 0); w = 4.**(1-d); xa, va, ha, ins = looked_up(a, b); cov = covered(a, b); e = ease(d-int(d)); at = b['mid']; rims = S.rim(b['P'].shape[:2]); ims = []
    A = (a['P']*a['wide']+a['mid']-at)/w; B = b['P']*b['wide']/w; AB = (xa*a['wide']+a['mid']-at)/w; view = H.view(a['es'], a['et'], a['en'], angle, 20)
    def pic(list_):
        p = L.Pic(384)
        for P, V, hot, gap, there in list_: X = ((P@view[0].astype('f4'))+.5)*p.w; Y = (P@view[1].astype('f4'))*p.w+p.h/2; z = np.abs(P@view[2].astype('f4')); L.lay(X, Y, X, V.astype('f4'), hot.astype('f4'), (there*np.clip(2-z/.3, 0, 1)).astype('f4'), p.w, p.h, (gap*p.w/w)**2, p.m, p.mv, p.mm)
        return L.paint(p, d, False, False)
    ga, gb = a['gap']*a['wide'], b['gap']*b['wide']; ra = S.rim(a['P'].shape[:2]); vb = b['V']*(b['wide']/a['wide']); hb = b['hot']*(b['wide']/a['wide'])**2
    for t in ((0, .5, 1) if 'three' in sys.argv else (e,)): ims.append(pic([(A, a['V'], a['hot'], ga, ra*(1-cov)), (AB*(1-t)+B*t, va*(1-t)+vb*t, ha*(1-t)+hb*t, gb, rims)]))
    ims.append(pic([(A, a['V'], a['hot'], ga, ra*(1-.5*cov)), (B, vb, hb, gb, .5*rims)]))
    L.save(out, np.vstack([np.hstack(ims[i:i+2]) for i in range(0, len(ims), 2)]), 3)
