// G1 hooks, part 4 (dive.ts): the ruler's width between suns by the galaxy's own distance (galaxyCameraOf), and a crash
// flight's system attended (attendTo) from its start, let go wherever the flight ends.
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
edit('app/lib/backdrops/cyclical/dive.ts', [
  [
    "import { ageStars, bodyUnder, goTo, goToHeart, newStars, simTime, starfieldplusEngine, zoomMost, type StarState, type Visit } from '../starfieldplus/sim';",
    "import { ageStars, attendTo, bodyUnder, galaxyCameraOf, goTo, goToHeart, newStars, simTime, starfieldplusEngine, zoomMost, type StarState, type Visit } from '../starfieldplus/sim';",
  ],
  // The ruler.
  [
    "  const { camera, visit } = galaxy;\n  const sun = visit === null ? undefined : galaxy.systems[visit.system];\n  const d = Math.hypot(camera.x - (sun?.x ?? 0), camera.y - (sun?.y ?? 0), camera.z - (sun?.z ?? 0));",
    "  const { visit } = galaxy;\n  // (G1: inside a system its own numbers, today's AU; between suns the galaxy's, where the gulf is STARS times as far.)\n  const camera = scaleOf(state) >= 2 ? galaxy.camera : galaxyCameraOf(galaxy, RULER_CAMERA);\n  const sun = visit === null ? undefined : galaxy.systems[visit.system];\n  const d = Math.hypot(camera.x - (sun?.x ?? 0), camera.y - (sun?.y ?? 0), camera.z - (sun?.z ?? 0));",
  ],
  [
    'const RULER_AU_PER_UNIT = 0.25;\n',
    "const RULER_AU_PER_UNIT = 0.25;\n/** The ruler's galaxy camera (kept). */\nconst RULER_CAMERA: Camera = { x: 0, y: 0, z: 0, yaw: 0, pitch: 0, focal: 1, fx: 0, fy: 0, fz: 1, rx: 1, ry: 0, rz: 0, ux: 0, uy: 1, uz: 0 };\n",
  ],
  // The crash flight's ruler.
  [
    '/** A mark clicked (X3): a coming crash,',
    "/**\n * G1: the system whose ruler a crash flight holds the camera in (`attendTo`): a crash with a free body in it is in its system's\n" +
      " * numbers (its bodies at today's places round their sun); one of suns or the heart, the galaxy's. Let go where the flight ends.\n */\n" +
      'const GO_RULER = new WeakMap<StarState, number>();\n' +
      'function goAttend(galaxy: StarState, c: { system: number; who: readonly string[] }): void {\n' +
      "  const k = c.who.some((w) => w[0] === 'f') ? c.system : -1;\n" +
      '  GO_RULER.set(galaxy, k);\n' +
      '  attendTo(galaxy, k);\n' +
      '}\n' +
      'function goLetGo(galaxy: StarState | null): void {\n' +
      '  const k = galaxy === null ? undefined : GO_RULER.get(galaxy);\n' +
      '  if (galaxy === null || k === undefined) return;\n' +
      '  GO_RULER.delete(galaxy);\n' +
      '  if (k >= 0 && galaxy.ruler.attend === k) attendTo(galaxy, -1);\n' +
      '}\n\n' +
      '/** A mark clicked (X3): a coming crash,',
  ],
  [
    '  state.ghost = undefined;\n  state.go = undefined;\n  const log = CRASHES_OF.get(galaxy);',
    '  state.ghost = undefined;\n  state.go = undefined;\n  goLetGo(galaxy);\n  const log = CRASHES_OF.get(galaxy);',
  ],
  [
    '  state.go = startGo(c, galaxy.camera, rateOf(galaxy, values), values.time as number);',
    '  goAttend(galaxy, c);\n  state.go = startGo(c, galaxy.camera, rateOf(galaxy, values), values.time as number);',
  ],
  [
    "    state.go = undefined;\n    glideBack(galaxy);\n  } else if (go !== undefined) {",
    "    state.go = undefined;\n    goLetGo(galaxy);\n    glideBack(galaxy);\n  } else if (go !== undefined) {",
  ],
  [
    "    if (state.rung !== 'galaxy') [state.go, state.ghost] = [undefined, undefined];",
    "    if (state.rung !== 'galaxy') {\n      [state.go, state.ghost] = [undefined, undefined];\n      goLetGo(galaxy);\n    }",
  ],
  [
    '    state.go = undefined;\n    if (state.galaxy !== null) glideBack(state.galaxy);\n  }\n  // OMEGA-STRUCTURE part 8',
    '    state.go = undefined;\n    goLetGo(state.galaxy);\n    if (state.galaxy !== null) glideBack(state.galaxy);\n  }\n  // OMEGA-STRUCTURE part 8',
  ],
  [
    '      if (comet) {\n        state.go = undefined;\n        fatedFollowTake(state.galaxy);',
    '      if (comet) {\n        state.go = undefined;\n        goLetGo(state.galaxy);\n        fatedFollowTake(state.galaxy);',
  ],
]);
console.log('ok');
