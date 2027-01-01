"""THE FALL'S CLOTHS: three planes through one place on a rope, the same three at every depth, a finer piece set into each coarser one.
python3 nested.py <folder of webs n1..n5> <out folder> <depth> <angle>"""
import sys, time, json, numpy as np
import cloth as C, shot as S, cloths as K
W, out, k, ang = (sys.argv[1], sys.argv[2], int(sys.argv[3]), sys.argv[4]) if __name__ == '__main__' else ('', '', 0, 0)
SIZE = {1: (1.3, 1.3, .0011), 2: (2.2, 2.2, .0018), 3: (2.6, 3.6, .002), 4: (2.6, 5., .0022), 5: (3.6, 9.4, .0025), 6: (6., 34., .003), 7: (4., 34., .0017)}      # AS WIDE AS THEY MUST BE for an eye inside the rope: what lies there began up to 0.017 of a map to either side of it, and some 0.003 before and behind (maps.py). With 6 across for the sixth hardly a thread near the eye was in it: smooth sheets
PLACE = (W or '.')+'/place.json'
if not __import__('os').path.exists(PLACE): PLACE = 'one-place.json'      # (a folder of webs may have a place of its own)
CALM = {1: .003, 2: .003, 3: 0., 4: 0., 5: 0., 6: 0., 7: 0.}           # (the two widest: no ripple too small to be seen from there)
ACROSS = {1: (1.3, 1.3, .0011), 2: (2.2, 2.2, .0018), 3: (3.4, 3.4, .0021), 4: (4.6, 4.6, .0027), 5: (8., 8., .003)}      # the fourth, straight across the rope (angle 'across')
# THE SEVENTH is a piece of the sixth (the same web, the same unit), nearly twice as fine and its mesh too, its middle where that began which the eye passes inside the rope: (along the rope, in map widths)
SHIFT, MESH = {7: -.00072}, {7: .0008}
def goal(): 
    q0, sv, V, far = K.frame(W+'/n4', 4, .5); at = K.frame(W+'/n5', 5, .3)[0]/256; return at, V          # where the innermost piece began, in map widths from the place
if __name__ == '__main__':
    at, V = goal(); n = min(k, 6); P = 4.**(1-n); es, (et, en) = (V[1], (V[2], V[0])) if ang == 'across' else (V[0], S.turn(V[1], V[2], float(ang))); web = C.Web(f'{W}/n{n}', P); place = np.array(json.load(open(PLACE))['places'][3]); q0 = (at+place-web.mid+V[0]*SHIFT.get(k, 0.))/P; ws, wt, gap = (ACROSS if ang == 'across' else SIZE)[k]; t = time.time()
    p, v, hot = C.gather(web, q0, es, et, (ws, wt), gap, calm=float(sys.argv[5]) if len(sys.argv) > 5 else CALM[k], mesh=MESH.get(k, .0014), say=k == 7, **K.LAW)
    np.savez(f'{out}/{k}-{ang}.npz', P=(p+((web.mid-place)/P).astype('f4')), V=v, hot=hot, gap=gap, es=es, et=et, en=en, shift=SHIFT.get(k, 0.)); print(k, ang, p.shape, round(time.time()-t, 1), 's', flush=True)
