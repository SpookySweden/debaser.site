const fs = require('node:fs');
const file = require('node:path').join(__dirname, '..', '..', 'docs', 'STATE.md');
let s = fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n');
const a = `  TRUE BODIES (2026-12-18), built and UNWIRED, nothing on screen changes: \`starfieldplus/spheres.ts\` (sphere blend, sun/moon angle helpers) and
  L1's GLARE drawing in \`beacons.ts\` (\`glareFor\`; its call in \`sim.ts\` waits for G1: \`Temp/check-omega-glare.cjs\` holds the exact lines).
  Proof: \`Temp/check-omega-true-bodies.cjs\` (9 plants), \`Temp/check-omega-glare.cjs\` (8 plants). Left: G2 (SUN 52) and G3 (MOONS 18) wiring after G1.`;
if (s.split(a).length !== 2) throw new Error('state line not found');
s = s.replace(a, `  TRUE BODIES (2026-12-18): \`starfieldplus/spheres.ts\` (sphere blend, angle helpers, unwired) and L1's GLARE (\`beacons.ts\` \`glareFor\`, drawn in
  \`sim.ts\` behind the gear, live 473b8e10). G2 THE TRUE SUN is wired DARK: \`stretch.ts\` \`trueSun(on)\` is its own switch (\`RATIOS.SUN\` 1 as shipped,
  never called, so the live picture is as it was with the gear on or off); \`stretched\` gives the ramp the sun's drawn radius and the system's own ruler
  (\`Ratios.FRAME\`), and the system's extent, the camera's framing and the dotted orbits follow SUN. Left: STARFIELD's \`starsOf\` x SUN line, falling
  bodies through the spheres (\`freeInFrame\`), then trueSun(true) with a still pair for Luke; G3 (MOONS 18). Proof: \`Temp/check-omega-true-bodies.cjs\`
  (11 plants), \`Temp/check-omega-glare.cjs\` (8), \`Temp/check-omega-true-sun.cjs\` (5; dark = origin/main cell for cell).`);
fs.writeFileSync(file, s);
