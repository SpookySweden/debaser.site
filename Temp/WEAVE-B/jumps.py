# Does anything pop? Every picture of the film against the next: how much changes in it, against its neighbours' changes, and how its whole light runs. python3 jumps.py
import sys, glob, numpy as np
from PIL import Image
f = sorted(glob.glob('kept/frames/*.ppm')); a = np.stack([np.asarray(Image.open(x).convert('L')) for x in f]).astype(np.int16)
if '--fault' in sys.argv: a[300] = np.minimum(255, a[300] * 1.4 + 6)  # a planted flash: the check must see it at picture 299 or 300
light = a.reshape(len(a), -1).mean(1)
ch = np.abs(np.diff(a, axis=0)).reshape(len(a) - 1, -1).mean(1); near = np.array([np.median(ch[max(0, i - 6):i + 7]) for i in range(len(ch))]); r = ch / near
back = np.abs(a[2:] - a[:-2]); there = np.abs(a[1:-1] - a[:-2]); flick = ((there > 60) & (back < 15)).reshape(len(a) - 2, -1).mean(1)
print('change picture to picture (of 255): median %.1f, most %.1f; against its neighbours at most %.2f times (picture %d)' % (np.median(ch), ch.max(), r.max(), r.argmax())); print('whole light: %.1f to %.1f, biggest step %.2f (picture %d)' % (light.min(), light.max(), np.abs(np.diff(light)).max(), np.abs(np.diff(light)).argmax()))
print('cells that flash up or out for a single picture: %.2f in 100 at the median, %.2f at most (picture %d)' % (100 * np.median(flick), 100 * flick.max(), flick.argmax()))
