// Only on GitHub: tells at each choice of the wheel what it thought was under the pointer (road.ts `choose`). node Temp/NEAR-WAYS/why.cjs
const fs = require('node:fs'); if (process.env.FLEET !== '1') process.exit(1);
const f = 'app/lib/backdrops/cyclical/road.ts', t = fs.readFileSync(f, 'utf8').replace(/\r\n/g, '\n'), head = 'function choose(galaxy: StarState, visit: Visit, values: Values, x: number, y: number): void {\n';
if (t.split(head).length !== 2) throw new Error('choose has moved');
fs.writeFileSync(f, t.replace(head, () => `${head}  {
    cellOf(galaxyCam(galaxy), sunAt(galaxy, visit.system), galaxy.w, galaxy.h);
    const here = sunHere(galaxy, visit.system);
    (((globalThis as unknown as { __why?: unknown[] }).__why ??= []) as unknown[]).push([visit.system, 'zoom', visit.zoom, 'pointer', x, y, 'sun', seen.sx, seen.sy, seen.depth, 'spot', visit.spot !== undefined, 'heart', visit.heart !== undefined, 'band', bandNow.goal, bandNow.lit, bandNow.seam, 'rays', SUN_TOLD.rays, 'gone', gone(galaxy.sb, visit.system), 'light', here?.light, here?.dust, 'near', nearBy(galaxy, visit.system), 'keeps', keepsSun(galaxy, visit, values, x, y), 'under', sunUnder(galaxy, values, x, y, ROAD.sun)].map((q) => (typeof q === 'number' ? Number(q.toPrecision(4)) : q)));
  }
`));
