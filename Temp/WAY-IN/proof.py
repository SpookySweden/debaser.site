"""WHAT MUST HOLD: python3 proof.py <folder>   Each claim with its fault, which must be seen."""
import sys, os, subprocess, numpy as np
W = os.path.abspath(sys.argv[1]); HERE = os.path.dirname(os.path.abspath(__file__)); OLD = os.path.join(HERE, '../WEAVE-C'); bad = 0
if len(sys.argv) > 2:                                              # the old maker, as it stands, in its own folder (its shade by heaps left out, and where the ink is asked about, its dimming too: both are gone on purpose)
    sys.path.insert(0, OLD); import fall as F, look as L; L.HAZE = np.inf
    nest, depth, angle, dim, out = sys.argv[2:7]; c = F.Cloths(nest)
    if dim == 'no': L.GLOW = [None, 1, 1, 1, 1, 1]
    px, p = c.see(float(depth), *c.side(float(angle))); np.savez(out, px=px, m=p.m, mm=p.mm); sys.exit()
import fall as F, look as L
def old(nest, depth, angle, dim): out = f'{W}/old.npz'; subprocess.run([sys.executable, os.path.abspath(__file__), W, nest, str(depth), str(angle), dim, out], check=True, cwd=OLD); z = np.load(out); return z['px'], z['m']
def new(nest, depth, angle, dim, **kw):
    was = L.GLOW; L.GLOW = [None, 1, 1, 1, 1, 1] if dim == 'no' else was; c = F.Cloths(nest); own = kw.pop('own', 2); r, d, a = c.side(angle); px, p = c.see(F.outside(depth, r, d, a, **kw), own=own); L.GLOW = was; return px, p.m
def says(name, ok, fault, more=''): global bad; bad += not (ok and fault); print(('ok   ' if ok else 'RED  ')+name+('' if fault else '   THE FAULT WAS NOT SEEN')+('   '+more if more else ''), flush=True)
def differ(a, b): return int((a[0] != b[0]).any(-1).sum()), float(np.abs(a[1]-b[1]).max()/a[1].max())
# one cloth alone, from in front: laid flat (nothing stands before anything), and as it is, folded
for k in (3, 4):
    for how in ('flat', 'folded'):
        one = f'{W}/one-{how}-{k}'; os.makedirs(one, exist_ok=True); z = dict(np.load(f'{W}/nest/{k}-0.npz')); n = np.cross(z['es'], z['et'])
        if how == 'flat': z['P'] = (z['P']-(z['P']@n)[..., None]*n).astype('f4')
        np.savez(f'{one}/{k}-0.npz', **z); was = old(one, k, 0, 'no'); got = new(one, k, 0, 'no', K=.5); cells, far = differ(was, got); wrong, _ = differ(was, new(one, k, 0, 'no', K=.5, own=0))
        if how == 'flat': says(f'depth {k}, one cloth laid flat, old lens, covering on: the old picture, bit for bit', cells == 0, wrong > 100, f'{cells} of {got[0].shape[0]*got[0].shape[1]} cells differ, thickness by {far:.1g}; fault (a thread covers itself): {wrong} cells')
        else: print(f'     depth {k}, the same cloth as it is, folded: {cells} cells differ (it stands before itself there), thickness by {far:.1g}')
# several cloths, two and three depths of them: the new maker without covering is the old one
for depth, angle in ((3, 0), (4, 20), (4.25, 0)):
    was = old(f'{W}/nest', depth, angle, 'no'); cells, far = differ(was, new(f'{W}/nest', depth, angle, 'no', K=None)); cells = cells if depth <= 4 else int(far > 1e-12)      # (past depth 4 the inks hold still on purpose: there only how thick it lies is asked)
    wrong, _ = differ(was, new(f'{W}/nest', depth, angle, 'no', K=.5)); says(f'depth {depth} from {angle}, all cloths, covering off: the old picture', cells == 0, wrong > 100, f'{cells} cells differ, thickness by {far:.1g}; fault (covering left on): {wrong} cells')
# a strand before a rope, and behind it
def planted(strand, rope, K=.5):
    p = L.Pic(96, 3); G = np.zeros((F.STEPS, p.ch, p.cw), np.float32); sheets = []
    for z, lo, hi, much in ((rope, 20*3, 76*3, 60), (strand, 48*3, 49*3, 10)): Y, X = np.meshgrid(np.arange(0, p.h+1., 3), np.arange(lo, hi+.5), indexing='ij'); sheets.append((X.astype('f4'), Y.astype('f4'), np.full(X.shape, z, 'f4'), np.full(X.shape, much*3., 'f4')))
    for X, Y, Z, t in sheets: L.thick(X, Y, Z, t, p.w, p.h, 1., p.f, G)
    T = L.through(G, K)
    for X, Y, Z, t in sheets: L.lay(X, Y, Z, np.zeros(X.shape+(3,), 'f4'), np.zeros(X.shape, 'f4'), t, p.w, p.h, 1., p.m, p.mv, p.mm, T, p.f)
    t = np.clip((np.log2(p.cells(p.m)+.02)+4.4)/13, 0, 1)[p.ch//2]; return t[30], t[46], t[48]
before, behind, blind = planted(30., 40.), planted(40., 30.), planted(40., 40.); f = lambda v: 'rope %.2f, flank %.2f, strand %.2f' % v
says('a strand before the rope has dark flanks, at least 0.2 of the scale; behind it, none', before[0]-before[1] >= .2 and abs(behind[0]-behind[1]) < .01, not blind[0]-blind[1] >= .2, f'before: {f(before)}; behind: {f(behind)}; fault (no distance handed in): {f(blind)}')
sys.exit(bad > 0)
