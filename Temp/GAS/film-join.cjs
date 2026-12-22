/** GAS IS SPENT: what `film.cjs` drew (the whole galaxy in <folder>/0, a piece of it in <folder>/1), joined into one film with its words, and a sheet of stills. Needs ffmpeg. node Temp/GAS/film-join.cjs <folder> */
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const [folder] = process.argv.slice(2);
const [PX, BAND] = [4, 96];
const parts = [0, 1].map((n) => JSON.parse(fs.readFileSync(path.join(folder, String(n), 'words.json'), 'utf8')));
const { side, fps } = parts[0];
const TITLES = ['ONE GALAXY, FROM ABOVE', 'CLOSER, ROUND ITS SUNS'];
const font = 'fontfile=/usr/share/fonts/truetype/dejavu/DejaVuSansMono-Bold.ttf';
const text = (words, size, x, y, colour, when) => `drawtext=text='${words}':${font}:fontsize=${size}:fontcolor=${colour}:x=${x}:y=${y}${when ? `:enable='gte(t,${when[0].toFixed(3)})*lt(t,${when[1].toFixed(3)})'` : ''}`;
const runs = (said, of) => { const out = []; for (const row of said) { const v = of(row); if (out.length === 0 || out[out.length - 1][2] !== v) out.push([row[0], 0, v]); out[out.length - 1][1] = row[0] + 1 / fps - 0.001; } return out; };
const pc = (v) => `${Math.round(v * 100)}`;
const inputs = [0, 1].flatMap((n) => ['today', 'new'].flatMap((which) => ['-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', `${side}x${side}`, '-r', String(fps), '-i', path.join(folder, String(n), `${which}.raw`)]));
const half = side * PX;
const graph = parts.map((p, n) => [
  `[${2 * n}:v]scale=iw*${PX}:ih*${PX}:flags=neighbor[a${n}];[${2 * n + 1}:v]scale=iw*${PX}:ih*${PX}:flags=neighbor[b${n}];[a${n}][b${n}]hstack,pad=iw:ih+${BAND}:0:${BAND}:black,drawbox=x=${half - 2}:y=0:w=4:h=ih:color=white:t=fill`,
  text('TODAY', 44, 24, 26, 'white'), text('NEW', 44, half + 24, 26, 'white'), text(TITLES[n], 24, 220, 14, 'yellow'),
  ...runs(p.said, (r) => (r[1] < 0 ? 'BEFORE ITS FIRST LIGHT' : `${Math.floor(r[1])} MINUTES AFTER ITS FIRST LIGHT`)).map(([a, b, v]) => text(v, 24, 220, 52, 'white', [a, b])),
  ...runs(p.said, (r) => `GAS ${pc(r[2].gas)}  SUNS ${pc(r[2].suns)}  EMBERS ${pc(r[2].embers)}  ASH ${pc(r[2].ash)}`).map(([a, b, v]) => text(v, 26, half + 170, 36, 'white', [a, b])),
].join(',') + `[v${n}]`).join(';') + ';[v0][v1]concat=n=2:v=1:a=0,format=yuv420p[out]';
fs.writeFileSync(path.join(folder, 'graph.txt'), graph);
const film = path.join(folder, 'gas-is-spent.mp4');
execFileSync('ffmpeg', ['-y', '-loglevel', 'error', ...inputs, '-filter_complex_script', path.join(folder, 'graph.txt'), '-map', '[out]', '-c:v', 'libx264', '-profile:v', 'high', '-preset', 'slow', '-crf', '20', '-movflags', '+faststart', film], { stdio: 'inherit' });
const moments = [2.5, 6, 10, 15, parts[0].seconds + 3, parts[0].seconds + 7, parts[0].seconds + 12];
const stills = moments.map((t, i) => { const f = path.join(folder, `still-${i}.png`); execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-ss', String(t), '-i', film, '-frames:v', '1', f]); return f; });
execFileSync('ffmpeg', ['-y', '-loglevel', 'error', ...stills.flatMap((f) => ['-i', f]), '-filter_complex', `vstack=inputs=${stills.length}`, path.join(folder, 'sheet.png')], { stdio: 'inherit' });
for (const n of [0, 1]) for (const f of fs.readdirSync(path.join(folder, String(n)))) if (f.endsWith('.raw')) fs.rmSync(path.join(folder, String(n), f));
for (const f of stills) fs.rmSync(f);
console.log(`gas-is-spent.mp4: ${(fs.statSync(film).size / 1e6).toFixed(1)} MB, ${parts.reduce((a, p) => a + p.seconds, 0)} seconds`);
