"""One rope from four sides: python3 round.py <out.png> <depth> <share> <layer or 0> <cloth>..."""
import sys, numpy as np, sheet as H, shot as S, look as L
out, depth, share, layer = sys.argv[1], int(sys.argv[2]), float(sys.argv[3]), float(sys.argv[4]) or None; got = [H.load(f) for f in sys.argv[5:]]; _, es, et, en = got[0]; ims = []
for a in (0, 30, 60, 90): px, p = S.shot([g[0] for g in got], *H.view(es, et, en, a, 20), depth, [share]*len(got), layer=layer); ims.append(px); m = p.cells(p.m); print(a, [float('%.2g' % np.quantile(m, q)) for q in (.01, .1, .25, .5, .75, .9, .99, .9991)]); L.save(out.replace('.png', f'-{a}.png'), px, 4)
L.save(out, np.vstack([np.hstack(ims[:2]), np.hstack(ims[2:])]), 3)
