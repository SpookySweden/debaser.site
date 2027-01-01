"""Does anything pop or flicker? (Lane B's check, the same measures.) python3 jumps.py <folder of pictures> [--fault]   --fault: one picture is lit up; the check must see it."""
import sys, glob, numpy as np
from PIL import Image
f = sorted(glob.glob(sys.argv[1]+'/*.png')); a = np.stack([np.asarray(Image.open(x).convert('L'))[1::3, 1::3] for x in f]).astype(np.int16)      # (one number a cell)
if '--fault' in sys.argv: a[300] = np.minimum(255, a[300]*1.4+6)
light = a.reshape(len(a), -1).mean(1); ch = np.abs(np.diff(a, axis=0)).reshape(len(a)-1, -1).mean(1); near = np.array([np.median(ch[max(0, i-6):i+7]) for i in range(len(ch))]); r = ch/near
back, there = np.abs(a[2:]-a[:-2]), np.abs(a[1:-1]-a[:-2]); flick = ((there > 60) & (back < 15)).reshape(len(a)-2, -1).mean(1); step = np.abs(np.diff(light))
print(f'{len(a)} pictures. Change from one to the next, of 255: middle {np.median(ch):.1f}, most {ch.max():.1f}; against its neighbours at most {r.max():.2f} times (picture {r.argmax()})')
print(f'whole light {light.min():.1f} to {light.max():.1f}, biggest step {step.max():.2f} (picture {step.argmax()}); cells that flash for a single picture: {100*np.median(flick):.2f} in 100 at the middle, {100*flick.max():.2f} at most (picture {flick.argmax()})')
