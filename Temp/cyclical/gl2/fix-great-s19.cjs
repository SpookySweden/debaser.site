const fs = require('fs');
const f = 'app/lib/backdrops/cyclical/great.ts';
const raw = fs.readFileSync(f, 'utf8'); const crlf = raw.includes('\r\n'); let s = raw.replace(/\r\n/g, '\n');
const r = (a, b) => { if (s.split(a).length !== 2) throw new Error(a.slice(0, 80)); s = s.replace(a, b); };
r(`    return meetings.filter((m) => m.tally === 'B' || (gassy(m) && luck(m) < GREAT.thin));`,
  `    // GALAXY-LIFE 19: the B's are thinned with the rest; HOME's meeting is by decree, outside the share (not in this list).
    return meetings.filter((m) => (m.tally === 'B' || gassy(m)) && luck(m) < GREAT.thin);`);
r(`18.5's rule (the lighter at least a spiral, one of the two lit under \`gas\`; every B), thinned by \`thin\`.`,
  `18.5's rule (the lighter at least a spiral, one of the two lit under \`gas\`, and the B's), all thinned by \`thin\`
   *  (GALAXY-LIFE 19).`);
r(`  /** The one seeded share that thins the gassy ones (every B stays),`, `  /** The one seeded share that thins them (B's too),`);
fs.writeFileSync(f, crlf ? s.replace(/\n/g, '\r\n') : s);
const c = 'Temp/check-cyclical-great.cjs';
let t = fs.readFileSync(c, 'utf8');
const a1 = "assert.ok(list.filter((m) => m.tally === 'B').every((m) => gassyKept.includes(m)), 'gassy keeps every B');";
if (t.split(a1).length !== 2) throw new Error('a1');
t = t.replace(a1, "const bs = list.filter((m) => m.tally === 'B').length;\n  const bKept = gassyKept.filter((m) => m.tally === 'B').length;\n  assert.ok(bs < 8 || (bKept > 0 && bKept < bs), `gassy thins the B's with the rest (GALAXY-LIFE 19: ${bKept} of ${bs})`);");
fs.writeFileSync(c, t);
console.log('ok');
