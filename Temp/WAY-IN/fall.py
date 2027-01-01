"""THE WAY IN: the nested cloths (nested.py) seen by an eye that stands IN them. How large, how finely threaded and how bright a piece is goes by ITS OWN distance from the eye, and what lies nearer covers it.
All in one unit: W, the picture's width at what one goes to (`View.wide`, in map widths). The eye stands F of them before that point.
The old film's view (a thin slice seen by a telescope from outside, one depth for the whole picture) is kept as `outside`, for the proof."""
import os, numpy as np
import numba as nb, look as L, shot as S
DEALT = .8                                          # (galaxies for each original one, times a dot's weight)
THICK, DEEP = .6, 3.                                # a cloth's dot stands for the wedge of the beginning that lies nearer to its cloth than to any other: the thicker the farther out it began. Against so thick a layer of even matter (picture widths)
def weighs(r, deep=DEEP, much=1.): x = np.pi/3*much*r/THICK; return np.sqrt((1+x*x)/(1+(x/deep)**2)).astype('f4')      # (`deep`: no more than so many layers. Three was right for a thin slice; inside the rope nearly all there is fell in from far off, and was robbed of most of its weight)
COMES = {2: (1., 1.5), 3: (2., 2.5), 4: (2.5, 3.), 5: (4., 4.5), 6: (5., 5.5), 7: (5.5, 6.)}      # from which depth to which a finer cloth's dots glide from their places in the coarser one to their own. Here each dot has its own depth, by its own distance
SWAP = .04                                          # over so much of a depth the finer cloth takes over from the coarser one; it lies in the same place then, so nothing is seen of it
LAYER = .2                                          # the old slice: full light so far before and behind
FIRST, FARTHEST = .08, 12.                          # W: the nearest and the farthest that is drawn
EVERY, STEPS = 1.09, 60                             # the steps of distance that cover one another, each so many times as far as the last
BLOCK = 64
SEAM = .00007                                       # of a map: half the width of the seam between two cloths that share the room by place (a tenth of the rope's half width)
HEAT = dict(top=[0, .0073, .0041, .0035, .0017, .0018], cold=[0, -12, -12, -12.5, -12.5, -12.5], hot=[0, -7.4, -8.3, -8.5, -9.9, -9.9])
scale = lambda d: {k: L.between(v, min(4., d)) for k, v in HEAT.items()}
ease = lambda x: x*x*(3-2*x)
def gaussian(a, r): from scipy.ndimage import gaussian_filter1d; return gaussian_filter1d(a, r, axis=0, mode='nearest')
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
@nb.njit(parallel=True, cache=True)
def bounds(A, B, many):
    """A ball round each block of a cloth: its middle and how far its dots reach."""
    ny, nx = A.shape[:2]; my, mx = many; out = np.zeros((my, mx, 4), np.float32)
    for p in nb.prange(my):
        for q in range(mx):
            lo = np.full(3, 1e9); hi = np.full(3, -1e9)
            for r in range(p*B, min(ny, (p+1)*B+1)):
                for c in range(q*B, min(nx, (q+1)*B+1)):
                    for k in range(3): lo[k] = min(lo[k], A[r, c, k]); hi[k] = max(hi[k], A[r, c, k])
            d = 0.
            for k in range(3): out[p, q, k] = (lo[k]+hi[k])/2; d += (hi[k]-lo[k])**2
            out[p, q, 3] = d**.5/2
    return out
class View:
    """Where the eye stands and what it looks at. `at`: the point one goes to, in W. K: how much gas lets half through (none: nothing covers). `fade`: the power by which light is thinned past that point."""
    def __init__(v, wide, right, down, ahead, at=(0, 0, 0), lens=.8, K=.5, fade=4., few=10, shares='by place', outside=None, first=FIRST, deep=8., much=1., points=1., skirt=1., only=None, all=0., ink=None):
        """`much`: of the matter about the rope, how many thirds the cloths stand for. `points`: how many times brighter a galaxy may be for being near. `skirt`: the hot gas's glow. To ask with: `only` one cloth ('90'), at its full share, or two ('0+90'), each place in space belonging to the one whose plane lies nearer; `all`: no block left out. `ink`: the depth whose inks are used (none: its own)."""
        v.wide, v.lens, v.K, v.fade, v.few, v.shares, v.first = float(wide), lens, K, fade, few, shares, first; v.r, v.d, v.a, v.at = (np.asarray(x, 'f4') for x in (right, down, ahead, at))
        v.ink = ink; v.much, v.points, v.skirt, v.only, v.every = much, points, skirt, None if only is None else str(only).split('+'), all
        v.deep = DEEP if outside is not None else deep; v.outside = outside is not None; v.depth = float(outside) if v.outside else 1-np.log(v.wide)/np.log(4)
def inside(eye, ahead, right, goal, **kw):
    """The eye at a place of the map (map widths), looking `ahead`; `goal`: how far off what it goes to lies."""
    ahead = np.asarray(ahead, float)/np.linalg.norm(ahead); right = np.asarray(right, float); right = right-(right@ahead)*ahead; right /= np.linalg.norm(right); lens = kw.get('lens', .8); wide = goal/lens
    return View(wide, right, np.cross(ahead, right), ahead, at=(np.asarray(eye, float)+goal*ahead)/wide, **kw)
def outside(depth, right, down, ahead, **kw): return View(4.**(1-depth), right, down, ahead, lens=1.7, outside=depth, **{'fade': None, **kw})      # the film of 25 December
class Cloths:
    def __init__(o, folder, angles=(0, 30, 60, 90, 120, 150, 'across'), levels=(1, 2, 3, 4, 5, 6, 7)):
        o.all = []; last = {}; o.middle = 0.
        for k in levels:
            for a in angles:
                f = f'{folder}/{k}-{a}.npz'
                if not os.path.exists(f): continue
                z = np.load(f); P = z['P']; gap = float(z['gap']); ny, nx = P.shape[:2]; one = 4.**(1-min(k, 6)); aside = float(z['shift']) if 'shift' in z else 0.
                if a == 0: o.es, o.et, o.en = z['es'], z['et'], z['en']
                t, u = ((np.arange(n)+.5-n/2)*gap for n in (ny, nx)); A = np.concatenate([P*one, z['V']*one, z['hot'][..., None]*one*one], -1).astype('f4')      # (all in map widths from here on)
                c = dict(k=k, a=a, n=np.cross(z['es'], z['et']), gap=gap*one, half=((nx-1)/2*gap*one, (ny-1)/2*gap*one), r=np.hypot(t[:, None], u[None]).astype('f4')*np.float32(one) if a == 'across' else np.broadcast_to((np.abs(t).astype('f4')*np.float32(one))[:, None], (ny, nx)), hole=None, beside=0.)
                if a in last:                                  # gliding: each dot of a finer cloth has its place in the coarser one as well, and goes from there to its own. At its rim it stays there: so all is one cloth without a seam
                    m = last[a]; h = m['A'].shape; C = sampled(m['A'], ny, nx, h[0]/2-.5-c['half'][1]/m['gap'], h[1]/2-.5+(aside-c['half'][0])/m['gap'], c['gap']/m['gap']); A = C+(A-C)*S.rim((ny, nx))[..., None]; c['from'] = C; m['hole'] = c['half']; m['beside'] = aside
                c['A'] = A; last[a] = c; o.all.append(c)
                many = tuple(-(-(n-1)//BLOCK) for n in (ny, nx)); b = bounds(A, BLOCK, many)
                if 'from' in c:                                # (a ball round both its places)
                    e = bounds(c['from'], BLOCK, many); d = np.linalg.norm(e[..., :3]-b[..., :3], axis=-1); b[..., :3] = (b[..., :3]+e[..., :3])/2; b[..., 3] = d/2+np.maximum(b[..., 3], e[..., 3])
                c['blocks'] = b
                if k >= 6:                                     # (the finest lies on the disk, and only what is looked at is read: all six take more than a computer holds)
                    for n in ('A', 'from'):
                        if n in c: np.save(f'{f}-{n}.npy', c[n]); c[n] = np.asarray(np.load(f'{f}-{n}.npy', mmap_mode='r'))
                    del P, A, z, m; C = None
                    if os.environ.get('ROOM'): os.remove(f)
        for c in o.all: c['stars'] = o.deal(c, angles) if c['k'] >= 3 else None
        x = [c for c in o.all if c['a'] == 'across']
        if x and hasattr(o, 'es'): x = x[-1]['A']; ny, nx = x.shape[:2]; o.middle = float(np.median(x[ny*3//8:ny*5//8, nx*3//8:nx*5//8, :3]@np.asarray(o.es, 'f4')))      # where along the rope the cloth across it lies
    def deal(o, c, angles):
        """Its galaxies, once for all: by weight, each at its own place on the cloth, its own luck, how much it has left to burn."""
        k = c['k']; rng = np.random.default_rng(100*k+angles.index(c['a'])); n = rng.poisson(c['gap']**2/(12/93000)**2*DEALT*weighs(c['r']*4.**(min(k, 6)-1))[:-1, :-1]); i, j = np.nonzero(n); r = np.repeat(np.arange(len(i)), n[i, j]); i, j = i[r], j[r]; u, v = rng.random((2, len(i), 1)).astype('f4')
        on = lambda P: (P[i, j, :3]*(1-u)+P[i, j+1, :3]*u)*(1-v)+(P[i+1, j, :3]*(1-u)+P[i+1, j+1, :3]*u)*v
        P = c['A']; a, b, d = P[i, j, :3], P[i, j+1, :3], P[i+1, j, :3]; g2 = c['gap']**2; thick = g2/(np.linalg.norm(np.cross(b-a, d-a), axis=1)+g2/400)     # (how much its own piece has drawn together)
        x, y = ((q+w[:, 0]-(m-1)/2)*c['gap'] for q, w, m in ((j, u, P.shape[1]), (i, v, P.shape[0]))); hole = c['hole'] or (0, 0)
        return np.column_stack([on(P), on(c['from']) if 'from' in c else on(P), np.maximum(1e-4, rng.random(len(i))), np.clip(.66-.045*np.log2(thick+.02), .32, .9), rng.random(len(i)), (np.abs(x-c['beside']) < hole[0]) & (np.abs(y) < hole[1])]).astype('f4')
    def share(o, v, c, e, r, X):
        """How much a cloth counts at each dot: by how squarely it faces the line from the eye to that dot, all shares summing to one there.
        `as written`: seven alike. `by place`: the cloth across the rope stands for a layer about its own plane only, so farther along the rope it has no say and the six along it share all (else, looking along the rope, it takes 99 in 100 where it holds nothing)."""
        if v.only is not None:
            if str(c['a']) not in v.only: return np.zeros(r.shape, 'f4')
            if len(v.only) == 1: return np.ones(r.shape, 'f4')
            P = X*np.float32(v.wide); off = lambda q: np.abs(P@q['n'].astype('f4')-o.lies(q)); mine = off(c); other = np.min([off(q) for q in {b['a']: b for b in o.all}.values() if str(q['a']) in v.only and q['a'] != c['a']], 0); return np.clip(.5+(other-mine)/(2*SEAM), 0, 1)      # (at each place the two sum to one, whatever the eye does)
        dr = e/np.maximum(r, 1e-9)[..., None]; f = {b['a']: np.abs(dr@b['n'].astype('f4'))**v.few for b in {q['a']: q for q in o.all}.values()}; x = f.pop('across', None); six = sum(f.values()) if f else 0.
        if v.shares == 'as written' or x is None or not f: return (x if c['a'] == 'across' else f[c['a']])/np.maximum(six+(0 if x is None else x), 1e-30)
        near = np.clip(2-np.abs(X@np.asarray(o.es, 'f4')*v.wide-o.middle)/(.15*np.maximum(r, v.first)/v.lens*v.wide), 0, 1); x = near*x/np.maximum(x+six, 1e-30)
        return x if c['a'] == 'across' else (1-x)*f[c['a']]/np.maximum(six, 1e-30)
    def lies(o, c):
        """How far beside the place a cloth came to lie, near the rope."""
        c = next((q for q in o.all if q['a'] == c['a'] and q['k'] == 5), c)      # (the same for all its levels)
        if 'lies' not in c: A = c['A'][::4, ::4, :3].reshape(-1, 3); A = A[np.linalg.norm(A, axis=1) < .004]; c['lies'] = float(np.median(A@c['n'].astype('f4')))
        return c['lies']
    def pieces(o, v, p):
        """Every piece of cloth that is in sight: its place on the picture, its step of distance, how much of it is there, and what of its light is left after the way."""
        wide = v.wide; cells = p.cw; depth = v.depth
        if v.outside:
            whole = {c['a']: abs(float(c['n']@v.a))**v.few for c in o.all}; s = sum(whole.values()); turned = {k: x/s for k, x in whole.items()}
        for c in o.all:
            if v.only is not None and str(c['a']) not in v.only: continue
            k = c['k']; ny, nx = c['A'].shape[:2]; goes = lambda d, k: ease(np.clip((d-COMES[k][0])/(COMES[k][1]-COMES[k][0]), 0, 1)).astype('f4'); swap = lambda d, k: np.clip((d-COMES[k][0])/SWAP, 0, 1).astype('f4')
            if v.outside:
                if turned[c['a']] < .004 or ('from' in c and depth <= COMES[k][0]): continue
                todo = [(0, ny-1, 0, nx-1, c['gap']/wide*cells)]
            else:
                b = c['blocks']; e = b[..., :3]/np.float32(wide)-v.at+v.lens*v.a; far = b[..., 3]/wide; off = np.linalg.norm(e, axis=-1); x, y, z = np.abs(e@v.r), np.abs(e@v.d), e@v.a; sx, sy = .5/v.lens, .5*p.h/p.w/v.lens; near = np.maximum(off-far, v.first)
                seen = (off-far < FARTHEST) & (off+far > v.first) & (z+far > 0) & (x < z*sx+far*(1+sx*sx)**.5) & (y < z*sy+far*(1+sy*sy)**.5)
                if v.every: seen = off-far < FARTHEST
                if 'from' in c: seen &= 1-np.log(near*wide/v.lens)/np.log(4) > COMES[k][0]
                todo = [(i*BLOCK, min(ny-1, (i+1)*BLOCK), j*BLOCK, min(nx-1, (j+1)*BLOCK), c['gap']/wide*cells*v.lens/near[i, j]) for i, j in zip(*np.nonzero(seen))]
            for i0, i1, j0, j1, g in todo:
                x = np.log2(.75/g); s0 = max(0, int(np.floor(x))); f = min(1, max(0, (x-s0-.6)/.4)) if x > 0 else 0.
                if not v.outside and s0 > 5: s0, f = 5, 1.      # (a block is 64 dots a side: every 64th at the coarsest)
                for s, part in ((2**s0, 1-f), (2**(s0+1), f)):
                    if part <= 0 or (v.outside and min(ny, nx)/s < 6): continue
                    I, J = ways(i1-i0+1, s)+i0, ways(j1-j0+1, s)+j0; pick = (slice(i0, i1+1, s), slice(j0, j1+1, s)) if (i1-i0) % s == 0 and (j1-j0) % s == 0 else np.ix_(I, J); A = c['A'][pick]; C = c['from'][pick] if 'from' in c else None
                    if v.outside: own = depth; mine = np.float32(1) if C is None else goes(own, k); there = np.float32(1); nxt = swap(own, k+1) if c['hole'] else 0.
                    else:
                        r = lambda P: np.maximum(np.linalg.norm(P[..., :3]/np.float32(wide)-v.at+v.lens*v.a, axis=-1), v.first); own = lambda P: depth-np.log(r(P)/v.lens)/np.log(4)
                        d = own(C) if C is not None else None; mine = np.float32(1) if C is None else goes(d, k)[..., None]; there = np.float32(1) if C is None else swap(d, k); nxt = swap(own(A), k+1) if c['hole'] else 0.
                    if C is not None and np.min(mine) < 1: A = C+(A-C)*mine
                    X = A[..., :3]/np.float32(wide)-v.at; z = X@v.a; area = np.outer(np.append(np.diff(I), 0), np.append(np.diff(J), 0)).astype('f4')
                    if np.max(nxt) > 0:                            # what the finer cloth holds is not drawn twice
                        y, x1 = ((q-(n-1)/2)*c['gap'] for q, n in ((I, ny), (J, nx))); over = lambda e, h: np.append(np.clip(np.minimum(e[1:], h)-np.maximum(e[:-1], -h), 0, None)/np.diff(e), 0); area *= 1-np.outer(over(y, c['hole'][1]), over(x1-c['beside'], c['hole'][0])).astype('f4')*nxt
                    if v.outside:
                        near = v.lens/np.maximum(z+v.lens, .25); lit = np.clip(2-np.abs(z)/LAYER, 0, 1); dist = np.maximum(z+v.lens, .25); left = 1.; here = weighs(c['r'][pick]/np.float32(wide))*lit*near*near*area*np.float32(turned[c['a']]*part)
                    else:
                        e = X+v.lens*v.a; dist = np.linalg.norm(e, axis=-1); before = z+v.lens; near = v.lens/np.maximum(before, .02); lit = np.clip(dist/v.first-1, 0, 1)*np.clip((FARTHEST-dist)/2, 0, 1)
                        here = weighs(c['r'][pick]/np.maximum(dist*np.float32(wide/v.lens), np.float32(wide)), v.deep, v.much)*lit*near*near*area*np.float32(part)*there*o.share(v, c, e, dist, X); left = np.minimum(1, v.lens/np.maximum(dist, 1e-9))**v.fade if v.fade else 1.
                        bad = before < .3*dist                     # (beside or behind the eye: no piece with such a corner can be laid down)
                        if bad.any(): bad = bad[:-1, :-1] | bad[1:, :-1] | bad[:-1, 1:] | bad[1:, 1:]; here[:-1, :-1][bad] = 0
                    if here.max() <= 1e-9: continue
                    yield (X@v.r)*near*p.w+p.w/2, (X@v.d)*near*p.w+p.h/2, (np.log(np.maximum(dist, FIRST)/FIRST)/np.log(EVERY)).astype('f4'), A, here.astype('f4'), left, (c['gap']/wide*p.w)**2
    def see(o, v, cells=384, fine=3, stats=None, tell=None, own=2, close=None):
        """`close`: lay down apart, as well, what lies nearer than so many W (`p.close`), to ask where the light comes from."""
        p = L.Pic(cells, fine); G = np.zeros((STEPS, p.ch, p.cw), np.float32)
        if v.K:
            for X, Y, Z, A, here, left, weight in o.pieces(v, p): L.thick(X, Y, Z, here, p.w, p.h, weight, p.f, G)
        p.T = T = L.through(G, v.K, own); p.G = G; p.close = np.zeros((p.h, p.w)); p.pieces = 0; at = np.log((close or 1)/FIRST)/np.log(EVERY)
        for X, Y, Z, A, here, left, weight in o.pieces(v, p): L.lay(X, Y, Z, A[..., 3:6], A[..., 6], (here*left).astype('f4'), p.w, p.h, weight, p.m, p.mv, p.mm, T, p.f); p.pieces += 1; close and L.lay(X, Y, Z, A[..., 3:6], A[..., 6], (here*left*(Z < at)).astype('f4'), p.w, p.h, weight, p.close, np.zeros_like(p.mv), np.zeros_like(p.mm), T, p.f)
        for c in o.all:
            if c['stars'] is not None: o.galaxies(v, c, p, T)
        ink = v.depth if v.ink is None else v.ink; return L.paint(p, ink, stats=stats or scale(ink), tell=tell, skirts=v.skirt), p
    def galaxies(o, v, c, p, T):
        """Each at its own place; its light thinned and covered like the cloth's. Four times as far is sixteen times fainter; from depth 3 and farther out they are the web's own light."""
        st, k = c['stars'], c['k']; wide = np.float32(v.wide); to = lambda P: P/wide-v.at
        if v.outside:
            if v.depth <= 3 or ('from' in c and v.depth <= COMES[k][0]): return
            whole = {q['a']: abs(float(q['n']@v.a))**v.few for q in o.all}; faces = whole[c['a']]/sum(whole.values())
            if faces < .004: return
            go = lambda k: ease(min(1, max(0, (v.depth-COMES[k][0])/(COMES[k][1]-COMES[k][0])))); mine = go(k) if 'from' in c else 1.; gone = go(k+1) if c['hole'] else 0.
            X = to(st[:, :3] if mine >= 1 else st[:, 3:6]+(st[:, :3]-st[:, 3:6])*np.float32(mine)); z = X@v.a; dist = np.maximum(z+v.lens, .25); near = v.lens/dist; lit = np.clip(2-np.abs(z)/LAYER, 0, 1); own = v.depth; ok = True; left = 1.
        else:
            own = lambda X: v.depth-np.log(np.maximum(np.linalg.norm(X+v.lens*v.a, axis=-1), v.first)/v.lens)/np.log(4); go = lambda d, k: ease(np.clip((d-COMES[k][0])/(COMES[k][1]-COMES[k][0]), 0, 1)).astype('f4')
            d = own(to(st[:, 3:6])); mine = go(d, k) if 'from' in c else 1.; gone = go(own(to(st[:, :3])), k+1) if c['hole'] else 0.
            X = to(st[:, 3:6]+(st[:, :3]-st[:, 3:6])*(mine[:, None] if 'from' in c else 1)); e = X+v.lens*v.a; z = X@v.a; dist = np.linalg.norm(e, axis=-1); near = v.lens/np.maximum(z+v.lens, .02); ok = (z+v.lens > .3*dist) & (d > COMES[k][0] if 'from' in c else True)
            lit = np.clip(dist/v.first-1, 0, 1)*np.clip((FARTHEST-dist)/2, 0, 1); faces = o.share(v, c, e, dist, X); left = np.minimum(1, v.lens/np.maximum(dist, 1e-9))**v.fade if v.fade else 1.; own = d
        x = np.clip(own-3, 0, 1); shine = np.minimum(v.points, 16.**(own-4))*ease(x); x, y = (X@v.r)*near*p.w+p.w/2, (X@v.d)*near*p.w+p.h/2; lit = lit*np.clip((faces-st[:, 8])*8+.5, 0, 1)*mine*(1-st[:, 9]*gone)*shine*left; ok = ok & (x >= 0) & (y >= 0) & (x < p.w) & (y < p.h) & (lit > 0)
        x, y, lit, st = x[ok]/p.f, y[ok]/p.f, lit[ok], st[ok]; s = np.minimum(len(T)-1.001, np.log(np.maximum(dist[ok], FIRST)/FIRST)/np.log(EVERY)); i = s.astype(int); cy, cx = y.astype(int), x.astype(int); t = T[i, cy, cx]; t = t+(T[i+1, cy, cx]-t)*(s-i).astype('f4')
        p.stars.append(np.column_stack([x, y, st[:, 6], st[:, 7], lit*t]))
    def side(o, angle, roll=20): dn, ah = S.turn(o.et, o.en, angle); r, d = S.turn(o.es, dn, roll); return r, d, ah
