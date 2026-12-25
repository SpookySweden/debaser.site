"""Pictures beside their originals: whole, and the same rope enlarged below."""
import numpy as np, shot as S, look as L
from PIL import Image, ImageDraw
T = '../../docs/lanes/web-fidelity/target/fall-%d.png'
def target(k): return np.asarray(Image.open(T % k).convert('RGB'))[2::4, 2::4]
def load(f): z = np.load(f); return (z['P'], z['V'], z['hot'], float(z['gap'])), z['es'], z['et'], z['en']
def cells(f): return np.asarray(Image.open(f).convert('RGB'))[2::4, 2::4]
def named(rows, out, by=2):
    """rows of (words, picture in cells)"""
    from PIL import ImageFont
    f = ImageFont.load_default(18); w = max(len(r) for r in rows)*(384*by+8)-8; im = Image.new('RGB', (w, len(rows)*(216*by+26)), (0, 0, 0)); d = ImageDraw.Draw(im)
    for j, r in enumerate(rows):
        for i, (t, px) in enumerate(r): x, y = i*(384*by+8), j*(216*by+26); d.text((x+4, y+2), t, (255, 220, 120), f); im.paste(Image.fromarray(big(px, by)), (x, y+24))
    im.save(out)
def big(px, by): return px.repeat(by, 0).repeat(by, 1)
def beside(rows, out, crop=(128, 72), by=3):
    """rows: (depth, mine, place of the enlarged piece in the original, in mine)"""
    parts = []
    for k, px, a, b in rows:
        o = target(k); o = np.vstack([o, np.zeros((px.shape[0]-o.shape[0], o.shape[1], 3), 'u1')]) if o.shape[0] < px.shape[0] else o
        cut = lambda p, c: big(p[c[1]:c[1]+crop[1], c[0]:c[0]+crop[0]], by*384//crop[0]); g = np.full((px.shape[0]*by, 12, 3), 255, 'u1'); g2 = np.full((crop[1]*by*384//crop[0], 12, 3), 255, 'u1')
        parts += [np.hstack([big(o, by), g, big(px, by)]), np.hstack([cut(o, a), g2, cut(px, b)])]
    wide = parts[0].shape[1]; Image.fromarray(np.vstack([x for p in parts for x in (p, np.full((12, wide, 3), 255, 'u1'))])).save(out)
def view(es, et, en, angle, roll): dn, ah = S.turn(et, en, angle); r, d = S.turn(es, dn, roll); return r, d, ah
