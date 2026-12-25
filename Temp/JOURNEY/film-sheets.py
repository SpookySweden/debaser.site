# A film as sheets of pictures, to be looked at: python3 -I Temp/JOURNEY/film-sheets.py <film.mkv> <where to> <first second> <last second> [a second: 2] [across: 5]
# Each picture 320 x 180 with its second above it; every cell of the film's 480 x 270 is at two thirds.
import os, subprocess, sys
src, to, a, b = sys.argv[1], sys.argv[2], float(sys.argv[3]), float(sys.argv[4])
rate = float(sys.argv[5]) if len(sys.argv) > 5 else 2
across = int(sys.argv[6]) if len(sys.argv) > 6 else 5
os.makedirs(to, exist_ok=True)
text = "drawtext=text='%{pts\\:hms\\:" + str(a) + "}':x=4:y=2:fontsize=13:fontcolor=white:box=1:boxcolor=black"
subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-ss', str(a), '-t', str(b - a), '-i', src, '-vf', f'fps={rate},scale=320:180:flags=area,{text},tile={across}x6:padding=2:color=0x303036', os.path.join(to, f'{int(a):04d}-%02d.png')], check=True)
