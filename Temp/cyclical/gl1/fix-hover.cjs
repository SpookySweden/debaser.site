// drive-cyclical: the hover rests on a point taken from the frame's own dots (the brightest lit cells, a few tried), not a
// fixed pixel: at home zoom the label says something only over a hole, a knot or a galaxy, which a fixed pixel finds in 3-4
// cycles of 16 (diagnosed 2026-12-13).
const fs = require('fs');
const f = 'scripts/drive-cyclical.cjs';
let s = fs.readFileSync(f, 'utf8').replace(/\r\n/g, '\n');
const r = (a, b) => { if (s.split(a).length !== 2) throw new Error(a.slice(0, 80)); s = s.replace(a, b); };
r(`      await page.mouse.move(640, 280);
      await sleep(1500);
      const rested = (await seen()).hover;`,
`      // (Where to rest: the brightest of the frame's own lit cells, a few tried, each far from the last, until one is a hole, a
      // knot or a galaxy. A fixed pixel found something in 3 or 4 cycles of 16.)
      const spots = await litSpots(page);
      let rested = null;
      let restAt = null;
      for (const spot of spots) {
        await page.mouse.move(spot.x, spot.y);
        await sleep(1500);
        rested = (await seen()).hover;
        if (rested !== null && rested.trim().length > 0) {
          restAt = spot;
          break;
        }
      }
      console.log(\`      the hover rests at \${restAt === null ? 'none' : \`\${restAt.x},\${restAt.y}\`} of \${spots.length} lit spots tried: \${rested}\`);`);
r(`  const whole = async (page, name) => {`, `  // The brightest lit cells of the background's own frame, as points to rest the pointer on: at most 10, each 60 pixels or
  // more from the others, kept off the top and bottom bands (the banner, the player).
  const litSpots = async (page) => {
    const file = path.join(SHOTS, 'cyclical-hover-spots.png');
    const size = page.viewportSize();
    await backdropCells(page, { x: 0, y: 0, width: size.width, height: size.height }, file);
    const shot = readPng(file);
    fs.rmSync(file, { force: true });
    const cells = [];
    for (let y = 120; y < shot.height - 120; y += 4) {
      for (let x = 40; x < shot.width - 40; x += 4) {
        const at = (y * shot.width + x) * shot.channels;
        const light = shot.pixels[at] + shot.pixels[at + 1] + shot.pixels[at + 2];
        if (light >= 60) cells.push({ x, y, light });
      }
    }
    cells.sort((a, b) => b.light - a.light);
    const picked = [];
    for (const c of cells) {
      if (picked.every((p) => Math.hypot(p.x - c.x, p.y - c.y) >= 60)) picked.push({ x: c.x + 2, y: c.y + 2 });
      if (picked.length >= 10) break;
    }
    return picked;
  };
  const whole = async (page, name) => {`);
if (!s.includes("require('./png-read.cjs')")) r("  const { backdropCells } = require('./backdrop-pixels.cjs');", "  const { backdropCells } = require('./backdrop-pixels.cjs');\n  const { readPng } = require('./png-read.cjs');");
fs.writeFileSync(f, s.replace(/\n/g, '\r\n'));
console.log('ok');
