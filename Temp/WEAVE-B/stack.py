"""LEAVES: cloths side by side, all in the one plane, `every` pictures apart where matter was even: so no bit of the room is farther than half of that from one. Each stands for the room half way to its neighbours: `every` thick, everywhere.
python3 stack.py gather <webs> <out> <depth> <number> <every> [half as wide...]      python3 stack.py pack <out> <packed> <depth> <every>"""
import sys, os, glob, json, time
sys.path.insert(0, '../WEAVE-C'); os.chdir(os.path.dirname(os.path.abspath(__file__)))
import numpy as np, cloth as C, cloths as K, nested as D
if __name__ == '__main__':
    if sys.argv[1] == 'gather':
        D.W, out, k, n, every = sys.argv[2], sys.argv[3], int(sys.argv[4]), int(sys.argv[5]), float(sys.argv[6]); at, V = D.goal(); P = 4.**(1-k); web = C.Web(f'{D.W}/n{k}', P); place = np.array(json.load(open('../WEAVE-C/one-place.json'))['places'][3]); es, et, en = V[0], V[1], np.cross(V[0], V[1]); ws, wt, gap = D.SIZE[k]; t = time.time()
        p, v, hot = C.gather(web, (at+place-web.mid)/P+en*n*every, es, et, (ws, wt), gap, calm=D.CALM[k], **K.LAW); os.makedirs(out, exist_ok=True); np.savez(f'{out}/{k}-{n}.npz', P=(p+((web.mid-place)/P).astype('f4')), V=v, hot=hot, gap=gap, es=es, et=et, en=en); print(k, n, p.shape, round(time.time()-t, 1), 's', flush=True)
    else:
        src, out, k, every = sys.argv[2], sys.argv[3], sys.argv[4], float(sys.argv[5]); os.makedirs(out, exist_ok=True)
        for f in glob.glob(f'{src}/{k}-*.npz'):
            a = str(100+int(f[:-4].split(f'/{k}-')[1])); z = np.load(f); B, h = z['P'].astype('f4'), z['hot'].astype('f4'); one = np.ones(h.shape, 'f4')
            for n, v in (('A', B), ('B', B), ('hA', h), ('hB', h), ('cov', one), ('inner', 0*one), ('t', every*one)): np.save(f'{out}/{k}-{a}-{n}.npy', v)
            np.save(f'{out}/{k}-{a}-meta.npy', np.array([z['gap'], *z['es'], *z['et'], *z['en']]))
