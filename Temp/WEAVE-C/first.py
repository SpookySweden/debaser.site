"""One cloth through the rope: python3 first.py <web> <out> <depth> key=value..."""
import sys, time, numpy as np, os
import cloth as C
d, out, depth = sys.argv[1], sys.argv[2], int(sys.argv[3]); kw = {k: float(v) for k, v in (a.split('=') for a in sys.argv[4:])}
import shot as S, look as L
def frame(d, depth, r=.25):
    P = 4.**(1-depth); q = np.fromfile(d+'/q.f32', 'f4').reshape(-1, 3)/P; X = np.fromfile(d+'/dots.f32', 'f4').reshape(-1, 4)[:, :3]/P; m = np.linalg.norm(X, axis=1) < r
    U, sv, V = np.linalg.svd(np.linalg.lstsq(q[m]-q[m].mean(0), X[m]-X[m].mean(0), rcond=None)[0].T); return np.median(q[m], 0), sv, V
if __name__ == '__main__':
    ws, wt, gap, ang = kw.pop('ws', 2.4), kw.pop('wt', 4.), kw.pop('gap', 1/500), kw.pop('ang', 0); kw['M'] = int(kw.get('M', 2048))
    web = C.Web(d, 4.**(1-depth)); q0, sv, V = frame(d, depth); es = V[0]; et, en = S.turn(V[1], V[2], ang); t0 = time.time()
    P, Vl, hot = C.gather(web, q0, es, et, (ws, wt), gap, **kw); print('F', sv.round(2), P.shape, 'gathered', round(time.time()-t0, 1)); c = (P, Vl, hot, gap); np.savez(out+'.npz', P=P, V=Vl, hot=hot, gap=gap, es=es, et=et, en=en); ims = []
    for a in (0, 30, 60, 90):
        dn, ah = S.turn(et, en, a); r, dd = S.turn(es, dn, 20); px, p = S.shot([c], r, dd, ah, depth); ims.append(px); m = p.cells(p.m); print(a, 'thickness', [float('%.2g' % np.quantile(m, q)) for q in (.01, .1, .25, .5, .75, .9, .99, .9991)])
    L.save(out+'.png', np.vstack([np.hstack(ims[:2]), np.hstack(ims[2:])]), 3)
