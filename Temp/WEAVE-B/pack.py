"""Every dot of a finer cloth, looked up in the coarser one by where it began (glide.py): kept as plain arrays for the flight. python3 pack.py <nested> <out> <angle> [levels]   All places in the finer depth's picture widths about the place flown to."""
import sys, os, numpy as np
from scipy.ndimage import map_coordinates as mc
ease = lambda t: (lambda u: u*u*(3-2*u))(np.clip(t, 0, 1)); RIM = .1
def piece(n, half_n, s): return ease((1-np.abs(n)/s)/(2*RIM))          # 1 well inside a piece, 0 at its end; `s`: half its width
def pack(nest, out, a, levels):
    last = None; size = {}
    for k in levels: z = np.load(f'{nest}/{k}-{a}.npz'); size[k] = tuple(n*float(z['gap'])*4.**(1-k)/2 for n in z['P'].shape[:2])
    for k in levels:
        z = np.load(f'{nest}/{k}-{a}.npz'); P, hot, gap = z['P'].astype('f4'), z['hot'].astype('f4'), float(z['gap']); nt, ns = hot.shape; t, s = (np.arange(nt)+.5-nt/2)*gap, (np.arange(ns)+.5-ns/2)*gap; unit = 4.**(1-k)
        cov = np.outer(piece(t*unit, 0, size[k][0]), piece(s*unit, 0, size[k][1])).astype('f4') if k > levels[0] else np.ones((nt, ns), 'f4'); inner = np.outer(piece(t*unit, 0, size[k+1][0]), piece(s*unit, 0, size[k+1][1])).astype('f4') if k+1 in size else np.zeros((nt, ns), 'f4')
        if last is None: A, hA = P, hot
        else:
            p, h, g, u = last; c = np.meshgrid(t*unit/(g*u)+p.shape[0]/2-.5, s*unit/(g*u)+p.shape[1]/2-.5, indexing='ij'); by = u/unit; A = np.stack([mc(p[..., q], c, order=3, mode='nearest')*by for q in range(3)], -1).astype('f4'); hA = np.maximum(0, mc(h, c, order=1, mode='nearest')*by*by).astype('f4')
        for n, v in (('A', A), ('B', P), ('hA', hA), ('hB', hot), ('cov', cov), ('inner', inner), ('t', np.repeat(np.abs(t)[:, None], ns, 1).astype('f4'))): np.save(f'{out}/{k}-{a}-{n}.npy', v)
        np.save(f'{out}/{k}-{a}-meta.npy', np.array([gap, *z['es'], *z['et'], *z['en']])); d = np.linalg.norm(A-P, axis=-1)[(np.linalg.norm(P, axis=-1) < .5) & (cov > .99)]
        if last is not None: print(f'{a} degrees, depth {k}: a dot near the middle glides {np.median(d)*192:.1f} cells in the middle, nine in ten within {np.quantile(d, .9)*192:.1f} (of the picture half way)', flush=True)
        last = (P, hot, gap, unit)
if __name__ == '__main__': os.makedirs(sys.argv[2], exist_ok=True); pack(sys.argv[1], sys.argv[2], sys.argv[3], [int(v) for v in (sys.argv[4] if len(sys.argv) > 4 else '1,2,3,4,5').split(',')])
