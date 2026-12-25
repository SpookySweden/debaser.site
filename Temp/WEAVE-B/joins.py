"""Just before and just after each whole depth: is it one picture? python3 joins.py <packed>"""
import sys, numpy as np, flight as F
f = (F.Leaves if 'leaves' in sys.argv[1] else F.Flight)(sys.argv[1])
for d in (2, 3, 4): a, b, c = (f.see(d+e, *f.side(60))[0].astype(int) for e in (-.004, -.0001, .0001)); print(f'depth {d}: the whole light {b.mean():.2f} before, {c.mean():.2f} after; a cell changes by {np.abs(b-c).mean():.2f} of 255 over the join, by {np.abs(a-b).mean():.2f} in an ordinary step beside it')
