// G1 hooks (CYCLICAL's half): the road and the dive measure the camera against galaxy places through galaxyCameraOf; the
// road's slip by outOf; ruler-ly by the galaxy's distance between suns; crash-go attends its system.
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
  ["import { heartStep, keptAt, ZOOM_SYSTEM, zoomLeast, zoomMost, type StarState, type Visit } from '../starfieldplus/sim';",
   "import { galaxyCameraOf, heartStep, keptAt, outOf, ZOOM_SYSTEM, zoomLeast, zoomMost, type StarState, type Visit } from '../starfieldplus/sim';"],
  ["const TURNS = new WeakMap<StarState, { x: number; y: number; z: number; angle: number }>();\nconst bare = newCamera();\n",
   "const TURNS = new WeakMap<StarState, { x: number; y: number; z: number; angle: number }>();\nconst bare = newCamera();\n/**\n * G1: the camera in the galaxy's own numbers (`galaxyCameraOf`), for every measure against a galaxy place (a sun, a spot, the\n * ground). Its turn is the camera's own, so turns are made on the camera; the gear off, the camera as it is.\n */\nconst GALAXY_CAM = newCamera();\nconst galaxyCam = (galaxy: StarState): Camera => galaxyCameraOf(galaxy, GALAXY_CAM);\n"],
  ["  const to = followed(galaxy, visit);\n  const [dx, dy, dz] = [to.x - camera.x, to.y - camera.y, to.z - camera.z];\n  const away = Math.hypot(dx, dy, dz);\n  if (!(away > 0)) return;\n  const off = offAt(visit, away);",
   "  const to = followed(galaxy, visit);\n  const at = galaxyCam(galaxy);\n  const [dx, dy, dz] = [to.x - at.x, to.y - at.y, to.z - at.z];\n  const away = Math.hypot(dx, dy, dz);\n  if (!(away > 0)) return;\n  const off = offAt(visit, away);"],
  ["function sunUnder(galaxy: StarState, values: Values, x: number, y: number, reach: number): number {\n  const { camera, w, h } = galaxy;",
   "function sunUnder(galaxy: StarState, values: Values, x: number, y: number, reach: number): number {\n  const { w, h } = galaxy;\n  const camera = galaxyCam(galaxy);"],
  ["const awayFrom = (galaxy: StarState, to: Vec): number => Math.hypot(to.x - galaxy.camera.x, to.y - galaxy.camera.y, to.z - galaxy.camera.z);",
   "const awayFrom = (galaxy: StarState, to: Vec): number => {\n  const at = galaxyCam(galaxy);\n  return Math.hypot(to.x - at.x, to.y - at.y, to.z - at.z);\n};"],
  ["  const to = spot ?? sunAt(galaxy, k);\n  project(camera, to.x, to.y, to.z, w, h, seen);",
   "  const to = spot ?? sunAt(galaxy, k);\n  const at = galaxyCam(galaxy);\n  project(at, to.x, to.y, to.z, w, h, seen);"],
  ["  const [lx, ly, lz] = [to.x - camera.x, to.y - camera.y, to.z - camera.z];\n  const away = Math.hypot(lx, ly, lz);\n  const asked",
   "  const [lx, ly, lz] = [to.x - at.x, to.y - at.y, to.z - at.z];\n  const away = Math.hypot(lx, ly, lz);\n  const asked"],
  ["  galaxy.outer.slip = galaxy.outer.p - outwards(visit.shown, ZOOM_SYSTEM, far);",
   "  galaxy.outer.slip = galaxy.outer.p - outOf(galaxy, visit, visit.shown, far);"],
]);
