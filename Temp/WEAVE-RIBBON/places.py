"""PLACES BY DICE for the fans: python3 places.py <first> <last>     Dots of all the matter there is (seed 7), each steered as WEAVE-C/dice.py steers (to the thickest within a sixth of a picture, once at depth 2), then a web of depth 3 about it: webs/p<i>/n3. Three side by side."""
import sys, os, json, subprocess, time, numpy as np
from concurrent.futures import ThreadPoolExecutor
from scipy.ndimage import gaussian_filter
HERE = os.path.dirname(os.path.abspath(__file__)); W = HERE+'/webs'
def dots(d): return np.fromfile(d+'/dots.f32', 'f4').reshape(-1, 4)[:, :3], np.array(json.load(open(d+'/web.json'))['runs'][-1]['middle'])
def web(out, k, at, tiles=None):
    os.makedirs(out, exist_ok=True); json.dump({'places': [list(at)]*5}, open(out+'/place.json', 'w')); r = subprocess.run(['node', '--max-old-space-size=4000', 'web.cjs', out, '--deep', str(k), '--tiles', str(tiles or k+6), '--places', out+'/place.json'], cwd=HERE+'/../WEAVE-C', capture_output=True, text=True)
    if r.returncode: raise SystemExit(r.stderr[-800:])
def thick(d, k, at, within=.17):
    X, _ = dots(d); P = 4.**(1-k); H, _ = np.histogramdd(X/P, bins=60, range=[[-within, within]]*3); g = gaussian_filter(H, 1.); return np.asarray(at)+((np.array(np.unravel_index(g.argmax(), g.shape))+.5)/60*2*within-within)*P
def lean(d, k):
    """What the search needs is only where the dots are; the pushes and ripples are half a gigabyte."""
    for f in os.listdir(d):
        if f.startswith(('low', 'flow', 'tile', 'q')): os.remove(f'{d}/{f}')
def one(i, at):
    d = f'{W}/p{i}'; t = time.time()
    if os.path.exists(d+'/n3/web.json'): return
    web(d+'/n2', 2, at, 2); at = thick(d+'/n2', 2, at); lean(d+'/n2', 2); web(d+'/n3', 3, at, 2); lean(d+'/n3', 3); print('place', i, at.round(4).tolist(), round(time.time()-t), 's', flush=True)
if __name__ == '__main__':
    X, mid = dots(W+'/n1'); picks = X[np.random.default_rng(7).integers(len(X), size=40)]+mid
    a, b = int(sys.argv[1]), int(sys.argv[2])
    with ThreadPoolExecutor(3) as pool: list(pool.map(lambda i: one(i, picks[i]), range(a, b)))
