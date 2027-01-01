"""The film's own maker (../WAY-IN), with one thing that can be asked: NEAR, how far apart (in cells) the dots that are used may lie. The film has .75."""
import sys, os, json, types, numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE+'/../WAY-IN')
import look as L, shot as S
src = open(HERE+'/../WAY-IN/fall.py').read(); assert src.count('.75/g') == 1
open(HERE+'/fall_near.py', 'w').write(src.replace('.75/g', 'NEAR/g')); import fall_near as F; sys.modules['fall'] = F; F.NEAR = .75
import still as T
W = '/tmp/w'
def rope(): return json.load(open(W+'/rope.json'))
def cloths(): return F.Cloths(W+'/nest', angles=(90,))
