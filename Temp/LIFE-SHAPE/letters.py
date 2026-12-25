# Plain letters for the films, as one list of light: python3 letters.py out.bin size ; a line for each character: code, width, height, then bytes
import sys, glob, struct
from PIL import Image, ImageDraw, ImageFont
f = ImageFont.truetype((glob.glob('/usr/share/fonts/**/*Sans-Bold.ttf', recursive=True))[0], int(sys.argv[2])); out = b''; h = f.getbbox('Ag')[3] + 4
for c in range(32, 91):
    w = max(1, int(f.getlength(chr(c)) + 0.5)); im = Image.new('L', (w, h), 0); ImageDraw.Draw(im).text((0, 0), chr(c), 255, font=f); out += struct.pack('<HHH', c, w, h) + im.tobytes()
open(sys.argv[1], 'wb').write(out)
