// check-cyclical-phase: unlit keeps the galaxy's own systems (STARFIELD's C8 blueprint draws every clump), 2026-12-12.
const fs = require('fs');
const path = require('path');
const f = path.join(__dirname, '..', '..', 'check-cyclical-phase.cjs');
let s = fs.readFileSync(f, 'utf8');
const nl = s.includes('\r\n') ? '\r\n' : '\n';
s = s.replace(/\r\n/g, '\n');
const pairs = [
  ['2. unlit is the DARK end (systems min, glow 0, holes min, age undefined);', '2. unlit is the DARK end (systems its own for C8\'s blueprint, glow 0, holes min, age undefined);'],
  ['  // unlit is the DARK end: systems min, glow 0, holes min,', '  // unlit is the DARK end: systems its own (C8: a dim clump where each sun will be), glow 0, holes min,'],
  ["  assert.equal(dark.systems, R.systems.min, 'unlit: systems at the knob minimum');", "  assert.equal(dark.systems, own0.systems, 'unlit: systems the galaxy\\'s own (C8 draws every clump), not cut to the minimum');\n  assert.equal(dark.starless, true, 'unlit: starless (the clumps are drawn without suns)');"],
  ["    assert.ok(num(rows[i], 'systems') >= num(dark, 'systems') && num(rows[i], 'glow') >= num(dark, 'glow')", "    assert.ok(num(rows[i], 'glow') >= num(dark, 'glow')"],
];
for (const [a, b] of pairs) {
  if (s.split(a).length !== 2) throw new Error('anchor ' + a.slice(0, 50));
  s = s.replace(a, b);
}
fs.writeFileSync(f, s.replace(/\n/g, nl));
console.log('ok');
