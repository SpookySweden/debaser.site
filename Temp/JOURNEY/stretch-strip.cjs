// THE JOURNEY, a stretch ridden by itself (ride.cjs --part stretch): its strip, its numbers and its stills beside a ride.
//   node Temp/JOURNEY/stretch-strip.cjs <folder of the part> <the ride's folder> <name>      makes <name>-1.png ..., <name>.tsv and <name>-stills/
const fs = require('node:fs'), path = require('node:path'), sharp = require('sharp');
const [from, to, name] = process.argv.slice(2), { stills } = JSON.parse(fs.readFileSync(path.join(from, 'stretch', 'part.json'), 'utf8')), [W, H] = [600, 323];
(async () => {
  const keep = path.join(to, `${name}-stills`), rows = ['still\tdistance\tlit\tlight\tof the one before\tcounted\twaited\tmissing\tmemory'], tiles = []; let was = null, black = 0;
  fs.mkdirSync(keep, { recursive: true });
  for (const [i, s] of stills.entries()) {
    const f = path.join(from, 'stretch', s.file), a = await sharp(f).removeAlpha().raw().toBuffer(); let n = 0, light = 0;
    for (let k = 0; k < a.length; k += 3) { const v = 0.3 * a[k] + 0.59 * a[k + 1] + 0.11 * a[k + 2]; light += v; if (v > 24) n += 1; }
    const lit = (100 * n) / (W * H), mean = light / (W * H), counted = [lit < 3 ? 'black' : '', s.late ? 'LATE' : ''].filter(Boolean).join(' '); if (lit < 3) black += 1;
    rows.push([i, s.far, lit.toFixed(1), mean.toFixed(1), was === null ? '' : (mean / was).toFixed(2), counted, (s.waited / 1000).toFixed(1), s.late ?? '', s.mb].join('\t')); was = mean;
    fs.copyFileSync(f, path.join(keep, `${String(i).padStart(3, '0')}.webp`));
    tiles.push([{ input: Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="320" height="20" font-family="DejaVu Sans, Arial, sans-serif"><text x="6" y="14" font-size="11" fill="#fff">${i}  ${s.far}; ${lit.toFixed(1)} lit ${counted}</text></svg>`), left: 0, top: 0 }, { input: await sharp(f).resize(312, 168).png().toBuffer(), left: 4, top: 20 }]);
  }
  for (let s = 0; s * 40 < tiles.length; s += 1) { const its = tiles.slice(s * 40, s * 40 + 40); await sharp({ create: { width: 1600, height: Math.ceil(its.length / 5) * 192, channels: 3, background: '#26262b' } }).composite(its.flatMap((t, i) => t.map((o) => ({ ...o, left: (i % 5) * 320 + o.left, top: Math.floor(i / 5) * 192 + o.top })))).png({ palette: true, colours: 128 }).toFile(path.join(to, `${name}-${s + 1}.png`)); }
  fs.writeFileSync(path.join(to, `${name}.tsv`), rows.join('\n') + '\n');
  console.log(name, stills.length, 'stills,', black, 'black');
})();
