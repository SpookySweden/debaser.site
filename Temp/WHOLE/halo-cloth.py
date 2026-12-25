"""IN ITS HALO, first half: the true hair a galaxy hangs on. The woven web (claude/weave-c, unchanged) about a modest knot on a hair, seen by the camera the galaxy is seen by; and what of it falls on into the galaxy.
What has fallen in and been heated is no thread any more but thin hot gas (haze); what is cold stays thread, and from some way in it is handed over to `halo2.cjs`, which lets it fall on: the same matter, the same weight.
Run in ./woven/Temp/WEAVE-C on GitHub: python3 <this file> <work> <out> [place=7] [wide=7800,3900,...] ; all in thousands of light-years"""
import sys, os, json, subprocess, time, numpy as np
sys.path.insert(0, os.getcwd()); import cloth as C, cloths as K, look as L, shot as S, sheet as H
from scipy.ndimage import gaussian_filter
W, OUT = map(os.path.abspath, sys.argv[1:3]); kw = dict(a.split('=') for a in sys.argv[3:]); i = int(kw.get('place', 7)); WIDE = [float(v) for v in kw.get('wide', '7800,3900,2600,1300,650,325').split(',')]; ONE = 2e6/256; os.makedirs(W, exist_ok=True); os.makedirs(OUT, exist_ok=True); t0 = time.time(); say = lambda *a: print(f'{time.time()-t0:.0f} s ', *a, flush=True)
def web(k, at): json.dump({'places': [list(map(float, at))]*7}, open(f'{W}/place.json', 'w')); subprocess.run(['node', '--max-old-space-size=9000', 'web.cjs', f'{W}/n{k}', '--deep', str(k), '--tiles', str(k+6), '--places', f'{W}/place.json'], check=True, stdout=subprocess.DEVNULL)
dots = lambda k: np.fromfile(f'{W}/n{k}/dots.f32', 'f4').reshape(-1, 4)[:, :3]
def thickest(X, reach, bins=60, soft=1.): h, _ = np.histogramdd(X, bins=bins, range=[[-reach, reach]]*3); g = gaussian_filter(h, soft); return (np.array(np.unravel_index(g.argmax(), g.shape))+.5)/bins*2*reach-reach
web(1, [0, 0, 0]); X = dots(1); at = (X[np.random.default_rng(2).integers(len(X), size=10)]+np.array(json.load(open(f'{W}/n1/web.json'))['runs'][-1]['middle']))[i]
for k in (2, 3, 4, 5): P = 4.**(1-k); web(k, at); at = at+thickest(dots(k)/P, .17)*P
P = 1/256; web(5, at); X = dots(5)/P; mid = thickest(X, .06, 40); q0, sv, V, _ = K.frame(f'{W}/n5', 5, .3); q = np.fromfile(f'{W}/n5/q.f32', 'f4').reshape(-1, 3)/P; m = np.abs(X).max(1) < .55; near = np.abs((q[m]-q0)@V[2]) < .35; far = np.percentile(np.abs((q[m]-q0)[near]@V[:2].T), 99.5, 0); wide = np.clip(2.2*far, (2.2, 3.2), (6., 9.)); gap = float(kw.get('gap', max(.0024, np.sqrt(wide[0]*wide[1]/2.8e6)))); planes = []
for a, b in ((V[0], V[1]), (V[0], S.turn(V[1], V[2], 60)[0]), (V[0], S.turn(V[1], V[2], 120)[0])): p, v, hot = C.gather(C.Web(f'{W}/n5', P), q0, a, b, tuple(wide), gap, **K.LAW); planes.append((p, v, hot, np.cross(a, b)))
say('gathered', wide.round(1), round(gap, 4)); right, down, ahead = (np.asarray(v, 'f4') for v in H.view(V[0], V[1], V[2], float(kw.get('turn', 0)), 20)); face = np.array([abs(float(n@ahead))**4 for *_, n in planes]); face /= face.sum(); ease = lambda t: (lambda x: x*x*(3-2*x))(np.clip(t, 0, 1)); parts = []; rng = np.random.default_rng(3); heats = np.concatenate([hot[np.linalg.norm(p-mid, axis=-1)*ONE < 450].ravel()[::7] for p, _, hot, _ in planes]); H0 = float(np.quantile(heats, float(kw.get('cold', .5))))
seeds, inside = [], 0.
for (p, v, hot, n), share in zip(planes, face):
    Q = ((p-mid.astype('f4'))*ONE); r = np.linalg.norm(Q, axis=-1); cold = 1/(1+(hot/H0)**1.5); there = share*S.rim(r.shape); goes = 1-ease((r-450)/600); one = (gap*ONE)**2; inside += float((there*cold*goes*(r < 1050)).sum())*one
    cam = np.stack([Q@right, -(Q@down), Q@ahead], -1).astype('f4'); parts.append((cam, v, hot, there, cold, goes)); a, b, c = p[:-1, :-1], p[:-1, 1:], p[1:, :-1]; thick = np.zeros(r.shape, 'f4'); thick[:-1, :-1] = gap**2/(np.linalg.norm(np.cross(b-a, c-a), axis=-1)+gap**2/400)
    pick = (r > 850) & (r < 1350) & (cold > .5) & (thick > 3); w = (there*np.minimum(thick, 60)**.5)[pick]; U = Q[pick]/r[pick][:, None]; vv = v[pick]; vt = vv-(vv*U).sum(1)[:, None]*U
    if len(w): b = np.floor((U+1)*14).astype(int); b = b[:, 0]*900+b[:, 1]*30+b[:, 2]; _, b, n_ = np.unique(b, return_inverse=True, return_counts=True); w = w/np.bincount(b.ravel(), w)[b.ravel()]**.6      # (no one side alone: a wall that happens to lie there is one stream among others)
    if len(w): k = rng.choice(len(w), size=min(len(w), int(40000*share)+1), p=w/w.sum()); vt = vt[k]*(.22/np.median(np.linalg.norm(vt, axis=1))); vt *= np.minimum(1, .5/np.linalg.norm(vt, axis=1))[:, None]; g = (vt-.55*U[k]); seeds.append(np.concatenate([cam[pick][k], np.stack([g@right, -(g@down), g@ahead], -1)], 1))
seeds = np.concatenate(seeds).astype('f4'); seeds.tofile(f'{OUT}/seeds.f32'); json.dump(dict(inside=inside, seeds=len(seeds), h0=H0), open(f'{OUT}/meta.json', 'w')); say(f'{len(seeds)} beginnings of streams, {inside:.3g} of matter goes on in them')
CW, CH, B = 384, 216, 2; w, h = CW*B, CH*B
for wd in WIDE:
    away, focal = .85*wd, .85*w; m = [np.zeros((h, w)) for _ in range(2)]; mv, mm = np.zeros((h, w, 3)), np.zeros((h, w)); haze = np.zeros((h//4, w//4))
    for cam, v, hot, there, cold, goes in parts:
        d = cam[..., 2]+away; ok = d > .1*away; z = np.where(ok, d, 1.); by = (focal/z).astype('f4'); X, Y = cam[..., 0]*by+w/2, h/2-cam[..., 1]*by; lit = there*np.where(ok, 1, 0)*ease((z/away-.12)/.35)*np.clip(2-np.abs(cam[..., 2])/(.5*wd), 0, 1)*(by*gap*ONE)**2
        for side in (0, 1): L.lay(X.astype('f4'), Y.astype('f4'), X, v, hot, (lit*cold*(1-goes)*((cam[..., 2] < 0) == (side == 1))).astype('f4'), w, h, 1., m[side], mv, mm)
        hz = lit*(1-cold); h2, _, _ = np.histogram2d(Y.ravel(), X.ravel(), bins=(h//4, w//4), range=((0, h), (0, w)), weights=hz.ravel()); haze += h2/16
    soft = max(1.5, 2.2*gap*ONE/wd*w/4); np.concatenate([(m[0]+m[1]).ravel(), m[1].ravel(), np.repeat(np.repeat(gaussian_filter(haze, soft), 4, 0), 4, 1).ravel()]).astype('f4').tofile(f'{OUT}/cloth-{wd:.0f}.f32'); say(f'{wd:.0f} wide: cloth in evens, tenths {np.quantile(m[0]+m[1], [.1, .5, .9, .99]).round(2)}, haze {np.quantile(haze, [.1, .5, .9, .99]).round(2)}')
