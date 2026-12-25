# Ten stills of two rides at the same moments, before above after, five to a row. python3 Temp/WEAVE-PAGE-3/beside.py <before folder> <after folder> <name> <out.png> [from to (seconds)]
import json, sys
from PIL import Image
a, b, n, out = sys.argv[1:5]
said = [json.load(open(f'{d}/{n}.json')) for d in (a, b)]
raw = [open(f'{d}/{n}.raw', 'rb').read() for d in (a, b)]
w, h = said[0]['w'], said[0]['h']
t0, t1 = map(float, sys.argv[5:7]) if len(sys.argv) > 5 else (min(s['from'] for s in said) - 1, min(max(s['to'] for s in said) + 1, *(s['all'][-1][0] for s in said)))
im = Image.new('RGB', (5 * (w + 4) - 4, 4 * (h + 4) + 8), 'white')
for k in range(10):
    t, told = t0 + (t1 - t0) * k / 9, []
    for j in (0, 1):
        i = min(range(len(said[j]['all'])), key=lambda i: abs(said[j]['all'][i][0] - t))
        im.paste(Image.frombytes('RGBA', (w, h), raw[j][i * w * h * 4:(i + 1) * w * h * 4]).convert('RGB'), ((k % 5) * (w + 4), (k // 5 * 2 + j) * (h + 4) + (12 if k > 4 else 0)))
        told.append('depth %.2f powder %.2f' % tuple(said[j]['all'][i][1:]))
    print('%.1f s: %s' % (t, ' | '.join(told)))
im.save(out)
