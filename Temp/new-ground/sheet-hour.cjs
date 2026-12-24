// THE NEW GROUND, piece E: the sheet of stills beside the film: ten hours at one lake, on a near-black surround, with their names; and D3 beside E at noon and at evening.
//   node Temp/new-ground/sheet-hour.cjs outdir       hours-E.png, before-and-new-E.png
const { execFileSync, spawn } = require('node:child_process'), fs = require('node:fs'), path = require('node:path');
const out = process.argv[2], P = 'temperate:0:1.012:', L = 'temperate:0:1.006:';
const SHOTS = { 'a noon, our sun': P + '38/30', 'b ten degrees': P + '10/30', 'c sunset': P + '1/30', 'd after sunset': P + '-4/30', 'e night, no moon': P + '-14/30', 'f full moon': P + '-20/30;40/-40/1', 'g two suns, yellow and red': P + '20/60/1,20/-80/0.8/0.05', 'h red sun, day': P + '38/30@0.03', 'i red sun, evening': P + '3/30@0.03', 'j hot sun, day': P + '38/30@0.85' };
const PAIRS = { 'noon by the lake': L + '38/30', 'evening': L + '4/20', 'red sun': P + '38/30@0.03', 'full moon': P + '-20/30;40/-40/1' };
const tag = (s) => s.replace(/\W+/g, '_'), run = (dir, set, more) => new Promise((ok) => spawn(process.execPath, [path.join(__dirname, 'hour.cjs'), dir, ...Object.entries(set).map(([n, v]) => `${tag(n)}=${v}`), '--size', '384x216', '--zoom', '2', ...more], { stdio: 'inherit' }).on('exit', ok));
const FONT = ['/usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf', '/usr/share/fonts/truetype/liberation/LiberationMono-Regular.ttf'].find((f) => fs.existsSync(f));
const sheet = (files, names, cols, file) => { const n = files.length, inputs = files.flatMap((f) => ['-i', f]), label = (i) => `[${i}]pad=iw+24:ih+44:12:32:color=0x0a0a0d${FONT ? `,drawtext=fontfile=${FONT}:text='${names[i].replace(/[':,]/g, ' ')}':fontsize=18:fontcolor=0xc8c8d0:x=14:y=8` : ''}[v${i}]`; const w = 768 + 24, rows = files.map((_, i) => `${(i % cols) ? Array(i % cols).fill('w0').join('+') : '0'}_${Math.floor(i / cols) ? Array(Math.floor(i / cols)).fill('h0').join('+') : '0'}`); void w; execFileSync('ffmpeg', ['-y', '-v', 'error', ...inputs, '-filter_complex', `${files.map((_, i) => label(i)).join(';')};${files.map((_, i) => `[v${i}]`).join('')}xstack=inputs=${n}:layout=${rows.join('|')}:fill=0x0a0a0d`, '-frames:v', '1', file]); };
(async () => {
  const dir = path.join(out, 'shots'); fs.mkdirSync(dir, { recursive: true });
  await run(dir, SHOTS, []); await run(path.join(out, 'pairs'), PAIRS, ['--ways', 'D,new', '--side']);
  const a = Object.keys(SHOTS), b = Object.keys(PAIRS);
  sheet(a.map((n) => path.join(dir, `${tag(n)}.png`)), a.map((n) => n.slice(2)), 2, path.join(out, 'hours-E.png'));
  sheet(b.map((n) => path.join(out, 'pairs', `${tag(n)}.png`)), b.map((n) => `${n}   (left as it was in D3, right E)`), 1, path.join(out, 'before-and-new-E.png'));
})();
