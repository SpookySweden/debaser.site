# Pictures side by side, a piece of each made larger: zoom.py x0,y0,x1,y1 times out.png a.png b.png ...
import sys
from PIL import Image
b = tuple(map(int, sys.argv[1].split(','))); t = int(sys.argv[2]); im = [Image.open(f).convert('RGB').crop(b).resize(((b[2]-b[0])*t, (b[3]-b[1])*t), 0) for f in sys.argv[4:]]
w = Image.new('RGB', (sum(i.width for i in im) + 8*(len(im)-1), im[0].height), (10, 10, 12)); x = 0
for i in im: w.paste(i, (x, 0)); x += i.width + 8
w.save(sys.argv[3])
