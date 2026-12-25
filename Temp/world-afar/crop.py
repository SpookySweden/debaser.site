# Some of the page's pictures beside each other, the ball in the middle: crop.py <out> <name:times> ...
import sys
from PIL import Image
o='/home/user/debaser.site/Temp/world-afar/out/'
L=[a.split(':') for a in sys.argv[2:]]; c=Image.new('RGB',(3*430,((len(L)+2)//3)*368))
for i,(n,k) in enumerate(L):
    k=int(k); im=Image.open(o+n+'.png').convert('RGB'); w,h=im.size; a=210//k; b=180//k
    im=im.crop((w//2-a,h//2-b,w//2+a,h//2+b)).resize((2*a*k,2*b*k),0); c.paste(im,((i%3)*430,(i//3)*368))
c.save(o+sys.argv[1])
