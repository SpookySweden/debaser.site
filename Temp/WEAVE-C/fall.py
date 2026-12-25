"""THE FALL: the nested cloths (nested.py) seen from anywhere, at any width. Each piece of matter is drawn by the finest cloth that holds it and that one is near enough to see."""
import sys, os, json, numpy as np
import look as L, shot as S
THICK, DEEP = .6, 3.                                       # a cloth's dot stands for the wedge of the beginning that lies nearer to its cloth than to any other: a sixth of a turn, so the thicker the farther out it began. Against so thick a layer of even matter (picture widths); what began very far off lies deeper than one layer shows
# (near the middle all cloths stand for the same matter, and there their shares by how they face the eye add up to one)
def weighs(r): x = np.pi/3*r/THICK; return np.sqrt((1+x*x)/(1+(x/DEEP)**2)).astype('f4')
COMES = {2: (1.05, 1.8), 3: (1.4, 2.), 4: (2.3, 3.), 5: (3.3, 4.)}
LAYER, FAR = .2, 1.7                               # full light so far before and behind (picture widths, dying away over as much again); how far the eye stands
HEAT = dict(top=[0, .0073, .0041, .0035, .0017, .0018], cold=[0, -12, -12, -12.5, -12.5, -12.5], hot=[0, -7.4, -8.3, -8.5, -9.9, -9.9])      # the heat's scale by depth, read once: on a moving picture its own would pump
scale = lambda d: {k: L.between(v, d) for k, v in HEAT.items()}
class Cloths:
    def __init__(o, folder, angles=(0, 60, 120, 'across'), levels=(1, 2, 3, 4, 5)):
        o.all = []; size = {}
        for k in levels:
            for a in angles:
                f = f'{folder}/{k}-{a}.npz'
                if not os.path.exists(f): continue
                z = np.load(f); P = z['P']; gap = float(z['gap']); size[k, a] = (P.shape[1]*gap*4.**(1-k), P.shape[0]*gap*4.**(1-k))
                if a == 0: o.es, o.et, o.en = z['es'], z['et'], z['en']
                t, u = ((np.arange(n)+.5-n/2)*gap for n in P.shape[:2]); o.all.append(dict(k=k, r=(np.hypot(t[:, None], u[None]) if a == 'across' else np.broadcast_to(np.abs(t)[:, None], P.shape[:2])).astype('f4'), a=a, n=np.cross(z['es'], z['et']), P=P, V=z['V'], hot=z['hot'], gap=gap))
        for c in o.all:                                        # the finer cloth takes over where it holds the same matter
            k, P = c['k'], c['P']; w = S.rim(P.shape[:2]) if k > 1 else np.ones(P.shape[:2], 'f4'); inner = np.zeros((1, 1), 'f4')
            if (k+1, c['a']) in size:
                e = [np.abs((np.arange(n)+.5-n/2)*c['gap']*4.**(1-k))/(s/2) for n, s in ((P.shape[1], size[k+1, c['a']][0]), (P.shape[0], size[k+1, c['a']][1]))]; f = [np.clip((1-x)/.14, 0, 1) for x in e]; f = [x*x*(3-2*x) for x in f]; inner = np.outer(f[1], f[0]).astype('f4')
            c['w'], c['inner'] = w, np.broadcast_to(inner, w.shape); c['stars'] = o.deal(c, angles) if k >= 3 else None
    def deal(o, c, angles):
        """Its galaxies, once for all: by weight, each at its own place on the cloth, in map widths, its own luck, how much it has left to burn."""
        rng = np.random.default_rng(100*c['k']+angles.index(c['a'])); P, k = c['P'], c['k']; n = rng.poisson((c['gap']*4.**(1-k))**2/(12/93000)**2*weighs(c['r'])[:-1, :-1]); i, j = np.nonzero(n); r = np.repeat(np.arange(len(i)), n[i, j]); i, j = i[r], j[r]; u, v = rng.random((2, len(i), 1)).astype('f4')
        p = (P[i, j]*(1-u)+P[i, j+1]*u)*(1-v)+(P[i+1, j]*(1-u)+P[i+1, j+1]*u)*v; a, b, d = P[i, j], P[i, j+1], P[i+1, j]; thick = c['gap']**2/(np.linalg.norm(np.cross(b-a, d-a), axis=1)+c['gap']**2/400)     # (how much its own piece has drawn together)
        return np.column_stack([p*4.**(1-k), np.maximum(1e-4, rng.random(len(p))), np.clip(.66-.045*np.log2(thick+.02), .32, .9), rng.random(len(p)), c['w'][i, j], c['inner'][i, j]]).astype('f4')
    def see(o, depth, right, down, ahead, cells=384, stats=None, tell=None, at=(0, 0, 0), fine=3):
        p = L.Pic(cells, fine); wide = 4.**(1-depth); r, d, a = (np.asarray(v, 'f4') for v in (right, down, ahead)); at = np.asarray(at, 'f4')
        def on(X, k):                                          # places on the picture (squares), how large things are there, and how much of their light comes
            s = 4.**(1-k)/wide; X = X*np.float32(s)-at; z = X@a; near = FAR/np.maximum(z+FAR, .25); return (X@r)*near*p.w+p.w/2, (X@d)*near*p.w+p.h/2, near, np.clip(2-np.abs(z)/LAYER, 0, 1)
        few = 2+min(2, max(0, 3-depth))                     # from far off one looks through many hollows: there the cloth that faces the eye counts for more (squares and fourth powers over three planes a sixth of a turn apart add up to the same from every side: nothing pumps while one turns)
        turned = {c['a']: abs(float(c['n']@a))**few for c in o.all}; whole = sum(turned.values()); turned = {k: v/whole for k, v in turned.items()}
        comes = lambda k: 1. if k == 1 else 0. if k > 5 else (lambda x: x*x*(3-2*x))(min(1, max(0, (depth-COMES[k][0])/(COMES[k][1]-COMES[k][0]))))      # the finer cloth comes in as one comes near enough to see what it holds
        for c in o.all:
            if comes(c['k']) <= 0: continue
            mine, finer = np.float32(comes(c['k'])), np.float32(comes(c['k']+1))
            # a cloth stands for all those that lie beside it: along its own plane one would see as much matter through them as from straight before it, not a band. So it weighs by how squarely it faces the eye, and the shares sum to one
            faces = turned[c['a']]; k = c['k']; g = c['gap']*cells*4.**(depth-k); x = np.log2(.75/g); s0 = max(0, int(np.floor(x))); f = min(1, max(0, (x-s0-.6)/.4)) if x > 0 else 0.
            for s, part in ((2**s0, 1-f), (2**(s0+1), f)):
                if part <= 0 or min(c['P'].shape[:2])/s < 6: continue
                P = c['P'][::s, ::s]; X, Y, near, lit = on(P, k); there = weighs(c['r'][::s, ::s]*4.**(depth-k))*lit*near*near*np.maximum(0, c['w'][::s, ::s]*mine-c['inner'][::s, ::s]*finer)*np.float32(faces*part)
                if there.max() <= 0: continue
                L.lay(X, Y, X, c['V'][::s, ::s]*np.float32(4.**(1-k)), c['hot'][::s, ::s]*np.float32(16.**(1-k)), there, p.w, p.h, (c['gap']*s*4.**(depth-k)*p.w)**2, p.m, p.mv, p.mm)
            if c['stars'] is not None and depth > 3.2:
                st = c['stars']; X, Y, near, lit = on(st[:, :3], 1); ok = (X >= 0) & (Y >= 0) & (X < p.w) & (Y < p.h) & (lit > 0); p.stars.append(np.column_stack([X[ok]/p.f, Y[ok]/p.f, st[ok, 3], st[ok, 4], lit[ok]*np.maximum(0, st[ok, 6]*mine-st[ok, 7]*finer)*min(1, (depth-3.2)/.8)])[st[ok, 5] < faces])
        return L.paint(p, depth, stats=stats or scale(depth), tell=tell), p
    def side(o, angle, roll=20): dn, ah = S.turn(o.et, o.en, angle); r, d = S.turn(o.es, dn, roll); return r, d, ah
    def end(o, angle, off=20, roll=0): dn, ah = S.turn(o.et, o.en, angle); a = o.es*np.cos(np.deg2rad(off))+ah*np.sin(np.deg2rad(off)); r = o.es*np.sin(np.deg2rad(off))-ah*np.cos(np.deg2rad(off)); r, d = S.turn(r, dn, roll); return r, d, a
if __name__ == '__main__':                                     # python3 fall.py <nested cloths> <out folder> <depth:angle or depth:end>...
    import time; c = Cloths(sys.argv[1])
    for v in sys.argv[3:]:
        d, a = v.split(':'); t = time.time(); tell = {}; px, p = c.see(float(d), *(c.end(90) if a == 'end' else c.side(float(a))), tell=tell); L.save(f'{sys.argv[2]}/{d}-{a}.png', px, 4); m = p.cells(p.m); json.dump(tell, open(f'{sys.argv[2]}/{d}-{a}.json', 'w'))
        print(v, f'{time.time()-t:.1f} s', [float('%.2g' % np.quantile(m, q)) for q in (.01, .1, .25, .5, .75, .9, .99, .9991)], {k: float('%.2g' % x) for k, x in tell.items()}, flush=True)
