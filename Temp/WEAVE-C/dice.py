"""TEN PLACES BY DICE, at depths 3 and 4: python3 dice.py <folder> gather | show    Dots of all the matter there is, seed 2, the first ten, none left out; then as ordinary.py steers. And three anywhere in the room (seed 3), nearly always a hollow, not steered. One cloth each, the one that faces the eye."""
import sys, os, json, subprocess, numpy as np
from concurrent.futures import ThreadPoolExecutor
from scipy.ndimage import gaussian_filter
W = sys.argv[1]; HERE = os.path.dirname(os.path.abspath(__file__))
def dots(d, k): return np.fromfile(f'{d}/n{k}/dots.f32', 'f4').reshape(-1, 4)[:, :3], np.array(json.load(open(f'{d}/n{k}/web.json'))['runs'][-1]['middle'])
def web(d, k, at): json.dump({'places': [list(at)]*5}, open(f'{d}/place.json', 'w')); subprocess.run(['node', '--max-old-space-size=3500', 'web.cjs', f'{d}/n{k}', '--deep', str(k), '--tiles', str(k+6), '--places', f'{d}/place.json'], check=True, stdout=subprocess.DEVNULL, cwd=HERE)
def cloth(d, k):
    code = f'''
import sys, json, numpy as np; sys.path.insert(0, {HERE!r}); import cloth as C, cloths as K
k = {k}; P = 4.**(1-k); q0, sv, V, _ = K.frame('{d}/n%d' % k, k, .3)
# AS WIDE AS IT MUST BE: so far as what ends in the picture came from, along this cloth
q = np.fromfile('{d}/n%d/q.f32' % k, 'f4').reshape(-1, 3)/P; X = np.fromfile('{d}/n%d/dots.f32' % k, 'f4').reshape(-1, 4)[:, :3]/P; m = np.abs(X).max(1) < .55; near = np.abs((q[m]-q0)@V[2]) < .35; far = np.percentile(np.abs((q[m]-q0)[near]@V[:2].T), 99.5, 0); wide = np.clip(2.2*far, (2.2, 3.2), (6., 9.)); gap = max(.0022, float(np.sqrt(wide[0]*wide[1]/3.2e6)))
p, v, hot = C.gather(C.Web('{d}/n%d' % k, P), q0, V[0], V[1], tuple(wide), gap, **K.LAW); np.savez('{d}/%d.npz' % k, P=p, V=v, hot=hot, gap=gap, es=V[0], et=V[1], en=V[2])
u = p.reshape(-1, 3); inn = ((np.abs(u@V[0]) < .5) & (np.abs(u@V[1]) < .28)).reshape(p.shape[:2]); a, b = p.shape[0]//20, p.shape[1]//20
print('{d}'.split('/')[-1], 'depth', k, 'as wide as', wide.round(1), 'gap %.4f' % gap, 'its edges in the picture %.2f, its ends %.2f' % (inn[np.r_[0:a, -a:0]].mean(), inn[:, np.r_[0:b, -b:0]].mean()), flush=True)'''
    subprocess.run([sys.executable, '-c', code], check=True, env={**os.environ, 'NUMBA_NUM_THREADS': '1'})
def place(i, at, steers=True):
    d = f'{W}/{i}'; os.makedirs(d, exist_ok=True)
    if os.path.exists(f'{d}/4.npz'): return
    for k in (2, 3, 4):
        web(d, k, at)
        if k > 2: cloth(d, k)
        P = 4.**(1-k)
        X, mid = dots(d, k)
        if steers: H, _ = np.histogramdd(X/P, bins=60, range=[[-.17, .17]]*3); g = gaussian_filter(H, 1.); at = at+((np.array(np.unravel_index(g.argmax(), g.shape))+.5)/60*.34-.17)*P
        subprocess.run(['rm', '-r', f'{d}/n{k}'])      # (half a gigabyte each)
    print('place', i, 'done', flush=True)
if __name__ == '__main__' and sys.argv[2] == 'gather':
    web(W, 1, [0, 0, 0]); X, mid = dots(W, 1); picks = X[np.random.default_rng(2).integers(len(X), size=10)]+mid; print(picks.round(3).tolist(), flush=True)
    HOLES = np.random.default_rng(3).random((3, 3))*[1, .5, .5]+[0, 0, -.25]; print('in the room, not by matter:', HOLES.round(3).tolist(), flush=True)      # anywhere in the room, so nearly always in a hollow; not steered
    with ThreadPoolExecutor(3) as pool: list(pool.map(place, range(10), picks)); list(pool.map(place, ('h1', 'h2', 'h3'), HOLES, [False]*3))
elif __name__ == '__main__':
    import look as L, shot as S, sheet as H
    for k in (3, 4):
        r = []
        for i in [*range(10), 'h1', 'h2', 'h3']:
            z = np.load(f'{W}/{i}/{k}.npz'); r.append((f'depth {k}, place {i+1}' if type(i) is int else f'depth {k}, anywhere in the room {i[1]}', S.shot([(z['P'], z['V'], z['hot'], float(z['gap']))], *H.view(z['es'], z['et'], z['en'], 0, 20), k, layer=.2)[0])); L.save(f'{W}/{k}-{i+1 if type(i) is int else i}.png', r[-1][1], 4)
        H.named([[(f'depth {k}, the original', H.target(k)), r[0], r[1]]]+[r[j:j+3] for j in (2, 5)]+[r[8:10], r[10:13]], f'stills/ten-by-dice-{k}.png')
