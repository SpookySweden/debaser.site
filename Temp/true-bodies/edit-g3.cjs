// scratch (TRUE BODIES G3): MOONS 18 / giants 6 behind its own switch: stretch.ts (Hang.moons, MOONS_TRUE, trueMoons), sim.ts (the hang, the rails' scale,
// the moon halo's reach, a planet visit's camera extent). RATIOS.MOONS is 1 as shipped: every product by moonScale is x1.
const fs = require('node:fs');
const path = require('node:path');
const root = path.join(__dirname, '..', '..');
const swapIn = (file, pairs) => {
  let s = fs.readFileSync(path.join(root, file), 'utf8').replace(/\r\n/g, '\n');
  for (const [a, b] of pairs) { if (s.split(a).length !== 2) throw new Error(file + ' not exactly once: ' + a.slice(0, 90)); s = s.replace(a, b); }
  fs.writeFileSync(path.join(root, file), s);
};
swapIn('app/lib/backdrops/starfieldplus/stretch.ts', [
  ["export type Hang = { ringEdge: number; firstMoon: number };", "export type Hang = {\n  ringEdge: number;\n  firstMoon: number;\n  /** This world's own MOONS (G3: a giant's 6, the rest's 18); absent: the ratio's. */\n  moons?: number;\n};"],
  ["  const m = moonRamp(rm, hang.ringEdge, hang.firstMoon, k.MOONS);", "  const m = moonRamp(rm, hang.ringEdge, hang.firstMoon, hang.moons ?? k.MOONS);"],
]);
let st = fs.readFileSync(path.join(root, 'app/lib/backdrops/starfieldplus/stretch.ts'), 'utf8').replace(/\r\n/g, '\n');
st += `
/** SCALE-STRETCH G3 THE TRUE MOONS: the MOONS ruler's true value (17.1: a world's moons 18 times as far out against it; a giant's 6, \`spheres.ts\` \`moonsOf\`). */
export const MOONS_TRUE = 18;
/**
 * G3's own switch, apart from the STARS gear's and SUN's: \`RATIOS.MOONS\` is 1 as shipped (the drawing as it was, gear on or off), and
 * \`trueMoons(true)\` sets it to \`MOONS_TRUE\`. \`stretched\` and the rails, the moon halo and a planet visit's framing read it.
 */
export function trueMoons(on: boolean): void {
  RATIOS.MOONS = on ? MOONS_TRUE : 1;
}
`;
fs.writeFileSync(path.join(root, 'app/lib/backdrops/starfieldplus/stretch.ts'), st);
swapIn('app/lib/backdrops/starfieldplus/sim.ts', [
  ["import { RATIOS, seen, sunRamp, type Ratios } from './stretch';\nimport { seenNear, type Anchor } from './spheres';", "import { RATIOS, seen, sunRamp, type Hang, type Ratios } from './stretch';\nimport { moonsOf, seenNear, type Anchor } from './spheres';"],
  ["const STRETCH_HANG = { ringEdge: 0, firstMoon: 0 };", "const STRETCH_HANG: Hang = { ringEdge: 0, firstMoon: 0 };\n/** G3: how many times as far out a world's moons are drawn (its own: a giant's 6; 1 as shipped, MOONS off). */\nconst moonScaleOf = (planet: Planet): number => (RATIOS.MOONS === 1 ? 1 : moonsOf(planet.radius, RATIOS.MOONS));"],
  ["const STRETCH_HUNG = { planet: null as Planet | null, size: NaN, omega: false };", "const STRETCH_HUNG = { planet: null as Planet | null, size: NaN, omega: false, moons: NaN };"],
  ["(STRETCH_HUNG.planet !== planet || STRETCH_HUNG.size !== size || STRETCH_HUNG.omega !== (state.features.omega === true))) {\n    STRETCH_HUNG.planet = planet;", "(STRETCH_HUNG.planet !== planet || STRETCH_HUNG.size !== size || STRETCH_HUNG.omega !== (state.features.omega === true) || STRETCH_HUNG.moons !== RATIOS.MOONS)) {\n    STRETCH_HUNG.planet = planet;\n    STRETCH_HUNG.moons = RATIOS.MOONS;\n    STRETCH_HANG.moons = RATIOS.MOONS === 1 ? undefined : moonsOf(planet.radius, RATIOS.MOONS);"],
  ["      const out = state.features.omega ? moonsOut(planet, size) : 0;\n      if (LAYERS.on && k === visiting) {", "      const out = state.features.omega ? moonsOut(planet, size) : 0;\n      const moonScale = moonScaleOf(planet); // (G3: the moons' rails and halo are drawn that many times as far out: x1 as shipped)\n      if (LAYERS.on && k === visiting) {"],
  ["layerRing(pixels, camera, w, h, moon, 1 + out / moon.a, px,", "layerRing(pixels, camera, w, h, moon, (1 + out / moon.a) * moonScale, px,"],
  ["layerRing(pixels, camera, w, h, rail, 1 + out / rail.a, px,", "layerRing(pixels, camera, w, h, rail, (1 + out / rail.a) * moonScale, px,"],
  ["moonHaloWeight(((planet.moons[planet.moons.length - 1].a + out) * focal) / where.depth,", "moonHaloWeight(((planet.moons[planet.moons.length - 1].a + out) * moonScale * focal) / where.depth,"],
  ["(planet.moons[planet.moons.length - 1].a + (state.features.omega ? moonsOut(planet, size) : 0)) * 1.15 : 0;", "(planet.moons[planet.moons.length - 1].a + (state.features.omega ? moonsOut(planet, size) : 0)) * moonScaleOf(planet) * 1.15 : 0;"],
]);
