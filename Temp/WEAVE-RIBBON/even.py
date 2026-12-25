"""WHAT MAKES THE BODY EVEN: python3 even.py <angle> <out.png>"""
import sys, subprocess, ribbon as R; from kit import *; from original import body
from concurrent.futures import ThreadPoolExecutor
LAWS = [('C, dots 1.7 cells apart', dict(gap=.0045)), ('dots 3 cells apart, mesh 3', dict(gap=.0078, mesh=.0078)), ('dots 5 cells apart, mesh 5', dict(gap=.013, mesh=.013)), ('no pull of its own', dict(gap=.0045, own=0.)), ('no slowing in the cloth', dict(gap=.0045, stick=0.)), ('slowing 1', dict(gap=.0045, stick=1.)), ('slowing 12', dict(gap=.0045, stick=12.)), ('no pull of its own, no slowing', dict(gap=.0045, own=0., stick=0.))]
if __name__ == '__main__':
    a = float(sys.argv[1])
    if len(sys.argv) == 4: cloth(4, wt=5., ang=a, **LAWS[int(sys.argv[3])][1]); sys.exit()
    with ThreadPoolExecutor(4) as pool: list(pool.map(lambda i: subprocess.run([sys.executable, HERE+'/even.py', *sys.argv[1:3], str(i)], env={**os.environ, 'NUMBA_NUM_THREADS': '1'}, check=True), range(len(LAWS))))
    r = [('the original', H.target(4))]
    for name, law in LAWS: c, es, et, en = cloth(4, wt=5., ang=a, **law); px, p = picture(4, [c], *H.view(es, et, en, 0, 20)); m = R.measure(px); print(R.words(name, m)+'\n'+body(p.m, p.heat(), m['mask']).split('\n')[0], f"; {m['mask'].mean():.2f} of the picture", flush=True); r.append((name, px))
    H.named([r[i:i+3] for i in range(0, len(r), 3)], sys.argv[2], by=2)
