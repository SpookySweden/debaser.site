"""python3 film.py <nested cloths> <out folder> <part> <of> [frames]: falls from depth 1 to 5 past the rope, then goes once round it. 24 pictures a second, 20 s."""
import sys, os, numpy as np, fall as F, look as L
N = int(sys.argv[5]) if len(sys.argv) > 5 else 480; ease = lambda x: x*x*(3-2*x); FALL, BACK = .6, .72
def where(t):
    """t from 0 to 1: how deep, how far round, how it leans"""
    if t < FALL: x = t/FALL; d = 1+4*(.25*x+.75*ease(x)); return d, 60-60*ease(max(0, (d-2.2)/2.8)), 20-6*ease(x)
    x = (t-FALL)/(1-FALL); d = 5-.8*ease(min(1, (t-FALL)/(BACK-FALL))); return d, -360*ease(x), 14+6*ease(x)
if __name__ == '__main__':
    c, (i0, of) = F.Cloths(sys.argv[1]), map(int, sys.argv[3:5])
    for i in range(i0, N, of):
        f = f'{sys.argv[2]}/{i:04d}.png'
        if os.path.exists(f): continue
        d, a, r = where(i/(N-1)); L.save(f, c.see(d, *c.side(a, r))[0], 3)
