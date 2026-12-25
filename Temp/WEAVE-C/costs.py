"""What a picture costs: python3 costs.py <nested cloths>   (one picture at a time)"""
import sys, time, numpy as np, fall as F, look as L
c = F.Cloths(sys.argv[1]); print('dots in all cloths: %.1f million' % (sum(x['A'].shape[0]*x['A'].shape[1] for x in c.all)/1e6)); c.see(1.5, *c.side(0), cells=64)
for cells in (384, 600):
    for d, a in ((1, 0), (2, 60), (3, 60), (4, 90), (5, 0)):
        t = []; real = L.lay; sum_ = [0.]
        def timed(*q): b = time.time(); real(*q); sum_[0] += time.time()-b
        L.lay = timed
        for _ in range(2): sum_[0] = 0.; b = time.time(); c.see(d, *c.side(a), cells=cells); t.append((time.time()-b, sum_[0]))
        L.lay = real; print(f'{cells} cells wide, depth {d}: {min(t)[0]*1000:.0f} ms, of it laying the cloth {min(t)[1]*1000:.0f} ms', flush=True)
