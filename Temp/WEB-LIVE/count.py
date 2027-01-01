"""WHAT ONE PICTURE ASKS: python3 count.py <out> second ...   Cloth 90, the film's road. Counted: dots used, squares laid, what of the cloth must be at hand; timed: the film's maker on one thread; and the same picture from fewer dots."""
import time, sys, numpy as np, numba as nb, base as B
F, L, T = B.F, B.L, B.T
if sys.argv[0].endswith(("count.py", "road.py")): OUT = sys.argv[1]; ROPE = B.rope(); t0 = time.time(); C = B.cloths(); print(f"read in {time.time()-t0:.0f} s", flush=True)
@nb.njit(fastmath=True, cache=True)
def steps(X, Y, there, w, h, H):
    """The very parts `lay` makes, only counted. H: quads on the picture, parts laid, of them in quads under a square, quads over 1000 parts, squares covered (x1000), parts if each side were the longest one's."""
    ny, nx = X.shape; most = 1; quads = 0
    for r in range(ny-1):
        for c in range(nx-1):
            if there[r, c] <= 0: continue
            ax, ay, bx, by, dx, dy, ex, ey = X[r, c], Y[r, c], X[r, c+1], Y[r, c+1], X[r+1, c], Y[r+1, c], X[r+1, c+1], Y[r+1, c+1]
            if max(ax, bx, dx, ex) < 0 or min(ax, bx, dx, ex) >= w or max(ay, by, dy, ey) < 0 or min(ay, by, dy, ey) >= h: continue
            nu = min(1500, max(1, int(np.ceil(1.3*max(np.hypot(bx-ax, by-ay), np.hypot(ex-dx, ey-dy)))))); nv = min(1500, max(1, int(np.ceil(1.3*max(np.hypot(dx-ax, dy-ay), np.hypot(ex-bx, ey-by))))))
            covers = max(abs((bx-ax)*(dy-ay)-(by-ay)*(dx-ax)), abs((bx-ex)*(dy-ey)-(by-ey)*(dx-ex)), abs((bx-ax)*(ey-ay)-(by-ay)*(ex-ax)), abs((dx-ax)*(ey-ay)-(dy-ay)*(ex-ax)))
            if nu >= nv: nv = min(nv, max(6, int(np.ceil(4*covers/nu))))
            else: nu = min(nu, max(6, int(np.ceil(4*covers/nv))))
            quads += 1; n = nu*nv; H[1] += n; H[4] += covers; most = max(most, max(nu, nv))
            if n == 1: H[2] += 1
            if n > 1000: H[3] += n
    H[0] += quads; H[5] += quads*most*most
@nb.njit(fastmath=True, cache=True)
def sides(X, Y, there, w, h, out):
    """The parts along the longer side of each quad on the picture, as `lay` would cut it."""
    ny, nx = X.shape; n = 0
    for r in range(ny-1):
        for c in range(nx-1):
            if there[r, c] <= 0: continue
            x0, x1, x2, x3, y0, y1, y2, y3 = X[r, c], X[r, c+1], X[r+1, c], X[r+1, c+1], Y[r, c], Y[r, c+1], Y[r+1, c], Y[r+1, c+1]
            if max(x0, x1, x2, x3) < 0 or min(x0, x1, x2, x3) >= w or max(y0, y1, y2, y3) < 0 or min(y0, y1, y2, y3) >= h: continue
            out[n] = np.ceil(1.3*max(np.hypot(x1-x0, y1-y0), np.hypot(x3-x2, y3-y2), np.hypot(x2-x0, y2-y0), np.hypot(x3-x1, y3-y1))); n += 1
    return n
def need(v, cells, all_round):
    """Blocks of 64 x 64 that are looked at, and how many dots of them (at the fineness asked): all in sight, or all round the eye."""
    wide = v.wide; lens = v.lens; out = {}
    for c in C.all:
        b = c['blocks']; e = b[..., :3]/np.float32(wide)-v.at+lens*v.a; far = b[..., 3]/wide; off = np.linalg.norm(e, axis=-1); x, y, z = np.abs(e@v.r), np.abs(e@v.d), e@v.a; sx, sy = .5/lens, .5*9/16/lens; near = np.maximum(off-far, v.first)
        seen = (off-far < F.FARTHEST) & (off+far > v.first)
        if not all_round: seen &= (z+far > 0) & (x < z*sx+far*(1+sx*sx)**.5) & (y < z*sy+far*(1+sy*sy)**.5)
        if 'from' in c: seen &= 1-np.log(near*wide/lens)/np.log(4) > F.COMES[c['k']][0]
        g = c['gap']/wide*cells*lens/near; x = np.log2(F.NEAR/g); s = np.clip(np.floor(x), 0, 5).astype(int)
        for i, j in zip(*np.nonzero(seen)): out[c['k'], i, j] = s[i, j]
    return out
dots = lambda n: sum(4096/4.**s for s in n.values())
saved = {}
def one(t, cells, near, name):
    F.NEAR = near; v = T.eye(ROPE, only=90, **T.LAWS, **T.road(t)); p = L.Pic(cells); q = [time.perf_counter()]; tick = lambda: q.append(time.perf_counter())
    P = list(C.pieces(v, p)); tick(); G = np.zeros((F.STEPS, p.ch, p.cw), np.float32); w3 = [L.thick(X, Y, Z, h, p.w, p.h, w, p.f, G) for X, Y, Z, A, h, left, w in P]; tick(); Tt = p.T = L.through(G, v.K, 2); p.G = G; tick()
    for X, Y, Z, A, h, left, w in P: L.lay(X, Y, Z, A[..., 3:6], A[..., 6], (h*left).astype('f4'), p.w, p.h, w, p.m, p.mv, p.mm, Tt, p.f)
    tick()
    for c in C.all:
        if c['stars'] is not None: C.galaxies(v, c, p, Tt)
    tick(); ink = v.ink; px = L.paint(p, ink, stats=F.scale(ink), skirts=v.skirt); tick(); H = np.zeros(6)
    for X, Y, Z, A, h, left, w in P: steps(X, Y, h, p.w, p.h, H)
    cut = []; buf = np.zeros(70000, 'f4'); by8 = {k: 0. for k in (1, 2, 4, 8, 16)}
    for X, Y, Z, A, h, left, w in P:
        m = sides(X, Y, h, p.w, p.h, buf); b = np.maximum(1, buf[:m])
        if m: k98 = np.quantile(b, .98); cut.append(m*k98*k98)
        for k in by8: by8[k] += (b <= k).sum()
    print('   the longer side of a quad, in parts: '+', '.join(f'at most {k}: {100*x/max(1, H[0]):.0f} in 100' for k, x in by8.items())+f'; parts if each piece has the number that serves 98 in 100 of it: {sum(cut)/1e6:.1f} M')
    n = sum(X.size for X, *_ in P); g = np.diff(q)*1e3; L.save(f'{OUT}/{name}.png', px, 1); a, b = need(v, cells, False), need(v, cells, True)
    print(f'{name}: pieces {len(P)}, dots {n/1e6:.2f} M, quads in sight {H[0]/1e6:.2f} M, parts laid {H[1]/1e6:.1f} M (in quads of one part {H[2]/1e6:.2f}, of over 1000 {H[3]/1e6:.1f}), parts if a piece has one number {H[5]/1e6:.0f} M, covers {H[4]/p.w/p.h:.1f} layers, galaxies {sum(len(s) for s in p.stars)}; at hand: in sight {len(a)} blocks {dots(a)/1e6:.2f} M dots, all round {len(b)} blocks {dots(b)/1e6:.2f} M; ms: pieces {g[0]:.0f} thick {g[1]:.0f} through {g[2]:.0f} lay {g[3]:.0f} galaxies {g[4]:.0f} paint {g[5]:.0f}', flush=True); return px.astype(float), a, b
def apart(a, b): d = np.abs(a-b).max(-1); return f'mean {np.abs(a-b).mean():.2f} of 255, cells over 16 {100*(d > 16).mean():.1f} in 100, over 48 {100*(d > 48).mean():.1f}; light {a.mean():.1f} / {b.mean():.1f}'
if __name__ == '__main__':
    times = [float(x) for x in sys.argv[2:]]; one(times[0], 384, .75, 'warm')
    for t in times:
        n = f'{t:g}'; a, *_ = one(t, 384, .75, n+'-film')
        for near in (1.5, 3): b, *_ = one(t, 384, near, f'{n}-near{near}'); print('   beside the film:', apart(a, b), flush=True)
        one(t, 600, .75, n+'-600')
        b, *_ = one(t, 600, 1.5, n+'-600-near1.5')
