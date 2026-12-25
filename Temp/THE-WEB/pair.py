# Views of two rounds, before left and now right, a row each: python3 pair.py <out.png> <before> <now> d1,d5,...
import sys
from PIL import Image
o,a,b,v=sys.argv[1:5]; B='docs/lanes/the-web/board/'; P=[[Image.open(f'{B}{r}/{n}.png').convert('RGB') for r in (a,b)] for n in v.split(',')]
s=Image.new('RGB',(max(p[0].width for p in P)*2+8,sum(p[0].height+8 for p in P)-8),'white'); y=0
for p in P: s.paste(p[0],(0,y)); s.paste(p[1],(p[0].width+8,y)); y+=p[0].height+8
s.save(o)
