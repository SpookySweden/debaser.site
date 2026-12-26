# BY HOW MUCH THE WHOLE WEB LEAPS at a take-over: two stills a second apart (proof-goes.cjs --dense 1), the threads alone, the shift at which they lie best on one another (cells), and how well (1: the same).
#   python3 Temp/THE-WEB/proof-jump.py <folder> [least cells: 6]
import sys, re, glob
import numpy as np
from PIL import Image
d = sys.argv[1]; least = float(sys.argv[2]) if len(sys.argv) > 2 else 6
f = {}
for x in glob.glob(d + '/*-at-*.png'):
    f.setdefault(re.search(r'/(\d+)-', x).group(1), {})[int(re.search(r'at-(\d+)', x).group(1))] = x
def threads(p):
    a = np.sqrt(np.asarray(Image.open(p).convert('L'), dtype=float)[2::4, 2::4][:240, :560]); A = np.fft.fft2(a - a.mean())
    r = np.hypot(np.fft.fftfreq(240)[:, None], np.fft.fftfreq(560)[None]); A[(r < 0.015) | (r > 0.2)] = 0
    return np.fft.ifft2(A).real * np.outer(np.hanning(240), np.hanning(560))
for stand, its in sorted(f.items()):
    ks = sorted(its); was = threads(its[ks[0]]); steps = []
    for p, q in zip(ks, ks[1:]):
        now = threads(its[q]); c = np.fft.ifft2(np.conj(np.fft.fft2(was)) * np.fft.fft2(now)).real / np.sqrt((was * was).sum() * (now * now).sum()); i = np.unravel_index(c.argmax(), c.shape)
        dy, dx = (i[0] + 120) % 240 - 120, (i[1] + 280) % 560 - 280; steps.append((p, q, dx, dy, c.max(), c[0, 0])); was = now
    far = [np.hypot(s[2], s[3]) for s in steps]; print(f'stand {stand}: {len(steps)} steps, in the middle {np.median(far):.1f} cells')
    for s, v in zip(steps, far):
        if v >= least or s[4] < 0.45: print(f'  {s[0]} to {s[1]} s: {s[2]:+d} across, {s[3]:+d} down, fits {s[4]:.2f} (unmoved {s[5]:.2f})')
