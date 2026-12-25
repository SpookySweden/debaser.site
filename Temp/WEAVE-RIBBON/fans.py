"""WHERE A ROPE OPENS LIKE A FAN, by a rule, in the coarse web alone: python3 fans.py <places by dice in each web> <web p0> <web p1> ...
From a thick dot by dice the rope is followed both ways, a cut every 0.06 of a depth 4 picture, each cut set on the rope's middle again. A cut: how broad and how thick the half of its matter that lies nearest its middle is.
Then as the eye would: seen square to the rope from twelve sides round it, a layer 0.4 deep: at each cut the run about the rope's middle that is at least a quarter as thick as the rope's own middle light. (Half the matter by its shape alone, tried first, called 96 of 100 places ribbons: it took in walls and neighbours.)
A FAN: over 0.4 to 0.8 of a picture that run grows steadily (rank against way over 0.7) to at least twice, to 0.12 to 0.5 of a picture, and lies at least 5 times as thick as what is beside it. It is a GREAT one: its middle light at least 8 times what an even web would lay there; and a KNOT lies at its broad end: there the light's top is at least 1.5 times the rope's own. How many of the twelve sides show it is told as well."""
import sys, os, json, numpy as np
from concurrent.futures import ProcessPoolExecutor
from scipy.spatial import cKDTree
from scipy.ndimage import gaussian_filter
HERE = os.path.dirname(os.path.abspath(__file__)); P = 4.**-3; STEP = .06; THICK, KNOT = 8., 1.5
unit = lambda v: v/np.linalg.norm(v)
def cut(T, X, c, t):
    """A slice across the rope at `c` (its way `t`): the middle, breadth, thickness, the broad way, how many dots."""
    a = np.cross(t, [1, 0, 0] if abs(t[0]) < .8 else [0, 1, 0]); a = unit(a); b = np.cross(t, a)
    for r in (.2, .2, .16):
        k = X[T.query_ball_point(c, r+.03)]-c; k = k[np.abs(k@t) < .035]; y = np.column_stack([k@a, k@b])
        if len(y) < 40: return None
        m = np.median(y, 0); c = c+m[0]*a+m[1]*b
    k = X[T.query_ball_point(c, .32)]-c; k = k[np.abs(k@t) < .035]; y = np.column_stack([k@a, k@b]); r = np.linalg.norm(y, axis=1)
    # the half of the matter nearest its middle, by a measure that goes with its own shape (else a broad one would be cut round)
    S = np.cov(y[r < .1].T)+1e-6*np.eye(2)
    for _ in range(6):
        d = np.einsum('ij,jk,ik->i', y, np.linalg.inv(S), y); s = np.argsort(d)[:len(d)//2]; m = y[s].mean(0); y = y-m; c = c+m[0]*a+m[1]*b; S = np.cov(y[s].T)+1e-7*np.eye(2)
    w, v = np.linalg.eigh(S); return c, 4*np.sqrt(w[1]), 4*np.sqrt(w[0]), v[0, 1]*a+v[1, 1]*b, len(s)
def follow(T, X, c, t, n=13):
    out = []; c0 = cut(T, X, c, t)
    if c0 is None: return []
    out.append((c0, t))
    for i in range(n):
        q = cut(T, X, out[-1][0][0]+STEP*t, t)
        if q is None or np.linalg.norm(q[0]-out[-1][0][0]) > 2.2*STEP: break
        t = unit(.5*t+.5*unit(q[0]-out[-1][0][0])); out.append((q, t))
    return out
def rank(a): return np.argsort(np.argsort(a)).astype(float)
def seen_from(Y, c, along, side, path, L=.66, ds=.04, du=.01, U=.6):
    """The rope's run at each cut, as seen along `side`; Y the dots about it."""
    ac = np.cross(side, along); d = Y-c; k = np.abs(d@side) < .2; d = d[k]; s, u = d@along, d@ac
    H, _, _ = np.histogram2d(s, u, bins=[int(round(2*L/ds)), int(round(2*U/du))], range=[[-L, L], [-U, U]]); H = gaussian_filter(H, [.7, 1.3]); ps, pu = (path-c)@along, (path-c)@ac; o = np.argsort(ps); S = (np.arange(H.shape[0])+.5)*ds-L; mid = np.interp(S, ps[o], pu[o]); there = (S > ps.min()) & (S < ps.max()); return H, S, mid, there, du, U
def runs(H, mid, there, du, U):
    n = H.shape[1]; w = np.zeros(len(H)); inn = np.zeros(len(H)); out = np.zeros(len(H)); c = np.clip(((mid+U)/du).astype(int), 6, n-7); peak = np.array([np.sort(H[i, max(0, c[i]-8):c[i]+9])[-5:].mean() for i in range(len(H))]); level = .25*np.median(peak[there]); m = np.zeros(len(H))
    for i in np.flatnonzero(there):
        on = H[i] > level; k = np.flatnonzero(on)
        if not len(k): continue
        a = z = k[np.abs(k-c[i]).argmin()]
        while a > 0 and on[max(0, a-2):a].any(): a -= 1
        while z < n-1 and on[z+1:z+3].any(): z += 1
        w[i] = (z-a+1)*du; inn[i] = np.median(H[i, a:z+1]); q = np.r_[H[i, max(0, a-16):max(0, a-3)], H[i, z+4:z+17]]; out[i] = np.mean(q) if len(q) else 1e9; m[i] = ((a+z+1)/2)*du-U
    return w, inn, out, m, peak
def search(args):
    w, many = args; d = f'{HERE}/webs/p{w}/n3'; X = np.fromfile(d+'/dots.f32', 'f4').reshape(-1, 4)[:, :3]/P; mid = np.array(json.load(open(d+'/web.json'))['runs'][-1]['middle']); even = (P/json.load(open(d+'/web.json'))['runs'][-1]['d'])**3*.4*.04*.01; T = cKDTree(X); rng = np.random.default_rng(100+w); near = np.flatnonzero(np.abs(X).max(1) < 1.7); found = []; seen = 0; taken = []
    for i in rng.permutation(near)[:6000]:
        if seen >= many: break
        k = T.query_ball_point(X[i], .06)
        if len(k) < 150 or any(np.linalg.norm(X[i]-c) < .35 for c in taken): continue
        taken.append(X[i]); seen += 1; c = X[k].mean(0); e, v = np.linalg.eigh(np.cov(X[T.query_ball_point(c, .15)].T)); t = v[:, 2]
        line = follow(T, X, c, -t)[::-1]; line = [(q, -s) for q, s in line][:-1]+follow(T, X, c, t)
        if len(line) < 10: continue
        path = np.array([q[0] for q, _ in line]); hit = []
        for m in range(0, len(path), 5):                       # (looked at about several places along it)
            c = path[m]; loc = path[np.linalg.norm(path-c, axis=1) < .75]
            if len(loc) < 8: continue
            along = unit(loc[-1]-loc[0]); a = unit(np.cross(along, [1, 0, 0] if abs(along[0]) < .8 else [0, 1, 0])); b = np.cross(along, a); Y = X[T.query_ball_point(c, .95)]
            for g in range(12):
                side = np.cos(g*np.pi/12)*a+np.sin(g*np.pi/12)*b; H, S, mm, there, du, U = seen_from(Y, c, along, side, loc); wd, inn, out, mw, peak = runs(H, mm, there, du, U); k = np.flatnonzero(there); best = None
                for n in range(10, 21):
                    for z in k:
                        for s in (1, -1):
                            j = z-s*np.arange(n)[::-1]
                            if j.min() < k[0] or j.max() > k[-1]: continue
                            q = wd[j]; lo, hi = np.median(q[:4]), np.median(q[-4:])
                            if hi < 2*lo or not .12 <= hi <= .5 or lo <= 0 or np.abs(np.diff(mw[j])).max() > .12: continue
                            con = np.median(inn[j]/np.maximum(out[j], .02*inn[j]+1e-9)); thick = np.median(inn[j])/even; knot = peak[j[-4:]].max()/np.median(peak[j])
                            if con < 5 or thick < THICK or knot < KNOT or np.corrcoef(rank(q), np.arange(n))[0, 1] < .7: continue
                            sc = min(hi/lo, 3.5)*min(con, 15)**.5*min(1, hi/.2)
                            if best is None or sc > best['score']: at = lambda i: c+S[j[i]]*along+mw[j[i]]*np.cross(side, along); best = dict(web=w, score=round(float(sc), 2), opens=round(float(hi/lo), 2), narrow=round(float(lo), 3), broad=round(float(hi), 3), stands_out=round(float(con), 1), thick=round(float(thick), 1), knot=round(float(knot), 2), at=((at(0)+at(-1))/2*P+mid).tolist(), end=(at(-1)*P+mid).tolist(), along=(along*s).tolist(), side=side.tolist())
                if best: hit.append((m, g, best))
        if hit:
            b = max(hit, key=lambda h: h[2]['score']); b[2]['sides'] = len({g for m, g, h in hit if np.linalg.norm(np.array(h['end'])-b[2]['end']) < .35*P})
            if not any(np.linalg.norm(np.array(b[2]['end'])-f['end']) < .35*P for f in found): found.append(b[2])
    return w, seen, found
if __name__ == '__main__':
    many = int(sys.argv[1])
    with ProcessPoolExecutor(4) as pool: r = list(pool.map(search, [(int(w), many) for w in sys.argv[2:]]))
    all_ = sorted((f for x in r for f in x[2]), key=lambda f: -f['score']); n = sum(x[1] for x in r); print(f'{n} thick places by dice in {len(r)} webs; FANS at {len(all_)} ({len(all_)/n:.0%}); seen from so many of twelve sides: {np.bincount([f["sides"] for f in all_], minlength=13).tolist()}')
    for f in all_[:20]: print({k: v for k, v in f.items() if k not in ('at', 'end', 'along', 'side')})
    json.dump(all_, open(HERE+'/fans.json', 'w'), indent=0)
