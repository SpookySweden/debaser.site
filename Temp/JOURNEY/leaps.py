# Where a film leaps or flickers: python3 -I Temp/JOURNEY/leaps.py <film.mkv>   [film.json] (480 x 270, as film.cjs keeps it)
# With film.json what each roll's own start does (its first four pictures, the light the same within an eighth) is counted apart, as the wheel's beat, and not listed.
# LEAP: a picture that differs from the last by far more than its neighbours do. FLICKER: one that differs from both, while those two are alike.
import json, subprocess, sys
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
starts = {round(r['at'] * 30) + k for r in json.load(open(sys.argv[2]))['rolls'] for k in range(-2, 5)} if len(sys.argv) > 2 else set()
beats = 0
for i in range(3, len(d) - 3):
    near = np.median(np.r_[d[max(0, i - 6):i], d[i + 1:i + 7]])
    if d[i] > 1.2 and d[i] > 3 * near + 0.4:
        if i in starts and abs(light[i] - light[i - 1]) < 0.125 * max(4, light[i - 1]): beats += 1
        else: print(f'LEAP {i / 30:.2f} s  {d[i]:.1f} beside {near:.1f}; light {light[i - 1]:.0f} to {light[i]:.0f}')
    if d[i] > 1 and d[i + 1] > 1 and two[i + 1] < 0.35 * min(d[i], d[i + 1]): print(f'FLICKER {i / 30:.2f} s  {d[i]:.1f}')
if starts: print('the wheel\'s beat:', beats, 'pictures')
