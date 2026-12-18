// G1 hooks, part 2 (after apply-g1.cjs): the ground under a cell from the galaxy camera, and the near tests kept in the
// camera's own meaning for the sun whose ruler it is in (in the galaxy's numbers it is G times nearer).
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
    'function spotUnder(galaxy: StarState, x: number, y: number): Vec {\n  const { camera, w, h } = galaxy;',
    'function spotUnder(galaxy: StarState, x: number, y: number): Vec {\n  const { w, h } = galaxy;\n  const camera = galaxyCam(galaxy);',
  ],
  [
    'const galaxyCam = (galaxy: StarState): Camera => galaxyCameraOf(galaxy, GALAXY_CAM);\n',
    'const galaxyCam = (galaxy: StarState): Camera => galaxyCameraOf(galaxy, GALAXY_CAM);\n' +
      "/** G1: how much nearer sun `k` is in the galaxy's numbers than in the camera's: G for the sun whose ruler it is in, else 1 (a near test keeps its meaning). */\n" +
      'const nearBy = (galaxy: StarState, k: number): number => (k >= 0 && k === galaxy.ruler.of ? galaxy.ruler.g : 1);\n',
  ],
  [
    '    project(camera, at.x, at.y, at.z, w, h, seen);\n    if (seen.depth < 1) continue;',
    '    project(camera, at.x, at.y, at.z, w, h, seen);\n    if (seen.depth * nearBy(galaxy, k) < 1) continue;',
  ],
  [
    '  if (seen.depth < 1 || Math.abs(seen.sx - w / 2) > w * 1.5',
    '  if (seen.depth * nearBy(galaxy, spot === undefined ? k : -1) < 1 || Math.abs(seen.sx - w / 2) > w * 1.5',
  ],
  ['  if (ahead > NEAR_PLANE) {', '  if (ahead * nearBy(galaxy, galaxy.ruler.of) > NEAR_PLANE) {'],
]);
console.log('ok');
