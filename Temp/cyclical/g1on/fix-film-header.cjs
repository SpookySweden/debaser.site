const fs = require('fs');
const path = require('path');
const f = path.join(__dirname, '..', '..', '..', 'scripts', 'omega-dive-film.cjs');
const raw = fs.readFileSync(f, 'utf8');
const s = raw.replace(/\r\n/g, '\n');
const a = 'FOLLOW within 2 cells; STEP 1.25 a roll;';
if (s.split(a).length !== 2) throw new Error('no fit');
const out = s.replace(a, () => 'FOLLOW within 2 cells (until\n * the view is rolled all the way out and goes home, if home draws the thing off the pointer: sentHome); STEP 1.25 a roll;');
fs.writeFileSync(f, raw.includes('\r\n') ? out.replace(/\n/g, '\r\n') : out);
