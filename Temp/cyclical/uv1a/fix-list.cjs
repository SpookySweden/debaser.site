// UV1a: the crowd lists the stamps it put down this frame beside their dots (the check reads which galaxy got which stamp).
const fs = require('fs');
const f = require('path').join(__dirname, '..', '..', '..', 'app', 'lib', 'backdrops', 'cyclical', 'sim.ts');
const raw = fs.readFileSync(f, 'utf8');
const crlf = raw.includes('\r\n');
let s = raw.replace(/\r\n/g, '\n');
const rep = (a, b) => { if (s.split(a).length !== 2) throw new Error(a.slice(0, 80)); s = s.replace(a, () => b); };
rep("  stampedDots?: number[];\n", "  stampedDots?: number[];\n  stampedStamps?: Stamp[];\n");
rep("        (c.stampedDots ??= [])[c.stamped] = c.dot[j];\n", "        (c.stampedDots ??= [])[c.stamped] = c.dot[j];\n        (c.stampedStamps ??= [])[c.stamped] = stamp;\n");
fs.writeFileSync(f, crlf ? s.replace(/\n/g, '\r\n') : s);
console.log('ok');
