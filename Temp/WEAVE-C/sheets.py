"""python3 sheets.py <folder of pictures by fall.py>: all five depths beside the originals, and the sides"""
import sys, sheet as H
v = lambda n: H.cells(f'{sys.argv[1]}/{n}.png')
H.beside([(1, v('1-0'), (120, 30), (170, 0)), (2, v('2-60'), (110, 70), (110, 50)), (3, v('3-60'), (150, 70), (130, 50)), (4, v('4-60'), (120, 90), (100, 70)), (5, v('5-0'), (250, 100), (170, 130))], 'stills/five.png', by=2)
H.beside([(3, v('3-60'), (150, 70), (130, 50)), (4, v('4-60'), (120, 90), (100, 70))], 'stills/3-and-4.png')
H.named([[(f'depth {k}, {a} degrees' if a != 'end' else f'depth {k}, from near its end', v(f'{k}-{a}')) for k in (3, 4)] for a in (0, 30, 60, 90, 'end')], 'stills/sides.png')
