/*
 * TO SCALE, the throwaway copy: the sky's own code (app/lib/backdrops) copied to a folder outside the repository, each place where a
 * size is bent given a flag. Nothing of the site is changed. `globalThis.__TS` holds the flags of one picture; with none set every
 * number is the site's own (proved cell for cell by `same.cjs`).
 *   require('./bends.cjs').tree(folder)   makes the copy, and says where it is
 */
const fs = require('node:fs');
const path = require('node:path');
const ROOT = path.join(__dirname, '..', '..');
const B = 'app/lib/backdrops';
const T = '(globalThis as any).__TS';

/** [file, the line as it is, the line with its flag]: each stands in its file exactly once, or it is said. */
const BENDS = [
  // THE WEB: a galaxy's oval, and the disc, the light and the bending of a hole on it.
  ['cyclical/sim.ts', "    if (smudge === 0) pixels[y * w + x] = colour;\n    else {", `    if (${T}?.web) ${T}.web(pixels, w, h, fx, fy, view.z, colour, state.ground);\n    else if (smudge === 0) pixels[y * w + x] = colour;\n    else {`],
  ['cyclical/sim.ts', 'const jobs = MEET.on ? pairJobs', `const jobs = MEET.on && !${T}?.web ? pairJobs`],
  ['cyclical/sim.ts', '    if (zoom < ZOOM.smudgeFrom) {\n      pixels[Math.floor(y) * w + Math.floor(x)] = colour;', `    if (${T}?.web) {\n      ${T}.web(pixels, w, h, x, y, zoom, colour, state.ground);\n      continue;\n    }\n    if (zoom < ZOOM.smudgeFrom) {\n      pixels[Math.floor(y) * w + Math.floor(x)] = colour;`],
  ['cyclical/sim.ts', 'const zoom = placed.zoom[n];\n    const x = placed.x[n];', `const zoom = placed.zoom[n];\n    if (${T}?.web && i === skip) continue;\n    const x = placed.x[n];`],
  ['cyclical/sim.ts', 'const holeDisc = (cycle: Cycle & HolePlaces, rails: RailState, k: number, s: number, h = 0): number => discOf', `const holeDisc = (cycle: Cycle & HolePlaces, rails: RailState, k: number, s: number, h = 0): number => (${T}?.webHole ?? 1) * discOf`],
  ['cyclical/sim.ts', '  if (rippling && wave.strength > 0) drawWave(pixels, w, h, cx, cy, r, bright, floor);\n  const tones', `  if (${T}?.webHole !== undefined) return void ${T}.webHoleAt?.(pixels, w, h, cx, cy);\n  if (rippling && wave.strength > 0) drawWave(pixels, w, h, cx, cy, r, bright, floor);\n  const tones`],
  ['cyclical/sim.ts', '    if (look !== undefined || bubble !== null) {\n      const ink', `    if ((look !== undefined || bubble !== null) && ${T}?.webHole === undefined) {\n      const ink`],
  // A GALAXY: its great hole's disc, and how wide a cloud is.
  ['starfieldplus/grand.ts', 'export const grandRadius = (r: number): number => 5.6 * r;', `export const grandRadius = (r: number): number => 5.6 * r * (${T}?.hole ?? 1);`],
  ['starfieldplus/draw-holes.ts', 'Math.min((hole.r * (hole.giant === true ? heartShare : 1) * focal)', `Math.min((hole.r * (${T}?.hole ?? 1) * (hole.giant === true ? heartShare : 1) * focal)`],
  ['starfieldplus/heart.ts', 'put(x, y, knot >= KNOT_DARK ? black :', `put(x, y, knot >= KNOT_DARK && ${T}?.hole === undefined ? black :`],
  ['cyclical/nebula-hookup.ts', 'z: n.z, size: n.size, ageAt', `z: n.z, size: n.size * (${T}?.cloud ?? 1), ageAt`],
  ['cyclical/nebula-hookup.ts', '    return { f: mine.f, clouds: stand.map(', `    ${T}?.told?.(stand);\n    return { f: mine.f, clouds: stand.map(`],
  // A SYSTEM: how big a world and a moon are against their sun, and the least width of a sun's glow.
  ['starfieldplus/draw-worlds.ts', 'let rad = terra ? h / 2 : (planet.radius * size * focal) / where.depth;', `const own = ${T}?.world ?? 1;\n    let rad = terra ? h / 2 : (planet.radius * own * size * focal) / where.depth;`],
  ['starfieldplus/draw-worlds.ts', 'pz - camera.z) / (planet.radius * size) : Infinity;', `pz - camera.z) / (planet.radius * own * size) : Infinity;`],
  ['starfieldplus/draw-moons.ts', 's.rad[drawn] = (moon.radius * size * focal) / where.depth;', `s.rad[drawn] = (moon.radius * (${T}?.world ?? 1) * size * focal) / where.depth;`],
  ['starfieldplus/draw-moons.ts', 'onRing.disc = (moon.radius * size * focal) / where.depth;', `onRing.disc = (moon.radius * (${T}?.world ?? 1) * size * focal) / where.depth;`],
  ['starfieldplus/whereabouts.ts', 'export const moonsIn = (state: StarState): number => (state.features.omega === true ? RATIOS.MOONS : 1);', `export const moonsIn = (state: StarState): number => (state.features.omega === true ? RATIOS.MOONS * (${T}?.world ?? 1) : 1);`],
  ['starfieldplus/spheres.ts', 'Math.min(moons, GIANT_MOONS) : moons;', `Math.min(moons, GIANT_MOONS * (${T}?.world ?? 1)) : moons;`],
  ['starfieldplus/bloom.ts', 'if (p === 2 && own * focal < THINNEST * out) continue;', `const THIN = ${T}?.thin ?? THINNEST;\n    if (p === 2 && own * focal < THIN * out) continue;`],
  ['starfieldplus/bloom.ts', 'const a = Math.max(own, (THINNEST * out) / focal);', 'const a = Math.max(own, (THIN * out) / focal);'],
  // A WORLD: how high its cloud deck stands (and how far its clouds' shadows fall), and how tall its mountains.
  ['starfieldplus/terrain/globe.ts', 'const DECK = 0.022;', `const DECK = 0.022 * (${T}?.deck ?? 1);`],
  ['starfieldplus/terrain/globe.ts', 'const DECK_FADE = 0.005;', `const DECK_FADE = 0.005 * (${T}?.deck ?? 1);`],
  ['starfieldplus/terrain/globe.ts', 'const weather = closeIn >= 1 || !cloudy', `const weather = (closeIn >= 1 && !(${T}?.deck !== undefined && D - 1 > DECK)) || ${T}?.noCloud || !cloudy`],
  ['starfieldplus/terrain/globe.ts', 'sunLon, drift)) - closeIn * 0.8;', `sunLon, drift)) - (${T}?.deck !== undefined ? 0 : closeIn * 0.8);`],
  ['starfieldplus/terrain/globe.ts', 'sQz[s], sunLon, drift) - closeIn * 0.8;', `sQz[s], sunLon, drift) - (${T}?.deck !== undefined ? 0 : closeIn * 0.8);`],
  ['starfieldplus/terrain/globe.ts', 'const SHADOW_STEP = 0.035;', `const SHADOW_STEP = 0.035 * (${T}?.shadow ?? ${T}?.deck ?? 1);`],
  ['starfieldplus/terrain/globe.ts', 'rayLift = rs * RELIEF * RELIEF_NEAR;', `rayLift = rs * RELIEF * (${T}?.tall ?? RELIEF_NEAR);`],
  ['starfieldplus/terrain/globe.ts', 'const kRelief = RELIEF * (reliefFar + (RELIEF_NEAR - reliefFar) * near);', `const kRelief = ${T}?.lit !== undefined ? RELIEF * ${T}.lit : RELIEF * (reliefFar + (RELIEF_NEAR - reliefFar) * near);`],
  // THE LADDER only asks how big things are drawn: `note` is told, and nothing changes.
  ['cyclical/sim.ts', 'function smudgeAt(pixels: Uint32Array, w: number, h: number, cx: number, cy: number, r: number, colour: number, part = 0, trait = 0): void {', `function smudgeAt(pixels: Uint32Array, w: number, h: number, cx: number, cy: number, r: number, colour: number, part = 0, trait = 0): void {\n  ${T}?.note?.('galaxy', cx, cy, r);`],
  ['cyclical/sim.ts', 'long = 1, part = 1, body = true, stroke: Stroke | null = null): void {', `long = 1, part = 1, body = true, stroke: Stroke | null = null): void {\n  ${T}?.note?.('galaxy', cx, cy, (trait & 3) === 1 ? r * long : r);`],
  ['cyclical/sim.ts', '  if (rippling && wave.strength > 0) drawWave', `  ${T}?.note?.('hole', cx, cy, r);\n  if (rippling && wave.strength > 0) drawWave`],
];

function tree(to) {
  fs.rmSync(to, { recursive: true, force: true });
  fs.mkdirSync(path.join(to, 'app/lib'), { recursive: true });
  fs.cpSync(path.join(ROOT, 'app/lib'), path.join(to, 'app/lib'), { recursive: true });
  for (const [file, from, put] of BENDS) {
    const at = path.join(to, B, file);
    const text = fs.readFileSync(at, 'utf8').replace(/\r\n/g, '\n');
    const times = text.split(from).length - 1;
    if (times !== 1) throw new Error(`${file}: ${times} times, not once: ${from.slice(0, 90)}`);
    fs.writeFileSync(at, text.replace(from, () => put));
  }
  fs.symlinkSync(path.join(ROOT, 'node_modules'), path.join(to, 'node_modules'));
  return to;
}
module.exports = { tree, BENDS, ROOT };
if (require.main === module) console.log(tree(process.argv[2]));
