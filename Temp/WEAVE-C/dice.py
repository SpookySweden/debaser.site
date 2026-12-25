"""TEN PLACES BY DICE, at depths 3 and 4: python3 dice.py <folder> gather | show    Dots of all the matter there is, seed 2, the first ten, none left out; then as ordinary.py steers. One cloth each, the one that faces the eye."""
import sys, os, json, subprocess, numpy as np
from concurrent.futures import ThreadPoolExecutor
from scipy.ndimage import gaussian_filter
W = sys.argv[1]; HERE = os.path.dirname(os.path.abspath(__file__))
def dots(d, k): return np.fromfile(f'{d}/n{k}/dots.f32', 'f4').reshape(-1, 4)[:, :3], np.array(json.load(open(f'{d}/n{k}/web.json'))['runs'][-1]['middle'])
def web(d, k, at): json.dump({'places': [list(at)]*5}, open(f'{d}/place.json', 'w')); subprocess.run(['node', '--max-old-space-size=3500', 'web.cjs', f'{d}/n{k}', '--deep', str(k), '--tiles', str(k+6), '--places', f'{d}/place.json'], check=True, stdout=subprocess.DEVNULL, cwd=HERE)
def cloth(d, k):
    code = f'''
import sys, json, numpy as np; sys.path.insert(0, {HERE!r}); import cloth as C, cloths as K
k = {k}; P = 4.**(1-k); q0, sv, V, far = K.frame('{d}/n%d' % k, k, .3); p, v, hot = C.gather(C.Web('{d}/n%d' % k, P), q0, V[0], V[1], (2.2, 3.2) if k == 3 else (2.2, 4.4), .0024, **K.LAW); np.savez('{d}/%d.npz' % k, P=p, V=v, hot=hot, gap=.0024, es=V[0], et=V[1], en=V[2])'''
    subprocess.run([sys.executable, '-c', code], check=True, env={**os.environ, 'NUMBA_NUM_THREADS': '1'})
def place(i, at):
    d = f'{W}/{i}'; os.makedirs(d, exist_ok=True)
    if os.path.exists(f'{d}/4.npz'): return
    for k in (2, 3, 4):
        web(d, k, at)
        if k > 2: cloth(d, k)
        P = 4.**(1-k); X, mid = dots(d, k); H, _ = np.histogramdd(X/P, bins=60, range=[[-.17, .17]]*3); g = gaussian_filter(H, 1.); at = at+((np.array(np.unravel_index(g.argmax(), g.shape))+.5)/60*.34-.17)*P
        subprocess.run(['rm', '-r', f'{d}/n{k}'])      # (half a gigabyte each)
    print('place', i, 'done', flush=True)
if __name__ == '__main__' and sys.argv[2] == 'gather':
    web(W, 1, [0, 0, 0]); X, mid = dots(W, 1); picks = X[np.random.default_rng(2).integers(len(X), size=10)]+mid; print(picks.round(3).tolist(), flush=True)
    with ThreadPoolExecutor(3) as pool: list(pool.map(place, range(10), picks))
elif __name__ == '__main__':
    import look as L, shot as S, sheet as H
    for k in (3, 4):
        r = []
        for i in range(10):
            z = np.load(f'{W}/{i}/{k}.npz'); r.append((f'depth {k}, place {i+1}', S.shot([(z['P'], z['V'], z['hot'], float(z['gap']))], *H.view(z['es'], z['et'], z['en'], 0, 20), k, layer=.2)[0])); L.save(f'{W}/{k}-{i+1}.png', r[-1][1], 4)
        H.named([[(f'depth {k}, the original', H.target(k)), r[0], r[1]]]+[r[j:j+3] for j in (2, 5)]+[r[8:10]], f'stills/ten-by-dice-{k}.png')
