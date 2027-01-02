/*
 * What one sees: today's page and this one on the same ride, for the lane's report.   node Temp/light-stays/show.cjs --age young [--nth 3] [--from 8] [--to 23] [--film] [--was origin/main]
 *   strip-<age>.png   every roll, today on the left, new on the right, cell for cell      film-<age>.mp4   the same way at a hand's pace, today above, new below (with ffmpeg)
 */
'use strict';
const fs = require('node:fs'), path = require('node:path'), { spawnSync } = require('node:child_process'), sharp = require('sharp'), { ride, ROOT } = { ...require('./ride.cjs'), ROOT: path.join(__dirname, '..', '..') };
const opt = (n, or) => { const i = process.argv.indexOf(`--${n}`); return i < 0 ? or : process.argv[i + 1]; }, age = opt('age', 'young'), was = opt('was', 'origin/main'), [from, to] = [Number(opt('from', 8)), Number(opt('to', 23))], out = path.join(ROOT, opt('out', 'docs/lanes/light-stays')), [w, h] = [600, 323], nth = opt('nth') === undefined ? undefined : Number(opt('nth')), name = `${age}${nth ?? ''}`;
const rgb = (px, ground) => { const b = Buffer.alloc(w * h * 3); for (let i = 0; i < w * h; i += 1) { const p = px[i] || ground; b[i * 3] = p & 255; b[i * 3 + 1] = (p >>> 8) & 255; b[i * 3 + 2] = (p >>> 16) & 255; } return b; };
(async () => {
  fs.mkdirSync(out, { recursive: true }); const film = process.argv.includes('--film'), sides = [], frames = [[], []];
  for (const [k, tree] of [was, undefined].entries()) {
    const pics = [];
    ride({ age, nth, tree, rolls: to, marks: false, set: (me) => { if (!film) return; const draw = me.draw; let n = 0; me.draw = () => { const r = draw(); if (me.filming) { n += 1; frames[k].push(rgb(me.px, me.ground)); } return r; }; }, each: (r, me) => { const n = r.says === 'whole' ? 0 : Number(r.says.split(' ')[1]); if (film && n >= from - 1) me.filming = true; if (n >= from) pics.push([r, rgb(me.px, me.ground)]); } });
    sides.push(pics);
  }
  if (film) {
    const raw = path.join(require('node:os').tmpdir(), `light-stays-${name}.rgb`), fd = fs.openSync(raw, 'w'); for (let n = 0; n < Math.min(frames[0].length, frames[1].length); n += 1) { fs.writeSync(fd, frames[0][n]); fs.writeSync(fd, frames[1][n]); } fs.closeSync(fd);
    const r = spawnSync('ffmpeg', ['-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', `${w}x${h * 2}`, '-r', '15', '-i', raw, '-vf', 'pad=ceil(iw/2)*2:ceil(ih/2)*2,scale=1200:-2:flags=neighbor', '-c:v', 'libx264', '-crf', '20', '-pix_fmt', 'yuv420p', path.join(out, `film-${name}.mp4`)], { encoding: 'utf8' }); fs.unlinkSync(raw); console.log(r.status === 0 ? `film-${name}.mp4: ${frames[0].length} pictures` : `no film: ${(r.error?.message ?? r.stderr).slice(-300)}`); return;
  }
  const foot = 20, parts = []; sides.forEach((pics, k) => pics.forEach(([r, b], n) => { const [left, top] = [k * (w + 6), n * (h + foot)]; parts.push({ input: b, raw: { width: w, height: h, channels: 3 }, left, top }, { input: Buffer.from(`<svg width="${w}" height="${foot}"><text x="4" y="15" font-family="Arial" font-size="13" fill="#f6c35e">${k ? 'new' : 'today'}, roll ${r.says.replace('in ', '')}: light ${r.mean.toFixed(1)}, ${r.lit.toFixed(0)} in 100 lit</text></svg>`), left, top: top + h }); }));
  const N = sides[0].length, half = Math.ceil(N / 2); for (const [q, a, b] of [['a', 0, half], ['b', half, N]]) await sharp({ create: { width: 2 * (w + 6), height: (b - a) * (h + foot), channels: 3, background: '#2a2833' } }).composite(parts.filter((p) => p.top >= a * (h + foot) && p.top < b * (h + foot)).map((p) => ({ ...p, top: p.top - a * (h + foot) }))).png({ compressionLevel: 9, palette: true, colours: 256, dither: 0 }).toFile(path.join(out, `strip-${name}-${q}.png`));
  console.log(`| roll | ${sides[0].map(([r]) => r.says.replace('in ', '')).join(' | ')} |`); for (const [k, pics] of sides.entries()) for (const what of ['mean', 'lit']) console.log(`| ${k ? 'new' : 'today'} ${what === 'mean' ? 'light' : 'lit'} | ${pics.map(([r]) => r[what].toFixed(what === 'mean' ? 1 : 0)).join(' | ')} |`);
})();
