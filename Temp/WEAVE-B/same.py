"""The bench's own numbers for same.cjs, from the very code that gathered and weighed its cloths (nested.py, stack.py, mixed.py)."""
import sys, os, json; sys.argv = ['x']; import numpy as np, mixed as M, flight, shot as S
os.chdir('../WEAVE-C'); import nested as D; D.W = '../WEAVE-B/kept/n'; at, V = D.goal(); os.chdir('../WEAVE-B'); W = M.shares(); t = (np.arange(320)+.5)*.02-3.2; keys = [*M.FAN, *(('leaf', n) for n in M.OUT)]; cl = []
for k in range(1, 6):
    P = 4.**(1-k); ws, wt, gap = D.SIZE[k]
    for a in M.FAN: et, en = S.turn(V[1], V[2], float(a)); cl.append(dict(name=f'fan-{a}', depth=k, **{'from': list(at)}, along=list(V[0]), across=list(et), wide=[ws, wt], gap=gap))
    for n in M.OUT: et, en = V[1], np.cross(V[0], V[1]); cl.append(dict(name=f'leaf{n*.3:.1f}', depth=k, **{'from': list(at+en*n*.3*P)}, along=list(V[0]), across=list(et), wide=[ws, wt], gap=gap))
json.dump(dict(shares=[[float(v) for v in W(c, t)] for c in keys], ways=V.astype(float).tolist(), at=[float(v) for v in at], cloths=json.loads(json.dumps(cl, default=float))), open('kept/same.json', 'w'))
