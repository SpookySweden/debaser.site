"""WHAT A GALAXY HANGS ON: the woven web (lane C's maker, claude/weave-c, unchanged) gathered two depths deeper than its lane went, about the thickest knot one comes to: at depths 5, 6 and 7 (7.8, 1.95 and 0.49 million light-years wide).
Run in ./woven/Temp/WEAVE-C on GitHub: python3 <this file> <folder of work> <folder for pictures> <place, 0 to 9> [turned ...]"""
import sys, os, json, subprocess, time, numpy as np
sys.path.insert(0, os.getcwd()); os.environ.setdefault('NUMBA_NUM_THREADS', '2')
import cloth as C, cloths as K, look as L, shot as S, sheet as H
from scipy.ndimage import gaussian_filter
W, OUT, i = os.path.abspath(sys.argv[1]), os.path.abspath(sys.argv[2]), int(sys.argv[3]); d = f'{W}/{i}'; os.makedirs(d, exist_ok=True); os.makedirs(OUT, exist_ok=True); t0 = time.time(); say = lambda *a: print(f'{time.time()-t0:.0f} s  place {i}:', *a, flush=True)
def web(k, at): json.dump({'places': [list(map(float, at))]*7}, open(f'{d}/place.json', 'w')); subprocess.run(['node', '--max-old-space-size=4500', 'web.cjs', f'{d}/n{k}', '--deep', str(k), '--tiles', str(k+6), '--places', f'{d}/place.json'], check=True, stdout=subprocess.DEVNULL)
dots = lambda k: np.fromfile(f'{d}/n{k}/dots.f32', 'f4').reshape(-1, 4)[:, :3]
web(1, [0, 0, 0]); X = dots(1); mid = np.array(json.load(open(f'{d}/n1/web.json'))['runs'][-1]['middle']); at = (X[np.random.default_rng(2).integers(len(X), size=10)]+mid)[i]; subprocess.run(['rm', '-r', f'{d}/n1'])
def thickest(X, reach, bins=60, soft=1.): H_, _ = np.histogramdd(X, bins=bins, range=[[-reach, reach]]*3); g = gaussian_filter(H_, soft); return (np.array(np.unravel_index(g.argmax(), g.shape))+.5)/bins*2*reach-reach, float(g.max()/max(1e-9, H_.mean()))
for k in range(2, 8):
    P = 4.**(1-k); web(k, at); X = dots(k)/P; step, _ = thickest(X, .17); 
    if k >= 5:
        # (Once more about the knot itself, so that it stands in the middle and the web about it is gathered for it.)
        at = at+step*P; web(k, at); X = dots(k)/P; step, much = thickest(X, .06, 40)
        q0, sv, V, _ = K.frame(f'{d}/n{k}', k, .3); q = np.fromfile(f'{d}/n{k}/q.f32', 'f4').reshape(-1, 3)/P; m = np.abs(X).max(1) < .55; near = np.abs((q[m]-q0)@V[2]) < .35; far = np.percentile(np.abs((q[m]-q0)[near]@V[:2].T), 99.5, 0); wide = np.clip(2.2*far, (2.2, 3.2), (6., 9.)); gap = max(.0024, float(np.sqrt(wide[0]*wide[1]/2.8e6)))
        planes = []
        for name, a, b in (('0', V[0], V[1]), ('60', V[0], S.turn(V[1], V[2], 60)[0]), ('120', V[0], S.turn(V[1], V[2], 120)[0])):
            p, v, hot = C.gather(C.Web(f'{d}/n{k}', P), q0, a, b, tuple(wide), gap, **K.LAW); planes.append(((p, v, hot, gap), np.cross(a, b)))
        say(f'depth {k}: knot {much:.0f} times the even about it, cloths {wide.round(1)} wide, gap {gap:.4f}')
        for turned in map(float, sys.argv[4:] or ['0', '45']):
            right, down, ahead = H.view(V[0], V[1], V[2], turned, 20); face = np.array([abs(float(n@ahead))**4 for _, n in planes]); face /= face.sum()
            for zoom in ((1., 2.) if k < 7 else (1., 1.6)): px, _ = S.shot([c for c, _ in planes], right, down, ahead, min(k, 5), list(face), stars=False, own=True, layer=.25/zoom, at=step, zoom=zoom); L.save(f'{OUT}/web-{i}-{k}-x{zoom:g}-{turned:.0f}.png', px, 3)
        say(f'depth {k} seen')
    else: at = at+step*P
    subprocess.run(['rm', '-r', f'{d}/n{k}'])
say('knot at', list(map(float, at)))
