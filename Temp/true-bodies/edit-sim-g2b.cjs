// scratch (TRUE BODIES G2 step B): sim.ts, mine: the system's drawn extent (reachOnScreen, its cull, a sun visit's camera distance) and its
// dotted orbits follow the SUN ruler. RATIOS.SUN is 1 as shipped: every product by it is x1 (exact), and the orbit dots keep the old line.
const fs = require('node:fs');
const path = require('node:path');
const file = path.join(__dirname, '..', '..', 'app', 'lib', 'backdrops', 'starfieldplus', 'sim.ts');
let s = fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n');
const swap = (a, b) => { if (s.split(a).length !== 2) throw new Error('not exactly once: ' + a.slice(0, 90)); s = s.replace(a, b); };
swap("const reachOnScreen = depth > NEAR_PLANE ? (system.reach * focal) / depth : Infinity;", "const reachOnScreen = depth > NEAR_PLANE ? (system.reach * RATIOS.SUN * focal) / depth : Infinity; // (G2: its orbits drawn SUN times as wide)");
swap("if (depth < -system.reach || gd > farSys) {", "if (depth < -system.reach * RATIOS.SUN || gd > farSys) {");
swap("if (visit.planet < 0) extent = system.reach * 1.1 + system.radius * size * 2;", "if (visit.planet < 0) extent = system.reach * RATIOS.SUN * 1.1 + system.radius * size * 2; // (G2: the system drawn SUN times as wide)");
swap("const orbitOnScreen = depth > NEAR_PLANE ? (planet.a * focal) / depth : 400;", "const orbitOnScreen = depth > NEAR_PLANE ? (planet.a * RATIOS.SUN * focal) / depth : 400;");
swap(`          pointOnEllipse(planet, (d / dots) * Math.PI * 2, at);
          project(camera, bx + at.x, by + at.y, bz + at.z, w, h, where);`, `          pointOnEllipse(planet, (d / dots) * Math.PI * 2, at);
          // (G2: through the same law as the world on it, so the dotted orbit passes through the world; SUN 1: the old line, exactly.)
          if (RATIOS.SUN === 1) project(camera, bx + at.x, by + at.y, bz + at.z, w, h, where);
          else {
            stretched(state, system, planet, bx, by, bz, at, NO_MOON, orbitDot);
            project(camera, orbitDot.x, orbitDot.y, orbitDot.z, w, h, where);
          }`);
swap("/** G2: a system's number, kept for", "/** G2: a dot of a planet's orbit, where the stretch draws it. */\nconst orbitDot: Vec = { x: 0, y: 0, z: 0 };\n/** G2: a system's number, kept for");
fs.writeFileSync(file, s);
