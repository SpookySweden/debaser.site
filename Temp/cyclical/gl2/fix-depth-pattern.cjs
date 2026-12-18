// CYCLICAL GL2b: check-cyclical-depth's hover-words pattern learns the hover's new last line (the meeting and the taking), on
// purpose: the line is GL2b's (great.ts meetingWords), its words are held exactly by check-cyclical-great-hover. Run once.
const fs = require('fs');
const f = 'Temp/check-cyclical-depth.cjs';
const raw = fs.readFileSync(f, 'utf8');
const crlf = raw.includes('\r\n');
let s = raw.replace(/\r\n/g, '\n');
const a = String.raw`(\n(NEAREST GALAXY .+|PULLED .+))?$/.test(line), ` + '`hover words: ${line}`);';
if (s.split(a).length !== 2) throw new Error('the pattern is not there once');
const meet = String.raw`(MEETS|MEETING|MET) A (DWARF|SPIRAL|GIANT) (AT|SINCE) MINUTE \d+ · A (GREAT COLLISION|QUIET JOIN)`;
const taken = String.raw`TAKEN BY KNOT \d+'S HOLE AT MINUTE \d+`;
s = s.replace(a, String.raw`(\n(NEAREST GALAXY .+|PULLED .+))?(\n(` + meet + '( · ' + taken + ')?|' + taken + '))?$/.test(line), `hover words: ${line}`);');
s = s.replace('// 6. hover words\n', "// 6. hover words (GL2b, 2026-12-18: and a last line for its meeting and its taking, great.ts meetingWords)\n");
fs.writeFileSync(f, crlf ? s.replace(/\n/g, '\r\n') : s);
console.log('ok');
