/** SUNS LIVE AND DIE: the parts `film.cjs` drew, joined into one film with its words, a sheet of stills and a strip. Needs ffmpeg. node Temp/SUNS/film-join.cjs <folder> */
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const [PW, PH, PX, FPS, BAND] = [240, 250, 4, 30, 80];
const [folder] = process.argv.slice(2);
{
  const parts = [0, 1, 2].map((n) => JSON.parse(fs.readFileSync(path.join(folder, `${n}.json`), 'utf8')));
  const font = 'fontfile=/usr/share/fonts/truetype/dejavu/DejaVuSansMono-Bold.ttf';
  const text = (words, size, x, y, colour, when) => `drawtext=text='${words}':${font}:fontsize=${size}:fontcolor=${colour}:x=${x}:y=${y}${when ? `:enable='gte(t,${when[0].toFixed(3)})*lt(t,${when[1].toFixed(3)})'` : ''}`;
  const runs = (words, of) => { const out = []; for (const row of words) { const v = of(row); if (out.length === 0 || out[out.length - 1][2] !== v) out.push([row[0], 0, v]); out[out.length - 1][1] = row[0] + 1 / FPS + 0.001; } return out; };
  const inputs = [0, 1, 2].flatMap((n) => ['today', 'new'].flatMap((which) => ['-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', `${PW}x${PH}`, '-r', String(FPS), '-i', path.join(folder, `${n}-${which}.raw`)]));
  const graph = parts.map((p, n) => [
    `[${2 * n}:v]scale=iw*${PX}:ih*${PX}:flags=neighbor[a${n}];[${2 * n + 1}:v]scale=iw*${PX}:ih*${PX}:flags=neighbor[b${n}];[a${n}][b${n}]hstack,pad=iw:ih+${BAND}:0:${BAND}:black,drawbox=x=958:y=0:w=4:h=ih:color=white:t=fill`,
    text('TODAY', 44, 24, 18, 'white'), text('NEW', 44, 984, 18, 'white'), text(p.title, 30, '1920-24-tw', 6, 'yellow'),
    ...runs(p.words, (r) => `MINUTE ${Math.floor(r[1])}`).map(([a, b, v]) => text(v, 30, 640, 26, 'white', [a, b])),
    ...runs(p.words, (r) => r[2]).filter((r) => r[2] !== '').map(([a, b, v]) => text(v, 30, '1920-24-tw', 42, 'white', [a, b])),
  ].join(',') + `[v${n}]`).join(';') + ';[v0][v1][v2]concat=n=3:v=1:a=0,format=yuv420p[out]';
  fs.writeFileSync(path.join(folder, 'graph.txt'), graph);
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', ...inputs, '-filter_complex', graph, '-map', '[out]', '-c:v', 'libx264', '-profile:v', 'high', '-level', '4.1', '-preset', 'slow', '-crf', '20', '-maxrate', '4500k', '-bufsize', '9000k', '-movflags', '+faststart', path.join(folder, 'suns.mp4')], { stdio: 'inherit' });
  // The sheet: six moments, one under the other.
  const starts = [0, parts[0].secs, parts[0].secs + parts[1].secs];
  const moments = [starts[0] + 3, starts[0] + 8.3, starts[0] + 12.8, starts[1] + 3, starts[1] + 7.32, starts[2] + 2, starts[2] + 12];
  const stills = moments.map((t, i) => { const f = path.join(folder, `still-${i}.png`); execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-ss', String(t), '-i', path.join(folder, 'suns.mp4'), '-frames:v', '1', f]); return f; });
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', ...stills.flatMap((f) => ['-i', f]), '-filter_complex', `vstack=inputs=${stills.length}`, path.join(folder, 'sheet.png')], { stdio: 'inherit' });
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', path.join(folder, 'suns.mp4'), '-vf', 'fps=1.5,scale=480:-1:flags=area,tile=6x11', '-frames:v', '1', path.join(folder, 'strip.png')], { stdio: 'inherit' });
  for (const f of fs.readdirSync(folder)) if (f.endsWith('.raw')) fs.rmSync(path.join(folder, f));
  console.log(`suns.mp4: ${(fs.statSync(path.join(folder, 'suns.mp4')).size / 1e6).toFixed(1)} MB, ${parts.reduce((a, p) => a + p.secs, 0)} seconds`);
}
// The swelling of each sun, two pictures a second: does it come up over seconds?
for (const [name, at] of [['swell-one', 3.8], ['swell-two', 18.4]]) execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-ss', String(at), '-i', path.join(folder, 'suns.mp4'), '-vf', 'crop=958:1000:962:80,fps=2,scale=320:-1:flags=area,tile=6x2', '-frames:v', '1', path.join(folder, `${name}.png`)], { stdio: 'inherit' });
