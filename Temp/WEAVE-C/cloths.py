"""One cloth through the rope a web was gathered about: python3 cloths.py <web> <out.npz> <depth> key=value...  (ang: how far round the rope, in degrees; r: how much of the picture says how the rope fell together)"""
import sys, time, numpy as np
import cloth as C, shot as S
LAW = dict(fine=1.15, tame=1.5)
def frame(d, depth, r=.25):
    """Where the rope's matter came from, and its three ways: along the rope, and the two it fell in."""
    P = 4.**(1-depth); q = np.fromfile(d+'/q.f32', 'f4').reshape(-1, 3)/P; X = np.fromfile(d+'/dots.f32', 'f4').reshape(-1, 4)[:, :3]/P; m = np.linalg.norm(X, axis=1) < r
    U, sv, V = np.linalg.svd(np.linalg.lstsq(q[m]-q[m].mean(0), X[m]-X[m].mean(0), rcond=None)[0].T); return np.median(q[m], 0), sv, V, np.percentile(np.abs((q[m]-np.median(q[m], 0))@V.T), 97, 0)
if __name__ == '__main__':
    d, out, depth = sys.argv[1], sys.argv[2], int(sys.argv[3]); kw = {**LAW, **{k: float(v) for k, v in (a.split('=') for a in sys.argv[4:])}}
    ws, wt, gap, ang, r = kw.pop('ws', 2.4), kw.pop('wt', 4.), kw.pop('gap', 1/500), kw.pop('ang', 0), kw.pop('r', .25)
    q0, sv, V, far = frame(d, depth, r) if depth > 1 else (np.zeros(3), np.ones(3), np.eye(3), np.ones(3)); es = V[0]; et, en = S.turn(V[1], V[2], ang); t0 = time.time(); print('kept along, across', sv.round(2), 'from within', far.round(2), flush=True)
    P, Vl, hot = C.gather(C.Web(d, 4.**(1-depth)), q0, es, et, (ws, wt), gap, **kw); np.savez(out, P=P, V=Vl, hot=hot, gap=gap, es=es, et=et, en=en); print(out.split('/')[-1], P.shape, 'gathered in', round(time.time()-t0, 1), 's')
