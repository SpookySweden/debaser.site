"""STRAIGHT THROUGH, along any way, at one depth: python3 through.py <packed> <out folder> <depth> <from> <to> <pictures> [angle]; and the matter against the web's: python3 through.py weigh <packed> <web> <depth>"""
import sys, os, json, glob, numpy as np
if sys.argv[1] == 'weigh':
    import weigh as W; f, d, k = sys.argv[2], sys.argv[3], int(sys.argv[4]); P = 4.**(1-k); sys.path.insert(0, '../WEAVE-C'); j = json.load(open(d+'/web.json')); mid = np.array(j['runs'][-1]['middle']); place = np.array(json.load(open('../WEAVE-C/one-place.json'))['places'][3])
    X = np.fromfile(d+'/dots.f32', 'f4').reshape(-1, 4)[:, :3]/P+((mid-place)/P).astype('f4'); n, r = 8, .4; own = W.onto(X, (j['runs'][-1]['d']/P)**3, n, r); got = 0
    names = [m[:-9] for m in glob.glob(f'{f}/{k}-*-meta.npy')]; al = sorted(float(m.split(f'/{k}-')[1]) for m in names); fan = 'fan' in sys.argv
    for m in names:
        a = float(m.split(f'/{k}-')[1]); t = np.load(m+'-t.npy').ravel(); w = 1.
        if fan: i = al.index(a); N = len(al); up, down = (al[(i+1) % N]-al[i]) % 180, (al[i]-al[i-1]) % 180; w = np.tan(np.radians(up/2))+np.tan(np.radians(down/2))
        got = got+W.onto(np.load(m+'-B.npy').reshape(-1, 3), t*w*float(np.load(m+'-meta.npy')[0])**2, n, r)
    o = np.argsort(-own); h = np.searchsorted(np.cumsum(own[o]), own.sum()/2)+1; rope, thin = o[:h], o[n**3//2:]; print(f'{len(names)} cloths: the whole {got.sum()/own.sum():.2f}, the rope {got[rope].sum()/own[rope].sum():.2f}, the hollow {got[thin].sum()/own[thin].sum():.2f} of the web\'s own; pieces of room with web and no cloth: {((got == 0) & (own > 0)).sum()/(own > 0).sum():.0%}')
else:
    import flight as F, look as L
    f, out, d, a0, a1, n = sys.argv[1], sys.argv[2], float(sys.argv[3]), float(sys.argv[4]), float(sys.argv[5]), int(sys.argv[6]); os.makedirs(out, exist_ok=True); fl = F.Flight(f, stars=False); mt = np.load(glob.glob(f+'/*-meta.npy')[0]); fl.es, fl.et, fl.en = (mt[1:4], mt[4:7], mt[7:10]) if 'leaf' in f else (fl.es, fl.et, fl.en); ang = float(sys.argv[7]) if len(sys.argv) > 7 else 0
    if 'leaf' in f:
        for c in fl.all.values(): c['w'] = np.asarray(c['w'])*0+np.float32(.3/F.WIDE)
    v = fl.side(ang)
    for i in range(n): x = a0+(a1-a0)*i/max(1, n-1); px, p = fl.see(d, *v, at=v[2]*x); L.save(f'{out}/{i:04d}.png', px, 1)
