# Pictures one under the other or side by side, as they are: sheet.py out.png columns a.png b.png ... [--scale n]
import sys
from PIL import Image
a=sys.argv[1:]; s=1
if '--scale' in a: i=a.index('--scale'); s=int(a[i+1]); a=a[:i]+a[i+2:]
P=[Image.open(f).convert('RGB') for f in a[2:]]; n=int(a[1]); w=max(p.width for p in P); h=max(p.height for p in P); r=(len(P)+n-1)//n
S=Image.new('RGB',(n*w+(n-1)*6,r*h+(r-1)*6),(8,8,10))
for k,p in enumerate(P): S.paste(p,((k%n)*(w+6),(k//n)*(h+6)))
if s>1: S=S.resize((S.width*s,S.height*s),Image.NEAREST)
S.save(a[0])
