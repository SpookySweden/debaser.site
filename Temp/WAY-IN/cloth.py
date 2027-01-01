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
def eased(m, most): return np.where(m > most, most*(1+np.log(np.maximum(m, most)/most)), m).astype(np.float32)
class Web:
    def __init__(w, d, P):
        w.d, w.P = d, P; w.j = json.load(open(d+'/web.json')); w.gs = w.j['gs']; w.amp = w.j['amp']/P; w.mid = np.array(w.j['runs'][-1]['middle'])
        w.tiles = [(np.fromfile(f'{d}/tile-{k}.f32', 'f4').reshape(*t['dim'][::-1], 4)[..., :3].copy(), t['cell']) for k, t in enumerate(w.j['tiles'])]
        w.keep = {}
    def low(w, run, s):
        run %= len(w.j['runs'])
        if (run, s) not in w.keep:
            r = w.j['runs'][run]; l = r['low'][s]; nx, ny, nz = r.get('dim', [128]*3); c = l['cell']/w.P; p = np.fromfile(f"{w.d}/low-{r['k']}-{s}.f32", 'f4').reshape(nz, ny, nx)/w.P**2
            fl = None
            try: fl = np.fromfile(f"{w.d}/flow-{r['k']}-{s}.f32", 'f4').reshape(nz, ny, nx, 4); fl[..., :3] /= w.P
            except FileNotFoundError: pass
            w.keep[run, s] = (slope(p, c), fl, (np.array(l['from'])+np.array(r['middle'])-w.mid)/w.P+(c/2 if r.get('round') else 0), c, bool(r.get('round')))
        return w.keep[run, s]

@nb.njit(nogil=True, fastmath=True, cache=True)
def laid(X, V, W, es, et, en, os, ot, by, ny, nx, mass):
    m = np.zeros((ny, nx), np.float32); f = np.zeros((ny, nx, 4), np.float32)
    for i in range(len(X)):
        z = X[i, 0]*en[0]+X[i, 1]*en[1]+X[i, 2]*en[2]
        u = (X[i, 0]*es[0]+X[i, 1]*es[1]+X[i, 2]*es[2]-os)*by-.5; v = (X[i, 0]*et[0]+X[i, 1]*et[1]+X[i, 2]*et[2]-ot)*by-.5; a, b = int(np.floor(u)), int(np.floor(v))
        if a < 0 or b < 0 or a >= nx-1 or b >= ny-1: continue
        u -= a; v -= b
        for q in range(4):
            w = (u if q & 1 else 1-u)*(v if q >> 1 else 1-v)*mass*W[i]; y, x = b+(q >> 1), a+(q & 1); m[y, x] += w
            for c in range(3): f[y, x, c] += w*V[i, c]
            f[y, x, 3] += w*z
    return m, f
@nb.njit(nogil=True, fastmath=True, cache=True)
def told(X, V, W, es, et, en, os, ot, by, m, f, pa, pb, over, lo, full, dV, dA, hot, near, most):
    """What a strip's own mesh does to its dots: the push, and the slowing of what meets; each by the strip's share of the dot, squared."""
    ny, nx = m.shape
    for i in range(len(X)):
        u = (X[i, 0]*es[0]+X[i, 1]*es[1]+X[i, 2]*es[2]-os)*by-.5; v = (X[i, 0]*et[0]+X[i, 1]*et[1]+X[i, 2]*et[2]-ot)*by-.5; a, b = int(np.floor(u)), int(np.floor(v))
        if a < 0 or b < 0 or a >= nx-1 or b >= ny-1: continue
        u -= a; v -= b; k = p = r = g0 = g1 = g2 = g3 = 0.
        for q in range(4):
            w = (u if q & 1 else 1-u)*(v if q >> 1 else 1-v); y, x = b+(q >> 1), a+(q & 1); k += w*m[y, x]; p += w*pa[y, x]; r += w*pb[y, x]; g0 += w*f[y, x, 0]; g1 += w*f[y, x, 1]; g2 += w*f[y, x, 2]; g3 += w*f[y, x, 3]
        for c in range(3): dA[i, c] += W[i]*(p*es[c]+r*et[c])
        if k > 1.2:                                          # in height as well: what lies within the coarse web's blind reach draws together as a round clump does
            z = X[i, 0]*en[0]+X[i, 1]*en[1]+X[i, 2]*en[2]-g3/k; pull = -W[i]*W[i]*z*np.exp(-(z/near)**2)*min((k-1)/3, most)
            for c in range(3): dA[i, c] += pull*en[c]
        if k <= lo: continue
        h = np.exp(-STICK*over*min(1., (k-lo)/(full-lo))); g = (g0/k, g1/k, g2/k); e = 0.; w2 = W[i]*W[i]
        for c in range(3): d = V[i, c]-g[c]; e += d*d; dV[i, c] -= w2*d*(1-h)
        hot[i] += w2*e*(1-h*h)
def pulled(m, cell, wide, tame):
    if tame: m = eased(m, tame)
    ny, nx = m.shape; kx = (2*np.pi*np.fft.rfftfreq(nx, cell)).astype(np.float32); ky = (2*np.pi*np.fft.fftfreq(ny, cell)).astype(np.float32)[:, None]; k2 = kx*kx+ky*ky; k2[0, 0] = 1
    h = F.rfft2(m); h *= (1-np.exp(-k2*wide))/k2; h[0, 0] = 0; return F.irfft2(1j*kx*h, s=m.shape).astype(np.float32), F.irfft2(1j*ky*h, s=m.shape).astype(np.float32)
def gather(web, q0, es, et, wide, gap=1/500, mesh=.0014, strip=.5, calm=0., say=False, tame=0., fine=1.):
    """One cloth: `q0` where its middle began, `es` (along the rope), `et` (across it) its two ways, `wide` how wide it began each way, `gap` between its dots.
    `strip`: its fine gravity goes in overlapping strips along the rope, for what fell in from far apart lies at different heights in it and doesn't meet.
    `calm`: how far gas holds up against its own finest ripples: a wave shorter than that is smoothed away before it can fall in. `tame`: what lies thicker than this pulls by its root (gas that is pressed together pushes back)."""
    from concurrent.futures import ThreadPoolExecutor
    es, et = np.asarray(es, float), np.asarray(et, float); ns, nt = (int(round(v/gap)) for v in wide); T, Sx = np.meshgrid((np.arange(nt)+.5-nt/2)*gap, (np.arange(ns)+.5-ns/2)*gap, indexing='ij'); n = ns*nt
    Q = (np.asarray(q0)+Sx.ravel()[:, None]*es+T.ravel()[:, None]*et); V = np.zeros((n, 3), np.float32); hot = np.zeros(n, np.float32); A = Q*web.P+web.mid
    for k, (tile, cell) in enumerate(web.tiles):
        if k and cell/web.P < .72*gap: break
        if k == 0 and calm*web.P/cell > .3:                        # the page's own block of ripples as well, wave by wave: only for this cloth, the web that pushes it stays as it is
            from scipy.ndimage import gaussian_filter
            tile = gaussian_filter(tile, (calm*web.P/cell,)*3+(0,), mode='wrap')
        cubic(tile, A[:, 0], A[:, 1], A[:, 2], 0., 0., 0., 1/cell, V, web.amp*fine**k*np.exp(-.5*(calm*web.P/cell*2)**2 if k else 0.), True)
    # the strips: each two steps wide, weighed by a cosine, so that their squares sum to one everywhere
    many = max(1, int(round(wide[1]/strip))); step = nt/many; strips = []
    for j in range(many+1):
        r0, r1 = int(max(0, np.floor((j-1)*step))), int(min(nt, np.ceil((j+1)*step))); row = np.arange(r0, r1)+.5; w = np.cos(np.pi/2*np.clip(np.abs(row/step-j), 0, 1)); strips.append((r0*ns, r1*ns, np.repeat(w, ns).astype(np.float32)))
    gs = web.gs; X = (Q+gs[0]*V).astype(np.float32); del Q, T, Sx, A; t0 = time.time(); e1, e2, e3 = es.astype(np.float32), et.astype(np.float32), np.cross(es, et).astype(np.float32); pool = ThreadPoolExecutor(nb.get_num_threads())
    for i in range(len(gs)-1):
        g, to = gs[i], gs[i+1]; mid = (g*to)**.5; keep = (g/to)**1.5; by = (1-keep)/mid; over = np.log(to/g)
        X += np.float32(mid-g)*V; A = np.zeros_like(V); p, fl, o, c, rnd = web.low(-1, i); ok = cubic(p, X[:, 0], X[:, 1], X[:, 2], *o, 1/c, A, 1., rnd)
        out = np.flatnonzero(ok == 0)
        for run in range(len(web.j['runs'])-2, -1, -1) or (0,):   # outside the finest run's mesh the next coarser one pushes, and outside that the next (a sixth cloth reaches past two of them)
            if not len(out): break
            po, _, oo, co, rnd = web.low(run, i); Ao = np.zeros((len(out), 3), np.float32); held = cubic(po, X[out, 0], X[out, 1], X[out, 2], *oo, 1/co, Ao, 1., rnd); A[out] += Ao; out = out[held == 0]
        if i == len(gs)-2: print(f'  pushed by no mesh at the last step: {len(out)} of {n}', flush=True)
        hot *= np.float32(np.exp(-COOL*over))
        if fl is not None: fv = np.zeros((n, 4), np.float32); okf = cubic(fl, X[:, 0], X[:, 1], X[:, 2], *o, 1/c, fv, 1., False); meet3(V, hot, fv, okf, over, 1.8, 5.8)
        wide2 = (SOFT*c)**2/2
        def one(j):
            a, b, w = strips[j]; x = X[a:b]; some = x[::31]; s, t = some@e1, some@e2; pad = 5*SOFT*c; lo, hi = np.quantile(s, [.003, .997]), np.quantile(t, [.003, .997]); nx, ny = (F.next_fast_len(int(np.ceil((q[1]-q[0]+2*pad)/mesh)), True) for q in (lo, hi)); os, ot = lo[0]-pad, hi[0]-pad
            m, f = laid(x, V[a:b], w, e1, e2, e3, os, ot, 1/mesh, ny, nx, (gap/mesh)**2); pa, pb = pulled(m, mesh, wide2, tame); dV, dA, dh = np.zeros_like(x), np.zeros_like(x), np.zeros(len(x), np.float32)
            told(x, V[a:b], w, e1, e2, e3, os, ot, 1/mesh, m, f, pa, pb, over, 1.5, 4.5, dV, dA, dh, 2*c, .4/(to-g)/by); return j, dV, dA, dh, nx*ny
        cells = 0
        sV, sh = np.zeros_like(V), np.zeros_like(hot)          # (four strips at a time, and summed apart: no strip may see what another has just done; all at once took more room than a computer has)
        for g0 in range(0, len(strips), 4):
            for j, dV, dA, dh, m in list(pool.map(one, range(g0, min(len(strips), g0+4)))): a, b, _ = strips[j]; sV[a:b] += dV; A[a:b] += dA; sh[a:b] += dh; cells += m
        V += sV; hot += sh; del sV, sh
        V *= np.float32(keep); V += np.float32(by)*A; X += np.float32(to-mid)*V
        if say and i % 6 == 5: print(f'  step {i+1}: {time.time()-t0:.1f} s, {len(strips)} strips, {cells/1e6:.1f} million squares', flush=True)
    pool.shutdown(); return X.reshape(nt, ns, 3), V.reshape(nt, ns, 3), hot.reshape(nt, ns)
