"""CLOTHS AT A FAN found by fans.py: python3 fan.py web <n>...  |  python3 fan.py cloths <n> key=value ...
The order of the fans: how much it opens (to 3.5), how well it stands out (to 15 times), how strong the knot is (to 4 times), each by its root, times how near its broad end comes to the original's 0.22 of a picture. The picture: the broad end stands 0.28 of a picture right of the middle, as in the original; one looks from the side the rule names."""
import sys, os, json, time, subprocess, numpy as np
from concurrent.futures import ThreadPoolExecutor
HERE = os.path.dirname(os.path.abspath(__file__)); W = HERE+'/webs'; P4 = 4.**-3; ANGLES = (0, 30, 60, 90, 120, 150)
unit = lambda v: v/np.linalg.norm(v)
def worth(f): return (min(f['opens'], 3.5)*min(f['stands_out'], 15)*min(f['knot'], 4)*min(1, f['thick']/40))**.5*min(1, f['broad']/.22)
def fans(): return sorted(json.load(open(HERE+'/fans.json')), key=lambda f: -worth(f))
def middle(f): return np.array(f['end'])-.28*P4*unit(np.array(f['along']))
def web(n):
    from places import web as make
    d = f'{W}/f{n}'; t = time.time()
    if os.path.exists(d+'/n4/web.json'): return
    f = fans()[n]; os.makedirs(d, exist_ok=True); at = middle(f); json.dump({'places': [list(at)]*5}, open(d+'/place.json', 'w')); make(d+'/n4', 4, at)
    q = np.fromfile(d+'/n4/q.f32', 'f4').reshape(-1, 3)/P4; j = json.load(open(d+'/n4/web.json'))['runs'][-1]; X = np.fromfile(d+'/n4/dots.f32', 'f4').reshape(-1, 4)[:, :3]/P4+(np.array(j['middle'])-at)/P4; q = q+(np.array(j['middle'])-at)/P4
    al, ah = unit(np.array(f['along'])), np.array(f['side']); ah = unit(ah-al*(ah@al)); ac = np.cross(ah, al); s, u, z = X@al, X@ac, X@ah
    m = (np.abs(s) < .3) & (np.hypot(u, z) < .12); M = np.linalg.lstsq(q[m]-q[m].mean(0), X[m]-X[m].mean(0), rcond=None)[0].T; es = np.linalg.svd(M)[2][0]; es = es*np.sign(es@al); en = unit(ah-es*(ah@es)); et = np.cross(en, es)      # along: what kept its length most; the first plane faces the eye
    np.savez(d+'/goal.npz', at=np.median(q[m], 0)*P4, V=np.stack([es, et, en]), look=np.stack([al, ac, ah])); print(f'fan {n}', {k: f[k] for k in ('web', 'opens', 'broad', 'knot', 'thick', 'stands_out', 'sides')}, 'along began', round(float(np.degrees(np.arccos(min(1, es@al))))), 'degrees off;', round(time.time()-t), 's', flush=True)
def use(n):
    import kit; kit.W = f'{W}/f{n}'; kit.KEPT = kit.W+'/kept'; kit._dens.clear(); return kit
def eye(n, seen=0, roll=20):
    """Right, down, ahead: along the fan as it lies now, up by `roll` degrees, from `seen` degrees round it."""
    al, ac, ah = np.load(f'{W}/f{n}/goal.npz')['look']; t = np.deg2rad(seen); ah, ac = ah*np.cos(t)-ac*np.sin(t), ac*np.cos(t)+ah*np.sin(t); r = np.deg2rad(roll); dn = np.cross(ah, al); return al*np.cos(r)+dn*np.sin(r), dn*np.cos(r)-al*np.sin(r), ah
if __name__ == '__main__':
    if sys.argv[1] == 'web':
        with ThreadPoolExecutor(3) as p: list(p.map(web, map(int, sys.argv[2:])))
    else:
        k = use(int(sys.argv[2])); law = {a.split('=')[0]: float(a.split('=')[1]) for a in sys.argv[3:]}; angles = [law.pop('only')] if 'only' in law else ANGLES
        for a in angles: k.cloth(4, **{**dict(gap=.0045, wt=5., stick=1.), **law, 'ang': float(a)})
