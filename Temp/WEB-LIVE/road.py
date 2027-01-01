"""THE WHOLE ROAD: python3 road.py <out>   What of cloth 90 its 20 seconds ask for together; how much is new each second; its size packed small; the same picture from packed numbers; and where the map's own depth lies in it."""
import sys, os, zlib, lzma, json, numpy as np, base as B, count as K
F, L, T, C = B.F, B.L, B.T, K.C; OUT = sys.argv[1]; by = {c['k']: c for c in C.all}
print('the cloth:', '; '.join(f"level {c['k']} {c['A'].shape[1]} x {c['A'].shape[0]} = {c['A'].shape[0]*c['A'].shape[1]/1e6:.2f} M dots, {c['half'][0]*2:.4f} x {c['half'][1]*2:.4f} of a map, {len(c['stars']) if c['stars'] is not None else 0} galaxies" for c in C.all), flush=True)
def put(u, n):
    new = 0.
    for k, s in n.items():
        was = u.get(k, 9)
        if s < was: new += 4096/4.**s-(4096/4.**was if was < 9 else 0); u[k] = s
    return new
unions = {}
PART = sys.argv[2]
for near in ((float(sys.argv[3]),) if PART == 'union' else (.75,)):
    for cells in ((int(sys.argv[4]),) if PART == 'union' else (600,)):
        F.NEAR = near
        for all_round in ((False, True) if PART == 'union' else (True,)):
            u = {}; row = []; most = 0
            for sec in range(0, 21):
                new = 0.
                for t in ([0] if sec == 0 else np.linspace(sec-1, sec, 7)[1:]): n = K.need(T.eye(K.ROPE, only=90, **T.LAWS, **T.road(t)), cells, all_round); new += put(u, n); most = max(most, K.dots(n))
                row.append(new/1e6)
            unions[near, cells, all_round] = u; lev = {k: sum(4096/4.**s for (q, *_), s in u.items() if q == k)/1e6 for k in by}
            print(f'dots {near} apart, {cells} cells, {"all round" if all_round else "in sight"}: at one moment at most {most/1e6:.2f} M, the whole road {K.dots(u)/1e6:.2f} M ('+', '.join(f'{k}: {x:.2f}' for k, x in lev.items())+'), new each second: '+' '.join(f'{x:.2f}' for x in row), flush=True)
if PART == 'union': raise SystemExit
# packed
def diff(a): d = a.copy(); d[1:] -= a[:-1]; e = d.copy(); e[:, 1:] -= d[:, :-1]; return e
def squeezed(a): a = a.astype(np.int32); z = ((a << 1) ^ (a >> 31)).astype(np.uint32); m = b''.join(((z >> (8*i)) & 255).astype('u1').tobytes() for i in range(3)); return len(zlib.compress(m, 9)), len(lzma.compress(m, preset=6))
VS, HS = .004, .003
rng = np.random.default_rng(1)
for k in (by if PART == 'sizes' else ()):
    c = by[k]; A = c['A']; v = np.asarray(A[::16, ::16, 3:6]); print(f"level {k}: speed, middle {np.median(np.abs(v)):.4f}, 99.9 in 100 under {np.quantile(np.abs(v), .999):.3f}; heat root, middle {np.median(np.abs(A[::16, ::16, 6]))**.5:.4f}, 99.9 under {np.quantile(np.abs(A[::16, ::16, 6]), .999)**.5:.3f}")
    u = [q for q, s in unions[.75, 600, True].items() if q[0] == k]
    for s in (0, 1, 2):
        pick = [q for q in u if unions[.75, 600, True][q] == s] if k >= 4 else u
        if not pick: continue
        pick = [pick[i] for i in rng.choice(len(pick), min(120, len(pick)), replace=False)]; tot = np.zeros(8); n = 0
        for _, i, j in pick:
            D = np.asarray(A[i*64:(i+1)*64:2**s, j*64:(j+1)*64:2**s]); n += D.shape[0]*D.shape[1]
            for m, fine in enumerate((16, 64)):
                z = [squeezed(diff(np.round(D[..., x]/(c['gap']*2**s/fine)).astype(np.int64))) for x in range(3)]; tot[m*2] += sum(a for a, _ in z); tot[m*2+1] += sum(b for _, b in z)
            z = [squeezed(diff(np.round(D[..., x]/VS).astype(np.int64))) for x in (3, 4, 5)]+[squeezed(diff(np.round(np.sqrt(np.maximum(D[..., 6], 0))/HS).astype(np.int64)))]; tot[4] += sum(a for a, _ in z[:3]); tot[5] += sum(b for _, b in z[:3]); tot[6] += z[3][0]; tot[7] += z[3][1]
        print(f'   every {2**s}: bytes a dot, one piece of cloth at a time: place to a 16th of a gap {tot[0]/n:.2f} (zip) {tot[1]/n:.2f} (lzma), to a 64th {tot[2]/n:.2f} {tot[3]/n:.2f}; speed {tot[4]/n:.2f} {tot[5]/n:.2f}; heat {tot[6]/n:.2f} {tot[7]/n:.2f}', flush=True)
# the map's own depth in this cloth
place = np.array(json.load(open(B.HERE+'/../WAY-IN/one-place.json'))['places'][3]); n = by[1]['n']; print('place', place, 'the cloth stands square to', n.round(3), f'; to the map\'s sheet {np.degrees(np.arccos(abs(n[2]))):.0f} degrees; the rope runs along', np.asarray(C.es if hasattr(C, 'es') else B.rope()['es']).round(3))
for k in (1, 2):
    A = by[k]['A']; z = (A[..., 2]+place[2]+.25) % .5-.25; m = np.abs(z) < .004; r = np.linalg.norm(A[..., :2], axis=-1)
    print(f'level {k}: {100*m.mean():.1f} in 100 of it lies within .004 of the map\'s depth 0; nearest to the place, across the picture: {r[m].min() if m.any() else -1:.3f} of a map; where', A[m][::max(1, m.sum()//6), :3].round(3).tolist())
if PART != 'pictures': raise SystemExit
for c in C.all:
    for n in ('A', 'from'):
        if n not in c: continue
        D = np.array(c[n]); D[..., :3] = np.round(D[..., :3]/(c['gap']/16))*(c['gap']/16); D[..., 3:6] = np.round(D[..., 3:6]/VS)*VS; D[..., 6] = (np.round(np.sqrt(np.maximum(D[..., 6], 0))/HS)*HS)**2; c[n+'0'] = c[n]; c[n] = D
q = {t: K.one(t, 384, .75, f'{t:g}-packed')[0] for t in (3., 8., 16.)}
for c in C.all:
    for n in ('A', 'from'):
        if n in c: c[n] = c[n+'0']
for t, a in q.items(): print('   packed beside the film:', K.apart(K.one(t, 384, .75, f'{t:g}-film')[0], a), flush=True)
