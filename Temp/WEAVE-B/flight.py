"""THE FLIGHT: lane C's nested cloths, every dot weighed by its wedge (weigh.py) and gliding from depth to depth (pack.py, lay.c), its galaxies fixed on the beginning.
python3 flight.py <packed> stills <out folder> <depth:angle:roll>...      python3 flight.py <packed> film|through <out folder> <part> <of> [pictures]"""
import sys, os, json, ctypes, numpy as np, numba as nb
sys.path.insert(0, '../WEAVE-C')
import look as L, shot as S
from scipy.ndimage import map_coordinates as mc
F = np.ctypeslib.ndpointer('f4', flags='C'); lib = ctypes.CDLL(os.path.abspath('kept/lay.so')); I = ctypes.c_int; lib.lay.argtypes = [I]*3+[F]*7+[F, I, I, F, F, I, F]
ease = lambda t: (lambda u: u*u*(3-2*u))(min(1., max(0., t))); LAYER, FAR = .2, 1.7; WIDE = 3*LAYER          # so thick a layer of even matter is 1
SLICES = 16          # through the layer, one behind another
LOOK = json.load(open('flight-look.json')) if os.path.exists('flight-look.json') else {}
come = lambda k, d: 1. if k <= 1 else ease(d-k+1)          # how far depth k's dots have come from their places in the coarser cloth
@nb.njit(cache=True)
def light(px, x, y, r, g, b, lit):
    for i in range(len(x)):
        a = px[y[i], x[i]]; l = lit[i]; a[0] = min(255., a[0]+(r[i]-.4*a[0])*l); a[1] = min(255., a[1]+(g[i]-.4*a[1])*l); a[2] = min(255., a[2]+(b[i]-.4*a[2])*l)
class Flight:
    def __init__(o, folder, angles=None, levels=(1, 2, 3, 4, 5), stars=True):
        have = sorted({f.split('-')[1] for f in os.listdir(folder)}, key=float); o.angles = angles or have; o.all = {}; n = len(o.angles); al = sorted(float(a) for a in o.angles)
        for a in o.angles:
            i = al.index(float(a)); up, down = (al[(i+1) % n]-al[i]) % 180 or 180, (al[i]-al[i-1]) % 180 or 180; wedge = (np.tan(np.radians(min(up, 175)/2))+np.tan(np.radians(min(down, 175)/2))) if n > 1 else 1.
            for k in levels:
                if not os.path.exists(f'{folder}/{k}-{a}-meta.npy'): continue
                meta = np.load(f'{folder}/{k}-{a}-meta.npy'); c = {q: np.load(f'{folder}/{k}-{a}-{q}.npy', mmap_mode='c') for q in ('A', 'B', 'hA', 'hB', 'cov', 'inner', 't')}; c.update(k=k, a=a, gap=float(meta[0]), wedge=wedge/WIDE); c['w'] = (np.asarray(c.pop('t'))*c['wedge']).astype('f4'); o.all[k, a] = c
                if float(a) == 0: o.es, o.et, o.en = meta[1:4], meta[4:7], meta[7:10]
        o.stars = [o.deal(a) for a in o.angles if (3, a) in o.all] if stars else []
    def deal(o, a, near=1.3, tell=False):
        """Galaxies by weight, dealt once on the beginning: one stands on the same dot of matter at every depth and from every side."""
        rng = np.random.default_rng(100+int(float(a))); c = o.all[3, a]; P = np.asarray(c['B']); n = rng.poisson((c['gap']/16)**2/(12/93000)**2*c['w'][:-1, :-1]*(np.linalg.norm(P[:-1, :-1], axis=-1) < near)); i, j = np.nonzero(n); r = np.repeat(np.arange(len(i)), n[i, j]); i, j = i[r]+rng.random(len(r)), j[r]+rng.random(len(r)); u, v = (i+.5-P.shape[0]/2)*c['gap']/16, (j+.5-P.shape[1]/2)*c['gap']/16; at, cov, thick = [], [], []
        for k in (3, 4, 5):
            if (k, a) not in o.all: at.append(at[-1]); cov.append(np.zeros(len(i), 'f4')); thick.append(thick[-1]); continue
            d = o.all[k, a]; q = d['gap']*4.**(1-k); B = np.asarray(d['B']); where = np.stack([u/q+B.shape[0]/2-.5, v/q+B.shape[1]/2-.5]); at.append(np.stack([mc(B[..., x], where, order=1, mode='nearest') for x in range(3)], -1)*np.float32(4.**(1-k))); cov.append(mc(np.asarray(d['cov']), where, order=1, mode='constant') if k > 3 else np.ones(len(i), 'f4'))
            area = np.linalg.norm(np.cross(np.diff(B, axis=0)[:, :-1], np.diff(B, axis=1)[:-1]), axis=-1); thick.append(mc((d['gap']**2/(area+d['gap']**2/400)).astype('f4'), where, order=1, mode='nearest'))
        luck = np.maximum(1e-4, rng.random(len(i))); left = [np.clip(.66-.045*np.log2(t+.02), .32, .9) for t in thick]; return (at, cov, luck, left, u) if tell else (at, cov, luck, left)
    def see(o, d, right, down, ahead, at=(0, 0, 0), cells=384, stats=None, tell=None, stars=True, fade=False):
        p = L.Pic(cells); wide = 4.**(1-d); e = np.zeros(18, 'f4'); e[:9] = np.concatenate([right, down, ahead]); e[10:12] = FAR, LAYER; m, mh, deep = np.zeros((p.h, p.w), 'f4'), np.zeros((p.h, p.w), 'f4'), np.zeros((SLICES, p.h, p.w), 'f4')
        for (k, a), c in o.all.items():
            if k > 1 and d <= k-1: continue
            s = 4.**(1-k)/wide; g = come(k, d); fin = 1. if d > k and o.taken(k, a) else 0.; e[9], e[12], e[13] = s, g, fin; e[15:] = at
            x = np.log2(.75/(c['gap']*s*cells)); s0 = max(0, int(np.floor(x))); f = min(1., max(0., (x-s0-.6)/.4)) if x > 0 else 0.; nt, ns = c['hA'].shape
            for st, part in ((2**s0, 1-f), (2**(s0+1), f)):
                if part > 0: e[14] = c['gap']**2*part; lib.lay(nt, ns, st, c['A'], c['B'], c['hA'], c['hB'], c['w'], c['cov'], c['inner'], e, p.w, p.h, m, mh, SLICES, deep)
        shines = m if os.environ.get('PLAIN') else np.sqrt(np.einsum('kyx,kyx->yx', deep, deep)); p.m, p.mm = shines.astype('f8'), (mh/np.maximum(m, 1e-12)*shines).astype('f8')          # hot gas shines by the square of how thick it lies: one dense thread outshines thirty thin ones behind one another
        told = {}
        if LOOK and stats is None: stats = {q: L.between(LOOK[q], d) for q in ('top', 'cold', 'hot')}; stats['top'] = 2.**stats['top']; stats['cold'] = max(stats['cold'], stats['hot']-5)
        px = L.paint(p, d, stars=False, stats=stats, tell=told if tell is None else tell).astype('f4'); full = ease((d-3.2)/.8)
        if stars and full > 0:
            for (P3, P4, P5), (_, c4, c5), luck, left, *keep in o.stars:
                g4, g5 = (c4*come(4, d))[:, None], (c5*come(5, d))[:, None]; X = (P3+g4*(P4-P3)+g5*(P5-P4))/np.float32(wide)-np.asarray(at, 'f4'); z = X@np.asarray(ahead, 'f4'); near = FAR/np.maximum(z+FAR, .25*FAR); x, y = np.floor((X@np.asarray(right, 'f4'))*near*p.cw+p.cw/2), np.floor((X@np.asarray(down, 'f4'))*near*p.cw+p.ch/2); ok = (x >= 0) & (y >= 0) & (x < p.cw) & (y < p.ch) & (np.abs(z) < 2*LAYER) & (z > -.8*FAR)
                lit = np.clip(.1*luck[ok]**-.8*(.55+.75*max(0, d-4)), 0, 1)*np.clip(2-np.abs(z[ok])/LAYER, 0, 1)*full*SHINE; lit = lit*(keep[0][0]+come(4, d)*(keep[0][1]-keep[0][0])+come(5, d)*(keep[0][2]-keep[0][1]))[ok] if keep else lit; lf = (left[0]+g4[:, 0]*(left[1]-left[0])+g5[:, 0]*(left[2]-left[1]))[ok]; old = 1-np.clip(lf/.9, 0, 1); D = L.D; mix = L.mix
                ink = np.where((old < .35)[:, None], mix(D['blue'], D['pale'], (old/.35)[:, None]), np.where((old < .7)[:, None], mix(D['pale'], D['amber'], ((old-.35)/.35)[:, None]), mix(D['amber'], D['rose'], ((old-.7)/.3)[:, None]))).astype('f4'); light(px, x[ok].astype('i4'), y[ok].astype('i4'), *ink.T, lit.astype('f4'))
        return px.clip(0, 255).astype('u1'), p
    def taken(o, k, a): return (k+1, a) in o.all
    def side(o, angle, roll=20): dn, ah = S.turn(o.et, o.en, angle); r, d = S.turn(o.es, dn, roll); return r, d, ah
class Leaves(Flight):
    """The same flight through leaves (packleaves.py) and not through a fan."""
    def __init__(o, folder, stars=True):
        o.all = {}
        for f in sorted(os.listdir(folder)):
            if not f.endswith('-meta.npy'): continue
            k, a = f[:-9].split('-'); k = int(k); m = np.load(f'{folder}/{f}'); c = {q: np.load(f'{folder}/{k}-{a}-{q}.npy', mmap_mode='c') for q in ('A', 'B', 'hA', 'hB', 'cov', 'inner', 't')}; c.update(k=k, a=a, gap=float(m[0]), n=int(m[10]), m=int(m[11]), share=m[12]); c['w'] = (np.asarray(c.pop('t'))/WIDE).astype('f4'); o.all[k, a] = c; o.es, o.et, o.en = m[1:4], m[4:7], m[7:10]
        o.deep = max(k for k, _ in o.all); o.stars = [x for n in sorted({c['n'] for c in o.all.values() if c['k'] == 3}) if (x := o.deal_leaf(n))] if stars else []
    def taken(o, k, a): return k < o.deep
    def deal_leaf(o, n, near=1.3):
        """A galaxy of a leaf goes with one of the finer leaves that glide out of it, by their matter; and so again."""
        rng = np.random.default_rng(500+n); c = next(x for x in o.all.values() if x['k'] == 3 and x['n'] == n); P = np.asarray(c['B']); num = rng.poisson((c['gap']/16)**2/(12/93000)**2*.3*(np.linalg.norm(P[:-1, :-1], axis=-1) < near)); num = (num*1.).astype(int); i, j = np.nonzero(num); r = np.repeat(np.arange(len(i)), num[i, j]); N = len(r)
        if N == 0: return None
        u, v = (i[r]+rng.random(N)+.5-P.shape[0]/2)*c['gap']/16, (j[r]+rng.random(N)+.5-P.shape[1]/2)*c['gap']/16
        def on(d, u, v):
            q = d['gap']*4.**(1-d['k']); B = np.asarray(d['B']); w = np.stack([u/q+B.shape[0]/2-.5, v/q+B.shape[1]/2-.5]); area = np.linalg.norm(np.cross(np.diff(B, axis=0)[:, :-1], np.diff(B, axis=1)[:-1]), axis=-1); return np.stack([mc(B[..., x], w, order=1, mode='nearest') for x in range(3)], -1)*np.float32(4.**(1-d['k'])), mc(np.asarray(d['cov']), w, order=1, mode='constant'), mc((d['gap']**2/(area+d['gap']**2/400)).astype('f4'), w, order=1, mode='nearest')
        p, _, h = on(c, u, v); at, cov, thick, leaf = [p], [np.ones(N, 'f4')], [h], np.full(N, n)
        for k in (4, 5):
            kids = [x for x in o.all.values() if x['k'] == k]; p, cv, h, nxt, dice = at[-1].copy(), np.zeros(N, 'f4'), thick[-1].copy(), np.full(N, 99), rng.random(N)
            for m in np.unique(leaf):
                fam = [x for x in kids if x['m'] == m]; low = 0.
                for x in fam:
                    high = low+x['share']/4; s = np.flatnonzero((leaf == m) & (dice >= low) & (dice < high)); low = high
                    if len(s): p[s], cv[s], h[s] = on(x, u[s], v[s]); nxt[s] = x['n']
            at.append(p); cov.append(cv); thick.append(h); leaf = nxt
        return at, cov, np.maximum(1e-4, rng.random(N)), [np.clip(.66-.045*np.log2(t+.02), .32, .9) for t in thick]
SHINE = float(LOOK.get('shine', 1))
if 'thick' in LOOK: L.THICK = [None]+LOOK['thick'][1:]
N = 500
def where(t):
    """t from 0 to 1: how deep, how far round, how it leans. 12 s of falling, 8 once round."""
    if t < .6: x = t/.6; return 1+4*(.35*ease(x)+.65*x), 60-60*ease((x-.3)/.7), 20-6*ease(x)
    x = (t-.6)/.4; return 5-.7*ease(x*3)+.7*0, -360*(.6*x+.4*ease(x)), 14+6*ease(x)
if __name__ == '__main__':
    import time; f = (Leaves if 'leaves' in sys.argv[1] else Flight)(sys.argv[1]); what, out = sys.argv[2:4]; os.makedirs(out, exist_ok=True)
    if what == 'look':          # the heat's scale, read once a depth from four sides (what is empty left out), and kept: on a moving picture its own would pump
        got = {q: [0] for q in ('top', 'cold', 'hot')}
        for d in (1, 2, 3, 4, 5):
            v = []
            for a in (0, 45, 90, 135): _, p = f.see(d, *f.side(a), stats=dict(top=1., cold=-9., hot=0.), stars=False); h = np.log2(p.heat()+1e-12)[1::3, 1::3]; v.append(h[p.cells(p.m) > .02])
            v = np.concatenate(v)
            if len(v) < 500: v = np.zeros(500)
            for q, at in (('top', .9995), ('cold', .25), ('hot', .997)): got[q].append(round(float(np.quantile(v, at)), 2))
        old = LOOK or {}; old.update(got); json.dump(old, open('flight-look.json', 'w')); print(old)
    elif what == 'stills':
        for v in sys.argv[4:]:
            d, a, r = (float(x) for x in (v+':20').split(':')[:3]); t = time.time(); tell = {}; px, p = f.see(d, *f.side(a, r), tell=tell); L.save(f'{out}/{v.replace(":", "-")}.png', px, 4); m = p.cells(p.m); print(v, f'{time.time()-t:.1f} s', ['%.2g' % np.quantile(m, q) for q in (.01, .1, .25, .5, .75, .9, .99, .9991)], {k: '%.2g' % x for k, x in tell.items()}, flush=True)
    else:
        part, of = int(sys.argv[4]), int(sys.argv[5]); n = int(sys.argv[6]) if len(sys.argv) > 6 else N
        for i in range(part, n, of):
            if what == 'film': d, a, r = where(i/(n-1)); px, _ = f.see(d, *f.side(a, r))
            else: a = f.side(0); x = -1.2+2.4*i/(n-1); px, _ = f.see(3.6, *a, at=a[2]*x)          # straight through a cloth, square to it
            L.save(f'{out}/{i:04d}.png', px, 1)
