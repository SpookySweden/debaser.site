"""WHOSE MATTER: a cloth stands for all that began nearer to it than to any other. For planes that share one line, that is a wedge: a dot that began `t` from the line weighs as much as the wedge is wide there.
python3 weigh.py <web> <depth> <cloth>...      weighs the cloths, laid on a mesh, against the web they stand for: the whole, its rope, its hollow"""
import sys, json, numpy as np, lists as K
def wedge(names, name):
    """How much room there is to each side of a plane, for one length out: the tangents of half the angles to its neighbours."""
    a = np.sort(np.array([n % 720 for n in names])); i = int(np.flatnonzero(a == name % 720)[0]); up, down = (a[(i+1) % len(a)]-a[i]) % 720 or 720, (a[i]-a[i-1]) % 720 or 720; return np.tan(np.pi*min(up, 700)/1440)+np.tan(np.pi*min(down, 700)/1440)
def weights(c, names):
    """Of every dot: how thick a piece of the even beginning it stands for, in pictures."""
    nt = c['P'].shape[0]; t = ((np.arange(nt)+.5-nt/2)*float(c['gap'])+float(c['at'][1])/float(c['wide'])); return (np.abs(t)*wedge(names, int(c['name'])))[:, None].astype('f4')*np.ones((1, c['P'].shape[1]), 'f4')
def onto(X, m, n, r):
    g = np.floor((X/r+1)*n/2).astype(int); ok = ((g >= 0) & (g < n)).all(-1); g = g[ok]; return np.bincount((g[:, 2]*n+g[:, 1])*n+g[:, 0], np.broadcast_to(m, len(X))[ok], n**3)
def against(d, depth, cloths, W, n=8, r=.4):
    P = 4.**(1-depth); j = json.load(open(d+'/web.json')); own = onto(np.fromfile(d+'/dots.f32', 'f4').reshape(-1, 4)[:, :3]/P, (j['runs'][-1]['d']/P)**3, n, r); got = sum(onto(c['P'].reshape(-1, 3), (w*float(c['gap'])**2).ravel(), n, r) for c, w in zip(cloths, W)); order = np.argsort(-own); half = np.searchsorted(np.cumsum(own[order]), own.sum()/2)+1; rope, thin = order[:half], order[n**3//2:]
    return [got.sum()/own.sum(), got[rope].sum()/own[rope].sum(), got[thin].sum()/own[thin].sum()], half
if __name__ == '__main__':
    d, depth = sys.argv[1], int(sys.argv[2]); cl = [K.load(f) for f in sys.argv[3:]]; names = [int(c['name']) for c in cl]
    for what, W in (('by the law', [weights(c, names) for c in cl]), ('equal shares', None)):
        if W is None: W = [np.full(c['P'].shape[:2], 1., 'f4') for c in cl]; k = against(d, depth, cl, W)[0][0]; W = [w/k for w in W]
        v, half = against(d, depth, cl, W); print(f"{what:13} the whole {v[0]:.2f}, the rope ({half} of 512 pieces of room, half of all matter) {v[1]:.2f}, the hollow {v[2]:.2f} of the web's own")
