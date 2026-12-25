"""ROOM LEFT EMPTY between cloths: of the hollow's room, in pieces as wide as a cell of the net, how much has no cloth in it though the web has matter there. python3 empty.py <web> <depth> <cell in pictures> <cloths...>  (told for the first three, then six, ...)"""
import sys, json, numpy as np, lists as K, weigh as W
d, depth, cell = sys.argv[1], int(sys.argv[2]), float(sys.argv[3]); cl = [K.load(f) for f in sys.argv[4:]]; r = .4; n = int(2*r/cell); P = 4.**(1-depth); web = W.onto(np.fromfile(d+'/dots.f32', 'f4').reshape(-1, 4)[:, :3]/P, 1., n, r) > 0
g = (np.indices((n, n, n))[::-1].reshape(3, -1).T+.5)*2*r/n-r; ball = (np.linalg.norm(g, axis=1) < r) & web
for m in range(3, len(cl)+1, 3):
    got = sum(W.onto(c['P'].reshape(-1, 3), 1., n, r) for c in cl[:m]) > 0; names = [int(c['name']) for c in cl[:m]]; v, _ = W.against(d, depth, cl[:m], [W.weights(c, names) for c in cl[:m]]); print(f'{m} cloths: {1-got[ball].mean():.0%} of the room has none in it; matter against the web: whole {v[0]:.2f}, rope {v[1]:.2f}, hollow {v[2]:.2f}')
