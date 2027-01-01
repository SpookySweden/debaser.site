"""THE CLOTH AS FILES for the live web: python3 pack.py <out folder> [pictures]
Cloth 90, levels 1 to 5, cut in tiles of 64 x 64 pieces at six finenesses (every dot, every 2nd ... every 32nd), places to a sixteenth of a gap. Read by app/lib/backdrops/cyclical/cloth-file.ts.

  cloth.json         the levels, the way (the film's road, 48 rows a second) and what start.bin holds
  blocks.bin         float32: a ball round each 64 x 64 of every level (middle, reach), in map widths
  start.bin          every tile of fineness 3 to 5, one after the other: the whole web, coarsely
  <k>-<s>-<i>-<j>.bin   one tile
  <k>-stars-<i>-<j>.bin   the galaxies of 256 x 256 dots, the brightest first

A tile: int16 rows, cols, channels, 0; float32 middle x y z, one step; then raw deflate of the numbers: for each channel the second differences
(from the dot above and the dot before), zigzag, low bytes then high bytes. Channels: x y z, root of the heat, vx vy vz; and, past level 1, the same seven in the coarser cloth."""
import sys, os, json, zlib, struct, numpy as np, base as B
F, L, T = B.F, B.L, B.T; LEVELS = (1, 2, 3, 4, 5); VS, HS = .004, .003
def deflate(b): c = zlib.compressobj(9, zlib.DEFLATED, -15); return c.compress(b)+c.flush()
def coded(a):
    """(rows, cols, channels) of whole numbers, as bytes"""
    d = a.astype(np.int32); e = d.copy(); e[1:] -= d[:-1]; f = e.copy(); f[:, 1:] -= e[:, :-1]; z = ((f << 1) ^ (f >> 31)).astype(np.uint32) & 0xffff; z = np.ascontiguousarray(np.moveaxis(z, -1, 0)).astype('<u2', order='C'); b = z.view('u1').reshape(z.shape+(2,)); return deflate(np.moveaxis(b, -1, 1).tobytes())
def tile(c, s, i, j):
    A = c['A']; ny, nx = A.shape[:2]; n = 64 << s; I = np.unique(np.minimum(i*n+(np.arange(65) << s), ny-1)); J = np.unique(np.minimum(j*n+(np.arange(65) << s), nx-1)); D = np.asarray(A[np.ix_(I, J)], float); all = [D]
    if 'from' in c: all.append(np.asarray(c['from'][np.ix_(I, J)], float))
    lo = np.min([d[..., :3].min((0, 1)) for d in all], 0); hi = np.max([d[..., :3].max((0, 1)) for d in all], 0); mid = ((lo+hi)/2).astype('f4'); step = c['gap']*2.**s/16
    while (hi-lo).max()/2/step > 32000: step *= 2
    q = np.concatenate([np.concatenate([np.round((d[..., :3]-mid)/step), np.round(np.sqrt(np.maximum(d[..., 6:7], 0))/HS), np.round(d[..., 3:6]/VS)], -1) for d in all], -1)
    assert np.abs(q).max() < 32768; return struct.pack('<4h4f', len(I), len(J), q.shape[-1], 0, *mid, step)+coded(q)
STAR = 256
def stars(c, out):
    """k >= 3. Those that lie under the finer cloth are left out: they have gone over to it before they shine (depth 3; the finer one is whole at 2.5 to 3, and for the fourth level at 4.5, so there they stay). 20 bytes each: place, place in the coarser cloth (steps of a 16th of a gap from the tile's middle), luck (its root, in 65535ths), what it has left, its number, whether it lies under the finer cloth."""
    st = c['stars']; k = c['k']; half = c['half']; ny, nx = c['A'].shape[:2]; n = 0; size = 0; many = []
    if k == 3: st = st[st[:, 9] < .5]
    # (which tile: by the cloth's own grid, kept by `deal` as star_at)
    at = c['star_at']
    if k == 3: at = at[c['stars'][:, 9] < .5]
    for i in range(-(-(ny-1)//STAR)):
        for j in range(-(-(nx-1)//STAR)):
            m = (at[:, 0]//STAR == i) & (at[:, 1]//STAR == j); q = st[m]
            if not len(q): continue
            q = q[np.argsort(q[:, 6], kind='stable')]; lo = np.minimum(q[:, :3].min(0), q[:, 3:6].min(0)); hi = np.maximum(q[:, :3].max(0), q[:, 3:6].max(0)); mid = ((lo+hi)/2).astype('f4'); step = float(max(c['gap']/16, (hi-lo).max()/2/32000))
            w = np.column_stack([np.round((q[:, :3]-mid)/step), np.round((q[:, 3:6]-mid)/step)]).astype('<i2'); u = np.column_stack([np.round(np.sqrt(q[:, 6])*65535), np.round(q[:, 7]*65535), np.round(q[:, 8]*65535), (q[:, 9] > .5)*1]).astype('<u2')
            b = np.concatenate([w.astype('<i2').astype('<u2'), u], 1); body = deflate(np.ascontiguousarray(b.T).astype('<u2', order='C').view('u1').reshape(10, -1, 2).transpose(0, 2, 1).tobytes())
            open(f'{out}/{k}-stars-{i}-{j}.bin', 'wb').write(struct.pack('<2i4f', len(q), 0, *mid, step)+body); n += len(q); size += len(body); many.append([i, j, len(q), float(np.linalg.norm((hi-lo)/2)), *map(float, mid)])
    return n, size, many
def way(rope, rows=48, to=10.5):
    """The film's road by its own clock: where the rope's middle line is, which way it runs, how far off the eye stands, how it looks."""
    R = rope['R']; sign = np.sign(rope['knot']); es, et, en = (np.array(rope[k]) for k in ('es', 'et', 'en')); C = F.gaussian(np.array(rope['c']), 1.5*R/(rope['s'][1]-rope['s'][0])); c = lambda s: sum(np.interp(s, rope['s'], C[:, i])*w for i, w in enumerate((et, en)))+s*es; out = []
    for t in np.arange(0, to+1e-9, 1/rows):
        q = T.road(t); s = q['s']; d = (c(s*R+4*R)-c(s*R-4*R))*sign; d /= np.linalg.norm(d); out.append([*c(s*R), *d, q['off']*R, q['look'], q['round'], q['goal']*R, q['ink']])
    return dict(rows=rows, R=R, et=et.tolist(), en=en.tolist(), lean=14, lens=.8, way=[[float('%.9g' % x) for x in r] for r in out])
if __name__ == '__main__':
    OUT = sys.argv[1]; os.makedirs(OUT, exist_ok=True); W = np.random.default_rng
    # (where on the cloth each galaxy lies: `deal` throws that away, so its first two draws are made once more)
    was = F.Cloths.deal
    def deal(o, c, angles):
        k = c['k']; r = np.random.default_rng(100*k+angles.index(c['a'])); n = r.poisson(c['gap']**2/(12/93000)**2*F.DEALT*F.weighs(c['r']*4.**(min(k, 6)-1))[:-1, :-1]); i, j = np.nonzero(n); p = np.repeat(np.arange(len(i)), n[i, j]); c['star_at'] = np.column_stack([i[p], j[p]]); return was(o, c, angles)
    F.Cloths.deal = deal
    # (the film's own draws: 90 is the fourth of its seven cloths)
    C = F.Cloths.__new__(F.Cloths); orig = F.Cloths.__init__; ALL = (0, 30, 60, 90, 120, 150, 'across'); F.Cloths.__init__(C, B.W+'/nest', angles=ALL, levels=LEVELS)
    meta = dict(version=1, block=64, vs=VS, hs=HS, levels=[], **way(B.rope())); start = b''; index = []; balls = []; total = {}
    for c in C.all:
        k = c['k']; ny, nx = c['A'].shape[:2]; n = 0; size = np.zeros(6); balls.append(c['blocks'].astype('<f4').tobytes())
        for s in range(6):
            for i in range(-(-(ny-1)//(64 << s))):
                for j in range(-(-(nx-1)//(64 << s))):
                    b = tile(c, s, i, j); size[s] += len(b); n += 1
                    if s >= 3: index.append([k, s, i, j, len(start), len(b)]); start += b
                    else: open(f'{OUT}/{k}-{s}-{i}-{j}.bin', 'wb').write(b)
        m = dict(k=k, rows=ny, cols=nx, gap=c['gap'], unit=4.**(k-1), blocks=list(c['blocks'].shape[:2]))
        if c['hole']: m['hole'] = list(map(float, c['hole']))
        said = ''
        if c['stars'] is not None: g, z, m['stars'] = stars(c, OUT); said = f'; {g} galaxies of {len(c["stars"])}, {z/1e6:.2f} MB, the most in one tile {max(q[2] for q in m["stars"])}'
        meta['levels'].append(m); print(f'PACKED level {k}: {ny} x {nx}, {n} tiles, MB by fineness '+' '.join('%.2f' % (x/1e6) for x in size)+f', bytes a dot {size[0]/ny/nx:.2f}'+said, flush=True)
    meta['start'] = index; open(f'{OUT}/start.bin', 'wb').write(start); open(f'{OUT}/blocks.bin', 'wb').write(b''.join(balls)); json.dump(meta, open(f'{OUT}/cloth.json', 'w'), separators=(',', ':')); print(f'PACKED start {len(start)/1e6:.2f} MB, balls {sum(map(len, balls))/1e3:.0f} kB, json {os.path.getsize(OUT+"/cloth.json")/1e3:.0f} kB, files {len(os.listdir(OUT))}, all {sum(os.path.getsize(OUT+"/"+f) for f in os.listdir(OUT))/1e6:.1f} MB', flush=True)
