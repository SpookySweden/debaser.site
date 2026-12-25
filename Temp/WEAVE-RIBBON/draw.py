"""A fan's picture from its cloths: draw.drawn(n, seen=0, ...) -> cells, Pic.   python3 draw.py <out.png> <n>..."""
import sys, numpy as np, fan, kit, ribbon as R
from lights import WEDGE
from original import body
import sheet as H
def wedge(s, g, far=99.):
    """A dot stands for the wedge that lies nearer to its cloth than to any other. The shares of the planes add up to one, so all of a ring (2 pi r) falls to one cloth's two halves: pi r each, against a layer 0.6 deep. (C's law had a third of it, and a cap where it began far off.)"""
    r = np.minimum(far, np.abs((np.arange(s[0])+.5-s[0]/2)*g)); return np.broadcast_to(np.sqrt(1+(np.pi*r/.6)**2).astype('f4')[:, None], s[:2])
def drawn(n, seen=0, few=4, law={}, angles=fan.ANGLES, tilt=None, **kw):
    k = fan.use(n); cs, nn = [], []
    r, d, ah = fan.eye(n, seen)
    for a in angles: c, es, et, en = k.cloth(4, **{**dict(gap=.0045, wt=5., stick=1.), **law, 'ang': float(a)}); cs.append(c); nn.append(abs(float(np.cross(es, et)@ah))**few)
    f = np.array(nn)/sum(nn); keep = [i for i in range(len(f)) if f[i] > .004]; return kit.picture(4, [cs[i] for i in keep], r, d, ah, shares=[f[i] for i in keep], weigh=(WEDGE if kw.pop('old', 0) else wedge) if len(angles) > 1 else None, **kw)
def tell(name, px, p):
    m = R.measure(px); print(R.words(name, m)+'\n'+body(p.m, p.heat(), m['mask']).split('\n')[0]+f"; {m['mask'].mean():.2f} of the picture; galaxies {sum(map(len, p.stars))}", flush=True); return m
if __name__ == '__main__':
    T = H.target(4); r = [('the original', T)]; print(R.words('the original', R.measure(T)))
    for n in map(int, sys.argv[2:]): px, p = drawn(n); tell(f'fan {n}', px, p); r.append((f'fan {n}', px))
    H.named([r[i:i+2] for i in range(0, len(r), 2)], sys.argv[1], by=3)
