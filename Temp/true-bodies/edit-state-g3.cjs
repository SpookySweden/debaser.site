const fs = require('node:fs');
const file = require('node:path').join(__dirname, '..', '..', 'docs', 'STATE.md');
let s = fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n');
const from = s.indexOf('  TRUE BODIES (2026-12-18): `starfieldplus/spheres.ts`');
const to = s.indexOf('  TWO SUNS (STARFIELD, live 223798c2');
if (from < 0 || to < 0) throw new Error('state block');
const block = `  TRUE BODIES (2026-12-18): \`starfieldplus/spheres.ts\` (sphere blend, angle helpers) and L1's GLARE (\`beacons.ts\` \`glareFor\`, drawn in \`sim.ts\`
  behind the gear, live 473b8e10). G2 THE TRUE SUN is wired DARK (live 5d302b4a, 6ddc75e0): \`stretch.ts\` \`trueSun(on)\` is its own switch (\`RATIOS.SUN\` 1
  as shipped, never called: the live picture is as it was, gear on or off); \`stretched\` gives the ramp the sun's drawn radius and the system's own ruler
  (\`Ratios.FRAME\`); the system's extent, the camera's framing and the dotted orbits follow SUN; \`widenFree\` draws a loose world by the SUN law and lays it
  on the sun where it touches (the spheres wired; STARFIELD's \`freeInFrame\` calls it). G3 THE TRUE MOONS is wired DARK the same way: \`trueMoons(on)\`
  (\`RATIOS.MOONS\` 1 as shipped), a giant's 6 and the rest's 18 per world (\`Hang.moons\`, \`spheres.ts\` \`moonsOf\`), the moons' rails, halo and a planet
  visit's framing follow it (the planet-only arrival framing is unchanged: roll out to see the moons); \`moonsDrawn()\` is a read-out for checks.
  Left: STARFIELD's G1 turn-on, then \`trueSun(true)\` and \`trueMoons(true)\` with the six-place before/after strip for Luke. Proof:
  \`Temp/check-omega-true-bodies.cjs\` (11 plants), \`-glare\` (8), \`-true-sun\` (6), \`-true-moons\` (5): dark = origin/main cell for cell.
`;
s = s.slice(0, from) + block + s.slice(to);
fs.writeFileSync(file, s);
