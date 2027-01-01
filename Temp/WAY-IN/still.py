"""STILLS FROM INSIDE: python3 still.py <folder> <out folder> name:key=value,key=value ...
Keys: s (along the rope, in R), off (from its middle, in R), look (from its line, degrees), round (which side, degrees from plane 0), lean, goal (in R), turn (1: towards the knot), and what `fall.View` takes: K, fade, few, shares, first, lens. Or `t`: a second of the road (`road`), which gives s, off, look, round and goal."""
import sys, json, time, numpy as np, fall as F, look as L, shot as S
# THE ROAD: second; along the rope and off its middle (half widths); looks (degrees from its line); round; what one goes to is never nearer than (half widths)
ROAD = [(0, 14, 140, 70, 360, 2.1), (3, 13, 92, 67, 360, 2.1), (5.5, 9.5, 33, 52, 360, 2.1), (8, 6.7, 10, 38, 360, 2.1), (11, 3.9, 3.2, 21, 325, 2.1), (14, 1.3, 1, 12, 290, 2.1), (18.8, -1, .7, 12, 255, 1.7), (20, -1.4, .7, 12, 248, 1.7)]      # (inside, a little wider than half a half width: nearer, the cloth is smooth leaves; and round to where a strand lies near on the right)
LAWS = dict(skirt=0., points=8., K=1., fade=2., first=.4)
INK = (2.5, 4., 13.)                                                # the inks glide from those of the first depth to those of the last in so many seconds: one slow change
_line = {}
def line():
    """One line through all rows, no break in speed: by PCHIP (it never turns back between two rows), then run together over a third of a second. The clock itself starts from rest and comes to rest, in the first and the last second and a half: nowhere else does the eye stand."""
    if not _line:
        from scipy.interpolate import PchipInterpolator; from scipy.ndimage import gaussian_filter1d
        R = np.array(ROAD, float); R[:, 2] = np.log(R[:, 2]); T = np.arange(0, 20.0001, 1/240); w = np.minimum(1, np.minimum(T, 20-T)/1.5); u = np.cumsum(w*w*(3-2*w)); u *= 20/u[-1]; _line['t'] = T; _line['v'] = gaussian_filter1d(PchipInterpolator(R[:, 0], R[:, 1:])(u), .35*240, axis=0, mode='nearest')
    return _line['t'], _line['v']
def road(t):
    """Where the eye is at a second, and the depth of its ink."""
    T, v = line(); s, off, look, round, least = (float(np.interp(t, T, v[:, i])) for i in range(5)); off = float(np.exp(off)); x = min(1, t/INK[2]); return dict(s=s, off=off, goal=(off**4+least**4)**.25, look=look, round=round, ink=INK[0]+(INK[1]-INK[0])*x*x*(3-2*x))
def eye(rope, s=0., off=.4, look=12., round=15., lean=14., goal=1.2, turn=1, along=4., even=1.5, **kw):
    """The eye beside the rope's middle line. `goal`: how far off what it goes to lies, 1.2 R at least."""
    R = rope['R']; sign = np.sign(rope['knot'])*turn; es, et, en = (np.array(rope[k]) for k in ('es', 'et', 'en')); C = np.array(rope['c']); C = F.gaussian(C, even*R/(rope['s'][1]-rope['s'][0])) if even else C; c = lambda s: sum(np.interp(s, rope['s'], C[:, i])*w for i, w in enumerate((et, en)))+s*es      # (`even`: the line without its small bends, so many half widths run together)
    t = (c(s*R+along*R)-c(s*R-along*R))*sign; t /= np.linalg.norm(t); o = S.turn(et, en, round)[0]; o = o-(o@t)*t; o /= np.linalg.norm(o); a = np.deg2rad(look)
    v = F.inside(c(s*R)+off*R*o, np.cos(a)*t-np.sin(a)*o, -o, goal*R, **kw); v.r, v.d = (np.asarray(x, 'f4') for x in S.turn(v.r, v.d, lean)); return v
def one(v):
    name, _, rest = v.partition(':'); kw = {}
    for p in filter(None, rest.split(',')): k, x = p.split('='); kw[k] = x.replace('_', ' ') if k == 'shares' else x if k == 'only' and x != 'none' else None if x == 'none' else float(x)
    if 't' in kw: kw = {**LAWS, **road(kw.pop('t')), **kw}
    t = time.time(); view = eye(ROPE, **kw); px, p = CLOTHS.see(view, close=.8); L.save(f'{OUT}/{name}.png', px, 4); m = p.cells(p.m); near = p.cells(p.close); w = p.cw//3; stars = sum(len(s) for s in p.stars)
    q = lambda a: ' '.join('%.2g' % np.quantile(a, x) for x in (.01, .1, .25, .5, .75, .9, .99)); gold = (px[..., 0] > px[..., 2]*1.6) & (px[..., 1] > px[..., 0]*.62) & (px[..., 0] > 60)
    print(f'{name}: {time.time()-t:.0f} s, {p.pieces} pieces, {stars} galaxies, depth {view.depth:.2f}\n   thickness {q(m)}; mean light {px.mean():.1f}\n   nearer than what one goes to, left third {near[:, :w].sum()/max(1e-9, m[:, :w].sum()):.2f}, middle {near[:, w:2*w].sum()/max(1e-9, m[:, w:2*w].sum()):.2f}, right {near[:, 2*w:].sum()/max(1e-9, m[:, 2*w:].sum()):.2f}\n   gas by distance (W: mean of the picture) '+' '.join(f'{F.FIRST*F.EVERY**i:.2f}:{p.G[i:i+6].sum(0).mean():.2g}' for i in range(0, 60, 6))+f'\n   yellow cells {gold.sum()}, darkest {px[gold].max(1).min() if gold.any() else 0}', flush=True)
if __name__ == '__main__':
    from multiprocessing import get_context
    W, OUT = sys.argv[1:3]; ROPE = json.load(open(f'{W}/rope.json')); t = time.time(); CLOTHS = F.Cloths(f'{W}/nest'); print(f'cloths read in {time.time()-t:.0f} s, {sum(c["A"].shape[0]*c["A"].shape[1] for c in CLOTHS.all)/1e6:.0f} million dots; the cloth across lies at {CLOTHS.middle:.5f}', flush=True)
    todo = sys.argv[3:]; one(todo[0])                              # (the first alone: it compiles for the others)
    with get_context('fork').Pool(4) as pool: list(pool.imap(one, todo[1:], 1))
