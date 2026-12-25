"""THE RIM: the light by how far one is from the ribbon's edge (its body as ribbon.py takes it), 12 cells in to 8 out. A gold thread along the edge: the first cells inside lighter than the body behind them. python3 rim.py [out.png]"""
import sys, ribbon as R; from kit import *; import kit
from scipy.ndimage import distance_transform_edt as far
def rim(px):
    l = R.light(px.astype(float)); m = R.measure(px)['mask']; d = np.where(m, far(m), 1-far(~m)); a = np.zeros(m.shape, bool); a[6:-6, 6:-6] = True; at = [l[a & (d > i-.5) & (d <= i+.5)].mean() for i in range(-8, 13)]
    inn, body, out = np.mean(at[9:14]), np.mean(at[16:21]), np.mean(at[2:6]); lit = l[a & (d > 0) & (d < 6)]; return f"rim {inn:.2f}, body behind it {body:.2f}, outside {out:.2f}; rim over body {inn/body:.2f}, rim over outside {inn/out:.1f}; gold cells (over 0.6) on the rim {100*(lit > .6).mean():.0f} in 100"
if __name__ == '__main__':
    for k in (4, 3): print('the original', k, rim(H.target(k)))
    r = []
    for name, w, law in [('slowing 4, 24 steps', '', dict(stick=4.)), ('slowing 1, 24 steps', '', dict(stick=1.)), ('slowing 4, 48 steps', 'v/st48', dict(stick=4., till=48)), ('slowing 1, 48 steps', 'v/st48', dict(stick=1., till=48))]:
        kit.W = os.path.join(HERE, 'webs', w).rstrip('/'); kit.KEPT = kit.W+'/kept'; kit._dens.clear(); c, es, et, en = kit.cloth(4, gap=.0045, wt=5., ang=120., **law); px, p = picture(4, [c], *H.view(es, et, en, 0, 20)); print(R.words(name, R.measure(px))+'\n   ', rim(px), flush=True); r.append((name, px))
    if len(sys.argv) > 1: H.named([r[:2], r[2:]], sys.argv[1], by=2)
