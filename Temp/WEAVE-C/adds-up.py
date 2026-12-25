"""DOES THE MATTER ADD UP? The cloths of a depth, laid on a coarse mesh, against the coarse web's own thickness there: whole, rope and hollow. python3 adds-up.py <webs> <nested cloths> <depth>
Weighed equally (the planted fault), and by the wedge of the beginning that lies nearer to this cloth than to any other."""
import sys, json, numpy as np
from scipy.ndimage import gaussian_filter
W, nest, k = sys.argv[1], sys.argv[2], int(sys.argv[3]); P = 4.**(1-k); N, B = 32, .45
j = json.load(open(f'{W}/n{k}/web.json'))['runs'][-1]; place = np.array(json.load(open('one-place.json'))['places'][3]); X = np.fromfile(f'{W}/n{k}/dots.f32', 'f4').reshape(-1, 4)[:, :3]/P
lay = lambda x, w: np.histogramdd(x, bins=N, range=[[-B, B]]*3, weights=w)[0]
web = lay(X, np.full(len(X), (j['d']/P)**3)); by = {}
ball = np.linalg.norm(np.stack(np.meshgrid(*[(np.arange(N)+.5)/N*2*B-B]*3, indexing='ij')), axis=0) < B
for name, planes in (('three', (0, 60, 120)), ('six', (0, 30, 60, 90, 120, 150))):
    for a in planes:
        z = np.load(f'{nest}/{k}-{a}.npz'); p = z['P'][::2, ::2]; g = float(z['gap']); t = (np.arange(0, z['P'].shape[0], 2)+.5-z['P'].shape[0]/2)*g; r = np.repeat(np.abs(t), p.shape[1]); x = p.reshape(-1, 3); n = len(planes)
        for how, w in (('equal shares (the fault)', np.full(len(x), 1/n)), ('by the wedge', np.pi/n*r)): by[name+', '+how] = by.get(name+', '+how, 0)+lay(x, (2*g)**2*w)
s = gaussian_filter(web, 1)*ball; o = np.sort(s.ravel())[::-1]; c = np.cumsum(o); cut = o[np.searchsorted(c, c[-1]/2)]; rope = (s >= cut) & ball; hollow = (s < np.quantile(s[ball], .5)) & ball
print(f'depth {k}: the web holds {web[ball].sum():.3f} (even would be {4/3*np.pi*B**3:.3f}); rope {web[rope].sum()/web[ball].sum():.2f} of it in {rope.sum()/ball.sum():.3f} of the room, hollow {web[hollow].sum()/web[ball].sum():.2f}')
for n, m in by.items(): f = web[ball].sum()/m[ball].sum(); print(f'  {n:32s}: whole {m[ball].sum()/web[ball].sum():6.2f} times the web; and as shares, rope {m[rope].sum()*f/web[rope].sum():.2f}, hollow {m[hollow].sum()*f/web[hollow].sum():.2f} times the web\'s')
