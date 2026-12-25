"""THE CLOTHS OF A ROPE, FIXED BY THE WEB AND NOT BY THE VIEW (built on lane C's cloth.py). A rope's list is made once, from the web of the depth where it is first seen as a rope: where its matter began, the way along it, and planes through
that, each with a name (its angle in 720ths of a half turn: 0, 240 and 480 are the first three). A finer depth has the same planes, a narrower piece of each, about where ITS matter began; and new ones between, by halving.
All places in map widths, counted on the even beginning.
python3 lists.py gather <web of the depth> <depth> <list.json> <out.npz> <name> [key=value...]     python3 lists.py make <web> <depth> <list.json>
python3 lists.py same <coarser.npz> <finer.npz>      how far apart one and the same dot ends in two depths' cloths"""
import sys, json, time, numpy as np
sys.path.insert(0, __file__.rsplit('/', 1)[0]+'/../WEAVE-C' if '/' in __file__ else '../WEAVE-C')
import cloth as C, cloths as CL, shot as S
LAW = dict(tame=1.5)
def began(d, depth, r=.25):
    """Where the matter began that ends within `r` pictures of the middle (map widths), and the web's own middle there."""
    P = 4.**(1-depth); mid = np.array(json.load(open(d+'/web.json'))['runs'][-1]['middle']); q = np.fromfile(d+'/q.f32', 'f4').reshape(-1, 3); X = np.fromfile(d+'/dots.f32', 'f4').reshape(-1, 4)[:, :3]; m = np.linalg.norm(X, axis=1) < r*P
    return np.median(q[m], 0)+mid, mid
def make(d, depth, out):
    q0, sv, V, far = CL.frame(d, depth); _, mid = began(d, depth); P = 4.**(1-depth); json.dump(dict(depth=depth, middle=(q0*P+mid).tolist(), along=V[0].tolist(), a=V[1].tolist(), b=V[2].tolist()), open(out, 'w')); print('kept along and across', sv.round(2), 'began within', far.round(2), 'pictures')
def plane(its, name): t = np.pi*name/720; a, b = np.array(its['a']), np.array(its['b']); return np.array(its['along']), a*np.cos(t)+b*np.sin(t), b*np.cos(t)-a*np.sin(t)
def gather(d, depth, its, name, wide=(2.4, 4.), gap=1/500, **kw):
    """The piece of one named cloth that this depth needs: about the place on it nearest to where the matter began that one looks at. Its dots lie on ONE lattice for the whole cloth, so a finer one's hold a coarser one's."""
    P = 4.**(1-depth); es, et, en = plane(its, name); root = np.array(its['middle']); q, mid = began(d, depth); step = gap*P; s, t = np.round((q-root)@es/step)*step, np.round((q-root)@et/step)*step; off = ((q-root)@en)/P
    X, V, hot = C.gather(C.Web(d, P), (root+s*es+t*et-mid)/P, es, et, wide, gap, **{**LAW, **kw})
    return dict(P=X, V=V, hot=hot, gap=gap, es=es, et=et, en=en, mid=mid, wide=P, at=np.array([s, t]), name=name, off=off)
def same(a, b, reach=.5):
    """The finer cloth's dots, looked up in the coarser one by where they began; how far apart they end, in cells of the depth half way between."""
    from scipy.ndimage import map_coordinates as mc
    nt, ns = b['P'].shape[:2]; stepa, stepb = a['gap']*a['wide'], b['gap']*b['wide']; T, Sx = np.meshgrid((np.arange(nt)+.5-nt/2)*stepb+b['at'][1], (np.arange(ns)+.5-ns/2)*stepb+b['at'][0], indexing='ij'); mt, ms = a['P'].shape[:2]
    c = [(T-a['at'][1])/stepa+mt/2-.5, (Sx-a['at'][0])/stepa+ms/2-.5]; ok = (c[0] > 1) & (c[1] > 1) & (c[0] < mt-2) & (c[1] < ms-2); xb = b['P']*b['wide']+b['mid']; xa = np.stack([mc(a['P'][..., k], c, order=1) for k in range(3)], -1)*a['wide']+a['mid']; ok &= np.linalg.norm(b['P'], axis=-1) < reach
    d = np.linalg.norm(xa-xb, axis=-1)[ok]/(np.sqrt(a['wide']*b['wide'])/384); return ok.sum(), d
def load(f): return dict(np.load(f))
if __name__ == '__main__':
    what, a = sys.argv[1], sys.argv[2:]
    if what == 'make': make(a[0], int(a[1]), a[2])
    if what == 'gather':
        t0 = time.time(); g = gather(a[0], int(a[1]), json.load(open(a[2])), int(a[4]), **{k: float(v) for k, v in (x.split('=') for x in a[5:])}); np.savez(a[3], **g); print(a[3].split('/')[-1], g['P'].shape, f"{time.time()-t0:.1f} s; this cloth passes {abs(g['off']):.2f} pictures from the middle of what is looked at")
    if what == 'same':
        n, d = same(load(a[0]), load(a[1])); print(f'{n} dots: middle {np.median(d):.2f} cells, nine in ten within {np.quantile(d, .9):.2f}')
