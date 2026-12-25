"""ONE THING TAKEN AWAY AT A TIME, on one cloth: python3 causes.py <depth> <angle> <out.png>"""
import sys, subprocess; from kit import *
G = dict(gap=.0045)
LAWS = [('as it was (C)', {}), ('ripples under 3 cells smoothed', dict(calm=.008)), ('under 6 cells', dict(calm=.016)), ('finer ripples not strengthened', dict(fine=1.)), ('pull not held back (tame 0)', dict(tame=0.)), ('own pull soft over 3 cells', dict(mesh=.006)),
        ('meeting slows 1, not 4', dict(stick=1.)), ('meeting slows 12', dict(stick=12.)), ('younger: 20 of 24 steps', dict(till=20)), ('younger: 22 of 24', dict(till=22)), ('as the original: calm 3, mesh 3, fine 1, tame 0', dict(calm=.008, mesh=.006, fine=1., tame=0.))]
if __name__ == '__main__':
    d, a = int(sys.argv[1]), float(sys.argv[2]); W0 = dict(wt=5. if d == 4 else 3.6)
    if len(sys.argv) == 5: cloth(d, **{**G, **W0, 'ang': a, **LAWS[int(sys.argv[4])][1]}); sys.exit()
    env = {**os.environ, 'NUMBA_NUM_THREADS': '1'}; jobs = list(range(len(LAWS))); run = lambda i: subprocess.run([sys.executable, HERE+'/causes.py', *sys.argv[1:4], str(i)], env=env, check=True)
    from concurrent.futures import ThreadPoolExecutor
    with ThreadPoolExecutor(4) as pool: list(pool.map(run, jobs))
    r = [('the original', H.target(d))]
    for name, law in LAWS: c, es, et, en = cloth(d, **{**G, **W0, 'ang': a, **law}); px, p = picture(d, [c], *H.view(es, et, en, 0, 20)); r.append((name, px))
    H.named([r[i:i+3] for i in range(0, len(r), 3)], sys.argv[3], by=2)
