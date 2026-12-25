"""WHAT IS DRAWN AT A DEPTH, all cloths together (the coarser ones where no finer piece holds the same matter), against the web's own matter there. python3 drawn.py <webs> [depth...]"""
import sys, json, numpy as np
webs, ks = sys.argv[1], [int(v) for v in sys.argv[2:]] or [3, 4, 5]; sys.argv = ['x']
import mixed as M, flight as F, weigh as V
m = M.Mixed(stars=False); n, r = 8, .4
for k in ks:
    P = 4.**(1-k); j = json.load(open(f'{webs}/n{k}/web.json')); mid = np.array(j['runs'][-1]['middle']); place = np.array(json.load(open('../WEAVE-C/one-place.json'))['places'][3]); own = V.onto(np.fromfile(f'{webs}/n{k}/dots.f32', 'f4').reshape(-1, 4)[:, :3]/P+((mid-place)/P).astype('f4'), (j['runs'][-1]['d']/P)**3, n, r); parts = []
    for i in range(1, k+1):
        s = 4.**(k-i); got = 0
        for c in m.all.values():
            if c['k'] == i: got = got+V.onto(np.asarray(c['B']).reshape(-1, 3)*np.float32(s), (c['w1']*F.WIDE*s*c['cov']*(1-(c['inner'] if i < k else 0))*(c['gap']*s)**2).ravel(), n, r)
        parts.append(got)
    q = np.argsort(-own); h = np.searchsorted(np.cumsum(own[q]), own.sum()/2)+1; rope, thin = q[:h], q[n**3//2:]; say = lambda g: f'whole {g.sum()/own.sum():.2f}, rope {g[rope].sum()/own[rope].sum():.2f}, hollow {g[thin].sum()/own[thin].sum():.2f}'
    print(f'depth {k}: drawn: {say(sum(parts))}; room with web and nothing drawn {((sum(parts) == 0) & (own > 0)).sum()/(own > 0).sum():.0%}; by depth of cloth', [f'{g.sum()/own.sum():.2f}' for g in parts], flush=True)
