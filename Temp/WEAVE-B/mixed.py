"""THE FAN IN THE ROPE, LEAVES IN THE HOLLOWS. Three planes through the rope's line (0, 60, 120 degrees), which glide from depth to depth, and side by side with the first of them leaves at 0.6, 0.9 and 1.2 pictures to either side, which come in as one nears.
Every bit of the even beginning belongs to the cloth nearest to it: all cloths hold the rope's line, so that is a sum in the plane across it, done once (`shares`).
python3 mixed.py weigh <webs> [depth...]     python3 mixed.py stills <out> <depth:angle>...     python3 mixed.py film|through <out> <part> <of> [pictures]"""
import sys, os, json, numpy as np
import flight as F
from pack import piece
FAN, OUT, CAP = (0, 60, 120), (-4, -3, -2, 2, 3, 4), .4          # no bit of a cloth stands for more than so far to a side (pictures)
STEP = .02
def shares(fan=FAN, out=OUT, R=3.2, many=6_000_000):
    """For every cloth: how thick a piece of the beginning a dot of it stands for, by how far from the line it began."""
    p = np.random.default_rng(3).uniform(-R, R, (many, 2)); best, who, where = np.full(many, CAP), np.full(many, -1), np.zeros(many)
    for i, c in enumerate([*fan, *(('leaf', n) for n in out)]):
        if isinstance(c, tuple): off, t = p[:, 1]-c[1]*.3, p[:, 0]
        else: a = np.radians(c); t, off = p[:, 0]*np.cos(a)+p[:, 1]*np.sin(a), p[:, 1]*np.cos(a)-p[:, 0]*np.sin(a)
        s = np.abs(off) < best; best[s] = np.abs(off[s]); who[s] = i; where[s] = t[s]
    n = int(2*R/STEP); got = {}
    for i, c in enumerate([*fan, *(('leaf', n_) for n_ in out)]):
        h = np.bincount(np.clip(((where[who == i]+R)/STEP).astype(int), 0, n-1), minlength=n)*(2*R)**2/many/STEP; h = (h+h[::-1])/2 if not isinstance(c, tuple) else h; got[c] = np.convolve(np.pad(h, 2, mode='edge'), np.ones(5)/5, 'valid')
    return lambda c, t: np.interp(t, (np.arange(n)+.5)*STEP-R, got[c])
class Mixed(F.Flight):
    def __init__(o, fan='kept/three', leaves='kept/leaves', levels=(1, 2, 3, 4, 5), stars=True):
        super().__init__(fan, [str(a) for a in FAN], levels, False); W = shares(); o.fan = [str(a) for a in FAN]
        for (k, a), c in o.all.items():
            nt, ns = c['hA'].shape; t = (np.arange(nt)+.5-nt/2)*c['gap']; b = W(int(a), t); f = 4*W(int(a), t/4) if k > 1 else b; line = lambda v: np.repeat((v/F.WIDE)[:, None], ns, 1).astype('f4'); c['w0'], c['w1'] = line(f), line(b); c['W'] = lambda t, a=int(a): W(a, t)
        for k in levels:
            for n in OUT:
                f = f'{leaves}/{k}-{n}.npz'
                if not os.path.exists(f): continue
                d = f'{leaves}/open'; os.makedirs(d, exist_ok=True); z = np.load(f)
                for q, v in (('B', 'P'), ('hB', 'hot')):
                    if not os.path.exists(f'{d}/{k}-{n}-{q}.npy'): np.save(f'{d}/{k}-{n}-{q}.{os.getpid()}.npy', z[v].astype('f4')); os.replace(f'{d}/{k}-{n}-{q}.{os.getpid()}.npy', f'{d}/{k}-{n}-{q}.npy')
                B, h = (np.load(f'{d}/{k}-{n}-{q}.npy', mmap_mode='c') for q in ('B', 'hB')); gap = float(z['gap']); nt, ns = h.shape; t, s = ((np.arange(m)+.5-m/2)*gap for m in (nt, ns)); w = np.repeat((W(('leaf', n), t)/F.WIDE)[:, None], ns, 1).astype('f4')
                o.all[k, f'leaf{n}'] = dict(k=k, a=f'leaf{n}', gap=gap, A=B, B=B, hA=h, hB=h, cov=np.outer(piece(t, 0, nt*gap/2), piece(s, 0, ns*gap/2)).astype('f4') if k > 1 else np.ones((nt, ns), 'f4'), inner=np.zeros((nt, ns), 'f4'), w0=w*(0 if k > 1 else 1), w1=w, w=w)
        for c in o.all.values(): c['w'] = c['w1']
        if stars:
            o.W = W; o.stars = [o.fan_stars(a) for a in o.fan] if (3, '0') in o.all else []; o.stars += [o.leaf_stars(c) for (k, a), c in o.all.items() if k >= 3 and a.startswith('leaf')]
    def fan_stars(o, a):
        c = o.all[3, a]; at, cov, luck, left, u = super().deal(a, tell=True); rng = np.random.default_rng(900+int(a)); dice = rng.random(len(luck)); W = c['W']; w = [W(u*4.**(k-1))*4.**(1-k) for k in (3, 4, 5)]; keep = [np.ones(len(luck), 'f4')]          # `u`: how far from the line it began (map widths)
        for i in (1, 2): keep.append(np.where(cov[i] > .5, dice < np.minimum(1, w[i]/np.maximum(w[0], 1e-9)), keep[-1]).astype('f4'))
        return at, cov, luck, left, keep
    def leaf_stars(o, c, near=1.3):
        k = c['k']; rng = np.random.default_rng(700+50*k+int(c['a'][4:])); B = np.asarray(c['B']); g = c['gap']*4.**(1-k); num = rng.poisson(g*g/(12/93000)**2*c['w'][:-1, :-1]*4.**(3-k)*c['cov'][:-1, :-1]*(np.linalg.norm(B[:-1, :-1], axis=-1) < near)); i, j = np.nonzero(num); r = np.repeat(np.arange(len(i)), num[i, j]); i, j = i[r], j[r]; N = len(i); x, y = rng.random((2, N, 1)).astype('f4')
        p = ((B[i, j]*(1-y)+B[i, j+1]*y)*(1-x)+(B[i+1, j]*(1-y)+B[i+1, j+1]*y)*x)*np.float32(4.**(1-k)); area = np.linalg.norm(np.cross(B[i, j+1]-B[i, j], B[i+1, j]-B[i, j]), axis=-1); left = np.clip(.66-.045*np.log2(c['gap']**2/(area+c['gap']**2/400)+.02), .32, .9); one, no = np.ones(N, 'f4'), np.zeros(N, 'f4')
        return [p]*3, [one]*3, np.maximum(1e-4, rng.random(N)), [left]*3, [one if j >= k else no for j in (3, 4, 5)]
    def see(o, d, *a, **k):
        for c in o.all.values(): g = F.come(c['k'], d); c['w'] = c['w1'] if g >= 1 or c['k'] == 1 else c['w0'] if g <= 0 else c['w0']+np.float32(g)*(c['w1']-c['w0'])
        return super().see(d, *a, **k)
    def weigh(o, webs, k):
        import weigh as V; P = 4.**(1-k); j = json.load(open(f'{webs}/n{k}/web.json')); mid = np.array(j['runs'][-1]['middle']); place = np.array(json.load(open('../WEAVE-C/one-place.json'))['places'][3]); n, r = 8, .4; own = V.onto(np.fromfile(f'{webs}/n{k}/dots.f32', 'f4').reshape(-1, 4)[:, :3]/P+((mid-place)/P).astype('f4'), (j['runs'][-1]['d']/P)**3, n, r)
        got = sum(V.onto(np.asarray(c['B']).reshape(-1, 3), (c['w1']*F.WIDE*c['cov']*c['gap']**2).ravel(), n, r) for c in o.all.values() if c['k'] == k); q = np.argsort(-own); h = np.searchsorted(np.cumsum(own[q]), own.sum()/2)+1; rope, thin = q[:h], q[n**3//2:]
        print(f'depth {k}, {sum(c["k"] == k for c in o.all.values())} cloths: the whole {got.sum()/own.sum():.2f}, the rope {got[rope].sum()/own[rope].sum():.2f}, the hollow {got[thin].sum()/own[thin].sum():.2f}; room with web and no cloth {((got == 0) & (own > 0)).sum()/(own > 0).sum():.0%}', flush=True)
if __name__ == '__main__':
    import look as L, time
    what = sys.argv[1]
    if what == 'weigh': m = Mixed(stars=False); [m.weigh(sys.argv[2], int(k)) for k in sys.argv[3:] or (3, 4, 5)]; sys.exit()
    out = sys.argv[2]; os.makedirs(out, exist_ok=True); m = Mixed(stars=what != 'look')
    if what == 'stills':
        for v in sys.argv[3:]: d, a = map(float, v.split(':')); t = time.time(); px, p = m.see(d, *m.side(a)); L.save(f'{out}/{v.replace(":", "-")}.png', px, 4); q = p.cells(p.m); print(v, f'{time.time()-t:.1f} s', *['%.2g' % np.quantile(q, x) for x in (.01, .1, .25, .5, .75, .9, .99, .9991)], flush=True)
    else:
        part, of = int(sys.argv[3]), int(sys.argv[4]); n = int(sys.argv[5]) if len(sys.argv) > 5 else F.N
        for i in range(part, n, of):
            f = f'{out}/{i:04d}.png'
            if os.path.exists(f): continue
            if what == 'film': d, a, r = F.where(i/(n-1)); px, _ = m.see(d, *m.side(a, r))
            else: v = m.side(0); x = -.9+1.8*i/(n-1); px, _ = m.see(3, *v, at=v[2]*x)
            L.save(f, px, 1)
