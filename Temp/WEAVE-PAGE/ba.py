"""Before and after beside each other: python3 ba.py <thirteen sheet before> <sheet of --only after> <places, from 0> <out>"""
import sys; from PIL import Image
a, b, n, out = Image.open(sys.argv[1]).convert('RGB'), Image.open(sys.argv[2]).convert('RGB'), [int(v) for v in sys.argv[3].split(',')], sys.argv[4]
o = Image.new('RGB', (1544, 440*len(n)-8), 'white')
for i, p in enumerate(n): x, y = p % 4*776, p//4*440; o.paste(a.crop((x, y, x+768, y+432)), (0, i*440)); o.paste(b.crop((i*776, 0, i*776+768, 432)), (776, i*440))
o.save(out)
