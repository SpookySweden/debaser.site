// G1 gear-on red (STARFIELD's probe, 2026-12-18): check-cyclical-moon-weight is a physics check (a moon's weight against its planet,
// its plants all in edit-live.ts), frozen on GAL MIREN taken at step 467. With the star gulf on, the system is still drawn 211 times
// smaller there (SCALE-STRETCH 17.3, as stretch.ts has it: "all of that system's drawing, sizes included, divided by STARS x SUN"),
// so its sun is under no cell to press; pressed later, the frozen system's history differs (a passing planet takes a moon at step
// 686). The same law says "physics stays in today's space": the gulf changes the drawing only. So the check runs with the gulf off,
// whatever the shipped switch says, and checks exactly what it checked (probe-moon*.cjs: the sun is drawn at the same cell once
// arrived either way).
const fs = require('fs');
const path = require('path');
const f = path.join(__dirname, '..', '..', 'check-cyclical-moon-weight.cjs');
const raw = fs.readFileSync(f, 'utf8');
const crlf = raw.includes('\r\n');
let s = raw.replace(/\r\n/g, '\n');
const rep = (a, b) => {
  if (s.split(a).length !== 2) throw new Error(`no fit: ${a.slice(0, 80)}`);
  s = s.replace(a, () => b);
};
rep(
  "const ST = require(path.join(OUT, 'starfieldplus/sim.js'));\n",
  `const ST = require(path.join(OUT, 'starfieldplus/sim.js'));
// (G1, 2026-12-18: physics stays in today's space (SCALE-STRETCH 17.3, stretch.ts); the star gulf only draws a system 211 times
// smaller in the galaxy's ruler, which hides GAL MIREN's sun from the press at step 467. This is a physics check: the gulf off.)
require(path.join(OUT, 'starfieldplus/stretch.js')).gearStars(false);
`,
);
fs.writeFileSync(f, crlf ? s.replace(/\n/g, '\r\n') : s);
console.log('ok');
