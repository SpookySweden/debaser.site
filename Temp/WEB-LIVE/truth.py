"""The film's own pictures, to hold the live web against: python3 truth.py <out> <cells> second[:round] ...   Cloth 90, all levels here."""
import sys, numpy as np, base as B
F, L, T = B.F, B.L, B.T; OUT, cells = sys.argv[1], int(sys.argv[2]); C = F.Cloths(B.W+'/nest'); R = B.rope()      # (all seven asked for, as the film does, though one is there: its galaxies are dealt by the cloth's place among them)
for a in sys.argv[3:]:
    t, _, r = a.partition(':'); q = T.road(float(t)); q['round'] += float(r or 0); px, p = C.see(T.eye(R, only=90, **T.LAWS, **q), cells=cells); L.save(f"{OUT}/{float(t):g}{'r'+r if r else ''}-film-{cells}.png", px, 1); print('FILM', a, sum(len(s) for s in p.stars), 'galaxies', flush=True)
