"""THE ORIGINAL FROM THE INSIDE: the maps its own maker kept (commit 6ad813b0a, HOW-THE-FALL-WAS-MADE.md), weighed inside the ribbon as weigh.py does ours. python3 original.py [4 3]"""
import gzip, json, sys, ribbon as R; from kit import *
def maps(k):
    b = gzip.open(f'{W}/orig/fall-{k}.map.gz').read(); w, h = np.frombuffer(b[:8], '<u4'); a = np.frombuffer(b[8:], '<u2').reshape(4, h, w).astype(float); a = np.where(a == 0, 0, 2.**(a/1638-20)); return a[0], a[1], a[3]
def body(m, heat, k, scale=None):
    ch, cw = m.shape[0]//3, m.shape[1]//3; cell = lambda a: a.reshape(ch, 3, cw, 3).mean((1, 3)); top = np.quantile(heat, .9995); parts = []
    for lo, hi, reach in ((.015, .06, .0022), (.06, .25, .0055), (.25, 1e9, .013)): parts.append(cell(L.soft(np.where((heat >= lo*top) & (heat < hi*top), m, 0), round(reach*m.shape[1]))))
    t = cell(m); hc = cell(m*heat)/(t+1e-12); q = lambda a: [float('%.3g' % v) for v in np.quantile(a[k], (.1, .25, .5, .75, .9))]
    return f"  thickness in the body (10, 25, 50, 75, 90 in 100) {q(t)}; mean {t[k].mean():.1f}; beside it {np.median(t[~k]):.2f}\n  gas {q(sum(parts))}, by reach {[float('%.2g' % p[k].mean()) for p in parts]}\n  heat / top {q(hc/top)}; top {top:.2g}"
if __name__ == '__main__':
    for k in map(int, sys.argv[1:] or ('4', '3')):
        m, heat, left = maps(k); r = R.measure(H.target(k)); print(f'original {k}'); print(body(m, heat, r['mask']))
        s = [x for x in json.load(open(f'{W}/orig/dealt.json'))['spans'] if x['still'] == k]
        if s: st = np.array(s[0]['list']); on = r['mask'][(st[:, 1]*216).astype(int).clip(0, 215), (st[:, 0]*384).astype(int).clip(0, 383)]; print(f"  galaxies {len(st)}, in a body cell {on.sum()/r['mask'].sum():.2f}, left to burn in the body {np.quantile(st[on, 3], (.1, .5, .9))}, outside {np.quantile(st[~on, 3], (.1, .5, .9))}; the body is {r['mask'].mean():.2f} of the picture")
    for d, a in ((4, 90), (4, 120)):
        c, es, et, en = cloth(d, gap=.0045, ang=float(a), wt=5.); px, p = picture(d, [c], *H.view(es, et, en, 0, 20)); r = R.measure(px); print('C,', d, a); print(body(p.m, p.heat(), r['mask']), f"\n  the body is {r['mask'].mean():.2f} of the picture")
