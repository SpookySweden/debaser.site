"""What the ribbon's benches share: a cloth at the place of `one-place.json`, gathered by any law, kept by its law's name; the coarse web's own density at any dot; a picture of cloths with a law of light.
WEBS (environment, or a link `webs` here): the folder of webs n1..n5 that Temp/WEAVE-C/web.cjs wrote."""
import os, sys, json, time, hashlib, numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); C_ = os.path.join(HERE, '..', 'WEAVE-C'); os.chdir(C_); sys.path.insert(0, C_)
import cloth as C, shot as S, cloths as K, look as L, sheet as H
from scipy.ndimage import gaussian_filter
W = os.environ.get('WEBS', os.path.join(HERE, 'webs')); KEPT = os.path.join(W, 'kept'); STILLS = os.path.join(HERE, 'stills')
BASE = dict(gap=.0036, mesh=.0018, calm=0., fine=1.15, tame=1.5, strip=.5, ang=0., ws=2.6, wt=5., stick=4., till=24, own=1.)
def place(): f = W+'/place.json'; return np.array(json.load(open(f if os.path.exists(f) else 'one-place.json'))['places'][3])
def goal():
    """Where the middle of the picture began (map widths from the place), and the rope's three ways."""
    f = W+'/goal.npz'
    if not os.path.exists(f): V = K.frame(W+'/n4', 4, .5)[2]; at = K.frame(W+'/n5', 5, .3)[0]/256 if os.path.exists(W+'/n5/web.json') else K.frame(W+'/n4', 4, .3)[0]/64; np.savez(f, at=at, V=V)
    z = np.load(f); return z['at'], z['V']
def cloth(depth, **law):
    """A cloth by its law: (P, V, hot, gap), its ways."""
    law = {**BASE, **law}; name = f'{depth}-'+hashlib.sha1(json.dumps(law, sort_keys=True).encode()).hexdigest()[:10]; f = f'{KEPT}/{name}.npz'
    if not os.path.exists(f):
        os.makedirs(KEPT, exist_ok=True); l = dict(law); at, V = goal(); P = 4.**(1-depth); web = C.Web(f'{W}/n{depth}', P); et, en = S.turn(V[1], V[2], l.pop('ang')); gap = l.pop('gap'); wide = (l.pop('ws'), l.pop('wt')); C.SLOWS = l.pop('stick')/4.; C.OWN = l.pop('own'); web.gs = web.gs[:int(l.pop('till'))+1]; t = time.time()
        p, v, hot = C.gather(web, (at+place()-web.mid)/P, V[0], et, wide, gap, **l); np.savez(f, P=(p+((web.mid-place())/P).astype('f4')), V=v, hot=hot, gap=gap, es=V[0], et=et, en=en); print(name, p.shape, round(time.time()-t, 1), 's', flush=True)
    z = np.load(f); return (z['P'], z['V'], z['hot'], float(z['gap'])), z['es'], z['et'], z['en']
_pulled = C.pulled
def _less(m, cell, wide, tame): a, b = _pulled(m, cell, wide, tame); return a*np.float32(C.OWN), b*np.float32(C.OWN)      # (`own`: how much of the cloth's own fine pull there is; 1 is all)
C.OWN, C.pulled = 1., _less
# (`stick`: C.STICK itself is baked into the compiled sums, so setting it does nothing: it goes in by the length of a step instead, which those sums multiply it with)
_meet3, _told = C.meet3, C.told; C.SLOWS = 1.
C.meet3 = lambda V, hot, fl, ok, over, lo, full: _meet3(V, hot, fl, ok, over*C.SLOWS, lo, full)
C.told = lambda X, V, W, es, et, en, os, ot, by, m, f, pa, pb, over, *more: _told(X, V, W, es, et, en, os, ot, by, m, f, pa, pb, over*C.SLOWS, *more)
_dens = {}
def density(depth, X, n=192, half=.9):
    """How thick the coarse web itself lies at places (even = 1), all three ways, on a mesh of half * 2 / n of a picture."""
    if depth not in _dens:
        P = 4.**(1-depth); j = json.load(open(f'{W}/n{depth}/web.json'))['runs'][-1]; D = (np.fromfile(f'{W}/n{depth}/dots.f32', 'f4').reshape(-1, 4)[:, :3]+np.array(j['middle'])-place())/P
        h, _ = np.histogramdd(D, bins=n, range=[[-half, half]]*3); _dens[depth] = gaussian_filter(h, 1.)*(j['d']/P/(2*half/n))**3
    i = np.clip(((X+half)/(2*half)*n).astype(int), 0, n-1); return _dens[depth][i[..., 0], i[..., 1], i[..., 2]].astype('f4')
def burns(rho):
    """How much a galaxy has left to burn: the older the thicker the web about it, smoothly, for a neighbourhood lights up together. Set on the original: 0.71 in its hollows (even or less), 0.44 in its rope (the web some 60 times the even)."""
    return np.clip(.71-.045*np.log2(np.maximum(1, rho)), .3, .9)
def picture(depth, cloths, right, down, ahead, light=0., ref=30., stars=True, shares=None, layer=.2, weigh=None, own=False, only=None, cells=384, age=None, dealt=1., expose=1.):
    """Cloths laid as shot.py does; `light`: a dot's light goes by its matter times (how thick the web lies there / ref) to this power (0: matter alone, as till now)."""
    p = L.Pic(cells); rng = np.random.default_rng(5)
    for c, share in zip(cloths, shares or [1]*len(cloths)):
        P, V, hot, gap = c; X = (P@np.asarray(right, 'f4')+.5)*p.w; Y = P@np.asarray(down, 'f4')*p.w+p.h/2; there = share*S.rim(X.shape); z = np.abs(P@np.asarray(ahead, 'f4')); there = there*np.clip(2-z/layer, 0, 1)
        if only is not None: there = there*(z < only)
        if weigh is not None: there = there*weigh(P.shape, gap)
        there = there*expose; matter = there*dealt
        if light: there = there*np.minimum(20., (density(depth, P)/ref))**light
        L.lay(X, Y, X, V, hot, there.astype('f4'), p.w, p.h, (gap*p.w)**2, p.m, p.mv, p.mm)
        if stars and depth >= 4: left = burns(density(depth, P)) if age is None else np.full(P.shape[:2], age); p.stars.append(L.deal(rng, X/p.f, Y/p.f, matter, (gap*4.**(1-depth))**2/(12/93000)**2, p.cw, p.ch, left))
    return L.paint(p, depth, own, stars), p
