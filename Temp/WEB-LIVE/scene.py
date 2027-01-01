"""The pieces of one picture, written out for the kernel: python3 scene.py <out> near cells second ..."""
import sys, struct, numpy as np, base as B
F, L, T = B.F, B.L, B.T; OUT = sys.argv[1]; F.NEAR = float(sys.argv[2]); cells = int(sys.argv[3]); C = B.cloths(); R = B.rope()
for t in map(float, sys.argv[4:]):
    v = T.eye(R, only=90, **T.LAWS, **T.road(t)); p = L.Pic(cells); f = open(f'{OUT}/{t:g}-{cells}-{F.NEAR:g}.scene', 'wb'); parts = []; 
    for X, Y, Z, A, h, left, w in C.pieces(v, p):
        e = A[..., :3]/np.float32(v.wide)-v.at+v.lens*v.a; D = np.concatenate([(e@v.r)[..., None], (e@v.d)[..., None], (e@v.a)[..., None], A[..., 3:7], h[..., None], np.broadcast_to(np.asarray(left, 'f4'), h.shape)[..., None]], -1).astype('f4'); parts.append((D, float(w)))
    f.write(struct.pack('<6i', len(parts), p.cw, p.ch, p.f, 60, 0))
    for D, w in parts: f.write(struct.pack('<iif', D.shape[0], D.shape[1], w)); f.write(D.tobytes())
    f.close(); px, p = C.see(v, cells=cells); np.concatenate([p.cells(p.m).ravel()]).astype('f4').tofile(f'{OUT}/{t:g}-{cells}-{F.NEAR:g}.m'); print(t, len(parts), flush=True)
