"""WHAT THE BODY OF THE RIBBON IS MADE OF: for each law of causes.py, and light laws, the ribbon's numbers, the thickness in its body, its skirt, its galaxies. python3 weigh.py <depth> <angle> [out.png]"""
import sys, ribbon as R; from kit import *; from causes import LAWS, G
def inside(px, p, depth, m):
    t = p.cells(p.m); k = m['mask']; heat = p.heat(); top = L.scaletop(depth) if hasattr(L, 'scaletop') else np.quantile(heat, .9995); gas = np.zeros_like(p.m)
    for lo, hi, reach in ((.015, .06, .0022), (.06, .25, .0055), (.25, 1e9, .013)): gas += L.soft(np.where((heat >= lo*top) & (heat < hi*top), p.m, 0), round(reach*p.w))
    g = p.cells(gas); st = np.concatenate(p.stars) if p.stars else np.zeros((0, 4)); on = k[st[:, 1].astype(int), st[:, 0].astype(int)]; left = np.median(st[on, 3]) if len(st) and on.any() else 0
    return f"thickness in the body: middle {np.median(t[k]):5.1f}, one in ten {np.quantile(t[k], .1):4.1f}, nine {np.quantile(t[k], .9):5.1f}; beside it {np.median(t[~k]):.2f}; gas {np.median(g[k]):5.1f}; galaxies {len(st)}, in a body cell {on.sum()/k.sum():.2f}, left to burn {left:.2f}"
if __name__ == '__main__':
    d, a = int(sys.argv[1]), float(sys.argv[2]); W0 = dict(wt=5. if d == 4 else 3.6); T = H.target(d); print(R.words('the original', R.measure(T)))
    pics = [('the original', T)]
    c, es, et, en = cloth(d, **{**G, **W0, 'ang': a}); v = H.view(es, et, en, 0, 20)
    for name, kw in [('C', {}), ('light by web^.5', dict(light=.5)), ('light by web^1', dict(light=1.)), ('far matter counts more', dict(weigh=lambda s, g: np.broadcast_to((lambda x: np.sqrt((1+x*x)/(1+(x/3)**2)))(np.pi/3*np.abs((np.arange(s[0])+.5-s[0]/2)*g)/.6)[:, None], s[:2]))), ('a layer of .1', dict(layer=.1))]:
        px, p = picture(d, [c], *v, **kw); m = R.measure(px); print(R.words(name, m)); print('      ', inside(px, p, d, m), flush=True); pics.append((name, px))
    if len(sys.argv) > 3: H.named([pics[i:i+3] for i in range(0, len(pics), 3)], sys.argv[3], by=2)
