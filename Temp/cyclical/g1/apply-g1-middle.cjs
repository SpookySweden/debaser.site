// G1 hooks, part 3: the web's zoom and the middle's cell measured from the galaxy camera; `outwards` no longer read here.
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..', '..', '..');
const edit = (rel, pairs) => {
  const f = path.join(root, rel);
  let s = fs.readFileSync(f, 'utf8');
  const crlf = s.includes('\r\n');
  if (crlf) s = s.replace(/\r\n/g, '\n');
  for (const [a, b] of pairs) {
    const n = s.split(a).length - 1;
    if (n !== 1) throw new Error(`${rel}: ${n} matches for ${a.slice(0, 80)}`);
    s = s.replace(a, () => b);
  }
  fs.writeFileSync(f, crlf ? s.replace(/\n/g, '\r\n') : s);
};
edit('app/lib/backdrops/cyclical/road.ts', [
  [
    "import { endPitchOf, farEnd, outwards, rollCamera, rollOf, settled } from '../starfieldplus/portrait';",
    "import { endPitchOf, farEnd, rollCamera, rollOf, settled } from '../starfieldplus/portrait';",
  ],
  [
    '  const { visit, portrait, camera } = galaxy;\n  if (portrait !== null) return (zoom * farEnd(portrait, camera.focal)) / Math.max(1, Math.hypot(camera.x, camera.y, camera.z));',
    '  const { visit, portrait } = galaxy;\n  const camera = galaxyCam(galaxy);\n  if (portrait !== null) return (zoom * farEnd(portrait, camera.focal)) / Math.max(1, Math.hypot(camera.x, camera.y, camera.z));',
  ],
  ['  project(galaxy.camera, 0, 0, 0, galaxy.w, galaxy.h, seen);', '  project(galaxyCam(galaxy), 0, 0, 0, galaxy.w, galaxy.h, seen);'],
]);
console.log('ok');
