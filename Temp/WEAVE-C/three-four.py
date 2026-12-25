import sys, sheet as H, shot as S, look as L
c, es, et, en = H.load(sys.argv[1]); a = S.shot([c], *H.view(es, et, en, 60, 20), 3)[0]
c, es, et, en = H.load(sys.argv[2]); b = S.shot([c], *H.view(es, et, en, 0, 20), 4)[0]
H.beside([(3, a, (150, 70), (190, 10)), (4, b, (120, 90), (60, 60))], 'stills/3-and-4.png')
