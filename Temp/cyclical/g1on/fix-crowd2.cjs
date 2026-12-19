// G1 gear-on red, check-cyclical-crowd-hookup claim 3 ("out of sight, its crowd is put down"): `cellsOf` measured a system's
// size on the screen from its sun's galaxy place against `state.camera`, which with the star gulf on is in the frame's numbers
// (systems STARS times as far apart). It now asks the one shared projection helper (`inFrameOf`, coordinator-1218's rule 2) where
// the frame draws that sun first. Gear off, or the followed system: the place as it is, so nothing changes there.
const fs = require('fs');
const path = require('path');
const f = path.join(__dirname, '..', '..', '..', 'app', 'lib', 'backdrops', 'cyclical', 'crowd', 'hookup.ts');
const raw = fs.readFileSync(f, 'utf8');
const crlf = raw.includes('\r\n');
let s = raw.replace(/\r\n/g, '\n');
const rep = (a, b) => {
  if (s.split(a).length !== 2) throw new Error(`no fit: ${a.slice(0, 80)}`);
  s = s.replace(a, () => b);
};
rep("import { simTime, type StarDots, type StarState } from '../../starfieldplus/sim';", "import { inFrameOf, simTime, type StarDots, type StarState } from '../../starfieldplus/sim';");
rep(
  'const where: Projected = { sx: 0, sy: 0, depth: 0 };\n',
  'const where: Projected = { sx: 0, sy: 0, depth: 0 };\nconst framed = { x: 0, y: 0, z: 0 };\n',
);
rep(
  '  const { reach } = galaxy.systems[k];\n  const far = Math.hypot(x - camera.x, y - camera.y, z - camera.z);',
  '  const { reach } = galaxy.systems[k];\n  // (G1: the sun where the frame draws it, its system at today\'s size; gear off, as it is.)\n  ({ x, y, z } = inFrameOf(galaxy, x, y, z, k, framed));\n  const far = Math.hypot(x - camera.x, y - camera.y, z - camera.z);',
);
fs.writeFileSync(f, crlf ? s.replace(/\n/g, '\r\n') : s);
console.log('ok');
