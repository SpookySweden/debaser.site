// The G1 turn-on for a probe (STARFIELD's one line), uncommitted only: `node gear.cjs on` puts `gearStars(true);` after gearStars in
// starfieldplus/stretch.ts, `node gear.cjs off` takes it out. NEVER commit stretch.ts with it in (check git diff before any commit).
const fs = require('fs');
const path = require('path');
const f = path.join(__dirname, '..', '..', '..', 'app', 'lib', 'backdrops', 'starfieldplus', 'stretch.ts');
const raw = fs.readFileSync(f, 'utf8');
const crlf = raw.includes('\r\n');
let s = raw.replace(/\r\n/g, '\n');
const fn = 'export function gearStars(on: boolean): void {\n  RATIOS.STARS = on ? STARS_TRUE : 1;\n}\n';
const line = 'gearStars(true);\n';
if (process.argv[2] === 'on') {
  if (s.includes(fn + line)) return console.log('already on');
  if (s.split(fn).length !== 2) throw new Error('no fit');
  s = s.replace(fn, () => fn + line);
} else {
  if (!s.includes(fn + line)) return console.log('already off');
  s = s.replace(fn + line, () => fn);
}
fs.writeFileSync(f, crlf ? s.replace(/\n/g, '\r\n') : s);
console.log(process.argv[2] === 'on' ? 'on' : 'off');
