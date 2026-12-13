const fs = require('fs');
const f = 'Temp/check-omega-brief.cjs';
let s = fs.readFileSync(f, 'utf8');
const r = (a, b) => { if (s.split(a).length !== 2) throw new Error(a.slice(0, 70)); s = s.replace(a, b); };
r(" *   1. OFF (as it ships until V4b/V4c play them): every list and its capped list are the ones main's own fated.ts deals, to",
  " *   1. OFF (as it ships until V4b/V4c play them): every list and its capped list are the ones fated.ts dealt before V4a\n *      (8085924e~1), to");
r(" *   2. ON: the same seed and cycle give the same list to the bit; another cycle another;",
  " *   2. ON: the same seed and cycle give the same list to the bit; another cycle another; 2b. switched per kind (V4b turns\n *      PASS and CAUGHT on, V4c SPIKE): a kind off is never dealt, and the kinds on keep the very slots they have with all on;");
r("// Two module worlds: this tree's (with a plant, if asked), and one where fated.ts is main's own text.", "// Two module worlds: this tree's (with a plant, if asked), and one where fated.ts is the text before V4a.");
r("  console.log('check-omega-brief: main already carries BRIEF; claim 1 compares this tree with the switch off against itself on the old kinds only');", "  throw new Error('check-omega-brief: the text before V4a already carries BRIEF');");
r("the list as main deals it`", "the list as dealt before V4a`");
r("are main's own, to the bit`", "are the ones before V4a, to the bit`");
r("// ---- 3 and 4. slots, floors, rates ----", `// ---- 2b. per kind: a kind on keeps its slots whatever else is on ----
{
  const slotOf = (e) => e.id.split('.').pop();
  const slots = (list, kinds) => list.filter((e) => kinds.includes(e.kind)).map(slotOf).sort().join(',');
  let n = 0;
  for (let g = 0; g < 60; g += 1) {
    const kind = KINDS[g % 3];
    const home = g % 12 === 11;
    const sys = systemsOf(g, kind);
    const deal = (on) => {
      Object.assign(F.BRIEF, on);
      return F.fatedOf(5000 + g * 17, g % 5, kind, sys, STAGE_FATE.burning, home);
    };
    const all = deal({ pass: true, caught: true, spike: true });
    const spikes = deal({ pass: false, caught: false, spike: true });
    const wanderers = deal({ pass: true, caught: true, spike: false });
    assert.ok(!spikes.some((e) => e.kind === 'pass' || e.kind === 'caught') && !wanderers.some((e) => e.kind === 'spike'), \`2b: galaxy \${g}: a kind off is never dealt\`);
    assert.equal(slots(spikes, ['spike']), slots(all, ['spike']), \`2b: galaxy \${g}: SPIKE alone keeps its slots\`);
    assert.equal(slots(wanderers, ['pass', 'caught']), slots(all, ['pass', 'caught']), \`2b: galaxy \${g}: PASS and CAUGHT alone keep their slots\`);
    assert.equal(spikes.length, all.length, \`2b: galaxy \${g}: as many events either way\`);
    n += brief(all).length;
  }
  Object.assign(F.BRIEF, { pass: true, caught: true, spike: true });
  ok(n > 100, \`2b: per kind over 60 galaxies (\${n} brief ones): off never dealt, on keeps its slots\`);
}

// ---- 3 and 4. slots, floors, rates ----`);
fs.writeFileSync(f, s);
console.log('ok');
