// UV1a: cyclical/stamps.ts is wired (cyclical/sim.ts imports it), so it comes off check-structure's WAITING_WIRING.
const fs = require('fs');
const f = require('path').join(__dirname, '..', '..', 'check-structure.cjs');
const raw = fs.readFileSync(f, 'utf8');
const crlf = raw.includes('\r\n');
let s = raw.replace(/\r\n/g, '\n');
const a = "const WAITING_WIRING = new Set(['app/lib/backdrops/cyclical/stamps.ts', ";
if (s.split(a).length !== 2) throw new Error('no fit');
s = s.replace(a, () => "const WAITING_WIRING = new Set([");
const b = "// LIVING SKY 2026-12-13: cyclical/gasdraw.ts";
if (s.split(b).length !== 2) throw new Error('no fit b');
s = s.replace(b, () => "// CYCLICAL UV1a 2026-12-18: cyclical/stamps.ts is wired (sim.ts's crowd draws a galaxy through its stamp), so it is off.\n" + b);
fs.writeFileSync(f, crlf ? s.replace(/\n/g, '\r\n') : s);
console.log('ok');
