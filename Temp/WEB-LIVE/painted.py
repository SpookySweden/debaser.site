"""The kernel's thickness and heat, painted with the film's own inks and galaxies, beside the film: python3 painted.py <out> cells near second ...   And from one picture to the next: does the kernel's web flicker where the film's doesn't?"""
import sys, numpy as np, base as B, count as K
F, L, T = B.F, B.L, B.T; OUT, cells, near = sys.argv[1], int(sys.argv[2]), sys.argv[3]; C = B.cloths(); R = B.rope(); got = {}
for t in map(float, sys.argv[4:]):
    v = T.eye(R, only=90, **T.LAWS, **T.road(t)); film, p = C.see(v, cells=cells); n = p.cw*p.ch; L.save(f'{OUT}/{t:g}-film.png', film, 1)
    F.NEAR = float(near); less, _ = C.see(v, cells=cells); F.NEAR = .75; said = [f'the film\'s own maker with dots {near} apart: '+K.apart(film.astype(float), less.astype(float))]; row = [film]
    for big, hid in (('1000000000', '0'), ('9', '0'), ('9', '0.00002')):
        d = np.fromfile(f'{OUT}/{t:g}-{cells}-{near}-{big}-{hid}.mh', 'f4').astype(float); m, h = d[:n].reshape(p.ch, p.cw), d[n:].reshape(p.ch, p.cw); q = L.Pic(cells); q.m = m.repeat(p.f, 0).repeat(p.f, 1); H = h.repeat(p.f, 0).repeat(p.f, 1); q.heat = lambda H=H: H; q.stars = p.stars; px = L.paint(q, v.ink, stats=F.scale(v.ink), skirts=0.); row.append(px); L.save(f'{OUT}/{t:g}-{big}-{hid}.png', px, 1); said.append(f'the kernel, broad from {big}, hidden under {hid}: '+K.apart(film.astype(float), px.astype(float)))
    got[t] = row
    for s in said: print(f'PAINTED {t:g}: {s}', flush=True)
k = sorted(got)
if len(k) > 1:
    for i, name in enumerate(('the film', 'the kernel, all fine', 'the kernel, broad by cells', 'the kernel, hidden left out')): print(f'PAINTED from {k[0]:g} to {k[1]:g}, {name}: '+K.apart(got[k[0]][i].astype(float), got[k[1]][i].astype(float)))
