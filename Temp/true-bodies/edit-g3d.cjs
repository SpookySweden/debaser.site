// scratch (TRUE BODIES G3): the moon HALO's cells are read out by moonsDrawn() too (a world too small for its moons' discs draws them as cells).
const fs = require('node:fs');
const file = require('node:path').join(__dirname, '..', '..', 'app', 'lib', 'backdrops', 'starfieldplus', 'sim.ts');
let s = fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n');
const a = "            project(camera, mh.x, mh.y, mh.z, w, h, haloAt);\n            if (haloAt.depth < NEAR_PLANE) continue;\n";
if (s.split(a).length !== 2) throw new Error('halo anchor');
s = s.replace(a, a + "            if (moonPick.n < MOON_PICKS) {\n              const at6 = moonPick.n * 6;\n              [moonPick.at[at6], moonPick.at[at6 + 1], moonPick.at[at6 + 2], moonPick.at[at6 + 3], moonPick.at[at6 + 4], moonPick.at[at6 + 5]] = [k, p, planet.moons.indexOf(moon), haloAt.sx + bentX, haloAt.sy + bentY, Math.hypot(mh.x - px, mh.y - py, mh.z - pz)];\n              moonPick.n += 1;\n            }\n");
fs.writeFileSync(file, s);
