"""THE MAP'S OWN SHEET AS THE CLOTH: python3 own.py first|cloth|draw <folder> ...   The cloth begins where the map begins (its depth 0), so the map is that cloth seen square on, and the way in is the cloth come nearer.
And THE HOUR: how well a dot's place between two kept moments is found."""
import sys, json, time, numpy as np, base as B, cloth as C
from scipy.ndimage import gaussian_filter
what, W = sys.argv[1:3]; X3, Y3, Z3 = np.eye(3); LAW = dict(fine=1.15, tame=1.5)
if what == 'first':
    web = C.Web(f'{W}/n1', 1.); gap = .0011; t = time.time(); p, v, hot = C.gather(web, np.zeros(3), X3, Y3, (1.3, 1.3), gap, calm=.003, **LAW); print('the whole sheet', round(time.time()-t), 's; how far it has left depth 0, of a map: middle %.4f, nine in ten %.4f' % tuple(np.quantile(np.abs(p[..., 2]), (.5, .9))))
    n = 900; inside = (np.abs(p[..., 0]) < .45) & (np.abs(p[..., 1]) < .2); H, _, _ = np.histogram2d(p[..., 1][inside], p[..., 0][inside], bins=[n//2, n], range=[[-.25, .25], [-.5, .5]]); G = gaussian_filter(H, 2.5); knot = np.unravel_index(G.argmax(), G.shape); yy, xx = np.indices(G.shape); d = np.hypot(yy-knot[0], xx-knot[1]); ring = np.where((d > 9) & (d < 16), G, 0); at = np.unravel_index(ring.argmax(), G.shape)      # (a rope, a hundredth and more beside the greatest knot)
    c = np.array([(at[1]+.5)/n-.5, (at[0]+.5)/n-.25]); m = np.hypot(p[..., 0]-c[0], p[..., 1]-c[1]) < .0025; i, j = np.nonzero(m); pl = np.median(p[m], 0); q = np.array([(np.median(j)+.5-p.shape[1]/2)*gap, (np.median(i)+.5-p.shape[0]/2)*gap, 0.]); place = (web.mid+pl).tolist(); print('knot', knot, G.max()/G.mean(), 'the rope at', place, 'began at', (web.mid+q).tolist(), m.sum(), 'dots')
    json.dump({'places': [place]*6, 'began': (web.mid+q).tolist()}, open(f'{W}/place.json', 'w')); knotp = [(knot[1]+.5)/n-.5-pl[0], (knot[0]+.5)/n-.25-pl[1]]; json.dump(knotp, open(f'{W}/knot.json', 'w'))
if what == 'cloth':
    k = int(sys.argv[3]); j = json.load(open(f'{W}/place.json')); place = np.array(j['places'][0]); P = 4.**(1-k); web = C.Web(f'{W}/n{k}', P); side, gap = {1: (1.3, .0011), 2: (2.2, .0018), 3: (3.4, .0021), 4: (4.6, .0027), 5: (7.5, .003)}[k]; q0 = np.zeros(3) if k == 1 else (np.array(j['began'])-web.mid)/P; t = time.time()
    p, v, hot = C.gather(web, q0, X3, Y3, (side, side), gap, calm={1: .003, 2: .003}.get(k, 0.), **LAW)
    if k == 1: shift = -np.array(j['began'])[:2]+web.mid[:2]
    np.savez(f'{W}/nest/{k}-90.npz', P=(p+((web.mid-place)/P).astype('f4')), V=v, hot=hot, gap=gap, es=X3, et=Y3, en=Z3); print(k, p.shape, round(time.time()-t), 's', flush=True)
if what == 'draw':
    from PIL import Image
    L, F, S = B.L, B.F, B.S; B.W = W; OUT = sys.argv[3]; knot = np.array(json.load(open(f'{W}/knot.json'))); print('the knot beside the place', knot)
    Cl = B.cloths(); row = []
    for tilt in (0, 40, 70):
        for d in (.75, .3, .12, .05, .02, .008, .003):
            a = np.array([np.sin(np.deg2rad(tilt))*knot[0], np.sin(np.deg2rad(tilt))*knot[1], 0.]); a = a/max(1e-9, np.linalg.norm(a))*np.sin(np.deg2rad(tilt)) if tilt else a*0; a[2] = np.cos(np.deg2rad(tilt)); right = np.array([1., 0, 0]) if not tilt else np.cross([0, 0, 1.], a); depth = 1-np.log(d/.8)/np.log(4)
            v = F.inside(-d*a, a, right, d, only=90, skirt=0., points=8., K=1., fade=2., first=.4, ink=float(np.clip(depth, 1, 4))); px, p = Cl.see(v); L.save(f'{OUT}/own-{tilt}-{d:g}.png', px, 4); row.append(px); print(tilt, d, f'light {px.mean():.1f}', flush=True)
    Image.fromarray(np.vstack([np.hstack(row[i:i+7]) for i in (0, 7, 14)])).save(f'{OUT}/own-sheet.png')
if what == 'hour':
    k = int(sys.argv[3]); src = open(B.HERE+'/../WAY-IN/cloth.py').read(); mark = 'X += np.float32(to-mid)*V\n'; assert src.count(mark) == 1
    open(B.HERE+'/cloth_kept.py', 'w').write(src.replace(mark, 'X += np.float32(to-mid)*V; KEPT.append((to, X.copy(), V.copy(), hot.copy()))\n')); import cloth_kept as M; M.KEPT = []
    j = json.load(open(f'{W}/place.json')); P = 4.**(1-k); web = M.Web(f'{W}/n{k}', P); side, gap = (3., .0021); q0 = (np.array(j['began'])-web.mid)/P; M.gather(web, q0, X3, Y3, (side, side), gap, **LAW); K = M.KEPT; print('moments kept:', ' '.join(f'{a/K[-1][0]:.3f}' for a, *_ in K)); n = round(side/gap); L, S = B.L, B.S
    import count as Q
    def herm(a, b, t):
        g0, X0, V0, _ = a; g1, X1, V1, _ = b; h = g1-g0; u = (t-g0)/h; return ((2*u**3-3*u*u+1)*X0+(u**3-2*u*u+u)*h*V0+(-2*u**3+3*u*u)*X1+(u**3-u*u)*h*V1).astype('f4')
    for i in (len(K)-2, len(K)-4, len(K)-7, len(K)-10):
        for far in (1, 2, 3):
            if i+far >= len(K) or i-far < 0: continue
            t, X, V, hot = K[i]; a, b = K[i-far], K[i+far]; lin = a[1]+(b[1]-a[1])*np.float32((t-a[0])/(b[0]-a[0])); H = herm(a, b, t); pics = []
            e = lambda Y: np.linalg.norm(Y-X, axis=1)*384; near = np.linalg.norm(X, axis=1) < .6
            say = lambda Y: ' '.join('%.2f' % q for q in np.quantile(e(Y)[near], (.5, .9, .99)))
            for Y in (X, lin, H): p = L.Pic(384); Q3 = Y.reshape(n, n, 3); T1 = np.ones((2, p.ch, p.cw), 'f4'); L.lay((Q3[..., 0]+.5)*p.w, Q3[..., 1]*p.w+p.h/2, Q3[..., 2]*0, V.reshape(n, n, 3), hot.reshape(n, n), S.rim((n, n)), p.w, p.h, (gap*p.w)**2, p.m, p.mv, p.mm, T1, p.f); pics.append(L.paint(p, k).astype(float))
            print(f'level {k}, growth {t/K[-1][0]:.3f} from {a[0]/K[-1][0]:.3f} and {b[0]/K[-1][0]:.3f} ({100*(b[0]/a[0]-1):.0f} in 100 apart): cells off (half, 90, 99 in 100 dots) straight {say(lin)}; bent by speed {say(H)}; pictures straight: {Q.apart(pics[0], pics[1])}; bent: {Q.apart(pics[0], pics[2])}', flush=True)
            if far == 2 and i == len(K)-4: L.save(f'{sys.argv[4]}/hour-{k}-true.png', pics[0].astype('u1'), 2); L.save(f'{sys.argv[4]}/hour-{k}-kept.png', pics[2].astype('u1'), 2)
