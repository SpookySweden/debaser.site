"""THE ROPE ITSELF, measured before anything is drawn in it: its middle line, its half width R, where its knots are. python3 measure.py <folder of webs>   writes rope.json there
By the coarse web's own dots (each stands for the same much matter), at depths 4 to 6."""
import sys, json, numpy as np, nested as N
from scipy.ndimage import gaussian_filter, gaussian_filter1d
W = sys.argv[1]; N.W = W; N.PLACE = 'one-place.json'; at, V = N.goal(); es, et, en = V; place = np.array(json.load(open('one-place.json'))['places'][3]); STEP = .0005
def dots(k): j = json.load(open(f'{W}/n{k}/web.json'))['runs'][-1]; return (np.fromfile(f'{W}/n{k}/dots.f32', 'f4').reshape(-1, 4)[:, :3]+np.array(j['middle'])-place)@V.T, j['d']**3
D = {k: dots(k) for k in (4, 5)}
BODY = (.00085, .0002)                                              # where its body lies in the cut through the place, off a map of it (maps.py): beside it runs a thinner, thicker packed strand that is not the rope
def peak(s, c, reach, k):
    """The middle of its body in a cut across the rope: where what lies within a body's reach is the same to all sides."""
    X, w = D[k]; q = X[np.abs(X[:, 0]-s) < STEP*.7][:, 1:]
    for _ in range(40): h = np.exp(-.5*((q-c)**2).sum(1)/reach**2); c = (q*h[:, None]).sum(0)/h.sum()
    return c
line = {0: peak(0, np.array(BODY), .0005, 5)}
for sign in (1, -1):
    for i in range(1, 21): s = sign*i; was = line[s-sign]; go = was-(line[s-2*sign] if abs(s) > 1 else was); line[s] = peak(s*STEP, was+go*.5, .0005, 5 if i < 5 else 4)
S = np.array(sorted(line)); C = np.array([line[s] for s in S]); C = gaussian_filter1d(C, 1.2, 0); S = S*STEP
def about(k, lo, hi): X, w = D[k]; m = (X[:, 0] > lo) & (X[:, 0] < hi); X = X[m]; return X[:, 1:]-np.stack([np.interp(X[:, 0], S, C[:, i]) for i in (0, 1)], -1), w
q, w = about(5, -.0015, .0015); r = np.linalg.norm(q, axis=1); print('its middle line, across the two ways, in thousandths of a map:'); print('  ', ' '.join(f'{s*1e3:.1f}:({a*1e3:.2f},{b*1e3:.2f})' for s, (a, b) in zip(S[::2], C[::2])))
inn = r < .004; print('matter within r of it, of what lies within 0.004:', ' '.join(f'{x*1e3:.1f}:{(r < x).sum()/inn.sum():.2f}' for x in (.0002, .0004, .0006, .0008, .001, .0014, .002, .003)))
half = {}
for deg in range(0, 180, 15):
    a = np.deg2rad(deg); x = q@[np.cos(a), np.sin(a)]; z = q@[-np.sin(a), np.cos(a)]; h, e = np.histogram(x[np.abs(z) < .0015], bins=160, range=(-.004, .004)); h = gaussian_filter1d(h.astype(float), 1.5); top = h[60:100].argmax()+60; low = h < h[top]/4; l = top-np.argmax(low[:top+1][::-1]); u = top+np.argmax(low[top:]); half[deg] = (u-l)/2*.00005
R = float(np.exp(np.mean(np.log(list(half.values()))))); broad = max(half, key=half.get); print('half width where it is a quarter as thick as at its middle, by the way one looks at it:', ' '.join(f'{d}:{h*1e3:.2f}' for d, h in half.items())); print(f'R = {R:.5f} (broadest {half[broad]:.5f} at {broad} degrees from plane 0, narrowest {min(half.values()):.5f} at {min(half, key=half.get)})')
many = []
for s in np.arange(-.009, .0091, .0005): X, w = about(4, s-.00025, s+.00025); many.append(((np.linalg.norm(X, axis=1) < .0008).sum()*w/.0005/(np.pi*.0008**2), s))
print('how thick along the line (times the even):', ' '.join(f'{s*1e3:.1f}:{n:.0f}' for n, s in many)); knot = max(m for m in many if abs(m[1]) > .002); print(f'the greatest knot: {knot[0]:.0f} at {knot[1]:.4f}')
json.dump(dict(s=S.tolist(), c=C.tolist(), R=R, broad=broad, knot=knot[1], es=es.tolist(), et=et.tolist(), en=en.tolist()), open(f'{W}/rope.json', 'w'))
