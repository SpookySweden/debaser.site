# Pictures two (or --across n) side by side: sheet.py <out> <in> ...
import sys
from PIL import Image
a=sys.argv[1:]; n=2
if '--across' in a: i=a.index('--across'); n=int(a[i+1]); del a[i:i+2]
p=[Image.open(f).convert('RGB') for f in a[1:]]; w=max(i.width for i in p); h=max(i.height for i in p); r=(len(p)+n-1)//n
s=Image.new('RGB',(n*(w+6)-6,r*(h+6)-6),'white')
for k,i in enumerate(p): s.paste(i,((k%n)*(w+6),(k//n)*(h+6)))
s.save(a[0])
