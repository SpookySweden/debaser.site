"""approach.c from cloth.c: the same laying, but each dot is nine numbers in one place (X Y Z k vx vy vz heat left), worked out here from the packed tiles: python3 approach.py"""
import re
s = open('cloth.c').read(); head = s[:s.index('/* from places about')]; thick = s[s.index('/* thick: into G'):s.index('/* lay: into M')]; rest = s[s.index('EX(zero)'):]
def nine(t): return t.replace('P+(r*nx+c)*8,*b=a+8,*d=a+nx*8,*e=d+8', 'P+(r*nx+c)*9,*b=a+9,*d=a+nx*9,*e=d+9').replace('*A[(r*nx+c)*9+8]', '*a[8]').replace('const float*P,const float*A,', 'const float*P,')
body = nine(thick)+nine(rest); assert body.count('*9,*b=a+9') == 2 and body.count('a[8]') == 1
open('approach.c', 'w').write(head.replace('/* ONE PICTURE OF THE CLOTH', '/* MADE BY approach.py from cloth.c and dots.c: don\'t edit. ONE PICTURE OF THE CLOTH')+open('dots.c').read()+body)
