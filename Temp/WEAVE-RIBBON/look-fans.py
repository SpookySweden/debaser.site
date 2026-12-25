"""The found fans as bare dots, laid as the picture will be (along from left to right and up by 20 degrees, seen from the fan's side): does the rule find what an eye calls a fan? python3 look-fans.py <out.png> <how many>"""
import sys, json, numpy as np
from scipy.ndimage import gaussian_filter
from PIL import Image, ImageDraw
F = json.load(open('fans.json'))[:int(sys.argv[2])]; W, H_ = 384, 216; im = Image.new('L', (4*(W+6), -(-len(F)//4)*(H_+6))); d_ = ImageDraw.Draw(im)
def ways(f): al, ah = np.array(f['along']), np.array(f['side']); al = al-ah*(al@ah); al /= np.linalg.norm(al); dn = np.cross(ah, al); t = np.deg2rad(20); return al*np.cos(t)+dn*np.sin(t), dn*np.cos(t)-al*np.sin(t), ah
if __name__ == '__main__':
    for n, f in enumerate(F):
        d = f"webs/p{f['web']}/n3"; X = (np.fromfile(d+'/dots.f32', 'f4').reshape(-1, 4)[:, :3]+np.array(json.load(open(d+'/web.json'))['runs'][-1]['middle'])-f['at'])*64; r, dn, ah = ways(f); X = X[np.abs(X@ah) < .25]; h, _, _ = np.histogram2d(X@dn, X@r, bins=[108, 192], range=[[-.28125, .28125], [-.5, .5]]); h = gaussian_filter(h, .8); g = np.clip(np.log2(h+.15)+2.7, 0, 9)/9*255
        x, y = n % 4*(W+6), n//4*(H_+6); im.paste(Image.fromarray(g.astype('u1')).resize((W, H_), 0), (x, y)); d_.text((x+4, y+2), f"{n}: p{f['web']} opens {f['opens']} knot {f['knot']}", 255)
    im.save(sys.argv[1])
