// G1 gear-on red (STARFIELD's probe, 2026-12-18): check-cyclical-true-colour hides a system's other planets by putting them a = 1e6
// from their sun. With the star gulf on (SCALE-STRETCH 17.3: a system's drawing divided by STARS x SUN in the galaxy's ruler) bodies
// that far out are drawn as two lone cells beside a close dwarf sun (probe-colour2.cjs: (46,20) #67dcb0 and (59,23) #7e96ff, 176x112,
// sun 1 of dwarf 31337, zoom 0.29), which the flames ring then reads ("in its flames r42.9 166/0.14"). At 1e9 nothing differs from the
// gear off (probe-colour3.cjs), and with the planets on their own orbits the picture is the same with the gear on and off at zoom 0.29,
// 1.5 and 8 (probe-colour4.cjs). So the check's way of hiding them is restated: FAR, out of sight in either ruler.
const fs = require('fs');
const path = require('path');
const f = path.join(__dirname, '..', '..', 'check-cyclical-true-colour.cjs');
const raw = fs.readFileSync(f, 'utf8');
const crlf = raw.includes('\r\n');
let s = raw.replace(/\r\n/g, '\n');
const rep = (a, b) => {
  if (s.split(a).length !== 2) throw new Error(`no fit: ${a.slice(0, 80)}`);
  s = s.replace(a, () => b);
};
rep(
  'function alone(galaxy, k, only, e) {\n',
  `// Where a body the check hides is put: so far from its sun that it is out of sight in either ruler. (G1, 2026-12-18: at 1e6, with the
// star gulf on (SCALE-STRETCH 17.3: a system's drawing divided by STARS x SUN in the galaxy's ruler), a dwarf's far planets came back as
// two lone cells beside its sun at the closest zooms, and the flames ring read them; at 1e9 the gear on and off draw the same picture.)
const FAR = 1e9;
function alone(galaxy, k, only, e) {
`,
);
rep('planets: s.planets.map((p, m) => (m === only ? p : { ...p, a: 1e6 })) }));', 'planets: s.planets.map((p, m) => (m === only ? p : { ...p, a: FAR })) }));');
rep('one.systems[k].planets[p] = { ...one.systems[k].planets[p], a: 1e6 };', 'one.systems[k].planets[p] = { ...one.systems[k].planets[p], a: FAR };');
fs.writeFileSync(f, crlf ? s.replace(/\n/g, '\r\n') : s);
console.log('ok');
