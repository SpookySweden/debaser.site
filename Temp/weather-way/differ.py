# How many cells of a hundred differ clearly between pictures: differ.py ref a b ...
import sys
from PIL import Image, ImageChops
r=Image.open(sys.argv[1]).convert('RGB')
for f in sys.argv[2:]:
    d=ImageChops.difference(r,Image.open(f).convert('RGB')).convert('RGB'); n=sum(1 for p in d.getdata() if max(p)>12); print(f.split('/')[-1], round(100*n/(r.width*r.height),1))
