"""python3 sheets.py <folder of pictures by fall.py> [<the same of an ordinary place>]: all five depths beside the originals, the sides, 45 degrees"""
import sys, os, sheet as H
v = lambda n, d=sys.argv[1]: H.cells(f'{d}/{n}.png')
H.beside([(1, v('1-0'), (120, 30), (170, 0)), (2, v('2-60'), (110, 70), (110, 50)), (3, v('3-60'), (150, 70), (130, 50)), (4, v('4-90'), (120, 90), (120, 80)), (5, v('5-0'), (250, 100), (170, 130))], 'stills/five.png', by=2)
H.beside([(3, v('3-60'), (150, 70), (130, 50)), (4, v('4-90'), (120, 90), (120, 80))], 'stills/3-and-4.png')
H.named([[(f'depth {k}, {a} degrees' if a != 'end' else f'depth {k}, from near its end', v(f'{k}-{a}')) for k in (3, 4)] for a in (0, 30, 60, 90, 'end')], 'stills/sides.png')
rows = [[(f'depth {k}, the original', H.np.vstack([H.target(k), H.np.zeros((216-H.target(k).shape[0], 384, 3), 'u1')])), (f'depth {k}, from 45 degrees', v(f'{k}-45'))] for k in (1, 2, 3, 4, 5)]
if len(sys.argv) > 2:
    for k, r in enumerate(rows): r.append((f'depth {k+1}, an ordinary place', v(f'{k+1}-45', sys.argv[2])))
H.named(rows, 'stills/five-from-45.png')
