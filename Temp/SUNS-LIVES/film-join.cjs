/** The parts joined into one film with its words large, and a sheet. node Temp/SUNS-LIVES/film-join.cjs <folder of parts> <out.mp4> [shots,] (SERVER: C:\DEBASER-TOOLS ffmpeg) */
const { spawn } = require('node:child_process'), fs = require('node:fs'), path = require('node:path'), zlib = require('node:zlib');
const [folder, out, only = 'far,among,ring,world,bare,dark,old'] = process.argv.slice(2);
const FF = process.env.FFMPEG || (process.platform === 'linux' ? 'ffmpeg' : 'C:/DEBASER-TOOLS/ffmpeg/bin/ffmpeg.exe');
const [W, H, FPS] = [480, 270, 30];
const TITLES = { rollring: () => 'WHAT A SUN LIKE OURS LEAVES: OUT TO ITS GALAXY, AND BACK', rollblast: () => 'WHAT A BLAST LEAVES: OUT TO ITS GALAXY, AND BACK', life: (j) => `THE WHOLE LIFE OF A SUN LIKE OURS (${j.name})`, home: 'ITS GALAXY, YOUNG: EACH BRIGHT POINT A GREAT SUN, WITH SUCH A LIFE', heart: 'NEARER: THE GREAT ONES, AND THE MANY SMALL ONES BORN WITH THEM', far: 'A YOUNG GALAXY: EACH BRIGHT POINT IS A GREAT SUN', among: 'NEARER', old: 'THE SAME GALAXY, OLD', ring: (j) => `A SUN ${j.mass.toFixed(1)} TIMES AS HEAVY AS OURS`, world: 'THE SAME SUN, FROM ONE OF ITS WORLDS', bare: (j) => `ONE ${j.mass.toFixed(0)} TIMES AS HEAVY AS OURS`, dark: (j) => `ONE ${j.mass.toFixed(0)} TIMES AS HEAVY, BORN OF CLEAN GAS`, blast: (j) => `ONE ${j.mass.toFixed(0)} TIMES AS HEAVY` };
const shots = only.split(',').map((s) => { const files = fs.readdirSync(folder).filter((f) => new RegExp(`^${s}-\\d+\\.gz$`).test(f)).sort((a, b) => parseInt(a.slice(s.length + 1)) - parseInt(b.slice(s.length + 1))); const parts = files.map((f) => JSON.parse(fs.readFileSync(path.join(folder, f.replace('.gz', '.json')), 'utf8'))); return { s, files, title: typeof TITLES[s] === 'string' ? TITLES[s] : TITLES[s](parts[0]), words: parts.flatMap((p) => p.words) }; });
const font = process.platform === 'linux' ? 'fontfile=/usr/share/fonts/truetype/dejavu/DejaVuSansMono-Bold.ttf' : "fontfile='C\\:/Windows/Fonts/consolab.ttf'";
const clean = (t) => t.replace(/[:']/g, (c) => `\\${c}`).replace(/,/g, '\\,');
const text = (t, size, x, y, colour, a, b) => `drawtext=${font}:text='${clean(t)}':fontsize=${size}:fontcolor=${colour}:borderw=5:bordercolor=black@0.85:x=${x}:y=${y}:enable='gte(t,${a.toFixed(3)})*lt(t,${b.toFixed(3)})'`;
const draws = []; let at = 0;
for (const q of shots) {
  const long = q.words.length / FPS;
  draws.push(text(q.title, 46, 36, 28, '#ffe14d', at, at + long));
  const runs = (of) => { const list = []; q.words.forEach((w, k) => { const v = of(w); if (list.length === 0 || list[list.length - 1][0] !== v) list.push([v, k, k]); list[list.length - 1][2] = k + 1; }); return list; };
  for (const [v, a, b] of runs((w) => w[2])) if (v) draws.push(text(v, 58, 36, 'h-100', 'white', at + a / FPS, at + b / FPS));
  for (const [v, a, b] of runs((w) => `MINUTE ${Math.floor(w[1] / 20)}`)) draws.push(text(v, 40, 'w-tw-36', 'h-84', '#d8d0c0', at + a / FPS, at + b / FPS));
  at += long;
}
fs.writeFileSync(path.join(folder, 'graph.txt'), `scale=1920:1080:flags=neighbor,${draws.join(',')},format=yuv420p`);
const ff = spawn(FF, ['-y', '-v', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', `${W}x${H}`, '-r', String(FPS), '-i', '-', process.platform === 'linux' ? '-filter_script:v' : '-/filter:v', path.join(folder, 'graph.txt'), '-threads', '4', '-c:v', 'libx264', '-profile:v', 'high', '-preset', process.env.PRESET || 'veryfast', '-crf', '19', '-maxrate', '9000k', '-bufsize', '18000k', '-movflags', '+faststart', out], { stdio: ['pipe', 'inherit', 'inherit'] });
(async () => { for (const q of shots) for (const f of q.files) for await (const c of fs.createReadStream(path.join(folder, f)).pipe(zlib.createGunzip())) if (!ff.stdin.write(c)) await new Promise((r) => ff.stdin.once('drain', r)); ff.stdin.end(); })();
ff.on('close', (code) => { console.log(`${out}: ${at.toFixed(1)} s, ${code === 0 ? (fs.statSync(out).size / 1e6).toFixed(1) + ' MB' : 'failed'}`); process.exitCode = code; });
