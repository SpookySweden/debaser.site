const fs = require('fs');
const f = 'Temp/check-cyclical-great.cjs';
let s = fs.readFileSync(f, 'utf8');
const r = (a, b) => { if (s.split(a).length !== 2) throw new Error(a.slice(0, 80)); s = s.replace(a, b); };
r(`  assert.equal(G.GREAT.keep, 'all', 'the default is still all (not settled with Luke)');`,
`  assert.equal(G.GREAT.keep, 0.1, 'the default is a share of 0.1 by lot (18.6, until Luke picks a rule)');
  // A share keeps every B and about that share of the rest, each by its own lot (the same every time).
  const shared = G.keptOf(list, 0.1);
  assert.ok(list.filter((m) => m.tally === 'B').every((m) => shared.includes(m)), 'a share keeps every B');
  const rest = list.filter((m) => m.tally !== 'B');
  const keptRest = shared.filter((m) => m.tally !== 'B').length;
  assert.ok(keptRest > rest.length * 0.07 && keptRest < rest.length * 0.13, \`a share of 0.1 keeps about a tenth of the rest (\${keptRest} of \${rest.length})\`);
  assert.equal(JSON.stringify(G.keptOf(list, 0.1)), JSON.stringify(shared), 'a share is the same every time');`);
r(`  for (const [g, ms] of at) {
    ms.sort((a, b) => a.start - b.start);`,
`  // The lighter of a meeting has merged: it is in no meeting that begins after.
  const W8 = [sur.SURROUND.weights.dwarf, sur.SURROUND.weights.spiral, sur.SURROUND.weights.giant];
  const kinds = placesMod.placesOf(cycle).kind;
  for (const m of list) {
    const lighter = W8[kinds[m.i]] < W8[kinds[m.j]] ? m.i : m.j;
    for (const later of at.get(lighter)) assert.ok(later.start <= m.start, \`cycle \${n}: galaxy \${lighter} merged at \${m.start} and met again at \${later.start}\`);
  }
  for (const [g, ms] of at) {
    ms.sort((a, b) => a.start - b.start);`);
s = s.replace(" *   6. keptOf: 'all' is all;", " *   6. keptOf: 'all' is all; a share (under 1, default 0.1) keeps every B and about that share of the rest;");
fs.writeFileSync(f, s);
console.log('ok');
