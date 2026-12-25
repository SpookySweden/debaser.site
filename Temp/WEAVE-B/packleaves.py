"""LEAVES FROM DEPTH TO DEPTH: a finer depth's leaves stand a quarter as far apart. Each begins ON the coarser leaf nearest to it and glides from there to its own place; the one half way between two begins as two halves, one on each. So at the join it is one picture,
and the matter is the same all the way. python3 packleaves.py <leaves> <out> <depth>...      Files as pack.py's, `<depth>-<leaf, counted from 100; a half has .25 for its upper parent, .75 for its lower>`"""
import sys, os, numpy as np
from scipy.ndimage import map_coordinates as mc
from pack import piece
EVERY, MOST = .3, 4
def parents(n): m, r = divmod(n+1, 4); return [(m, 1.)] if r != 3 else [(m, .5), (m+1, .5)]          # n = 4 m - 1, 4 m, 4 m + 1: leaf m; 4 m + 2: m and m + 1, half each
def held(m): return sum(share for n in range(-MOST, MOST+1) for q, share in parents(n) if q == m)/4          # how much of a coarser leaf the finer ones take over
def pack(src, out, k):
    size = lambda j: (lambda z: tuple(n*float(z['gap'])*4.**(1-j)/2 for n in z['hot'].shape))(np.load(f'{src}/{j}-0.npz')); own = size(k); finer = size(k+1) if os.path.exists(f'{src}/{k+1}-0.npz') else None; unit = 4.**(1-k); coarse = {}
    for n in range(-MOST, MOST+1):
        z = np.load(f'{src}/{k}-{n}.npz'); B, hB, gap = z['P'].astype('f4'), z['hot'].astype('f4'), float(z['gap']); nt, ns = hB.shape; t, s = ((np.arange(m)+.5-m/2)*gap*unit for m in (nt, ns)); one = np.ones((nt, ns), 'f4')
        cov = np.outer(piece(t, 0, own[0]), piece(s, 0, own[1])).astype('f4') if k > 1 else one; inner = (np.outer(piece(t, 0, finer[0]), piece(s, 0, finer[1]))*held(n)).astype('f4') if finer else 0*one
        for m, share in (parents(n) if k > 1 else [(0, 1.)]):
            if k == 1: A, hA = B, hB
            else:
                if m not in coarse: y = np.load(f'{src}/{k-1}-{m}.npz'); coarse[m] = y['P'].astype('f4'), y['hot'].astype('f4'), float(y['gap'])*4*unit
                p, h, g = coarse[m]; c = np.meshgrid(t/g+h.shape[0]/2-.5, s/g+h.shape[1]/2-.5, indexing='ij'); A = np.stack([mc(p[..., q], c, order=3, mode='nearest')*4 for q in range(3)], -1).astype('f4'); hA = np.maximum(0, mc(h, c, order=1, mode='nearest')*16).astype('f4')
            name = f'{k}-{100+n+(0 if share == 1 else .25 if m*4 > n else .75):g}'
            for q, v in (('A', A), ('B', B), ('hA', hA), ('hB', hB), ('cov', cov), ('inner', inner), ('t', one*np.float32(EVERY*share))): np.save(f'{out}/{name}-{q}.npy', v)
            np.save(f'{out}/{name}-meta.npy', np.array([gap, *z['es'], *z['et'], *z['en'], n, m, share]))
    print('depth', k, 'packed', flush=True)
if __name__ == '__main__': os.makedirs(sys.argv[2], exist_ok=True); [pack(sys.argv[1], sys.argv[2], int(k)) for k in sys.argv[3:]]
