"""What numbers the cloth holds, so that its file can be cut to fit: python3 ranges.py <out>"""
import sys, numpy as np, base as B
C = B.F.Cloths(B.W+'/nest', angles=(90,), levels=(1, 2, 3, 4, 5))
for c in C.all:
    A = c['A']; ny, nx = A.shape[:2]; g = c['gap']; q = lambda x: ' '.join('%.3g' % v for v in np.quantile(np.abs(x), (.5, .99, .9999, 1)))
    print('LEVEL', c['k'], A.shape, 'gap %.3g' % g, 'V', q(A[..., 3:6]), '| root heat', q(np.sqrt(np.maximum(A[..., 6], 0))), 'least heat %.3g' % A[..., 6].min(), '| galaxies', 0 if c['stars'] is None else len(c['stars']), 'of them under the finer', 0 if c['stars'] is None else int(c['stars'][:, 9].sum()), flush=True)
    for s in (0, 2, 5):
        n = 64 << s; w = [max(np.ptp(A[i:i+n+1, j:j+n+1, d]) for d in range(3))/(g*2**s/16) for i in range(0, ny-1, n) for j in range(0, nx-1, n)]; print('   step', 2**s, 'tiles', len(w), 'width in sixteenths of a gap', q(np.array(w)), flush=True)
    if 'from' in c: F = c['from']; print('   glide, in gaps', q((A[..., :3]-F[..., :3])/g), flush=True)
