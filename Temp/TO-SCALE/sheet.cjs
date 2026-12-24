/*
 * TO SCALE, the sheet: nine rows, TODAY · TRUE · TRUE BUT READABLE, two rows a picture, 1920 wide.
 *   node Temp/TO-SCALE/sheet.cjs <folder of .cells> <brown|black> <out folder>
 */
const fs = require('node:fs'), path = require('node:path'), sharp = require('sharp');
const [from, page, out] = process.argv.slice(2), [W, H, GAP] = [312, 176, 12], P = [W * 2, H * 2];
const ROWS = [
  ['web', '1. THE WHOLE WEB', 'A galaxy is a full bright dot. Great holes are discs.', 'A galaxy is thousands of times smaller than a dot: one faint dot. No hole is seen.', 'TOLD BY LIGHT ADDING UP: threads glow where galaxies crowd. A great hole is a spark.'],
  ['deep', '2. DEEP IN THE WEB', 'Galaxies as big as buttons, all round you.', 'Each is one faint dot. Almost nothing but dark.', 'TOLD BY A SMALL SOFT GLOW and four corner marks. The nearer the others, the brighter.'],
  ['galaxy', '3. A GALAXY, WHOLE', 'Its hole is a dark dot. Clouds are a tenth of its width.', 'The hole is far too small to see. Clouds are a hundredth of the width.', 'TOLD BY LIGHT CLIMBING to one point. Each cloud is a pink spark on its arm.'],
  ['heart', '4. FROM A STAR NEAR THE MIDDLE, LOOKING TO THE HEART', 'The great hole hangs close, with rings round it.', 'The hole is far under a dot. Nothing says where it is.', 'TOLD BY THE CROWD: fainter and finer suns, thicker and thicker, dust in front, to one far point.'],
  ['gulf', '5. THE GULF BETWEEN SUNS', 'Already honest.', 'The same.', 'The same: nothing needed.'],
  ['system', '6. A SYSTEM, FRAMED', 'Worlds are already under a dot from here.', 'Hardly changes. (Worlds are 9 times smaller, but you only see it close up.)', "TOLD BY EACH WORLD'S TRAIL: a dotted way round, brightest at the world, and a spark."],
  ['arrive', '7. ARRIVING AT A WORLD', '9 times too big against its sun.', 'Its true size, from the same place.', 'TOLD BY LIGHT: a bright day side, its air glowing round it, four corner marks.'],
  ['orbit', '8. LOW OVER A WORLD, 240 KM UP', 'Clouds hang above you: 11 times too high.', 'Clouds lie far below you.', 'TOLD BY SHADOW: each cloud has a bright edge, and lays its true shadow beside it.'],
  ['ground', '9. THE GROUND, FROM 92 KM UP', 'Mountains 5 times too tall.', 'Their true height: a low swell.', 'TOLD BY SUN AND SHADE: true height, but the slopes keep the strong shading of today.'],
];
const esc = (t) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;');
const wrap = (t, n) => { const lines = ['']; for (const word of t.split(' ')) { if (`${lines.at(-1)} ${word}`.trim().length > n) lines.push(''); lines[lines.length - 1] = `${lines.at(-1)} ${word}`.trim(); } return lines; };
const [TOP, NAME, CAP] = [78, 74, 124], ROW = NAME + P[1] + CAP;
(async () => {
  for (let f = 0; f * 2 < ROWS.length; f += 1) {
    const rows = ROWS.slice(f * 2, f * 2 + 2), tall = TOP + rows.length * ROW, over = [];
    let svg = '';
    const text = (x, y, size, t, ink = '#111111', bold = true) => { svg += `<text x="${x}" y="${y}" font-family="DejaVu Sans" font-weight="${bold ? 'bold' : 'normal'}" font-size="${size}" fill="${ink}">${esc(t)}</text>`; };
    svg += `<rect width="1920" height="${TOP}" fill="#111111"/>`;
    ['TODAY', 'TRUE', 'TRUE BUT READABLE'].forEach((t, n) => text(GAP + n * (P[0] + GAP), 55, 44, t, '#ffffff'));
    for (let r = 0; r < rows.length; r += 1) {
      const [place, name, ...says] = rows[r], y = TOP + r * ROW;
      text(GAP, y + 54, 42, name);
      for (let n = 0; n < 3; n += 1) {
        const x = GAP + n * (P[0] + GAP), b = fs.readFileSync(path.join(from, `${place}-${['today', 'true', 'readable'][n]}-${page}.cells`));
        for (let i = 3; i < b.length; i += 4) b[i] = 255;
        over.push({ input: await sharp(b, { raw: { width: W, height: H, channels: 4 } }).resize(P[0], P[1], { kernel: 'nearest' }).png().toBuffer(), left: x, top: y + NAME });
        const lines = wrap(says[n], 38);
        if (lines.length > 3) throw new Error(`too long under ${name}: ${says[n]}`);
        lines.forEach((line, k) => text(x, y + NAME + P[1] + 34 + k * 34, 25, line));
      }
    }
    const file = path.join(out, `sheet-${page}-${f + 1}.png`);
    await sharp({ create: { width: 1920, height: tall, channels: 3, background: '#ffffff' } }).composite([...over, { input: Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="1920" height="${tall}">${svg}</svg>`), left: 0, top: 0 }]).png({ compressionLevel: 9 }).toFile(file);
    console.log(file, `1920 x ${tall}`, `${(fs.statSync(file).size / 1024).toFixed(0)} KB`);
  }
})();
