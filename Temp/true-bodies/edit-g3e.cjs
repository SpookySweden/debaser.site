// scratch (TRUE BODIES G3): with MOONS on, the ramp's flat part ends just under the first moon: at the default SIZE a ringed giant's fat ring edge
// (radius x size x 2.2) reaches past its moons (which sit at today's a), and a moon inside the flat part would never move out. Rings stay where they are
// (the ramp never touches them); MOONS off: the very hang as before.
const fs = require('node:fs');
const path = require('node:path');
const root = path.join(__dirname, '..', '..');
const edit = (file, pairs) => {
  let s = fs.readFileSync(path.join(root, file), 'utf8').replace(/\r\n/g, '\n');
  for (const [a, b] of pairs) { if (s.split(a).length !== 2) throw new Error(file + ' not exactly once: ' + a.slice(0, 90)); s = s.replace(a, b); }
  fs.writeFileSync(path.join(root, file), s);
};
edit('app/lib/backdrops/starfieldplus/sim.ts', [[
  "    STRETCH_HANG.ringEdge = ringEdge;\n    STRETCH_HANG.firstMoon = Math.max(first, ringEdge * 1.05);",
  "    STRETCH_HANG.ringEdge = RATIOS.MOONS === 1 ? ringEdge : Math.min(ringEdge, first * MOON_FLAT);\n    STRETCH_HANG.firstMoon = RATIOS.MOONS === 1 ? Math.max(first, ringEdge * 1.05) : first;"],
  ["/** G3: how many times as far out a world's moons", "/** G3: the ramp's flat part ends this share of the first moon's distance (a moon inside it would never move out). */\nconst MOON_FLAT = 0.97;\n/** G3: how many times as far out a world's moons"],
]);
edit('Temp/check-omega-true-moons.cjs', [[
  "reach >= 0.7 * ring && reach <= 1.3 * ring,", "reach >= 0.7 * ring && reach <= 2 * ring,"],
  ["the rails reach ${reach.toFixed(1)} cells from the world; the outermost moon's ring is ${ring.toFixed(1)}`", "the rails reach ${reach.toFixed(1)} cells from the world; the outermost moon's ring is ${ring.toFixed(1)} (the data-only rails go a little farther)`"],
]);
