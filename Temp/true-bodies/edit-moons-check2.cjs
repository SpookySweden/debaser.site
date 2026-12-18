// scratch (TRUE BODIES G3): the check's scenes pull the camera back (zoomMost: the planet and its moons in view) after arriving; the arrival framing is the planet's alone.
const fs = require('node:fs');
const file = require('node:path').join(__dirname, '..', 'check-omega-true-moons.cjs');
let s = fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n');
const swap = (a, b) => { if (s.split(a).length !== 2) throw new Error('not exactly once: ' + a.slice(0, 90)); s = s.replace(a, b); };
swap("const scene = (X, gear, moons, [k, p], rails = true) => {", "const scene = (X, gear, moons, [k, p], rails = true, out = true) => {");
swap("    for (let n = 0; n < 60; n += 1) engine.step(state, V, env, 1 / 60);\n    const pixels", "    for (let n = 0; n < 60; n += 1) engine.step(state, V, env, 1 / 60);\n    if (out) {\n      // (The arrival's framing is the world's alone, its moons far outside it: pulled back to take in the world and its moons.)\n      const z = X.ST.zoomMost(state, state.visit, V);\n      Object.assign(state.visit, { zoom: z, shown: z, swing: 0 });\n      for (let n = 0; n < 400; n += 1) engine.step(state, V, env, 1 / 60);\n    }\n    const pixels");
fs.writeFileSync(file, s);
