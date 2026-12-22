// G1 hooks' plants: each breaks one of CYCLICAL's G1 hooks in a copy of app/lib; check-cyclical-g1-hooks must go red on every one.
// `node Temp/cyclical/g1/mutate-g1.cjs [part of a name]`.
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
const ROOT = path.join(__dirname, '..', '..', '..');
const RD = 'backdrops/cyclical/road.ts';
const D = 'backdrops/cyclical/dive.ts';
const PLANTS = {
  'the road measured from the camera raw': [RD, 'const galaxyCam = (galaxy: StarState): Camera => galaxyCameraOf(galaxy, GALAXY_CAM);', 'const galaxyCam = (galaxy: StarState): Camera => galaxy.camera;'],
  'the sun under a press seen raw': [RD, '  const { w, h } = galaxy;\n  const camera = galaxyCam(galaxy);\n  let best = -1;', '  const { w, h } = galaxy;\n  const camera = galaxy.camera;\n  let best = -1;'],
  'the ground under a press seen raw': [RD, 'function spotUnder(galaxy: StarState, x: number, y: number): Vec {\n  const { w, h } = galaxy;\n  const camera = galaxyCam(galaxy);', 'function spotUnder(galaxy: StarState, x: number, y: number): Vec {\n  const { w, h } = galaxy;\n  const camera = galaxy.camera;'],
  'the followed sun seen raw': [RD, '  const at = galaxyCam(galaxy);\n  project(at, to.x, to.y, to.z, w, h, seen);', '  const at = galaxy.camera;\n  project(at, to.x, to.y, to.z, w, h, seen);'],
  'the turn measured raw': [RD, '  const at = galaxyCam(galaxy);\n  const [dx, dy, dz] = [to.x - at.x, to.y - at.y, to.z - at.z];', '  const at = galaxy.camera;\n  const [dx, dy, dz] = [to.x - at.x, to.y - at.y, to.z - at.z];'],
  'how far, measured raw': [RD, 'const awayFrom = (galaxy: StarState, to: Vec): number => {\n  const at = galaxyCam(galaxy);', 'const awayFrom = (galaxy: StarState, to: Vec): number => {\n  const at = galaxy.camera;'],
  'the near test in the galaxy\'s numbers': [RD, '(k >= 0 && k === galaxy.ruler.of ? galaxy.ruler.g : 1)', '(k >= 0 && k === galaxy.ruler.of ? 1 : 1)'],
  'the slip by the zoom in the ruler': [RD, '  galaxy.outer.slip = galaxy.outer.p - outOf(galaxy, visit, visit.shown, far);', '  galaxy.outer.slip = galaxy.outer.p - outOf(galaxy, { ...visit, heart: visit } as unknown as Visit, visit.shown, far);'],
  'the web zoom raw': [RD, '  const camera = galaxyCam(galaxy);\n  if (portrait !== null) return', '  const camera = galaxy.camera;\n  if (portrait !== null) return'],
  'the middle seen raw': [RD, '  project(galaxyCam(galaxy), 0, 0, 0, galaxy.w, galaxy.h, seen);', '  project(galaxy.camera, 0, 0, 0, galaxy.w, galaxy.h, seen);'],
  'the ruler raw between suns': [D, 'const camera = scaleOf(state) >= 2 ? galaxy.camera : galaxyCameraOf(galaxy, RULER_CAMERA);', 'const camera = galaxy.camera;'],
  'the ruler by the galaxy inside a system': [D, 'const camera = scaleOf(state) >= 2 ? galaxy.camera : galaxyCameraOf(galaxy, RULER_CAMERA);', 'const camera = galaxyCameraOf(galaxy, RULER_CAMERA);'],
  'a crash flight not attended': [D, '  goAttend(galaxy, c);\n  state.go = startGo(', '  state.go = startGo('],
  'a crash of suns attended': [D, "  const k = c.who.some((w) => w[0] === 'f') ? c.system : -1;", '  const k = c.system;'],
  'a key keeps the ruler': [D, '    goLetGo(state.galaxy);\n    if (state.galaxy !== null) glideBack(state.galaxy);', '    if (state.galaxy !== null) glideBack(state.galaxy);'],
};
const FH = 'backdrops/cyclical/fated-hookup.ts';
PLANTS['fated given no frame'] = [FH, '      frame: (p, k) => { inFrameDrawn(galaxy, p.x, p.y, p.z, k, p); },\n', ''];
PLANTS['fated framed as the galaxy'] = [FH, 'frame: (p, k) => { inFrameDrawn(galaxy, p.x, p.y, p.z, k, p); }', 'frame: (p) => { inFrameDrawn(galaxy, p.x, p.y, p.z, -1, p); }'];
PLANTS['fated never geared'] = [FH, "geared: () => galaxy.features.omega === true && RATIOS.STARS !== 1,", 'geared: () => false,'];
PLANTS['fated always geared'] = [FH, "geared: () => galaxy.features.omega === true && RATIOS.STARS !== 1,", 'geared: () => true,'];
PLANTS['a flight takes the held attend'] = [D, '  if (k < 0 || galaxy.ruler.attend >= 0) return;', '  if (k < 0) return;'];
PLANTS['a crash of suns clears the attend'] = [D, '  if (k < 0 || galaxy.ruler.attend >= 0) return;', '  if (k < 0) { attendTo(galaxy, -1); return; }\n  if (galaxy.ruler.attend >= 0) return;'];
PLANTS['a flight lets go an attend it never took'] = [D, '  if (k < 0 || galaxy.ruler.attend >= 0) return;\n  GO_RULER.set(galaxy, k);', '  GO_RULER.set(galaxy, k);\n  if (k < 0 || galaxy.ruler.attend >= 0) return;'];
PLANTS['a crash mark at the compact place'] = [D, '    else seenPlace(galaxy, { x: m.x, y: m.y, z: m.z }, markAt);', '    else [markAt.x, markAt.y, markAt.z] = [m.x, m.y, m.z];'];
PLANTS['the ruler of a system by the compact orbits'] = [D, '(units * RULER_AU_PER_UNIT) / wide / AU_PER_LY', '(units * RULER_AU_PER_UNIT) / AU_PER_LY'];
const only = process.argv[2];
let bad = 0;
const lib = path.join(ROOT, 'Temp', 'g1-hooks-plant-lib');
for (const [name, [file, from, to]] of Object.entries(PLANTS)) {
  if (only && !name.includes(only)) continue;
  fs.rmSync(lib, { recursive: true, force: true });
  fs.cpSync(path.join(ROOT, 'app', 'lib'), lib, { recursive: true });
  const f = path.join(lib, file);
  const raw = fs.readFileSync(f, 'utf8');
  const crlf = raw.includes('\r\n');
  const s = raw.replace(/\r\n/g, '\n');
  if (s.split(from).length !== 2) throw new Error(`plant "${name}" does not fit`);
  fs.writeFileSync(f, (crlf ? (x) => x.replace(/\n/g, '\r\n') : (x) => x)(s.replace(from, () => to)));
  const run = spawnSync(process.execPath, [path.join(ROOT, 'Temp', 'check-cyclical-g1-hooks.cjs')], { env: { ...process.env, G1_HOOKS_LIB: lib }, encoding: 'utf8' });
  const caught = run.status !== 0;
  const why = ((run.stderr || '').match(/(AssertionError|Error)[^\n]*/) || [''])[0].slice(0, 170);
  console.log(`${caught ? 'CAUGHT' : 'MISSED'}  ${name}${caught ? ': ' + why : ''}`);
  if (!caught) bad += 1;
}
fs.rmSync(lib, { recursive: true, force: true });
console.log(bad === 0 ? 'every plant caught' : `${bad} plant(s) missed`);
process.exit(bad === 0 ? 0 : 1);
