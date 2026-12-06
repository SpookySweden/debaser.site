const fs = require('fs');
const f = 'Temp/check-leaguebot-tags.cjs';
let s = fs.readFileSync(f, 'utf8');
const a = "['D', { ...L, t: planted('builds/tags.js', '(tags ?? []).filter((t) => known.has(t))', '(tags ?? [])') }],";
if (!s.includes(a)) throw new Error('missing');
s = s.replace(a, "['D', { ...L, t: planted('builds/tags.js', \" && o.notes?.champions[id]?.length\", '') }],");
fs.writeFileSync(f, s);
console.log('ok');
