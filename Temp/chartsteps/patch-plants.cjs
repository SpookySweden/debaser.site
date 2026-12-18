// M4d scratch: one-off edit of the two plant runners.
const fs = require('node:fs');
const edit = (f, steps) => {
  let t = fs.readFileSync(f, 'utf8');
  for (const [from, to] of steps) {
    if (!t.includes(from)) throw new Error(`not found in ${f}: ${from.slice(0, 70)}`);
    t = t.replace(from, () => to);
  }
  fs.writeFileSync(f, t);
};
const common = [
  ["const next = text.replace(p.from, () => p.to);", "const next = text.replace(p.from, typeof p.to === 'function' ? p.to : () => p.to);"],
];
if (false) edit('Temp/cyclical/mutate-chart.cjs', [
  ...common,
  ["  { name: 'the route the first found, not the quickest', from: 'if (t < best[c]) {', to: 'if (best[c] === Infinity) {' },",
   `  { name: 'the route the first found, not the quickest', from: 'if (t < best[c] - TIE) {', to: 'if (best[c] === Infinity) {' },
  // M4d (R12)
  { name: 'the second reading skipped (the coarse reading only)', from: 'function clearOfEdge(skeleton, u, v) {', to: 'function clearOfEdge(skeleton, u, v) {\\n    return clearOfRough(skeleton, u, v);' },
  { name: 'the second reading made only for twigs', from: /clearOfEdge\\(skeleton, (systems\\[a\\]|u|systems\\[k\\])/g, to: (m, a) => 'clearOfRough(skeleton, ' + a },
  { name: 'the trigger read only at the coarse readings (the midpoint not judged)', from: /if \\(mid >= exports\\.LANES\\.rough\\)\\s*return false;/, to: '' },
  { name: 'the start of a galaxy with no anchor or seat left out', from: 'if (targets.length === 0) {', to: 'if (false) {' },
  { name: 'equal routes by whoever got there first', from: '} else if (t <= best[c] + TIE) {', to: '} else if (false) {' },`],
]);
edit('Temp/cyclical/mutate-chart-hookup.cjs', [
  ...common,
  ["const should = p.from !== undefined;", "const should = p.from !== undefined && p.equivalent !== true;"],
  ["  { name: 'the extras charted to the nearest of any kind", `  // M4d (R12)
  { name: 'equal routes by whoever got there first (the old rule): proof 4 by stops', file: CH, from: '} else if (t <= best[c] + TIE) {', to: '} else if (false) {' },
  { name: 'equal routes by the list place alone, the fewer-stops rule dropped (an equivalent mutant: the result is as canonical)', equivalent: true, file: CH, from: 'hops[s] + 1 < hops[c] || (hops[s] + 1 === hops[c] && s < through)', to: 's < through' },
  { name: 'the start of a galaxy with no anchor or seat left out', file: CH, from: 'if (targets.length === 0) {', to: 'if (false) {' },
  { name: 'a pause that leaves work behind (the extras\\' marks kept between walks)', file: CH, from: /const solid = new Uint8Array\\(all\\);/, to: 'const solid = (exports.__solid ??= new Uint8Array(all));' },
  { name: 'a pause that reorders the work (one extra sun passed over at every pause)', file: CH, from: /if \\(k > n && \\(k - n\\) % exports\\.EXTRAS_PER_PIECE === 0\\)\\s*yield;/, to: 'if (k > n && (k - n) % exports.EXTRAS_PER_PIECE === 0) { yield; k += 1; if (k >= all) break; }' },
  { name: 'the extras charted to the nearest of any kind`],
]);
console.log('patched');
