"""THE LAW OF LIGHT and whose matter: python3 lights.py <out.png> [angle seen from]     One cloth or six, matter alone or lit by how thick the web lies there; and the body's light against its gas (the original: 0.19 and 0.11 of the mean light)."""
import sys, ribbon as R; from kit import *
from original import body
WEDGE = lambda s, g: np.broadcast_to((lambda x: np.sqrt((1+x*x)/(1+(x/3)**2)))(np.pi/3*np.abs((np.arange(s[0])+.5-s[0]/2)*g)/.6)[:, None], s[:2])
def six(angles, seen, few, **law):
    """The planes with their shares for an eye that looks from `seen` degrees: by how squarely each faces it, to the power `few`, all shares one."""
    cs, es, et, en = [], None, None, None
    for a in angles: c, s, t, n = cloth(4, gap=.0045, wt=5., ang=float(a), **law); cs.append(c); es, et, en = (s, t, n) if a == 0 else (es, et, en); 
    if es is None: _, es, et, en = cloth(4, gap=.0045, wt=5., ang=0., **law)
    f = np.array([abs(np.cos(np.deg2rad(a-seen)))**few for a in angles]); return cs, (f/f.sum()).tolist(), H.view(es, et, en, seen, 20)
def parts(p, depth):
    heat = p.heat(); top = np.quantile(heat, .9995); m = p.cells(p.m); gas = sum(L.soft(np.where((heat >= lo*top) & (heat < hi*top), p.m, 0), round(reach*p.w)) for lo, hi, reach in ((.015, .06, .0022), (.06, .25, .0055), (.25, 1e9, .013))); l2 = lambda a: np.log2(a+.02); t = np.clip((l2(m)-L.THIN[depth])/(L.THICK[depth]-L.THIN[depth]), 0, 1); b = np.minimum(1, 1.02*t**1.6); g = .78*np.clip(np.log2(1+p.cells(gas)*1.6)/7, 0, 1)**1.7*(1-.7*b); return f'mean light: body {b.mean():.2f}, gas {g.mean():.2f}'
if __name__ == '__main__':
    seen = float(sys.argv[2]) if len(sys.argv) > 2 else 120.; T = H.target(4); r = [('the original', T)]; print(R.words('the original', R.measure(T)))
    A = (0, 30, 60, 90, 120, 150)
    for name, few, kw in [('one plane', 99, {}), ('one, light^.25', 99, dict(light=.25)), ('one, light^.5', 99, dict(light=.5)), ('six, tenth power (C)', 10, dict(weigh=WEDGE)), ('six, fourth power', 4, dict(weigh=WEDGE)), ('six, square', 2, dict(weigh=WEDGE)), ('six, fourth, light^.25', 4, dict(weigh=WEDGE, light=.25)), ('six, fourth, light^.5', 4, dict(weigh=WEDGE, light=.5))]:
        cs, sh, v = six(A, seen, few, stick=1.); k = [i for i in range(6) if sh[i] > .004]; px, p = picture(4, [cs[i] for i in k], *v, shares=[sh[i] for i in k], **kw); m = R.measure(px); print(R.words(name, m)+'\n'+body(p.m, p.heat(), m['mask']).split('\n')[0], ';', f"{m['mask'].mean():.2f} of the picture; {parts(p, 4)}; galaxies {sum(map(len, p.stars))}", flush=True); r.append((name, px))
    H.named([r[i:i+3] for i in range(0, len(r), 3)], sys.argv[1], by=2)
