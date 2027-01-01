"""HE TURNS HIS HEAD, AND HE LEAVES THE ROAD: python3 turn.py <out>   Cloth 90 from the film's places, turned all the way round; and from beside them."""
import sys, numpy as np, base as B
from PIL import Image
F, L, T = B.F, B.L, B.T; OUT = sys.argv[1]; R = B.rope(); C = B.cloths()
def turned(v, yaw, pitch=0.):
    e = v.at-v.lens*v.a; r, a = B.S.turn(v.r, v.a, yaw); d = v.d
    if pitch: a, d = B.S.turn(a, d, pitch)
    v.r, v.a, v.d = (np.asarray(x, 'f4') for x in (r, a, d)); v.at = np.asarray(e+v.lens*v.a, 'f4'); return v
rows = []
WHAT = sys.argv[2]
for t in ((0., 5.5, 8., 14., 18.) if WHAT == 'head' else ()):
    row = []
    for yaw in (0, 60, 120, 180, 240, 300): px, p = C.see(turned(T.eye(R, only=90, **T.LAWS, **T.road(t)), yaw)); row.append(px); print(f't {t:g} yaw {yaw}: mean light {px.mean():.1f}, cells lit over 24: {100*(px.max(-1) > 24).mean():.0f} in 100', flush=True)
    rows.append(np.hstack(row))
if rows: Image.fromarray(np.vstack(rows)).save(f'{OUT}/turned.png'); raise SystemExit
rows = []
for t in (5.5, 8., 14.):      # walked round the rope: the same distance, another side
    row = []
    for more in (0, 30, 60, 90, 120, 180): q = T.road(t); q['round'] += more; px, p = C.see(T.eye(R, only=90, **T.LAWS, **q)); row.append(px); print(f't {t:g} round +{more}: mean light {px.mean():.1f}, lit {100*(px.max(-1) > 24).mean():.0f}', flush=True)
    rows.append(np.hstack(row))
Image.fromarray(np.vstack(rows)).save(f'{OUT}/round.png')
