const fs = require('fs');
const fix = (f, fn) => {
  let s = fs.readFileSync(f, 'utf8');
  const nl = s.includes('\r\n') ? '\r\n' : '\n';
  s = s.replace(/\r\n/g, '\n');
  s = s.replace(/<<<<<<< HEAD\n([\s\S]*?)=======\n([\s\S]*?)>>>>>>> origin\/main\n/g, (m, a, b) => fn(a, b));
  if (/<<<<<<<|>>>>>>>/.test(s)) throw new Error('left in ' + f);
  fs.writeFileSync(f, s.replace(/\n/g, nl));
};
fix('Temp/check-structure.cjs', (a, b) => {
  let t = b.replace("// OMEGA COSMOLOGY 2026-12-12: cosmology.ts (C1, the acts and the slow clock) waits for C2, the naming line, which Luke sees\n// the pictures before (his \"Show me pictures first\"); C2's import takes it off.\n", "// OMEGA COSMOLOGY 2026-12-12: cosmology.ts (C1, the acts and the slow clock) came off with C6: sim.ts's hover reads its seeds.\n");
  const n = t.length;
  t = t.replace("'app/lib/backdrops/cyclical/cosmology.ts', ", '');
  if (t.length === n || !t.includes('came off with C6')) throw new Error('structure');
  return t;
});
fix('app/lib/backdrops/cyclical/dive.ts', (a, b) => {
  if (a.includes('heartShareAt')) return a + b;
  return b.replace('pointB: false }', 'pointB: false, heart: HEART_OF.get(place) }');
});
console.log('ok');
