// SHATTERED WORLDS: Luke's pictures, as JPGs, into docs/lanes/worlds-shattered/. node Temp/shattered-pictures.cjs
const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');
const sharp = require('sharp');
const out = path.join(__dirname, 'eye-out');
const to = path.join(__dirname, '..', 'docs', 'lanes', 'worlds-shattered');
const run = (...args) => new Promise((ok, no) => { const p = spawn(process.execPath, [path.join(__dirname, 'shattered-draw.cjs'), ...args], { stdio: 'inherit' }); p.on('exit', (c) => (c === 0 ? ok() : no(new Error(args.join(' '))))); });
async function join(files, across, name) {
  const { width: w, height: h } = await sharp(files[0]).metadata();
  const rows = Math.ceil(files.length / across);
  await sharp({ create: { width: w * across, height: h * rows, channels: 3, background: '#101010' } })
    .composite(files.map((f, n) => ({ input: f, left: (n % across) * w, top: Math.floor(n / across) * h }))).jpeg({ quality: 88 }).toFile(path.join(to, name));
  console.log(name, w * across, h * rows);
}
(async () => {
  fs.mkdirSync(out, { recursive: true });
  const f = (n) => path.join(out, n);
  for (const old of fs.readdirSync(out)) if (old.startsWith('all-')) fs.unlinkSync(f(old));
  await Promise.all([run('shattered', f('k-1.png'), 's12p0'), run('temperate', f('k-2.png')), run('volcanic', f('k-3.png')), run('shattered', f('k-4.png'), 's11p1')]);
  await Promise.all([run('shattered', f('k-5.png'), 's237p1'), run('clear', f('k-6.png')), ...[0, 1, 2].map((n) => run('all', f('all'), String(n), '3'))]);
  await join([f('k-1.png'), f('k-2.png'), f('k-3.png')], 3, '1-beside-temperate-and-volcanic.jpg');
  await join([f('k-4.png'), f('k-5.png')], 2, '2-two-more-shattered.jpg');
  await join([f('k-6.png')], 1, '4-slabs-with-the-clouds-off.jpg');
  const num = (s) => { const m = /s(\d+)p(\d+)/.exec(s); return m[1] * 100 + +m[2]; };
  await join(fs.readdirSync(out).filter((n) => n.startsWith('all-')).sort((a, b) => num(a) - num(b)).map(f), 3, '3-all-of-them-from-orbit.jpg');
})();
