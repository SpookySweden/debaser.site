"""THE FILM PUT TOGETHER AND COUNTED: python3 motion.py <folder with the pictures, at any depth> <out folder> <name>
What moves from one picture to the next, second by second; cells that flash or go out for a single picture; the whole light; the ink (how yellow, how violet the light is). With its fault: one picture lit up must be found."""
import sys, glob, os, subprocess, numpy as np
from PIL import Image
f = sorted(glob.glob(sys.argv[1]+'/**/[0-9][0-9][0-9][0-9].png', recursive=True), key=os.path.basename); out, name = sys.argv[2:4]; os.makedirs(out, exist_ok=True); RGB = np.stack([np.asarray(Image.open(x).convert('RGB')) for x in f]); n = len(RGB); print(n, 'pictures; missing:', sorted(set(range(480))-{int(os.path.basename(x)[:4]) for x in f})[:20])
def count(a):
    a = a.astype(np.int16); light = a.reshape(len(a), -1).mean(1); ch = np.abs(np.diff(a, axis=0)).reshape(len(a)-1, -1).mean(1); there, back = np.abs(a[1:-1]-a[:-2]), np.abs(a[2:]-a[:-2]); flash = 100*((there > 60) & (back < 15)).reshape(len(a)-2, -1).mean(1); near = np.array([np.median(ch[max(0, i-6):i+7]) for i in range(len(ch))])
    b = a[:, :a.shape[1]//4*4, :a.shape[2]//4*4].reshape(len(a), a.shape[1]//4, 4, -1, 4).mean((2, 4)); big = np.abs(np.diff(b, axis=0)).reshape(len(a)-1, -1); return light, ch, flash, ch/near, 100*(big > 25).mean(1)      # (the last: pieces of 4 by 4 cells that leap as a whole)
grey = (RGB@np.array([.299, .587, .114], 'f4')).astype('u1'); light, ch, flash, over, leap = count(grey); lit = grey > 40
ink = np.array([[RGB[i][lit[i]].astype(float)[:, 0].mean()-RGB[i][lit[i]].astype(float)[:, 2].mean(), (RGB[i].min(-1) > 190).mean()*100] if lit[i].any() else [0, 0] for i in range(n)])
print('second | whole light | its biggest step | change a picture | against its neighbours at most (picture) | flash in 100 | leap in 100 | red over blue | white in 100')
for s in range(0, n//24): i = slice(s*24, min(n-2, s*24+24)); k = s*24+int(over[i].argmax()); print(f'{s:3d} | {light[i].mean():5.1f} | {np.abs(np.diff(light))[i].max():.2f} | {ch[i].mean():5.1f} | {over[i].max():.2f} ({k}) | {flash[i].mean():.2f} | {leap[i].mean():.2f}, most {leap[i].max():.2f} | {ink[i, 0].mean():5.1f} | {ink[i, 1].mean():.2f}')
bad = grey.copy(); bad[300] = np.minimum(255, bad[300]*1.4+6).astype('u1'); l, c, _, o, _ = count(bad); print(f'the fault (picture 300 lit up): step {np.abs(np.diff(l)).max():.1f} at {np.abs(np.diff(l)).argmax()}, {o.max():.1f} times its neighbours; without it {np.abs(np.diff(light)).max():.2f} at {np.abs(np.diff(light)).argmax()}, {over.max():.2f}')
pick = np.linspace(0, n-1, 24).round().astype(int); rows = [np.hstack([np.pad(RGB[i], ((0, 8), (0, 8), (0, 0)), constant_values=90) for i in pick[r:r+4]]) for r in range(0, 24, 4)]; Image.fromarray(np.vstack(rows)).save(f'{out}/{name}-24.png')
# enlarged by whole cells, three to a cell
h, w = RGB.shape[1:3]; go = subprocess.Popen(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{w*3}x{h*3}', '-r', '24', '-i', '-', '-c:v', 'libx264', '-preset', 'slow', '-crf', '17', '-maxrate', '11M', '-bufsize', '22M', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', f'{out}/{name}.mp4'], stdin=subprocess.PIPE)
for x in RGB: go.stdin.write(x.repeat(3, 0).repeat(3, 1).tobytes())
go.stdin.close(); print('film', go.wait() == 0, f'{os.path.getsize(f"{out}/{name}.mp4")/1e6:.1f} MB, {w*3} by {h*3}')
