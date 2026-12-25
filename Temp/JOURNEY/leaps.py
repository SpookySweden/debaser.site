# Where a film leaps or flickers: python3 -I Temp/JOURNEY/leaps.py <film.mkv>   (480 x 270, as film.cjs keeps it)
# LEAP: a picture that differs from the last by far more than its neighbours do. FLICKER: one that differs from both, while those two are alike.
import subprocess, sys
import numpy as np
W, H = 480, 270
p = subprocess.Popen(['ffmpeg', '-loglevel', 'quiet', '-i', sys.argv[1], '-f', 'rawvideo', '-pix_fmt', 'gray', '-'], stdout=subprocess.PIPE)
soft = lambda a: a.reshape(H // 6, 6, W // 6, 6).mean((1, 3))  # (blocks of six cells: single stars and dots say nothing)
d, two, light, a, b = [], [], [], None, None
while True:
    raw = p.stdout.read(W * H)
    if len(raw) < W * H: break
    c = soft(np.frombuffer(raw, np.uint8).astype(np.float32))
    d.append(0 if a is None else float(np.abs(c - a).mean())); two.append(0 if b is None else float(np.abs(c - b).mean())); light.append(float(c.mean()))
    a, b = c, a
d, two = np.array(d), np.array(two)
print('pictures', len(d))
for i in range(3, len(d) - 3):
    near = np.median(np.r_[d[max(0, i - 6):i], d[i + 1:i + 7]])
    if d[i] > 1.2 and d[i] > 3 * near + 0.4: print(f'LEAP {i / 30:.2f} s  {d[i]:.1f} beside {near:.1f}; light {light[i - 1]:.0f} to {light[i]:.0f}')
    if d[i] > 1 and d[i + 1] > 1 and two[i + 1] < 0.35 * min(d[i], d[i + 1]): print(f'FLICKER {i / 30:.2f} s  {d[i]:.1f}')
