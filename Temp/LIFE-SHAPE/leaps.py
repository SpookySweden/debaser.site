# Does a film leap? How much each picture differs from the one before, beside its neighbours: python3 leaps.py film.mp4 [seconds not asked, like 39-41]
import subprocess, sys
import numpy as np
w, h = 300, 161
raw = subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', sys.argv[1], '-vf', f'scale={w}:{h}:flags=area,format=gray', '-f', 'rawvideo', '-'], capture_output=True).stdout
f = np.frombuffer(raw, np.uint8).reshape(-1, h, w).astype(np.int16)[:, 24:]; d = np.abs(np.diff(f, axis=0)).mean(axis=(1, 2)); out = []
for i in range(3, len(d) - 3):
    near = np.median(np.r_[d[max(0, i - 8):i], d[i + 1:i + 9]]); light = f[i].mean() + 0.3
    if d[i] > 2.2 * near + 0.05 and d[i] / light > 0.05: out.append((i + 1, round(float(d[i] / light), 2)))
print(f'{len(f)} pictures, {len(out)} leaps:', ' '.join(f'{i / 30:.2f}s ({v})' for i, v in out[:20])); l = f.mean(axis=(1, 2)); print('light each 2 s:', ' '.join(f'{v:.1f}' for v in l[::60]))
