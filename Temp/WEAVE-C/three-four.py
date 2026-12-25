"""python3 three-four.py <three cloths of depth 3> <three of depth 4>"""
import sys, sheet as H, shot as S
def one(files, angle, roll, depth): g = [H.load(f) for f in files]; _, es, et, en = g[0]; return S.shot([c[0] for c in g], *H.view(es, et, en, angle, roll), depth, [1/3]*3, layer=.3)[0]
a, b = one(sys.argv[1:4], 90, 20, 3), one(sys.argv[4:7], 90, 20, 4)
H.beside([(3, a, (150, 70), (100, 70)), (4, b, (120, 90), (120, 80))], 'stills/3-and-4.png')
