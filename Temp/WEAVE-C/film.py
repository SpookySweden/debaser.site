"""python3 film.py <nested cloths> <out folder> [pictures]: falls from depth 1 to 5 past the rope, then goes once round it. 24 pictures a second, 20 s."""
import sys, os, numpy as np, fall as F, look as L
N = int(sys.argv[3]) if len(sys.argv) > 3 else 480; ease = lambda x: x*x*(3-2*x); FALL, BACK = .6, .72
def where(t):
    """t from 0 to 1: how deep, how far round, how it leans"""
    if t < FALL: x = t/FALL; d = 1+4*(.25*x+.75*ease(x)); return d, 60-60*ease(max(0, (d-2.2)/2.8)), 20-6*ease(x)
    x = (t-FALL)/(1-FALL); d = 5-.8*ease(min(1, (t-FALL)/(BACK-FALL))); return d, -360*ease(x), 14+6*ease(x)
if __name__ == '__main__':
    from multiprocessing import get_context
    c = F.Cloths(sys.argv[1])
    def one(i):
        f = f'{sys.argv[2]}/{i:04d}.png'
        if not os.path.exists(f): d, a, r = where(i/(N-1)); L.save(f, c.see(d, *c.side(a, r))[0], 3)
    with get_context('fork').Pool(4) as pool: list(pool.imap_unordered(one, range(N)))
