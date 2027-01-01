# DOES ANYTHING JUMP IN A FILM? Each picture's change against the middle of its neighbours'; and each eighth of the picture by itself, so that a patch isn't lost in the whole. python3 jumps.py <film's folder>
import numpy as np, glob, sys
fs=sorted(glob.glob(sys.argv[1]+'/*.raw')); a=np.stack([np.fromfile(f,np.uint8).reshape(323,600,3).astype(np.int16) for f in fs]); d=np.abs(a[1:]-a[:-1]).mean(3); n=len(d)
def worst(v): 
    r=[(v[k]/max(1.5,float(np.median(v[max(0,k-3):k+4]))),k+1) for k in range(3,n-3)]; return max(r)
print('whole: %.2f at picture %d'%worst(d.mean((1,2)))); b=[(worst(d[:,y:y+80,x:x+75].mean((1,2))),(x,y)) for y in range(0,320,80) for x in range(0,600,75)]
for (v,k),p in sorted(b,reverse=True)[:4]: print('piece at %s: %.2f at picture %d'%(p,v,k))
l=a.mean(3)@np.ones(1) if False else a.mean((1,2,3)); print('light', ' '.join('%.0f'%v for v in l[::12]))
