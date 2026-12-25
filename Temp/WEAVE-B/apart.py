"""What the difference between two depths' cloths is made of: one shift for all, a slow bend, or true difference. python3 apart.py <coarser> <finer>"""
import sys, numpy as np, lists as K
from scipy.ndimage import map_coordinates as mc, gaussian_filter as G
a, b = K.load(sys.argv[1]), K.load(sys.argv[2]); nt, ns = b['P'].shape[:2]; sa, sb = a['gap']*a['wide'], b['gap']*b['wide']; T, Sx = np.meshgrid((np.arange(nt)+.5-nt/2)*sb+b['at'][1], (np.arange(ns)+.5-ns/2)*sb+b['at'][0], indexing='ij'); mt, ms = a['P'].shape[:2]
c = [(T-a['at'][1])/sa+mt/2-.5, (Sx-a['at'][0])/sa+ms/2-.5]; xb = b['P']*b['wide']+b['mid']; xa = np.stack([mc(a['P'][..., k], c, order=1, mode='nearest') for k in range(3)], -1)*a['wide']+a['mid']; cell = np.sqrt(a['wide']*b['wide'])/384; D = (xa-xb)/cell; r = np.linalg.norm(b['P'], axis=-1)
for reach in (.25, .5, 1.):
    ok = r < reach; d = D[ok]; m = np.median(d, 0); say = lambda v: 'middle %.2f, nine in ten %.2f' % tuple(np.quantile(np.linalg.norm(v, axis=-1), (.5, .9)))
    x = b['P'][ok]; A = np.column_stack([np.ones(len(x)), x, x**2, x[:, [0]]*x[:, [1]], x[:, [1]]*x[:, [2]], x[:, [0]]*x[:, [2]]]); bend = A@np.linalg.lstsq(A, d, rcond=None)[0]
    print(f'within {reach}: as they are {say(d)}; the common shift {np.linalg.norm(m):.2f}; without it {say(d-m)}; without a slow bend in space {say(d-bend)}')
