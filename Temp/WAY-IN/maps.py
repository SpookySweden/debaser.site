"""WHERE TO STAND: python3 maps.py <folder of webs> <out folder>   The rope from two sides and cut across, by the coarse web's own dots; and from how far away came what lies near a spot, along each of the cloths."""
import sys, json, numpy as np, nested as N
from scipy.ndimage import gaussian_filter
from PIL import Image
W, OUT = sys.argv[1:3]; N.W = W; N.PLACE = 'one-place.json'; at, V = N.goal(); place = np.array(json.load(open('one-place.json'))['places'][3])
def dots(k):
    j = json.load(open(f'{W}/n{k}/web.json'))['runs'][-1]; move = np.array(j['middle'])-place; get = lambda n, c: np.fromfile(f'{W}/n{k}/{n}.f32', 'f4').reshape(-1, c)[:, :3]
    return (get('dots', 4)+move)@V.T, (get('q', 3)-at)@V.T, j['d']**3      # where it lies, where it began (from the middle of the cloths), how much each holds
D = {k: dots(k) for k in (4, 5)}
def tile(x, y, w, half, n=360):
    H, _, _ = np.histogram2d(y, x, bins=[n*half[1]/half[0], n] if False else [int(n*half[1]/half[0]), n], range=[[-half[1], half[1]], [-half[0], half[0]]]); H = gaussian_filter(H, 1.2)*w/(2*half[0]/n)**2; t = np.clip((np.log2(H+1e-6)-np.log2(.00005))/12, 0, 1); a = (255*np.stack([t**.8, t**1.5, .5*t+.5*t**4], -1)).astype('u1')
    for m in (0, n//2): a[:, m] |= 60
    a[a.shape[0]//2] |= 60; return a
X, Q, w = D[4]; h = .008; a = np.vstack([tile(X[:, 0], X[:, 1], w, (h, h/2), 1080), tile(X[:, 0], X[:, 2], w, (h, h/2), 1080)]); Image.fromarray(a).save(f'{OUT}/sides.png')
rows = []
for s in np.arange(-5, 7)*1e-3:
    X, Q, w = D[5] if abs(s) < .0021 else D[4]; m = np.abs(X[:, 0]-s) < .0004; rows.append(tile(X[m, 1], X[m, 2], w*.0008**-1*.003, (.003, .003), 300))
Image.fromarray(np.vstack([np.hstack(rows[i:i+4]) for i in (0, 4, 8)])).save(f'{OUT}/cuts.png')
many = []
for s in np.arange(-5, 7)*1e-3:
    X, Q, w = D[5] if abs(s) < .0021 else D[4]; m = np.abs(X[:, 0]-s) < .0004; x = X[m, 1:]; H, e, _ = np.histogram2d(*x.T, bins=40, range=[[-.003, .003]]*2); H = gaussian_filter(H, 3.3*.5)*w/(.0008*(.006/40)**2); i = np.unravel_index(H.argmax(), H.shape); c = (np.array(i)+.5)/40*.006-.003
    for reach in (.0006, .0012, .002): r = np.hypot(*(x-c).T); print(f's {s*1e3:5.1f}, thickest at ({c[0]*1e3:.2f}, {c[1]*1e3:.2f}), within {reach*1e3:.1f}: {(r<reach).sum()*w/(.0008*np.pi*reach**2):.0f} times the even', end='; ')
    print()
    for reach in (.0006, .0012):
        m = np.linalg.norm(X-[s, *c], axis=1) < reach; q = Q[m]-np.median(Q[m], 0); out = []
        for deg in range(0, 180, 30): t = np.deg2rad(deg); near = np.abs(Q[m]@[0, -np.sin(t), np.cos(t)]) < .0015; out.append(f'{deg}: ' + (' '.join('%.1f' % (1e3*v) for v in np.percentile(Q[m][near]@[0, np.cos(t), np.sin(t)], (2, 20, 80, 98))) if near.sum() > 20 else '-')+f' ({near.mean():.2f})')
        print(f'      what ends within {reach*1e3:.1f} of it began, along the rope, from {np.percentile(Q[m][:, 0], 2)*1e3:.1f} to {np.percentile(Q[m][:, 0], 98)*1e3:.1f}; across, in each plane (2, 20, 80, 98 in 100): '+'; '.join(out))
