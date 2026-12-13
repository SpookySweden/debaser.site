const fs = require('fs');
const f = 'scripts/drive-cyclical.cjs';
let s = fs.readFileSync(f, 'utf8').replace(/\r\n/g, '\n');
const a0 = s.indexOf('  // The brightest lit cells of the background');
const a1 = s.indexOf('    cells.sort((a, b) => b.light - a.light);', a0);
if (a0 < 0 || a1 < 0) throw new Error('find');
const end = '    cells.sort((a, b) => b.light - a.light);\n';
s = s.slice(0, a0) + `  // Where a black hole's disc is in the background's own frame, as points to rest the pointer on: the label answers inside a
  // hole's disc (a knot or a galaxy too), and a disc is pure black on the ground, so the middles of the blackest blocks (5 by 5
  // cells all black) are tried first, each 60 pixels or more from the others, off the top and bottom bands. (The brightest
  // cells were the rings round the holes and the HOME marker, tens of pixels off any disc: diagnosed 2026-12-13.)
  const litSpots = async (page) => {
    const file = path.join(SHOTS, 'cyclical-hover-spots.png');
    const size = page.viewportSize();
    await backdropCells(page, { x: 0, y: 0, width: size.width, height: size.height }, file);
    const shot = readPng(file);
    fs.rmSync(file, { force: true });
    const black = (x, y) => {
      const at = (y * shot.width + x) * shot.channels;
      return shot.pixels[at] + shot.pixels[at + 1] + shot.pixels[at + 2] < 24;
    };
    const cells = [];
    for (let y = 120; y < shot.height - 120; y += 4) {
      for (let x = 40; x < shot.width - 40; x += 4) {
        let dark = 0;
        for (let oy = -16; oy <= 16; oy += 4) for (let ox = -16; ox <= 16; ox += 4) if (black(x + ox, y + oy)) dark += 1;
        let core = true;
        for (let oy = -8; oy <= 8 && core; oy += 4) for (let ox = -8; ox <= 8 && core; ox += 4) core = black(x + ox, y + oy);
        if (core) cells.push({ x, y, light: dark });
      }
    }
` + s.slice(a1);
fs.writeFileSync(f, s.replace(/\n/g, '\r\n'));
console.log('ok');
