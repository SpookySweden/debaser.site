# The inks of the originals (HOW-THE-FALL-WAS-MADE.md, 3 and 4), for the bench's pictures. python3 paint.py <in.lit> <out.png> <depth> [w h] [glow] [quantiles]
import sys, numpy as np
from PIL import Image
def soft(a, r):
    if r < 1: return a
    for _ in range(3):
        for ax in (0, 1):
            p = np.pad(a, [(r + 1, r) if i == ax else (0, 0) for i in (0, 1)], mode='edge'); c = np.cumsum(p, axis=ax, dtype=np.float64); n = a.shape[ax]
            a = (np.take(c, range(2 * r + 1, 2 * r + 1 + n), axis=ax) - np.take(c, range(0, n), axis=ax)) / (2 * r + 1)
    return a
import os
# (Read off the web in depth as the originals' were off theirs: the 1st and the 99.91st in 100 of their cells. A line of sight through a real rope meets more than one through a flat sheet.)
THIN = [0, -2.5, -3.0, -3.7, -4.4, -5.0]; OLD = [0, 5.6, 5.7, 8.1, 8.6, 8.1]; THICK = [0, 4.2, 6.5, 9.8, 9.6, 10.5]
if 'THICK' in os.environ: THICK = [float(os.environ['THICK'])] * 6
if 'THIN' in os.environ: THIN = [float(os.environ['THIN'])] * 6
FROM = [float(os.environ['FROM'])] * 6 if 'FROM' in os.environ else [0, -6, -6, -1, -1, -3]  # from how thick on (doublings of even) matter is drawn as threads
HIDES = [0, 0, 120, 120, 120, 200]; SHARE = [0, .9, .9, .85, .85, .9]
HOT = float(os.environ.get('HOT', .98)); FAR = float(os.environ.get('FAR', .5))
ALL = [0, 1, 1, 1, .75, .42]
SCALE = np.array([(88, 65, 168), (136, 69, 169), (191, 76, 161), (232, 86, 136), (255, 128, 110), (255, 240, 0), (250, 248, 242)], float)
BLUE, VELLUM, TANGERINE, LIGHTRED, VIOLET, ROSE = [np.array(v, float) for v in ((126, 166, 255), (250, 248, 242), (255, 147, 104), (255, 92, 122), (177, 73, 170), (255, 92, 122))]
BAYER = (np.array([0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5]).reshape(4, 4) + .5) / 16; clamp = lambda v: np.clip(v, 0, 1); mix = lambda a, b, t: a + (b - a) * t
GAIN = [0, 1, 1, 1, 1, 1]  # how much thicker a line of sight through a rope in depth is than through the flat sheet: one number a depth
def paint(lit, k, own=False):
    lit = lit.copy(); lit[..., :2] *= float(os.environ.get('GAIN', GAIN[k]))
    m, hm, s, sd = [lit[..., c].astype(float) for c in range(4)]; h, w = m.shape; heat = hm / np.maximum(m, 1e-30)
    if own: thin, thick = np.log2(np.quantile(m, [.01, .9991]) + .02)
    else: thin, thick = THIN[k], THICK[k]
    lh = np.log2(heat + 1e-30); cold, hot, top = np.quantile(lh[::2, ::2], [.25, .997, HOT]); gas = np.zeros_like(m)
    for a, b, r in ((-6.06, -4.06, .0022), (-4.06, -2, .0055), (-2, 1e9, .013)): gas += soft(np.where((lh >= top + a) & (lh < top + b), m, 0), int(r * w + .5))
    about = soft(m, 2); lm = np.log2(m + .02); la = np.log2(about + .02); t = clamp((lm - thin) / (thick - thin)); fine = clamp((lm - la) / 3.2); warm = clamp((lh - cold) / max(.5, hot - cold)); skirt = clamp(np.log2(1 + 1.6 * gas) / (7 + (thick - OLD[k]) * FAR))
    at = clamp(.2 * warm + .9 * t ** 1.55) * 6; i = np.minimum(5, at.astype(int)); ink = SCALE[i] + (SCALE[i + 1] - SCALE[i]) * (at - i)[..., None]
    part = np.minimum(1, .055 + 1.02 * t ** 1.6 + .3 * fine * (1 - t)); glow = .78 * skirt ** 1.7 * (1 - .7 * part); tone = (1 - (1 - part) * (1 - glow)) * ALL[k]
    col = mix(ink, mix(mix(VIOLET, ROSE, .6), TANGERINE, (.9 * skirt)[..., None]), (glow / (glow + part))[..., None]); d = np.tile(BAYER, (h // 4 + 1, w // 4 + 1))[:h, :w]; tone = np.minimum(1, np.floor(tone * 20 + d) / 20)[..., None]
    c = mix(np.array([3, 7, 5.]), col, tone); lies = clamp((la + 1) * .2); gone = 1 - np.exp(-.4 * s); die = sd / np.maximum(s, 1e-6); old = clamp(.1 + .42 * lies + .3 * (die - .5)); o3 = old[..., None]
    si = mix(BLUE, VELLUM, clamp(o3 / .35)); si = mix(si, TANGERINE, clamp((o3 - .35) / .35)); si = mix(si, LIGHTRED, clamp((o3 - .7) / .3)); c = c + (2.5 * si - c) * gone[..., None]
    return np.clip(c + .5, 0, 255).astype(np.uint8)
def slices(f, w, h):
    a = np.fromfile(f, np.float32); K = (a.size - w * h * 2) // (w * h * 2); return a[:w * h * K * 2].reshape(K, h, w, 2), a[w * h * K * 2:].reshape(h, w, 2)
def both(name, k=3, w=384, h=216, g=None, hide=None):
    """Threads and cloth, "threads+cloth:share": so much of the matter lies in its threads. Then the light of the slices, near to far: gas shines by a power `g` of how thick it lies (2 is its own law, 1 plain matter), and what is near hides what is behind it: a thickness of `hide` lets a third through."""
    g = float(os.environ.get('G', 2)) if g is None else g; hide = float(os.environ.get('HIDE', HIDES[k])) if hide is None else hide
    f, _, sh = name.partition(':'); its = [slices(x if '/' in x else f'kept/{x}.lit', w, h) for x in f.split('+')]; s = float(sh or SHARE[k]); v = its[0][0]
    if len(its) > 1:  # (a rope's matter lies in its threads; a hollow's stays in its cloth, whose net is its own)
        q = np.log2(soft(its[1][0][..., 0].sum(0), 4) + .02); q = clamp((q - FROM[k]) / 3); s = (s * q * q * (3 - 2 * q))[None, :, :, None].astype(np.float32); v = v * s + its[1][0] * (1 - s)
    m, hm = v[..., 0], v[..., 1]; mass = m.sum(0); heat = hm.sum(0) / np.maximum(mass, 1e-30); T = 1
    if hide: before = np.cumsum(m, 0) - m * .5; T = np.exp(-before / hide)
    out = np.zeros((h, w, 4), np.float32); out[..., 0] = np.power((np.power(m, g) * T).sum(0), 1 / g) if g != 1 else (m * T).sum(0); out[..., 1] = heat * out[..., 0]; out[..., 2:] = its[0][1]; return out
def save(c, f, by=4): Image.fromarray(c).resize((c.shape[1] * by, c.shape[0] * by), 0).save(f)
if __name__ == '__main__':
    a = sys.argv; w, h = (int(a[4]), int(a[5])) if len(a) > 5 else (384, 216); lit = both(a[1], int(a[3]), w, h); c = paint(lit, int(a[3])); save(c, a[2]); m = np.sort(lit[..., 0].ravel()); print('thickness', *['%.2g' % m[int(m.size * q)] for q in (.01, .1, .25, .5, .75, .9, .99, .9991)], ' stars', int((lit[..., 2] > .25).sum()))
