"""The original left, a fan right, each enlarged below (three times a cell's size), as in gap.png: python3 beside.py <out.png> <n> [seen]"""
import sys, numpy as np, draw, ribbon as R, sheet as H, json
LOOK = dict(expose=.5, dealt=.4)
def corner(px):
    """The enlarged piece: 128 x 72 cells whose middle lies on the ribbon, a third of a picture before the knot's edge: the same rule for both."""
    p = R.measure(px)['path']; o = p[np.argsort(p[:, 0])]; x = 230; y = np.interp(x, o[:, 0], o[:, 1]); return int(x-64), int(np.clip(y-36, 0, 144))
if __name__ == '__main__':
    px, p = draw.drawn(int(sys.argv[2]), seen=float((sys.argv+['0'])[3]), **LOOK); T = H.target(4); draw.tell('fan', px, p); H.beside([(4, px, corner(T), corner(px))], draw.kit.HERE+'/'+sys.argv[1])
