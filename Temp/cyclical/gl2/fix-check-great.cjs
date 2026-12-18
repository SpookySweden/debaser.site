const fs = require('fs');
const f = 'Temp/check-cyclical-great.cjs';
let s = fs.readFileSync(f, 'utf8').replace(/\r\n/g, '\n');
const a = s.indexOf('// The reference: count.cjs');
const b = s.indexOf('// 8. The cost:');
if (a < 0 || b < 0) throw new Error('find');
s = s.slice(0, a) + `// The reference: THE SECOND COUNT's countCycle (Temp/cyclical/gl2/count2.cjs, GALAXY-LIFE 18.6's hold rule), at reach 1, on
// its own build of the modules (Temp/cyclical/gl2/out2: run count2.cjs once first). The whole list, pair by pair.
if (process.argv.includes('--reference')) {
  const C2 = require(path.join(__dirname, 'cyclical', 'gl2', 'count2.cjs'));
  for (const n of [7, 54, 101]) {
    const mine = G.findMeetings(cycleOf(n));
    const ref = C2.countCycle(C2.rails.makeCycle(0, n, { detail: 'high' }), [1]).meetings[0];
    const pairs = (list) => JSON.stringify(list.map((m) => [m.i, m.j, Math.round(m.start * 240), m.tally]).sort((x, y) => x[2] - y[2] || x[0] - y[0] || x[1] - y[1]));
    assert.equal(pairs(mine.meetings), pairs(ref.done), \`cycle \${n}: great.ts's meetings are count2.cjs's\`);
    assert.equal(mine.flybys, ref.flyby, \`cycle \${n}: the flybys are count2.cjs's\`);
    assert.equal(mine.unfit, ref.unfit, \`cycle \${n}: the unfit are count2.cjs's\`);
    console.log(n, JSON.stringify(tuple(mine)));
  }
  console.log('reference: great.ts equals count2.cjs on cycles 7, 54, 101');
  process.exit(0);
}

` + s.slice(b);
s = s.replace("// count.cjs's sheet and a run of its own countCycle (see --reference), reach 1, HIGH:", "// count2.cjs's countCycle (see --reference), reach 1, HIGH:");
s = s.replace(' * GL2b THE GREAT MEETINGS FINDER (app/lib/backdrops/cyclical/great.ts), held to count.cjs\'s numbers:', ' * GL2b THE GREAT MEETINGS FINDER (app/lib/backdrops/cyclical/great.ts), held to count2.cjs\'s numbers (18.6\'s hold rule):');
s = s.replace(/is count\.cjs's/g, "is count2.cjs's");
fs.writeFileSync(f, s);
console.log('ok');
