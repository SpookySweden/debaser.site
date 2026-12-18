// Resolve the docs/STATE.md conflict from merging origin/main (2026-12-18, after 4fc9a041): keep main's lines, and put
// CYCLICAL's wiring (now with fated-live's framing done) in place of "after CYCLICAL's road.ts/dive.ts/fated-live wiring".
const fs = require('fs');
const f = require('path').join(__dirname, '..', '..', '..', 'docs', 'STATE.md');
const raw = fs.readFileSync(f, 'utf8');
const crlf = raw.includes('\r\n');
let s = raw.replace(/\r\n/g, '\n');
const m = s.match(/<<<<<<< HEAD\n[\s\S]*?\n=======\n([\s\S]*?)\n>>>>>>> origin\/main\n/);
if (!m || s.split('<<<<<<< ').length !== 2) throw new Error('conflict shape');
let theirs = m[1];
const a = "Left: the turn-on (after CYCLICAL's\n  road.ts/dive.ts/fated-live wiring; the glow look is Luke's D15), then G2 (TRUE BODIES).";
if (theirs.split(a).length !== 2) throw new Error('no fit');
theirs = theirs.replace(a, () => "CYCLICAL's road.ts/dive.ts/fated-live wiring is\n  built (2026-12-18, gear off unchanged: `Temp/check-cyclical-g1-hooks.cjs` 36 claims, 22 plants; `Temp/check-cyclical-g1-fated.cjs`\n  15 claims, 9 plants). Left: the turn-on (the glow look is Luke's D15), then G2 (TRUE BODIES).");
s = s.replace(m[0], () => theirs + '\n');
fs.writeFileSync(f, crlf ? s.replace(/\n/g, '\r\n') : s);
console.log('ok');
