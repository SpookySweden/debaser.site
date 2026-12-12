// DIVE part 4's rest: each sky oval's tilt and flatness are the web's own (a giant and a dwarf round), 24 at most over 3 cells,
// light 0.6.
const fs = require('fs');
const edit = (f, pairs) => {
  let s = fs.readFileSync(f, 'utf8');
  const crlf = s.includes('\r\n');
  s = s.replace(/\r\n/g, '\n');
  for (const [a, b] of pairs) { if (s.split(a).length !== 2) throw new Error(f + ': not once: ' + a.slice(0, 80)); s = s.replace(a, () => b); }
  fs.writeFileSync(f, crlf ? s.replace(/\n/g, '\r\n') : s);
};

edit('app/lib/backdrops/cyclical/sim.ts', [[
`/** How many cells from its middle the web draws dot \`i\`'s oval at \`zoom\` (its long half). */
export const webHalfOf = (state: CyclicalState, i: number, zoom: number): number => {
  const z = Math.min(zoom, ZOOM.most);
  return smudgeRadius(z, traitsOf(state.cycle)[i]) * longOf(z) * (zoom > ZOOM.most ? zoom / ZOOM.most : 1);
};`,
`/** Dot \`i\`'s oval as the web draws it at \`zoom\` (\`shapeAt\`): its long half in cells, its short half against that, its tilt. */
export const webOvalOf = (state: CyclicalState, i: number, zoom: number): { half: number; flat: number; lean: number } => {
  const z = Math.min(zoom, ZOOM.most);
  const trait = traitsOf(state.cycle)[i];
  const r = smudgeRadius(z, trait) * (zoom > ZOOM.most ? zoom / ZOOM.most : 1);
  // Only a spiral is long and flat; a giant and a dwarf are round.
  const long = (trait & 3) === 1 ? longOf(z) : 1;
  return { half: r * long, flat: (trait & 3) === 1 ? SMUDGE.flat / long : 1, lean: (((trait >> 3) & 31) * Math.PI) / 32 };
};`]]);

edit('app/lib/backdrops/cyclical/dive.ts', [
  ['webHalfOf, webInkOf, ZOOM', 'webInkOf, webOvalOf, ZOOM'],
  ['(i) => webInkOf(cosmos, i), (i, zoom) => webHalfOf(cosmos, i, zoom));', '(i) => webInkOf(cosmos, i), (i, zoom) => webOvalOf(cosmos, i, zoom));'],
]);

edit('app/lib/backdrops/cyclical/websky.ts', [
  ["import { baseOf, liftsOf, openAt } from './lift';", "import { mix, pixel } from '../engine';\nimport { baseOf, liftsOf, openAt } from './lift';"],
  [`  /** The least half length an oval is given, in cells at the hand-over (smaller is a speck). */
  least: 0.6,
};`, `  /** The least half length an oval is given, in cells at the hand-over (smaller is a speck). */
  least: 0.6,
  /** Ovals longer than \`big\` cells (half length): at most \`bigMost\`, the biggest; the rest are drawn \`big\` long. */
  big: 3,
  bigMost: 24,
};`],
  [` * \`i\`; \`halfOf(i, zoom)\`: how many cells from its middle the web draws dot \`i\` at that zoom. Holes of the web are not in it.
 */
export function skyOf(cycle: Cycle, rails: RailState, dot: number, web: SkyWeb, camera: SkyCamera, inkOf: (i: number) => number, halfOf: (i: number, zoom: number) => number): SkyGalaxy[] {`,
` * \`i\`; \`ovalOf(i, zoom)\`: dot \`i\`'s oval as the web draws it at that zoom (long half in cells, short against long, tilt).
 * Holes of the web are not in it.
 */
export function skyOf(cycle: Cycle, rails: RailState, dot: number, web: SkyWeb, camera: SkyCamera, inkOf: (i: number) => number, ovalOf: (i: number, zoom: number) => { half: number; flat: number; lean: number }): SkyGalaxy[] {`],
  [`  const out: SkyGalaxy[] = [];
  for (const { i } of near.slice(0, WEBSKY.most)) {`, `  const out: SkyGalaxy[] = [];
  const halves: number[] = [];
  const black = pixel(0, 0, 0);
  for (const { i } of near.slice(0, WEBSKY.most)) {`],
  [`    // Its size as the web drew it from there: \`half\` cells at its own zoom, at its depth along the view.
    const zoom = z > 0 ? 1 / z : 0;
    const half = Math.max(WEBSKY.least, zoom > 0 ? halfOf(i, zoom) : WEBSKY.least);
    const depth = Math.abs(ahead) / length;
    out.push({
      x: wx, y: wy, z: wz,
      size: (half * Math.max(depth, 0.05)) / camera.focal,
      flat: 0.3 + (hash(i, 91, 5) / 4294967296) * 0.5,
      lean: (hash(i, 91, 6) / 4294967296) * Math.PI,
      tone: hash(i, 91, 7) / 4294967296,
      ink: inkOf(i),
      dot: i,
    });
  }
  return out;`, `    // Its size, flatness and tilt as the web drew it from there: \`half\` cells at its own zoom, at its depth along the view.
    const zoom = z > 0 ? 1 / z : 0;
    const oval = zoom > 0 ? ovalOf(i, zoom) : { half: WEBSKY.least, flat: 1, lean: 0 };
    const half = Math.max(WEBSKY.least, oval.half);
    const depth = Math.max(Math.abs(ahead) / length, 0.05);
    halves.push(half);
    out.push({
      x: wx, y: wy, z: wz,
      size: (half * depth) / camera.focal,
      flat: oval.flat,
      lean: oval.lean,
      tone: hash(i, 91, 7) / 4294967296,
      ink: mix(black, inkOf(i), WEBSKY.light),
      dot: i,
    });
  }
  // The budget: the biggest \`bigMost\` keep their size; any other over \`big\` cells is drawn \`big\` long.
  const order = out.map((_, k) => k).sort((a, b) => halves[b] - halves[a]);
  for (let n = WEBSKY.bigMost; n < order.length; n += 1) {
    const k = order[n];
    if (halves[k] > WEBSKY.big) out[k].size *= WEBSKY.big / halves[k];
  }
  return out;`],
]);
console.log('ok');
