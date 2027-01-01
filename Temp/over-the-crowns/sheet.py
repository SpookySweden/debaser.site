# Pictures beside one another, each cell so many dots: python3 sheet.py out.png scale a.png b.png ... [--crop x,y,w,h] [--cols n] [--names a,b]
import sys
from PIL import Image, ImageDraw, ImageFont
a=sys.argv[1:]; o={}
while any(x.startswith('--') for x in a):
    i=[k for k,x in enumerate(a) if x.startswith('--')][0]; o[a[i][2:]]=a[i+1]; del a[i:i+2]
out,s,fs=a[0],int(a[1]),a[2:]; ims=[Image.open(f).convert('RGB') for f in fs]
if 'crop' in o: x,y,w,h=map(int,o['crop'].split(',')); ims=[m.crop((x,y,x+w,y+h)) for m in ims]
ims=[m.resize((m.width*s,m.height*s),Image.NEAREST) for m in ims]; n=int(o.get('cols',len(ims))); names=o['names'].split(',') if 'names' in o else None; t=34 if names else 0
W,H=max(m.width for m in ims),max(m.height for m in ims)+t; rows=(len(ims)+n-1)//n; S=Image.new('RGB',(n*W+(n-1)*8,rows*H+(rows-1)*8),(8,8,10)); d=ImageDraw.Draw(S)
try: f=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',22)
except OSError: f=ImageFont.load_default()
for k,m in enumerate(ims):
    x,y=(k%n)*(W+8),(k//n)*(H+8); S.paste(m,(x,y+t))
    if names: d.text((x+6,y+5),names[k],fill=(255,255,255),font=f)
S.save(out)
