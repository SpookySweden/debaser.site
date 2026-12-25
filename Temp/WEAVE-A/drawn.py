"""Gathered cloths drawn by lane C's own drawer, side by side: python3 drawn.py <out.png> <depth> <angle> <cloth name> <file.f32> [<file> ...]   (each file: x, y, z, heat a dot; beside it, with a v at its end, x, y, z speeds)"""
import sys, json, os, numpy as np
H = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, H+'/../WEAVE-C'); import shot as S, look as L
out, depth, ang, name, files = sys.argv[1], int(sys.argv[2]), float(sys.argv[3]), sys.argv[4], sys.argv[5:]; c = json.load(open(H+'/cloths.json'))[name]; es, et = np.array(c['es']), np.array(c['et']); en = np.cross(es, et); row = []
for f in files:
    p = np.fromfile(f, 'f4').reshape(-1, 4); f2 = f[:-4]+'v.f32' if os.path.exists(f[:-4]+'v.f32') else f+'v'; v = np.fromfile(f2, 'f4').reshape(len(p), -1)[:, :3]; gap = float(f.split('@')[1].split('.f')[0]) if '@' in f else c['gap']; n = [round(w/gap) for w in c['wide']]; n = n if n[0]*n[1] == len(p) else [max(32, 32*int(w/gap/32+.5)) for w in c['wide']]
    P, V, hot = p[:, :3].reshape(n[1], n[0], 3), v.reshape(n[1], n[0], 3), p[:, 3].reshape(n[1], n[0]); v[p[:, 0] > 1e8] = 0; dn, ah = S.turn(et, en, ang); r, d = S.turn(es, dn, 20); px, _ = S.shot([(P, V, hot, gap)], r, d, ah, depth, stars=False, layer=.3); row.append(px.repeat(2, 0).repeat(2, 1)); m = np.sort(np.abs(P).max(-1).ravel()); print(f.split('/')[-1], 'dots that end within 0.6 of the middle: %.0f in 100' % (100*(m < .6).mean()))
from PIL import Image
Image.fromarray(np.concatenate([np.concatenate(row[i:i+2]+([np.zeros_like(row[0])] if len(row[i:i+2]) < 2 and len(row) > 1 else []), 1) for i in range(0, len(row), 2)])).save(out)
