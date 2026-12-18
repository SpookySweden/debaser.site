// scratch: a copy of check-starfieldplus-beacons.cjs that turns the STARS gear on before its sky section (gear-on triage, TRUE BODIES)
const fs = require('node:fs');
const path = require('node:path');
let s = fs.readFileSync(path.join(__dirname, '..', 'check-starfieldplus-beacons.cjs'), 'utf8').replace(/\r\n/g, '\n');
s = s.replace("path.join(__dirname, '..', 'app'", "path.join(__dirname, '..', '..', 'app'");
const a = "  const GEAR = load(path.join(APP, 'stretch.ts')).RATIOS.STARS > 1;";
if (s.split(a).length !== 2) throw new Error('anchor');
s = s.replace(a, "  load(path.join(APP, 'stretch.ts')).gearStars(true);\n" + a);
fs.writeFileSync(path.join(__dirname, 'beacons-gear.cjs'), s);
