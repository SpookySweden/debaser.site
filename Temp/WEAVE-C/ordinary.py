"""AN ORDINARY PLACE: a die picks one dot of all the matter there is (seed 1, thrown once); then, as somebody does who steers at what he sees, the thickest spot within a sixth of the picture, depth by depth.
python3 ordinary.py <folder>   leaves place.json there"""
import sys, json, subprocess, numpy as np
from scipy.ndimage import gaussian_filter
W = sys.argv[1]; dots = lambda k: np.fromfile(f'{W}/n{k}/dots.f32', 'f4').reshape(-1, 4)[:, :3]; mid = lambda k: np.array(json.load(open(f'{W}/n{k}/web.json'))['runs'][-1]['middle'])
def web(k, at): json.dump({'places': [list(at)]*5}, open(f'{W}/place.json', 'w')); subprocess.run(['node', '--max-old-space-size=5000', 'web.cjs', f'{W}/n{k}', '--deep', str(k), '--tiles', str(k+6), '--places', f'{W}/place.json'], check=True, stdout=subprocess.DEVNULL)
web(1, [0, 0, 0]); X = dots(1); at = X[np.random.default_rng(1).integers(len(X))]+mid(1); print('the die:', at)
for k in (2, 3, 4):
    web(k, at); P = 4.**(1-k); X = dots(k)/P; H, _ = np.histogramdd(X, bins=60, range=[[-.17, .17]]*3); g = gaussian_filter(H, 1.); i = np.array(np.unravel_index(g.argmax(), g.shape)); s = (i+.5)/60*.34-.17; at = at+s*P; print(k, 'moved by', s.round(3), 'picture widths', flush=True)
json.dump({'places': [list(at)]*5}, open(f'{W}/place.json', 'w')); print('place', at)
