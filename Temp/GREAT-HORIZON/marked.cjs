/*
 * What clips 4 and 5 show, told apart: the same pictures dimmed, every far galaxy in them marked by a yellow square (on the rim of the patch: an orange one). Large words.
 *   node Temp/GREAT-HORIZON/marked.cjs <left checkout> <out.png> --turn 0 --at 36,42,45,48
 */
'use strict';
const fs = require('node:fs');
const { SKY, HERE, clock, shown } = require('./side.cjs');
const { inside } = require('./inside.cjs');
const { letter } = require('./still.cjs');
const arg = (name, or) => (process.argv.includes(`--${name}`) ? process.argv[process.argv.indexOf(`--${name}`) + 1] : or);
const [LEFT, OUT] = process.argv.slice(2);
const at = arg('at', '36,42,45,48').split(',').map(Number);
/** Every cell a far galaxy is put on, told as it is drawn. */
const planted = (file, source) => {
  if (!file.endsWith('starfieldplus/nightsky.ts')) return source;
  const told = source.replace(/( {2}for \(const g of look\.real \?\? \[\]\) \{\n)/, '  const FAR = ((globalThis as any).__far = [] as number[]);\n$1').replace(/drawn \+= 1;/g, 'drawn += 1; FAR.push(cell);');
  if (told.split('FAR.push(cell)').length !== 3 || !told.includes('__far = ')) throw new Error('nightsky.ts: the far galaxies are drawn elsewhere now');
  return told;
};
const sides = [LEFT, HERE].map((dir) => inside(dir, { n: 420, from: at[0] / 60, turn: Number(arg('turn', 0)), planted }));
const [w, h, GAP, by] = [SKY.w, SKY.tall, 4, 2];
const row = 2 * w + GAP;
const tall = at.length * (h + 34);
const all = new Uint32Array(row * tall).fill(0xff202020);
const words = [['LEFT: LIVE NOW', 16, 12, 36, 'white'], ['RIGHT: FROM ONE SIDE', 'w-tw-16', 12, 36, 'white'], ['EACH SQUARE IS A FAR GALAXY', 16, 60, 30, '0xFFD82C']];
at.forEach((m, r) => {
  const top = r * (h + 34);
  const counts = sides.map((s, j) => {
    for (let k = 20; k >= 0; k -= 1) s.at(m / 60 - k / 9000, null);
    const far = [...globalThis.__far];
    const px = shown(s.px);
    for (let y = 0; y < h; y += 1) for (let x = 0; x < w; x += 1) { const p = px[y * w + x] || s.GROUND; all[(top + 34 + y) * row + j * (w + GAP) + x] = (0xff000000 | ((((p >>> 16) & 255) * 0.45) << 16) | ((((p >>> 8) & 255) * 0.45) << 8) | ((p & 255) * 0.45)) >>> 0; }
    let seen = 0;
    for (const cell of far) {
      const [x, y] = [cell % w, Math.floor(cell / w) - SKY.top];
      if (y < 0 || y >= h) continue;
      seen += 1;
      for (let dy = -2; dy <= 2; dy += 1) for (let dx = -2; dx <= 2; dx += 1) if (Math.max(Math.abs(dx), Math.abs(dy)) === 2 && x + dx >= 0 && x + dx < w && y + dy >= 0 && y + dy < h) all[(top + 34 + y + dy) * row + j * (w + GAP) + x + dx] = 0xff2cd8ff;
    }
    return seen;
  });
  words.push([clock(m / 60), '(w-tw)/2', 104 + top * by + 8, 56, '0xFFD82C'], [`${counts[0]} FAR GALAXIES`, 16, 104 + top * by + 18, 36, 'white'], [`${counts[1]} FAR GALAXIES`, 'w-tw-16', 104 + top * by + 18, 36, 'white']);
  console.log(clock(m / 60), counts.join(' '));
});
sides[0].png(`${OUT}.tmp.png`, all, row, tall, by);
letter(`${OUT}.tmp.png`, OUT, words, 104);
fs.rmSync(`${OUT}.tmp.png`);
