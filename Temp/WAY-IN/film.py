"""THE FILM, a computer's share of it: python3 film.py <folder> <out folder> <cloth> <share> <of how many> [at most so many pictures]
480 pictures, 24 a second, by `still.road` and `still.LAWS`. Each computer takes every n-th picture, so that all have near and far ones and are done together."""
import sys, os, json, time, numpy as np, fall as F, look as L, still as T
N, RATE, CELLS = 480, 24, 384
if __name__ == '__main__':
    from multiprocessing import get_context
    W, OUT, cloth, share, many = sys.argv[1], sys.argv[2], sys.argv[3], int(sys.argv[4]), int(sys.argv[5]); rope = json.load(open(f'{W}/rope.json')); t = time.time(); C = F.Cloths(f'{W}/nest'); print(f'cloths read in {time.time()-t:.0f} s', flush=True); todo = list(range(share, N, many))[:int(sys.argv[6]) if len(sys.argv) > 6 else None]
    def one(i):
        t = time.time(); v = T.eye(rope, only=cloth, **T.LAWS, **T.road(i/RATE)); L.save(f'{OUT}/{i:04d}.png', C.see(v, cells=CELLS)[0], 1); return i, time.time()-t
    t = time.time(); print('the first', *one(todo[0]), flush=True)
    with get_context('fork').Pool(4) as pool:
        for i, s in pool.imap_unordered(one, todo[1:]): print(f'{i}: {s:.0f} s', flush=True)
    print(f'{len(todo)} pictures in {time.time()-t:.0f} s', flush=True)
