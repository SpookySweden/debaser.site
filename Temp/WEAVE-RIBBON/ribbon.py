"""THE RIBBON'S THREE NUMBERS, off the finished picture alone, so that the original and ours go through the same ruler.
python3 ribbon.py a.png b.png ...   (pictures of any size a multiple of 384 cells wide)
1. first over second: the light of the brightest rope against the next that is not part of it (a rope: a long ridge of the picture run together over 4 cells; its light: the middle one along it, over the ground).
2. how the ribbon's width changes along it: narrowest (one in ten) and broadest (nine in ten) of up to sixty cuts, in cells, and the one over the other. The body: all that hangs together with the rope's line and is at least 0.45 as light, run together over 2.5 cells.
3. the body between its threads: the middle ink of the darker third of what lies inside, its hue (degrees; plum 330, copper 10 to 20), how strong the ink is, and its light over the threads' (the brightest tenth)."""
import sys, colorsys, numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter, map_coordinates, label, binary_dilation, binary_erosion, binary_opening, binary_fill_holes
def cells(f): a = np.asarray(Image.open(f).convert('RGB')); k = max(1, a.shape[1]//384); return a[k//2::k, k//2::k].astype(float)
def light(px): return (px@[.299, .587, .114])/255
def axis(l, wide=4., taken=None):
    """The brightest long way through the picture: the cheapest path from one end of the thick ridge to the other."""
    b = gaussian_filter(l, wide, mode='nearest'); q = b.copy()
    if taken is not None: q[taken] = 0
    h, w = q.shape; best = None
    for flip in (False, True):                                  # ways from left to right, and from top to bottom
        a = q.T if flip else q; H, N = a.shape; cost = 1/(a+.02)**2; D = np.empty_like(cost); F = np.zeros(a.shape, int); D[:, 0] = cost[:, 0]
        for i in range(1, N):
            s = np.stack([np.pad(D[:, i-1], 2, constant_values=1e18)[2+o:2+o+H]*1.+0*o+cost[:, i]*(1, 1.41, 2.24)[abs(o)] for o in range(-2, 3)]); k = s.argmin(0); D[:, i] = s[k, np.arange(H)]; F[:, i] = np.arange(H)+k-2
        y = [int(D[:, -1].argmin())]
        for i in range(N-1, 0, -1): y.append(F[y[-1], i])
        y = np.array(y[::-1], float); x = np.arange(N, dtype=float); p = np.column_stack([y, x] if flip else [x, y]); v = map_coordinates(b, [p[:, 1], p[:, 0]], order=1); worth = np.median(v)*(1 if not flip else 1)
        if best is None or worth > best[0]: best = (worth, p)
    return best
def smooth(p, s=8): return np.column_stack([gaussian_filter(p[:, i], s, mode='nearest') for i in (0, 1)])
def measure(f):
    px = cells(f) if isinstance(f, str) else f.astype(float); l = light(px); h, w = l.shape; b = gaussian_filter(l, 2.5, mode='nearest'); ground = np.quantile(b, .1); one, p = axis(l)
    # the body: all that hangs together with the line and is at least 0.45 as light as the line's middle, run together over 2.5 cells; feeders narrower than 9 cells cut off
    v = np.median(map_coordinates(b, [p[:, 1], p[:, 0]], order=1)); m = binary_opening(binary_fill_holes(b-ground > .45*(v-ground)), disk(4)); lab, _ = label(m); q = p.round().astype(int); on = lab[q[:, 1].clip(0, h-1), q[:, 0].clip(0, w-1)]; m = lab == np.bincount(on[on > 0], minlength=2).argmax() if (on > 0).any() else m; R = np.arange(-75, 75.5, .5)
    def across(p):
        p = smooth(p, 10); t = np.gradient(p, axis=0); t /= np.linalg.norm(t, axis=1)[:, None]+1e-9; n = np.column_stack([-t[:, 1], t[:, 0]]); X, Y = p[:, :1]+R*n[:, :1], p[:, 1:]+R*n[:, 1:]; there = (X >= 0) & (Y >= 0) & (X <= w-1) & (Y <= h-1); return p, n, there, map_coordinates(m.astype(float), [Y, X], order=1) > .5, X, Y
    def run(on, there):                                         # the piece of the body the line lies in, from edge to edge; None where it leaves the picture
        c = len(R)//2; k = np.flatnonzero(on); 
        if not len(k): return None
        c = k[np.abs(k-c).argmin()]; a = z = c
        while a > 0 and on[a-1]: a -= 1
        while z < len(R)-1 and on[z+1]: z += 1
        return R[a], R[z], there[max(0, a-2)] and there[min(len(R)-1, z+2)]
    for _ in range(4):
        p, n, there, on, X, Y = across(p); off = np.array([(lambda r: 0. if r is None else (r[0]+r[1])/2)(run(on[i], there[i])) for i in range(len(p))]); p = p+gaussian_filter(off, 6, mode='nearest')[:, None]*n*.7
    p, n, there, on, X, Y = across(p); wide = [r[1]-r[0] for r in (run(on[i], there[i]) for i in np.linspace(6, len(p)-7, 60).astype(int)) if r and r[2]]
    two, p2 = axis(l, taken=binary_dilation(m, iterations=8)); core = binary_erosion(m, iterations=2); g = l[core]; dark, bright = g <= np.quantile(g, .33), g >= np.quantile(g, .9); ink = np.median(px[core][dark], 0); H_, S_, V_ = colorsys.rgb_to_hsv(*(ink/255)); q = np.quantile(wide, (.1, .5, .9)) if len(wide) > 5 else np.full(3, np.nan)
    return dict(first=one-ground, second=max(1e-3, two-ground), over=(one-ground)/max(1e-3, two-ground), narrow=q[0], middle=q[1], broad=q[2], opens=q[2]/q[0], hue=H_*360, strong=S_, body=np.median(g[dark]), threads=np.median(g[bright]), under=np.median(g[dark])/np.median(g[bright]), ink=ink.astype(int).tolist(), path=p, mask=m)
def disk(r): y, x = np.mgrid[-r:r+1, -r:r+1]; return x*x+y*y <= r*r+1
def words(name, m): return f"{name:34.34s} first over second {m['over']:5.2f} | width {m['narrow']:4.0f} {m['middle']:4.0f} {m['broad']:4.0f}, opens {m['opens']:4.1f} | between threads: ink {str(m['ink']):16s} hue {m['hue']:4.0f} strength {m['strong']:.2f}, light {m['body']:.2f} of threads' {m['threads']:.2f}: {m['under']:.2f}"
def shown(f, out):
    """What the ruler took for the ribbon, to look at."""
    px = cells(f); m = measure(px); q = px.copy(); q[m['mask']] = q[m['mask']]*.6+np.array([0, 90, 60]); k = m['path'].round().astype(int); q[k[:, 1].clip(0, px.shape[0]-1), k[:, 0].clip(0, px.shape[1]-1)] = (0, 255, 255); Image.fromarray(q.clip(0, 255).astype('u1').repeat(2, 0).repeat(2, 1)).save(out)
if __name__ == '__main__':
    for f in sys.argv[1:]: print(words('/'.join(f.split('/')[-2:]), measure(f)), flush=True)
