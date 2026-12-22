// Puts holdSpread above floorCam's own comment (fix-spread-hold.cjs put it between the comment and floorCam).
const fs = require('fs');
const path = require('path');
const f = path.join(__dirname, '..', '..', '..', 'app', 'lib', 'backdrops', 'cyclical', 'sim.ts');
const raw = fs.readFileSync(f, 'utf8');
const crlf = raw.includes('\r\n');
let s = raw.replace(/\r\n/g, '\n');
const doc = '/** GL6b: never nearer out than the whole universe (1/k), as BACK draws it in. */\n';
const from = s.indexOf(`${doc}/**\n * Space stretching`);
if (from < 0 || s.split(doc).length !== 2) throw new Error('no fit');
const end = s.indexOf('function floorCam(root: Root, k: number): void {\n', from);
const block = s.slice(from + doc.length, end);
s = s.slice(0, from) + block + doc + s.slice(end);
fs.writeFileSync(f, crlf ? s.replace(/\n/g, '\r\n') : s);
console.log('ok');
