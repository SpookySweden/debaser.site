"""Cloths laid down as cloth and painted with the originals' own scale, inks, hot gas and galaxies (Temp/WHOLE/fabric.cjs `lay`, paint.cjs `woven`, stills.cjs, commit 6ad813b0a)."""
import numpy as np, numba as nb
from scipy.ndimage import uniform_filter1d
from PIL import Image
@nb.njit(fastmath=True, cache=True)
def lay(X, Y, Z, V, hot, there, w, h, weight, m, mv, mm):
    """X, Y in squares; each piece of cloth between four dots laid down whole, in as many parts as it is large on the picture."""
    ny, nx = X.shape
    for r in range(ny-1):
        for c in range(nx-1):
            k = there[r, c]
            if k <= 0: continue
            ax, ay, bx, by, dx, dy, ex, ey = X[r, c], Y[r, c], X[r, c+1], Y[r, c+1], X[r+1, c], Y[r+1, c], X[r+1, c+1], Y[r+1, c+1]
            if max(ax, bx, dx, ex) < 0 or min(ax, bx, dx, ex) >= w or max(ay, by, dy, ey) < 0 or min(ay, by, dy, ey) >= h: continue
            nu = min(1500, max(1, int(np.ceil(1.3*max(np.hypot(bx-ax, by-ay), np.hypot(ex-dx, ey-dy)))))); nv = min(1500, max(1, int(np.ceil(1.3*max(np.hypot(dx-ax, dy-ay), np.hypot(ex-bx, ey-by))))))
            # (Lane A's find: where all sides of a piece run one way, long times long parts would be laid on a mere sliver. So the lesser way is cut by how much the piece covers.)
            covers = max(abs((bx-ax)*(dy-ay)-(by-ay)*(dx-ax)), abs((bx-ex)*(dy-ey)-(by-ey)*(dx-ex)), abs((bx-ax)*(ey-ay)-(by-ay)*(ex-ax)), abs((dx-ax)*(ey-ay)-(dy-ay)*(ex-ax)))
            if nu >= nv: nv = min(nv, max(6, int(np.ceil(4*covers/nu))))
            else: nu = min(nu, max(6, int(np.ceil(4*covers/nv))))
            each = weight*k/(nu*nv); v0, v1, v2 = V[r, c, 0], V[r, c, 1], V[r, c, 2]; e2 = v0*v0+v1*v1+v2*v2+hot[r, c]
            for j in range(nv):
                v = (j+.5)/nv; lx, ly = ax*(1-v)+dx*v, ay*(1-v)+dy*v; rx, ry = bx*(1-v)+ex*v, by*(1-v)+ey*v
                for i in range(nu):
                    u = (i+.5)/nu; x, y = lx+(rx-lx)*u-.5, ly+(ry-ly)*u-.5; ix, iy = int(np.floor(x)), int(np.floor(y))
                    if ix < 0 or iy < 0 or ix >= w-1 or iy >= h-1: continue
                    fx, fy = x-ix, y-iy
                    for q in range(4):
                        p = each*(fx if q & 1 else 1-fx)*(fy if q >> 1 else 1-fy); gy, gx = iy+(q >> 1), ix+(q & 1); m[gy, gx] += p; mv[gy, gx, 0] += p*v0; mv[gy, gx, 1] += p*v1; mv[gy, gx, 2] += p*v2; mm[gy, gx] += p*e2
def soft(a, r):
    if r < 1: return a
    for _ in range(3): a = uniform_filter1d(uniform_filter1d(a, 2*r+1, 0, mode='nearest'), 2*r+1, 1, mode='nearest')
    return a
def box3(a): return uniform_filter1d(uniform_filter1d(a, 3, 0, mode='nearest'), 3, 1, mode='nearest')
class Pic:
    def __init__(p, cells=384, fine=3): p.cw, p.ch, p.f = cells, cells*9//16, fine; p.w, p.h = p.cw*fine, p.ch*fine; p.m = np.zeros((p.h, p.w), np.float64); p.mv = np.zeros((p.h, p.w, 3)); p.mm = np.zeros((p.h, p.w)); p.stars = []
    def heat(p): a = box3(p.m)+1e-12; v = np.stack([box3(p.mv[..., c]) for c in range(3)], -1)/a[..., None]; return np.maximum(0, box3(p.mm)/a-(v*v).sum(-1))
    def cells(p, a): return a.reshape(p.ch, p.f, p.cw, p.f).mean((1, 3))
hexd = dict(royal=(29, 60, 166), orchid=(177, 73, 170), rose=(255, 92, 122), amber=(255, 147, 104), gold=(255, 240, 0), pale=(250, 248, 242), blue=(126, 166, 255))
D = {k: np.array(v, float) for k, v in hexd.items()}; mix = lambda a, b, t: a+(b-a)*t
SCALE = np.array([mix(D['royal'], D['orchid'], .4), mix(D['royal'], D['orchid'], .72), mix(D['orchid'], D['rose'], .18), mix(D['orchid'], D['rose'], .7), mix(D['rose'], D['amber'], .65), D['gold'], D['pale']])
def along(t): t = np.clip(t, 0, 1)*(len(SCALE)-1); i = np.minimum(len(SCALE)-2, t.astype(int)); return SCALE[i]+(SCALE[i+1]-SCALE[i])*(t-i)[..., None]
BAYER = (np.array([0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5]).reshape(4, 4)+.5)/16
THIN = [None, -2.5, -3.0, -3.7, -4.4, -5.0]; THICK = [None, 5.6, 5.7, 8.1, 8.6, 8.1]; GLOW = [None, 1, 1, 1, .75, .42]
HAZE = 60.
"""IN A GREAT HEAP: the gas round a thing takes its light, half of it where it lies so many times the even on average four cells about. So the thickest keeps its drawing (what stands out from its surroundings), and of a heap's galaxies one sees those on the near side. Where little lies nothing changes."""
def near_side(st, seen):
    u = np.modf(st[:, 2].astype(float)*8191)[0]; st = st.copy() if st.shape[1] > 4 else np.column_stack([st, np.ones(len(st))]); st[:, 4] *= np.clip((seen[st[:, 1].astype(int), st[:, 0].astype(int)]-u)*20+1, 0, 1); return st[st[:, 4] > 0]
def between(a, d): i = min(4, max(1, int(d))); return a[i]+(a[i+1]-a[i])*(d-i)
def paint(p, depth, own_scale=False, stars=True, tones=20, stats=None, tell=None):
    l2 = lambda a: np.log2(a+.02); heat = p.heat(); seen = 1/(1+soft(p.m, round(p.w*.01))/HAZE); lies = p.m*seen; m = p.cells(lies); about = soft(lies, round(p.w*.0045)); top = stats['top'] if stats else np.quantile(heat, .9995); gas = np.zeros_like(p.m)
    for lo, hi, reach in ((.015, .06, .0022), (.06, .25, .0055), (.25, 1e9, .013)): gas += soft(np.where((heat >= lo*top) & (heat < hi*top), lies, 0), round(reach*p.w))
    mid = p.f//2; ab, gs = about[mid::p.f, mid::p.f], gas[mid::p.f, mid::p.f]; ht = np.log2(p.cells(lies*heat)/(m+1e-12)+1e-12)
    thin, thick = (l2(np.quantile(m, .01)), l2(np.quantile(m, .9991))) if own_scale else (between(THIN, depth), between(THICK, depth)); cold, hot = (stats['cold'], stats['hot']) if stats else (np.quantile(ht, .25), np.quantile(ht, .997))
    if tell is not None: tell.update(top=float(top), cold=float(cold), hot=float(hot))
    t = np.clip((l2(m)-thin)/(thick-thin), 0, 1); fine = np.clip((l2(m)-l2(ab))/3.2, 0, 1); warm = np.clip((ht-cold)/(hot-cold), 0, 1); skirt = np.clip(np.log2(1+gs*1.6)/7, 0, 1)
    ink = along(.2*warm+.9*t**1.55); part = np.minimum(1, .055+1.02*t**1.6+.3*fine*(1-t)); glow = .78*skirt**1.7*(1-.7*part); al = 1-(1-part)*(1-glow)
    ink2 = mix(mix(D['orchid'], D['rose'], .6), D['amber'], (.9*skirt)[..., None]); col = mix(ink, ink2, (glow/np.maximum(1e-6, glow+part))[..., None]); al = al*between(GLOW, depth)
    al = np.floor(al*tones+np.tile(BAYER, (p.ch//4+1, p.cw//4+1))[:p.ch, :p.cw])/tones; g = np.array([3, 7, 5.]); px = np.rint(g+(col-g)*np.clip(al, 0, 1)[..., None])
    if stars and p.stars: light(px, near_side(np.concatenate(p.stars), p.cells(seen)), .55+.75*max(0, depth-4))
    return px.clip(0, 255).astype('u1')
def light(px, st, gain):
    """Each its own light by its own number, few great and very many small; its ink by how much it has left to burn. Added to the web."""
    h, w = px.shape[:2]; x, y, luck, left = st.T[:4]; lit = np.clip(.1*luck**-.8*gain, 0, 1)*(st[:, 4] if st.shape[1] > 4 else 1); old = 1-np.clip(left/.9, 0, 1)
    ink = np.where((old < .35)[:, None], mix(D['blue'], D['pale'], (old/.35)[:, None]), np.where((old < .7)[:, None], mix(D['pale'], D['amber'], ((old-.35)/.35)[:, None]), mix(D['amber'], D['rose'], ((old-.7)/.3)[:, None])))
    for i in range(len(x)):
        a = px[int(y[i]), int(x[i])]; a[:] = np.minimum(255, a+(ink[i]-.4*a)*lit[i])
def save(file, px, by=4): Image.fromarray(px.repeat(by, 0).repeat(by, 1)).save(file)
def deal(rng, X, Y, there, each, w, h, left):
    """Galaxies dealt by weight onto the cloth: so many for so much matter, each anywhere on its piece."""
    a = np.stack([X, Y], -1); i, j = np.nonzero((X[:-1, :-1] > -30) & (X[:-1, :-1] < w+30) & (Y[:-1, :-1] > -30) & (Y[:-1, :-1] < h+30) & (there[:-1, :-1] > 0)); n = rng.poisson(each*there[i, j]); k = np.repeat(np.arange(len(i)), n); i, j = i[k], j[k]
    u, v = rng.random((2, len(i), 1)); p = (a[i, j]*(1-u)+a[i, j+1]*u)*(1-v)+(a[i+1, j]*(1-u)+a[i+1, j+1]*u)*v; ok = (p[:, 0] >= 0) & (p[:, 1] >= 0) & (p[:, 0] < w) & (p[:, 1] < h); p = p[ok]
    return np.column_stack([p, np.maximum(1e-4, rng.random(len(p))), left[i[ok], j[ok]]])
