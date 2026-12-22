// G1 gear-on red, check-cyclical-crowd-hookup claim 2 ("CROWD at 0 is the galaxy with no crowd, dot for dot"): not the crowd. Two
// pictures of the same visit differ from run to run (probe-crowd.cjs: none against none, 0 or 1,407 cells): with the star gulf on a
// frame takes long enough that the detail savers read the real clock (`CARE.now`, starfieldplus/grand.ts: CARE's holes and the
// governor, sim.ts 4130 and 5288-5289) and step down by how long it took. The check pins that clock, as check-cyclical-dive pins
// CARE, so a picture is the same every time.
const fs = require('fs');
const path = require('path');
const f = path.join(__dirname, '..', '..', 'check-cyclical-crowd-hookup.cjs');
const raw = fs.readFileSync(f, 'utf8');
const crlf = raw.includes('\r\n');
let s = raw.replace(/\r\n/g, '\n');
const rep = (a, b) => {
  if (s.split(a).length !== 2) throw new Error(`no fit: ${a.slice(0, 80)}`);
  s = s.replace(a, () => b);
};
rep(
  '// No frame here is ever late: the rooms hold still, whatever else this machine is doing.\nS.CYCLICAL_CLOCK.perf = () => 0;\n',
  `// No frame here is ever late: the rooms hold still, whatever else this machine is doing.
S.CYCLICAL_CLOCK.perf = () => 0;
// The detail savers' clock (CARE's holes and the governor read how long a frame took) pinned, so a picture is the same on every
// run and on any machine: with the star gulf on (G1) a frame is slow enough that they would step down by its timing.
load('starfieldplus/grand.ts').CARE.now = () => 0;
`,
);
fs.writeFileSync(f, crlf ? s.replace(/\n/g, '\r\n') : s);
console.log('ok');
