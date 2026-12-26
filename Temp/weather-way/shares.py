# How the clouds' cells fall on the four lights (dark to light), the aim's two first
import sys
from PIL import Image
A=[(148,156,172),(187,194,206),(211,217,225),(228,230,235)]
def share(im,box):
    n=[0]*4
    for p in im.crop(box).convert('RGB').getdata():
        d=[max(abs(a-b) for a,b in zip(p,c)) for c in A]; k=d.index(min(d))
        if d[k]<9: n[k]+=1
    return [round(100*v/max(1,sum(n))) for v in n], round(100*sum(n)/(600*323))
a=Image.open(__import__('os').path.join(__import__('os').path.dirname(__import__('os').path.abspath(__file__)),'../../docs/lanes/weather-way/aim.png'))
print('aim',*share(a,(0,331,600,654)),*share(a,(0,662,600,985)))
for f in sys.argv[1:]: print(f.split('/')[-1],*share(Image.open(f),(0,0,600,323)))
