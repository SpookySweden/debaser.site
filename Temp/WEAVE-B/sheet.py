# Several pictures on one sheet: python3 sheet.py <out.png> <columns> <by> <depth=spec> ...   (spec: a .png, or lit files as paint.py takes them)
import sys
from paint import *
out, cols, by = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]); its = []
for v in sys.argv[4:]:
    k, _, f = v.partition('=')
    if f.endswith('.png'): im = Image.open(f).convert('RGB'); im = im.resize((384, im.height * 384 // im.width), 0)
    else:
        f, *o = f.split('@'); o = [float(x) for x in o]; import paint as pt; it = both(f, int(k), 384, 216, *(o[:2] or [None])); pt.THICK = [o[2]] * 6 if len(o) > 2 else THICK; im = Image.fromarray(paint(it, int(k)))
        m = np.sort(it[..., 0].ravel()); print(f, o, *['%.2g' % m[int(m.size * q)] for q in (.01, .1, .25, .5, .75, .9, .99, .9991)])
    if not f.endswith('.png'): save(np.asarray(im), f'kept/p-{len(its)}.png')
    its.append(im.resize((im.width * by, im.height * by), 0))
w, h = max(i.width for i in its) + 6, max(i.height for i in its) + 6; s = Image.new('RGB', (w * cols, h * ((len(its) + cols - 1) // cols)), (70, 70, 70))
for i, im in enumerate(its): s.paste(im, (i % cols * w, i // cols * h))
s.save(out)
