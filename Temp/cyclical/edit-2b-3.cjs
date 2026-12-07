// Push 2b: the sandbox check's section 6 holds the governor (steps down a window at a time, climbs back after a quiet minute,
// never in the dead band); its plants follow.
const fs = require('node:fs');
const swapIn = (file, pairs) => {
  let s = fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n');
  for (const [from, to] of pairs) {
    if (!s.includes(from)) throw new Error(file + ': not found: ' + from.slice(0, 70));
    s = s.replace(from, () => to);
  }
  fs.writeFileSync(file, s);
};
swapIn('Temp/check-cyclical-sandbox.cjs', [
  [` *   6. AUTO's ladder: slow frames step DETAIL down HIGH, MEDIUM, LOW and it never climbs back; fast frames leave it; a DETAIL`,
   ` *   6. AUTO's ladder (push 2b: the governor, D9 (b)): slow frames step DETAIL down HIGH, MEDIUM, LOW, a window at a time; a
 *      quiet minute climbs it back one, a frame in the dead band (0.6 to 1 of the bound) never does; fast frames leave it; a DETAIL`],
  [`    s = run(12, 30);
    assert.equal(S.AUTO.level, 1, 'a sky started again (a new grid) does not watch its first five seconds again: one step a minute');
    s = run(12, 40, values, s);
    assert.equal(S.AUTO.level, 2, 'a minute later, still slow, it steps again');
    s = run(12, 1 / 30, values, s);
    assert.equal(s.state.detail, 'low', 'to LOW');
    run(40, 140, values, s);
    assert.equal(S.AUTO.level, 2, 'and no further (the 4-pixel grid is the page\\'s)');
    run(1, 140, values, s);
    assert.equal(S.AUTO.level, 2, 'it never climbs back');
    S.resetAuto();
    s = run(12, 6);
    assert.equal(S.AUTO.level, 1, 'one step down again');
    run(1, 140, values, s);
    assert.equal(S.AUTO.level, 1, 'and two minutes of fast frames do not climb it back to HIGH');`,
   `    s = run(12, 1);
    assert.equal(S.AUTO.level, 1, 'a sky started again (a new grid) keeps the step');
    s = run(12, 6, values, s);
    assert.equal(S.AUTO.level, 2, 'still slow, the next window steps it again');
    s = run(12, 1 / 30, values, s);
    assert.equal(s.state.detail, 'low', 'to LOW');
    run(40, 140, values, s);
    assert.equal(S.AUTO.level, 2, 'and no further (the 4-pixel grid is the page\\'s)');
    run(1, 50, values, s);
    assert.equal(S.AUTO.level, 2, 'fast frames climb nothing before a quiet minute');
    run(1, 25, values, s);
    assert.equal(S.AUTO.level, 1, 'a quiet minute climbs it back one (D9 (b))');
    s = run(1, 1 / 30, values, s);
    assert.equal(s.state.detail, 'medium', 'to MEDIUM');
    run(1, 70, values, s);
    assert.equal(S.AUTO.level, 0, 'and another, back to HIGH');
    S.resetAuto();
    s = run(12, 6);
    assert.equal(S.AUTO.level, 1, 'one step down again');
    run(6, 200, values, s);
    assert.equal(S.AUTO.level, 1, 'frames in the dead band (0.6 to 1 of the bound) never climb it back: no flapping');`],
]);
swapIn('Temp/cyclical/mutate-sandbox.cjs', [
  [`const DEF = 'cyclical/def.js';`, `const DEF = 'cyclical/def.js';
const GOV = 'cyclical/governor.js';`],
  [`  { name: 'the ladder never steps', file: SIM, from: /([\\w.]*AUTO)\\.level \\+= 1;/, to: '$1.level += 0;' },
  { name: 'the ladder climbs back on fast frames', file: SIM, from: /([\\w.]*AUTO)\\.level \\+= 1;/, to: '$1.level += 1;\\n    else if ($1.level > 0)\\n        $1.level -= 1;' },`,
   `  { name: 'the ladder never steps', file: SIM, from: /([\\w.]*AUTO)\\.level = moved;/, to: '$1.level = 0;' },
  { name: 'the ladder never climbs back (push 2a\\'s)', file: GOV, from: 'g.rung -= 1;', to: 'g.rung -= 0;' },
  { name: 'the dead band climbs (it flaps)', file: GOV, from: 'exports.CALM = 0.6;', to: 'exports.CALM = 1;' },`],
]);
console.log('ok');
