// M8a: the GALAXY words take the kind from readout.ts's own KINDS, not a second list.
const fs = require('fs');
const F = 'app/lib/backdrops/cyclical/readout.ts';
const raw = fs.readFileSync(F, 'utf8'); const crlf = raw.includes('\r\n'); let s = raw.replace(/\r\n/g, '\n');
const a = "    return suns === null || kindOf === null ? placed : `${placed} · ${galaxyWords((['dwarf', 'spiral', 'giant'] as const)[kindOf] ?? 'spiral', suns, of('chart-anchors') ?? 0)}`;\n";
const b = "    return suns === null ? placed : `${placed} · ${galaxyWords(kind.toLowerCase() as Lowercase<typeof kind>, suns, of('chart-anchors') ?? 0)}`;\n";
if (s.split(a).length !== 2) throw new Error('not once');
s = s.replace(a, () => b);
fs.writeFileSync(F, crlf ? s.replace(/\n/g, '\r\n') : s);
console.log('ok');
