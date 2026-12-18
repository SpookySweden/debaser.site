// G1: FATED's press, seen, spikes, comet and hold through inFrameOf (STARFIELD's framing; coordinator-1218: the FATED lines are
// CYCLICAL's). fated-live.ts gets `frame` and `geared` on its sky; fated-hookup.ts hands them over.
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..', '..', '..');
const edit = (file, pairs) => {
  const f = path.join(ROOT, file);
  const raw = fs.readFileSync(f, 'utf8');
  const crlf = raw.includes('\r\n');
  let s = raw.replace(/\r\n/g, '\n');
  for (const [a, b] of pairs) {
    if (s.split(a).length !== 2) throw new Error(`${file}: ${a.slice(0, 80)}`);
    s = s.replace(a, () => b);
  }
  fs.writeFileSync(f, crlf ? s.replace(/\n/g, '\r\n') : s);
};
edit('app/lib/backdrops/cyclical/fated-live.ts', [
  ['export type FatedSky = { systems: StarSystem[]; sb: Sandbox; time: () => number };',
    "/**\n * The galaxy as fate reads it. G1: `frame` moves a point of system `k`'s to where the picture draws it for the camera\n * (`inFrameOf`: with the gear on, its system STARS times as far, at today's size); `geared` says the gear is on.\n */\nexport type FatedSky = { systems: StarSystem[]; sb: Sandbox; time: () => number; frame?: (p: Vec, k: number) => void; geared?: () => boolean };"],
  ['const where = { sx: 0, sy: 0, depth: 0 };\nconst hand: Vec = { x: 0, y: 0, z: 0 };',
    "const where = { sx: 0, sy: 0, depth: 0 };\nconst hand: Vec = { x: 0, y: 0, z: 0 };\n\n/** G1: a body's place and its parent's (from `placeOf`), moved to where the picture draws its system. */\nconst framed = (sky: FatedSky, k: number): void => {\n  sky.frame?.(at, k);\n  sky.frame?.(centre, k);\n};"],
  ['    if (b.gone || sky.sb.how[b.system] !== WHOLE || !placeOf(sky, b, at, centre)) continue;\n    project(camera, at.x, at.y, at.z, w, h, where);',
    '    if (b.gone || sky.sb.how[b.system] !== WHOLE || !placeOf(sky, b, at, centre)) continue;\n    framed(sky, b.system);\n    project(camera, at.x, at.y, at.z, w, h, where);'],
  ['    if (b.gone || !placeOf(sky, b, at, centre)) continue;\n    project(camera, at.x, at.y, at.z, w, h, where);',
    '    if (b.gone || !placeOf(sky, b, at, centre)) continue;\n    framed(sky, b.system);\n    project(camera, at.x, at.y, at.z, w, h, where);'],
  ['comet: g === null || g.ended || !g.body.alive ? null : { id: g.event.id, at: seenOf(g.body, camera, w, h), drawn:',
    "// (G1: with the gear on, the comet is where it is drawn: a loose body's place in the frame is the picture's own.)\n    comet: g === null || g.ended || !g.body.alive ? null : { id: g.event.id, at: sky.geared?.() === true && !Number.isNaN(g.body.sx) ? { x: g.body.sx, y: g.body.sy } : seenOf(g.body, camera, w, h), drawn:"],
  ['      [at.x, at.y, at.z] = [centre.x + at.x, centre.y + at.y, centre.z + at.z];\n      return { id: e.id, at: seenOf(at, camera, w, h),',
    '      [at.x, at.y, at.z] = [centre.x + at.x, centre.y + at.y, centre.z + at.z];\n      sky.frame?.(at, e.system);\n      return { id: e.id, at: seenOf(at, camera, w, h),'],
  ['  if (orbit === undefined || !placeOf(sky, b, at, centre)) return;\n  // The hand\'s ray against the orbit\'s plane (through the parent, across p and q).',
    "  if (orbit === undefined || !placeOf(sky, b, at, centre)) return;\n  // (G1: the parent where the picture has it, so the hand's ray, from the camera as drawn, meets the orbit drawn.)\n  framed(sky, b.system);\n  // The hand's ray against the orbit's plane (through the parent, across p and q)."],
]);
edit('app/lib/backdrops/cyclical/fated-hookup.ts', [
  ["import type { Free } from '../starfieldplus/powers';", "import type { Free } from '../starfieldplus/powers';\nimport { RATIOS } from '../starfieldplus/stretch';"],
  ['    sky = { get systems() { return galaxy.systems; }, get sb() { return galaxy.sb; }, time: () => simTime(galaxy) };',
    "    // (G1: `frame` and `geared`, so a press, the hold, the drive window's marks land where the picture draws each system.)\n    sky = {\n      get systems() { return galaxy.systems; },\n      get sb() { return galaxy.sb; },\n      time: () => simTime(galaxy),\n      frame: (p, k) => { inFrameOf(galaxy, p.x, p.y, p.z, k, p); },\n      geared: () => galaxy.features.omega === true && RATIOS.STARS !== 1,\n    };"],
]);
console.log('ok');
