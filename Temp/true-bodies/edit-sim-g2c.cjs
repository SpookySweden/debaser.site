// scratch (TRUE BODIES G2 step C): sim.ts `widenFree` (mine, beside `stretched`): a loose body's place in its system's drawing by the SUN law, lying on
// the sun where it touches. The one call line goes in STARFIELD's `freeInFrame` (they add it): `if (RATIOS.SUN !== 1) widenFree(state, j, b, at);`
const fs = require('node:fs');
const path = require('node:path');
const root = path.join(__dirname, '..', '..');
const file = path.join(root, 'app', 'lib', 'backdrops', 'starfieldplus', 'sim.ts');
let s = fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n');
const swap = (a, b) => { if (s.split(a).length !== 2) throw new Error('not exactly once: ' + a.slice(0, 90)); s = s.replace(a, b); };
swap("import { RATIOS, seen, type Ratios } from './stretch';", "import { RATIOS, seen, sunRamp, type Ratios } from './stretch';\nimport { seenNear, type Anchor } from './spheres';");
swap("/** G2: a dot of a planet's orbit, where the stretch draws it. */", `/** G2: the sun a loose body is drawn through (\`widenFree\`): kept, so nothing is made a body. */
const FREE_SUN: Anchor = { id: -1, at: { x: 0, y: 0, z: 0 }, drawn: { x: 0, y: 0, z: 0 }, radius: 0, reach: 0, sun: true };
const FREE_OFFSET: Vec = { x: 0, y: 0, z: 0 };
const FREE_OWN: Vec = { x: 0, y: 0, z: 0 };
const FREE_SPHERES: Anchor[] = [FREE_SUN];
/**
 * G2 THE TRUE SUN: where a loose body of system \`j\` (a crash, a thrown or fallen world; \`at\` its place in the galaxy's numbers, written back)
 * is drawn in the frame: its offset from its sun widened by the sun's ramp as the worlds' are (so it keeps among them), and, where it comes
 * within the sun's sphere, lying on the sun (a body falling in meets it; the widening alone would draw it 52 radii out). Only with SUN on;
 * the one call is in \`freeInFrame\` (\`if (RATIOS.SUN !== 1) widenFree(state, j, b, at);\`).
 */
function widenFree(state: StarState, j: number, b: Free, at: Vec): void {
  const system = state.systems[j];
  const off = state.sb.off;
  const size = state.drawnSize;
  const sx = system.x + off[j * 3], sy = system.y + off[j * 3 + 1], sz = system.z + off[j * 3 + 2];
  const dx = at.x - sx, dy = at.y - sy, dz = at.z - sz;
  const sunR = sunRadiusOf(state.sb, system, j) * size;
  const s = sunRamp(Math.sqrt(dx * dx + dy * dy + dz * dz), sunR, RATIOS.SUN);
  FREE_OWN.x = sx + dx * s;
  FREE_OWN.y = sy + dy * s;
  FREE_OWN.z = sz + dz * s;
  FREE_SUN.drawn.x = sx;
  FREE_SUN.drawn.y = sy;
  FREE_SUN.drawn.z = sz;
  FREE_SUN.radius = sunR;
  FREE_SUN.reach = sunR;
  FREE_OFFSET.x = dx;
  FREE_OFFSET.y = dy;
  FREE_OFFSET.z = dz;
  seenNear(FREE_OWN, FREE_OFFSET, b.r * size, -2, FREE_SPHERES, 1, at);
}
/** G2: a dot of a planet's orbit, where the stretch draws it. */`);
fs.writeFileSync(file, s);
