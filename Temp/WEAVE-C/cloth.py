"""THE SHEETS THEMSELVES: thin cloths of the real web, each folded by the same gravity.
A cloth is a flat piece of the even beginning, laid where a real wall will be. Its dots stand in real space. The coarse web (web.cjs) pushes them, all three ways: that bends, tilts and
gathers it. What that web's mesh can't hold, the cloth's own fine gravity does, in its own plane, on a mesh as fine as the originals'. What meets is slowed to its neighbours' speed on every mesh.
All lengths in picture widths about the place looked at."""
import json, sys, time
import numpy as np, numba as nb
from scipy import fft as F
SOFT, STICK, COOL = 1.25, 4.0, 0.5
J = nb.njit(parallel=True, fastmath=True, cache=True)

@nb.njit(inline='always')
def bs(t):
    s = 1 - t
    return s*s*s/6, (3*t*t*t-6*t*t+4)/6, (3*s*s*s-6*s*s+4)/6, t*t*t/6
@J
def cubic(a, x, y, z, ox, oy, oz, by, out, gain, wrap):
    """`a` (z, y, x, c) read smoothly at dots; outside a mesh that doesn't go round: nothing, and False."""
    nz, ny, nx = a.shape[:3]; C = out.shape[1]; ok = np.zeros(len(x), np.uint8)
    for i in nb.prange(len(x)):
        u, v, w = (x[i]-ox)*by, (y[i]-oy)*by, (z[i]-oz)*by
        if not wrap: u -= .5; v -= .5; w -= .5
        fu, fv, fw = np.floor(u), np.floor(v), np.floor(w); a0, b0, c0 = int(fu)-1, int(fv)-1, int(fw)-1
        if not wrap and (a0 < 2 or b0 < 2 or c0 < 2 or a0+6 > nx or b0+6 > ny or c0+6 > nz): continue
        ok[i] = 1; wx, wy, wz = bs(u-fu), bs(v-fv), bs(w-fw)
        for c in range(4):
            zz = (c0+c) % nz
            for b in range(4):
                yy = (b0+b) % ny; q = wz[c]*wy[b]*gain
                for d in range(4):
                    xx = (a0+d) % nx; r = q*wx[d]
                    for k in range(C): out[i, k] += r*a[zz, yy, xx, k]
    return ok
@nb.njit(fastmath=True, cache=True)
def lay2(s, t, V, os, ot, by, n, mass):
    m = np.zeros((n, n), np.float32); f = np.zeros((n, n, 3), np.float32)
    for i in range(len(s)):
        u, v = (s[i]-os)*by-.5, (t[i]-ot)*by-.5; a, b = int(np.floor(u)), int(np.floor(v))
        if a < 0 or b < 0 or a >= n-1 or b >= n-1: continue
        u -= a; v -= b
        for q in range(4):
            w = (u if q & 1 else 1-u)*(v if q >> 1 else 1-v)*mass; y, x = b+(q >> 1), a+(q & 1); m[y, x] += w
            for c in range(3): f[y, x, c] += w*V[i, c]
    return m, f
@J
def push2(s, t, A, es, et, pa, pb, os, ot, by, edge):
    n = pa.shape[0]
    for i in nb.prange(len(s)):
        u, v = (s[i]-os)*by-.5, (t[i]-ot)*by-.5; a, b = int(np.floor(u)), int(np.floor(v))
        if a < edge or b < edge or a >= n-1-edge or b >= n-1-edge: continue
        u -= a; v -= b; p = q = 0.
        for k in range(4):
            w = (u if k & 1 else 1-u)*(v if k >> 1 else 1-v); p += w*pa[b+(k >> 1), a+(k & 1)]; q += w*pb[b+(k >> 1), a+(k & 1)]
        for c in range(3): A[i, c] += p*es[c]+q*et[c]
@J
def meet2(s, t, V, hot, m, f, os, ot, by, over, edge, lo, full):
    """What meets is slowed to its neighbours' common speed; what speed is lost is heat."""
    n = m.shape[0]
    for i in nb.prange(len(s)):
        u, v = (s[i]-os)*by-.5, (t[i]-ot)*by-.5; a, b = int(np.floor(u)), int(np.floor(v))
        if a < edge or b < edge or a >= n-1-edge or b >= n-1-edge: continue
        u -= a; v -= b; k = 0.; g0 = g1 = g2 = 0.
        for q in range(4):
            w = (u if q & 1 else 1-u)*(v if q >> 1 else 1-v); y, x = b+(q >> 1), a+(q & 1); k += w*m[y, x]; g0 += w*f[y, x, 0]; g1 += w*f[y, x, 1]; g2 += w*f[y, x, 2]
        if k <= lo: continue
        h = np.exp(-STICK*over*min(1., (k-lo)/(full-lo))); g = (g0/k, g1/k, g2/k); e = 0.
        for c in range(3): d = V[i, c]-g[c]; e += d*d; V[i, c] = g[c]+d*h
        hot[i] += e*(1-h*h)
@J
def meet3(V, hot, fl, ok, over, lo, full):
    for i in nb.prange(len(V)):
        k = fl[i, 3]
        if not ok[i] or k <= lo: continue
        h = np.exp(-STICK*over*min(1., (k-lo)/(full-lo))); e = 0.
        for c in range(3): g = fl[i, c]/k; d = V[i, c]-g; e += d*d; V[i, c] = g+d*h
        hot[i] += e*(1-h*h)
def slope(p, cell):
    d = lambda ax: (-8*(np.roll(p, -1, ax)-np.roll(p, 1, ax))+np.roll(p, -2, ax)-np.roll(p, 2, ax))/(12*cell)
    return np.stack([d(2), d(1), d(0)], -1).astype(np.float32)
def pull2(m, size, low, high):
    """The push of what lies on a flat mesh, between two reaches (squared; `high` 0: down to the finest)."""
    n = m.shape[0]; k = 2*np.pi*np.fft.fftfreq(n, size/n).astype(np.float32); kx = k[:n//2+1].copy(); kx[-1] = abs(kx[-1]); ky = k[:, None]
    k2 = kx*kx+ky*ky; k2[0, 0] = 1; q = (np.exp(-k2*high)-np.exp(-k2*low))/k2; q[0, 0] = 0; h = F.rfft2(m, workers=4)*q
    kx0 = kx.copy(); kx0[-1] = 0; ky0 = ky.copy(); ky0[n//2] = 0      # delta = -div push, so push_k = i k delta / k2
    return F.irfft2(1j*kx0*h, s=m.shape, workers=4).astype(np.float32), F.irfft2(1j*ky0*h, s=m.shape, workers=4).astype(np.float32)

def eased(m, most): return np.where(m > most, 2*np.sqrt(m*most)-most, m).astype(np.float32)
class Web:
    def __init__(w, d, P):
        w.d, w.P = d, P; w.j = json.load(open(d+'/web.json')); w.gs = w.j['gs']; w.amp = w.j['amp']/P; w.mid = np.array(w.j['runs'][-1]['middle'])
        w.tiles = [(np.fromfile(f'{d}/tile-{k}.f32', 'f4').reshape(*t['dim'][::-1], 4)[..., :3].copy(), t['cell']) for k, t in enumerate(w.j['tiles'])]
        w.keep = {}
    def low(w, run, s):
        if (run, s) not in w.keep:
            r = w.j['runs'][run]; l = r['low'][s]; n = 128; c = l['cell']/w.P; p = np.fromfile(f"{w.d}/low-{r['k']}-{s}.f32", 'f4').reshape(n, n, n)/w.P**2
            fl = None
            try: fl = np.fromfile(f"{w.d}/flow-{r['k']}-{s}.f32", 'f4').reshape(n, n, n, 4); fl[..., :3] /= w.P
            except FileNotFoundError: pass
            w.keep[run, s] = (slope(p, c), fl, (np.array(l['from'])+np.array(r['middle'])-w.mid)/w.P, c)
        return w.keep[run, s]

def gather(web, q0, es, et, wide, gap=1/500, M=2048, near=1.5, fine=1., calm=0., say=False, tame=0.):
    """One cloth: `q0` where its middle began, `es`, `et` its two ways, `wide` how wide it began each way, `gap` between its dots.
    `calm`: how far gas holds up against its own finest ripples (picture widths): a wave shorter than that is smoothed away before it can fall in."""
    es, et = np.asarray(es, float), np.asarray(et, float); ns, nt = (int(round(v/gap)) for v in wide); T, Sx = np.meshgrid((np.arange(nt)+.5-nt/2)*gap, (np.arange(ns)+.5-ns/2)*gap, indexing='ij'); n = ns*nt
    Q = (np.asarray(q0)+Sx.ravel()[:, None]*es+T.ravel()[:, None]*et); V = np.zeros((n, 3), np.float32); hot = np.zeros(n, np.float32)
    A = Q*web.P+web.mid
    for k, (tile, cell) in enumerate(web.tiles):
        if k and cell/web.P < .72*gap: break
        cubic(tile, A[:, 0], A[:, 1], A[:, 2], 0., 0., 0., 1/cell, V, web.amp*fine**(k > 0)*np.exp(-.5*(calm*web.P/cell*2)**2 if k else 0.), True)
    gs = web.gs; X = (Q+gs[0]*V).astype(np.float32); t0 = time.time(); es4, et4 = es.astype(np.float32), et.astype(np.float32)
    for i in range(len(gs)-1):
        g, to = gs[i], gs[i+1]; mid = (g*to)**.5; keep = (g/to)**1.5; by = (1-keep)/mid; over = np.log(to/g)
        X += (mid-g)*V; A = np.zeros_like(V); p, fl, o, c = web.low(1, i); ok = cubic(p, X[:, 0], X[:, 1], X[:, 2], *o, 1/c, A, 1., False)
        out = np.flatnonzero(ok == 0); po, _, oo, co = web.low(0, i); Ao = np.zeros((len(out), 3), np.float32); cubic(po, X[out, 0], X[out, 1], X[out, 2], *oo, 1/co, Ao, 1., False); A[out] += Ao
        s, t = X@es4, X@et4; lo, hi = np.quantile(s[::97], [.002, .998]), np.quantile(t[::97], [.002, .998]); size = max(lo[1]-lo[0], hi[1]-hi[0])*1.04
        boxes = [((lo[0]+lo[1])/2, (hi[0]+hi[1])/2, size)]
        if near < .8*size: boxes.append((0., 0., near))
        rs = [(SOFT*c)**2/2]+[(1.4*b[2]/M)**2 for b in boxes[:-1]]+[0.]; meets = []
        for k, (cs, ct, sz) in enumerate(boxes):
            os, ot, b = cs-sz/2, ct-sz/2, M/sz; m, f = lay2(s, t, V, os, ot, b, M, (gap*b)**2); pa, pb = pull2(eased(m, tame) if tame else m, sz, rs[k], rs[k+1]); push2(s, t, A, es4, et4, pa, pb, os, ot, b, 6 if k else 0); meets.append((m, f, os, ot, b, k))
        hot *= np.exp(-COOL*over)
        if fl is not None: fv = np.zeros((len(V), 4), np.float32); okf = cubic(fl, X[:, 0], X[:, 1], X[:, 2], *o, 1/c, fv, 1., False); meet3(V, hot, fv, okf, over, 1.8, 5.8)
        for m, f, os, ot, b, k in meets: meet2(s, t, V, hot, m, f, os, ot, b, over, 6 if k else 0, 1.5, 4.5)
        V *= np.float32(keep); V += np.float32(by)*A; X += np.float32(to-mid)*V
        if say: print(f'  step {i+1}: {time.time()-t0:.1f} s, box {size:.2f}, cells {[round(b[2]/M*384, 2) for b in boxes]} of a cell, coarse {c*384:.1f}, out {len(out)/len(X):.2f}', flush=True)
    return X.reshape(nt, ns, 3), V.reshape(nt, ns, 3), hot.reshape(nt, ns)
