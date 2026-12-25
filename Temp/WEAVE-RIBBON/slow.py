"""HOW MUCH WHAT MEETS IS SLOWED, in the cloth and in the coarse web: python3 slow.py <out.png>"""
import sys, ribbon as R; from kit import *; import kit
from original import body
r = [('the original', H.target(4))]; print(R.words('the original', R.measure(r[0][1])))
for name, w, k in [('slowing 4 (today)', '', 4.), ('2', '', 2.), ('1', '', 1.), ('a half', '', .5), ('a quarter', '', .25), ('1, and in the coarse web too', 'v/s1', 1.), ('a half, and in the coarse web too', 'v/s05', .5), ('4, 48 steps, not 24', 'v/st48', 4.), ('1, 48 steps, not 24', 'v/st48', 1.)]:
    kit.W = os.path.join(HERE, 'webs', w).rstrip('/'); kit.KEPT = kit.W+'/kept'; kit._dens.clear(); c, es, et, en = kit.cloth(4, gap=.0045, wt=5., ang=120., stick=k, **(dict(till=48) if 'st48' in w else {})); px, p = picture(4, [c], *H.view(es, et, en, 0, 20)); m = R.measure(px); print(R.words(name, m)+'\n'+body(p.m, p.heat(), m['mask']).split('\n')[0], f"; {m['mask'].mean():.2f} of the picture", flush=True); r.append(('slowing '+name if 'slow' not in name else name, px))
H.named([r[i:i+4] for i in range(0, len(r), 4)], sys.argv[1], by=2)
