"""SEVERAL CLOTHS TOGETHER, each dot by the matter it stands for (weigh.py), from any side. python3 many.py <out.png> <depth> <layer> <law|equal> <cloth>...   (0, 30, 60, 90 degrees, along the rope, and near its end)"""
import sys, numpy as np, lists as K, look as L, shot as S, sheet as H, weigh as W, glide
from concurrent.futures import ProcessPoolExecutor as Pool
def pic(cl, ws, right, down, ahead, depth, layer=.1, zoom=1., at=(0, 0, 0), cells=384):
    p = L.Pic(cells); at = np.asarray(at, 'f4')
    for c, w in zip(cl, ws):
        P = c['P']-at; X, Y, z = (P@right.astype('f4')*zoom+.5)*p.w, P@down.astype('f4')*zoom*p.w+p.h/2, np.abs(P@ahead.astype('f4'))*zoom
        L.lay(X, Y, X, c['V'], c['hot'], (w*zoom/(3*layer)*S.rim(X.shape)*np.clip(2-z/layer, 0, 1)).astype('f4'), p.w, p.h, (float(c['gap'])*p.w*zoom)**2, p.m, p.mv, p.mm)
    return L.paint(p, depth, False, False), p
def views(c): es, et, en = c['es'], c['et'], c['en']; v = {a: H.view(es, et, en, a, 20) for a in (0, 30, 60, 90)}; r, d, a = H.view(es, et, en, 20, 0); v['near its end'] = (r*.42+a*.9075, d, a*.42-r*.9075); v['along'] = (et, en, es); return v
def one(job): files, law, name, depth, layer = job; cl = [K.load(f) for f in files]; names = [int(c['name']) for c in cl]; ws = [W.weights(c, names) if law == 'law' else np.full(c['P'].shape[:2], 3*layer/len(cl), 'f4') for c in cl]; px, p = pic(cl, ws, *views(cl[0])[name], depth, layer); return px, np.quantile(p.cells(p.m), (.01, .1, .25, .5, .75, .9, .99, .9991))
if __name__ == '__main__':
    from PIL import Image, ImageDraw
    out, depth, layer, law, files = sys.argv[1], float(sys.argv[2]), float(sys.argv[3]), sys.argv[4], sys.argv[5:]; vs = [0, 30, 60, 90, 'near its end', 'along']
    with Pool(3) as pool: got = list(pool.map(one, [(files, law, v, depth, layer) for v in vs]))
    ims = []
    for v, (px, q) in zip(vs, got): im = Image.fromarray(px.repeat(3, 0).repeat(3, 1)); ImageDraw.Draw(im).text((8, 6), str(v), (255, 220, 140), font_size=22); ims.append(np.asarray(im)); print(v, *['%.2g' % x for x in q])
    L.save(out, np.vstack([np.hstack(ims[i:i+2]) for i in (0, 2, 4)]), 1)
