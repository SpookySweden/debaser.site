"""THE FALL: the nested cloths (nested.py) seen from anywhere, at any width. Each piece of matter is drawn once, by the finest cloth that holds it and that one is near enough to see."""
import sys, os, json, numpy as np
import numba as nb, look as L, shot as S
DEALT = .8                                          # (weights begin at 1 and go up to 3: so many galaxies less for each, that a picture of depth 4 has the original's fifty thousand)
THICK, DEEP = .6, 3.                                       # a cloth's dot stands for the wedge of the beginning that lies nearer to its cloth than to any other: the thicker the farther out it began. Against so thick a layer of even matter (picture widths); what began very far off lies deeper than one layer shows
# (near the middle all cloths stand for the same matter, and there their shares by how they face the eye add up to one)
def weighs(r): x = np.pi/3*r/THICK; return np.sqrt((1+x*x)/(1+(x/DEEP)**2)).astype('f4')
COMES = {2: (1., 1.5), 3: (2., 2.5), 4: (2.5, 3.), 5: (4., 4.5)}      # at a depth one sees its own cloth, and the finer one sets out from there and has arrived half a depth on. Any earlier, and it draws the strands of a rope into one line (depth 2) or leaves loose dust in it (depth 4). ONE EXCEPTION, by eye: depth 3 already has the finer one, for with its own alone its rope is a smooth stroke
LAYER, FAR = .2, 1.7                               # full light so far before and behind (picture widths, dying away over as much again); how far the eye stands
HEAT = dict(top=[0, .0073, .0041, .0035, .0017, .0018], cold=[0, -12, -12, -12.5, -12.5, -12.5], hot=[0, -7.4, -8.3, -8.5, -9.9, -9.9])      # the heat's scale by depth, read once: on a moving picture its own would pump
scale = lambda d: {k: L.between(v, d) for k, v in HEAT.items()}
def ways(n, s): i = np.arange(0, n, s); return i if i[-1] == n-1 else np.append(i, n-1)                    # every s-th dot, and the last
@nb.njit(parallel=True, fastmath=True, cache=True)
def sampled(A, ny, nx, y0, x0, by):
    """A coarser cloth read at the places of a finer one's dots."""
    out = np.empty((ny, nx, A.shape[2]), np.float32)
    for j in nb.prange(ny):
        v = min(max(y0+j*by, 0.), A.shape[0]-1.001); b = int(v); v -= b
        for i in range(nx):
            u = min(max(x0+i*by, 0.), A.shape[1]-1.001); a = int(u); u -= a
            for c in range(A.shape[2]): out[j, i, c] = (A[b, a, c]*(1-u)+A[b, a+1, c]*u)*(1-v)+(A[b+1, a, c]*(1-u)+A[b+1, a+1, c]*u)*v
    return out
class Cloths:
    def __init__(o, folder, angles=(0, 30, 60, 90, 120, 150, 'across'), levels=(1, 2, 3, 4, 5)):
        o.all = []; last = {}
        for k in levels:
            for a in angles:
                f = f'{folder}/{k}-{a}.npz'
                if not os.path.exists(f): continue
                z = np.load(f); P = z['P']; gap = float(z['gap']); ny, nx = P.shape[:2]; one = 4.**(1-k)
                if a == 0: o.es, o.et, o.en = z['es'], z['et'], z['en']
                t, u = ((np.arange(n)+.5-n/2)*gap for n in (ny, nx)); A = np.concatenate([P*one, z['V']*one, z['hot'][..., None]*one*one], -1).astype('f4')      # (all in map widths from here on)
                c = dict(k=k, a=a, n=np.cross(z['es'], z['et']), gap=gap*one, half=((nx-1)/2*gap*one, (ny-1)/2*gap*one), r=(np.hypot(t[:, None], u[None]) if a == 'across' else np.broadcast_to(np.abs(t)[:, None], (ny, nx))).astype('f4')*np.float32(one), hole=None)
                if a in last:                                  # GLIDING (lane B's find): each dot of a finer cloth has its place in the coarser one as well, and goes from there to its own. At its rim it stays there: so all is one cloth without a seam
                    m = last[a]; h = m['A'].shape; C = sampled(m['A'], ny, nx, h[0]/2-.5-c['half'][1]/m['gap'], h[1]/2-.5-c['half'][0]/m['gap'], c['gap']/m['gap']); A = C+(A-C)*S.rim((ny, nx))[..., None]; c['from'] = C; m['hole'] = c['half']
                c['A'] = A; last[a] = c; o.all.append(c)
        for c in o.all: c['stars'] = o.deal(c, angles) if c['k'] >= 3 else None
    def deal(o, c, angles):
        """Its galaxies, once for all: by weight, each at its own place on the cloth, its own luck, how much it has left to burn."""
        k = c['k']; rng = np.random.default_rng(100*k+angles.index(c['a'])); n = rng.poisson(c['gap']**2/(12/93000)**2*DEALT*weighs(c['r']*4.**(k-1))[:-1, :-1]); i, j = np.nonzero(n); r = np.repeat(np.arange(len(i)), n[i, j]); i, j = i[r], j[r]; u, v = rng.random((2, len(i), 1)).astype('f4')
        on = lambda P: (P[i, j, :3]*(1-u)+P[i, j+1, :3]*u)*(1-v)+(P[i+1, j, :3]*(1-u)+P[i+1, j+1, :3]*u)*v
        P = c['A']; a, b, d = P[i, j, :3], P[i, j+1, :3], P[i+1, j, :3]; g2 = c['gap']**2; thick = g2/(np.linalg.norm(np.cross(b-a, d-a), axis=1)+g2/400)     # (how much its own piece has drawn together)
        x, y = ((q+w[:, 0]-(m-1)/2)*c['gap'] for q, w, m in ((j, u, P.shape[1]), (i, v, P.shape[0]))); hole = c['hole'] or (0, 0)
        return np.column_stack([on(P), on(c['from']) if 'from' in c else on(P), np.maximum(1e-4, rng.random(len(i))), np.clip(.66-.045*np.log2(thick+.02), .32, .9), rng.random(len(i)), (np.abs(x) < hole[0]) & (np.abs(y) < hole[1])]).astype('f4')
    def see(o, depth, right, down, ahead, cells=384, stats=None, tell=None, at=(0, 0, 0), fine=3):
        p = L.Pic(cells, fine); wide = 4.**(1-depth); r, d, a = (np.asarray(v, 'f4') for v in (right, down, ahead)); at = np.asarray(at, 'f4')
        def on(X):                                             # places on the picture (squares), how large things are there, and how much of their light comes
            X = X/np.float32(wide)-at; z = X@a; near = FAR/np.maximum(z+FAR, .25); return (X@r)*near*p.w+p.w/2, (X@d)*near*p.w+p.h/2, near, np.clip(2-np.abs(z)/LAYER, 0, 1)
        few = 10                      # few layers in one line of sight: the cloth that faces the eye counts for most. (Even powers up to the tenth, over six planes a twelfth of a turn apart, add up to the same from every side: nothing pumps while one turns)
        turned = {c['a']: abs(float(c['n']@a))**few for c in o.all}; whole = sum(turned.values()); turned = {k: v/whole for k, v in turned.items()}
        comes = lambda k: 1. if k == 1 else 0. if k > 5 else (lambda x: x*x*(3-2*x))(min(1, max(0, (depth-COMES[k][0])/(COMES[k][1]-COMES[k][0]))))      # how far a finer cloth's dots have gone to their own places: as one comes near enough to see them
        x = min(1, max(0, depth-3)); shine = 16.**min(0, depth-4)*x*x*(3-2*x)      # a galaxy four times as far is sixteen times fainter; at depth 3 and farther out they are the web's own light
        for c in o.all:
            # a cloth stands for all those that lie beside it: along its own plane one would see as much matter through them as from straight before it, not a band. So it weighs by how squarely it faces the eye, and the shares sum to one
            k = c['k']; faces = turned[c['a']]; mine, finer = comes(k), comes(k+1) if c['hole'] else 0.
            if mine <= 0 or faces < .004: continue
            g = c['gap']/wide*cells; x = np.log2(.75/g); s0 = max(0, int(np.floor(x))); f = min(1, max(0, (x-s0-.6)/.4)) if x > 0 else 0.; ny, nx = c['A'].shape[:2]
            for s, part in ((2**s0, 1-f), (2**(s0+1), f)):
                if part <= 0 or min(ny, nx)/s < 6: continue
                I, J = ways(ny, s), ways(nx, s); pick = (slice(None, None, s), slice(None, None, s)) if I[-1] % s == 0 and J[-1] % s == 0 else np.ix_(I, J); A = c['A'][pick]
                if mine < 1: C = c['from'][pick]; A = C+(A-C)*np.float32(mine)
                X, Y, near, lit = on(A[..., :3]); area = np.outer(np.append(np.diff(I), 0), np.append(np.diff(J), 0)).astype('f4')
                if finer > 0:                                  # what the finer cloth holds is not drawn twice
                    y, x1 = ((q-(n-1)/2)*c['gap'] for q, n in ((I, ny), (J, nx))); over = lambda e, h: np.append(np.clip(np.minimum(e[1:], h)-np.maximum(e[:-1], -h), 0, None)/np.diff(e), 0); area *= 1-np.outer(over(y, c['hole'][1]), over(x1, c['hole'][0])).astype('f4')
                there = weighs(c['r'][pick]/np.float32(wide))*lit*near*near*area*np.float32(faces*part)
                if there.max() <= 0: continue
                L.lay(X, Y, X, A[..., 3:6], A[..., 6], there, p.w, p.h, (c['gap']/wide*p.w)**2, p.m, p.mv, p.mm)
            if c['stars'] is not None and depth > 3:
                st = c['stars']; X, Y, near, lit = on(st[:, :3] if mine >= 1 else st[:, 3:6]+(st[:, :3]-st[:, 3:6])*np.float32(mine)); lit = lit*np.clip((faces-st[:, 8])*8+.5, 0, 1)*mine*(1-st[:, 9]*finer)*shine; ok = (X >= 0) & (Y >= 0) & (X < p.w) & (Y < p.h) & (lit > 0); p.stars.append(np.column_stack([X[ok]/p.f, Y[ok]/p.f, st[ok, 6], st[ok, 7], lit[ok]]))
        return L.paint(p, depth, stats=stats or scale(depth), tell=tell), p
    def side(o, angle, roll=20): dn, ah = S.turn(o.et, o.en, angle); r, d = S.turn(o.es, dn, roll); return r, d, ah
    def end(o, angle, off=20, roll=0): dn, ah = S.turn(o.et, o.en, angle); a = o.es*np.cos(np.deg2rad(off))+ah*np.sin(np.deg2rad(off)); r = o.es*np.sin(np.deg2rad(off))-ah*np.cos(np.deg2rad(off)); r, d = S.turn(r, dn, roll); return r, d, a
if __name__ == '__main__':                                     # python3 fall.py <nested cloths> <out folder> <depth:angle or depth:end>...
    import time; from multiprocessing import get_context
    c = Cloths(sys.argv[1])
    def one(v):
        d, a = v.split(':'); t = time.time(); px, p = c.see(float(d), *(c.end(90) if a == 'end' else c.side(float(a)))); L.save(f'{sys.argv[2]}/{d}-{a}.png', px, 4); m = p.cells(p.m)
        return v, f'{time.time()-t:.1f} s', [float('%.2g' % np.quantile(m, q)) for q in (.01, .1, .25, .5, .75, .9, .99, .9991)]
    with get_context('fork').Pool(4) as pool:                  # (all share the cloths of the one that read them)
        for r in pool.imap(one, sys.argv[3:]): print(*r, flush=True)
