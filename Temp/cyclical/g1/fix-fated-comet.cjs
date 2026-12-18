const fs = require('fs');
const f = require('path').join(__dirname, '..', '..', 'check-cyclical-g1-fated.cjs');
let s = fs.readFileSync(f, 'utf8');
const rep = (a, b) => { if (s.split(a).length !== 2) throw new Error(a.slice(0, 70)); s = s.replace(a, () => b); };
rep("  const camera = cameraOver(w.systems[RK].planets[RP].moons[0], whereOf(w).parent);\n  const body = { id: 77, alive: true, x: 0.3, y: 0.1, z: -0.2, sx: 41, sy: 23, sr: 2 };",
  "  const place = whereOf(w);\n  const camera = cameraOver(w.systems[RK].planets[RP].moons[0], place.parent);\n  // (In front of the camera, by the moon: projected it is on the screen, and not at the cell the galaxy drew.)\n  const body = { id: 77, alive: true, x: place.moon.x, y: place.moon.y, z: place.moon.z, sx: 41, sy: 23, sr: 2 };\n  ok(screenOf(camera, body).depth > 0, '6. (the test comet is before the camera)');");
fs.writeFileSync(f, s);
console.log('ok');
