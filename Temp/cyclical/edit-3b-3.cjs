// Push 3b: Temp/check-cyclical-phase.cjs held to the widened layer (young brighter than the reader's own, spent ash in SKY,
// FAR STARS / GALAXY / NEBULAE moved too, their ranges read from def.ts).
const fs = require('node:fs');
const path = require('node:path');
const file = path.join(__dirname, '..', 'check-cyclical-phase.cjs');
const raw = fs.readFileSync(file, 'utf8');
const crlf = raw.includes('\r\n');
let s = raw.replace(/\r\n/g, '\n');
const swap = (from, to) => {
  const parts = s.split(from);
  if (parts.length !== 2) throw new Error(`expected 1 of: ${from.slice(0, 90)} (found ${parts.length - 1})`);
  s = parts.join(to);
};

swap(
  ` *   2. unlit is the DARK end (systems min, glow 0, holes min, age undefined); young is the brightest (the reader's own);
 *      from young on, monotone: holes up, systems and glow down, through young -> burning -> fading -> spent; swallowed is the
 *      hole-dominated end (holes at max, systems at min, glow at min);`,
  ` *   2. unlit is the DARK end (systems min, glow 0, holes min, age undefined); young is the brightest, BRIGHTER than the reader's
 *      own (push 3b: a newborn's systems and glow at their tops, holes fewer), back to the reader's own where the lift runs out
 *      (LIFT_TO); from young on, monotone: holes up, systems, glow, far stars, band and nebulae down, through young -> burning
 *      -> fading -> spent; spent is ash (below the reader's own, holes above it); fading, spent and swallowed in SKY colours;
 *      swallowed is the hole-dominated end (holes at max, systems at min, glow at min);`,
);
swap(
  ` *   3. own is never written (frozen) and each value out is inside its knob's range and step (ranges read from def.ts);`,
  ` *   3. own is never written (frozen) and each value out is inside its knob's range and step (ranges read from def.ts, the
 *      sky's three included);`,
);
swap(
  `const R = { holes: rangeOf('holes'), systems: rangeOf('systems'), glow: rangeOf('glow') };
assert.deepEqual(R, { holes: { min: 0, max: 100, step: 5 }, systems: { min: 20, max: 320, step: 10 }, glow: { min: 0, max: 100, step: 5 } }, 'def.ts ranges as read');`,
  `const R = { holes: rangeOf('holes'), systems: rangeOf('systems'), glow: rangeOf('glow'), stars: rangeOf('stars'), galaxy: rangeOf('galaxy'), nebulae: rangeOf('nebulae') };
assert.deepEqual(R, { holes: { min: 0, max: 100, step: 5 }, systems: { min: 20, max: 320, step: 10 }, glow: { min: 0, max: 100, step: 5 }, stars: { min: 0, max: 1200, step: 20 }, galaxy: { min: 0, max: 100, step: 5 }, nebulae: { min: 0, max: 100, step: 5 } }, 'def.ts ranges as read');
for (const k of ['stars', 'galaxy', 'nebulae']) for (const f of ['min', 'max', 'step']) assert.equal(P.LOOK_RANGES[k][f], R[k][f], \`LOOK_RANGES.\${k}.\${f} copied from def.ts\`);
const MOVED = ['holes', 'systems', 'glow', 'stars', 'galaxy', 'nebulae'];
const DIMS = ['systems', 'glow', 'stars', 'galaxy', 'nebulae'];`,
);
swap(
  `  // young is the brightest: the reader's own values (never fewer suns or less glow, never more holes)
  const newborn = P.phaseLayer(at('young', { age: 0 }), own0).values;
  for (const k of ['holes', 'systems', 'glow']) if (k in own0) assert.equal(newborn[k], own0[k], \`a newborn young galaxy keeps the reader's own \${k}\`);
  for (const k of ['holes', 'systems', 'glow']) if (k in own0) assert.ok(rows[1].systems <= newborn.systems && rows[1].glow <= newborn.glow && rows[1].holes >= newborn.holes, \`young never brighter than newborn (\${k})\`);
  for (let i = 2; i < rows.length; i += 1) {
    assert.ok(num(rows[i], 'holes') >= num(rows[i - 1], 'holes'), \`holes non-decreasing \${ALL[i - 1]} -> \${ALL[i]} (\${JSON.stringify(own0)})\`);
    assert.ok(num(rows[i], 'systems') <= num(rows[i - 1], 'systems'), \`systems non-increasing \${ALL[i - 1]} -> \${ALL[i]}\`);
    assert.ok(num(rows[i], 'glow') <= num(rows[i - 1], 'glow'), \`glow non-increasing \${ALL[i - 1]} -> \${ALL[i]}\`);
  }`,
  `  // young is the brightest, brighter than the reader's own: a newborn's systems and glow at their tops, every dimming knob at
  // least the reader's own, holes no more than the reader's own; the lift is gone where it runs out (LIFT_TO): the reader's own
  const newborn = P.phaseLayer(at('young', { age: 0 }), own0).values;
  assert.equal(newborn.systems, R.systems.max, 'a newborn young galaxy: systems at the knob top');
  assert.equal(newborn.glow, R.glow.max, 'a newborn young galaxy: glow at the knob top');
  for (const k of DIMS) if (typeof own0[k] === 'number' && own0[k] >= R[k].min && own0[k] <= R[k].max) assert.ok(newborn[k] >= own0[k], \`a newborn is never dimmer than the reader's own \${k}\`);
  if (typeof own0.holes === 'number') assert.ok(newborn.holes <= own0.holes, "a newborn has no more holes than the reader's own");
  const grown = P.phaseLayer({ stage: 'burning', age: P.LIFT_TO, home: false, pointB: false }, own0).values;
  for (const k of MOVED) if (typeof own0[k] === 'number' && (own0[k] - R[k].min) % R[k].step === 0 && own0[k] <= R[k].max) assert.equal(grown[k], own0[k], \`at the end of the lift (age \${P.LIFT_TO}) \${k} is the reader's own\`);
  assert.ok(rows[1].systems <= newborn.systems && rows[1].glow <= newborn.glow && rows[1].holes >= newborn.holes, 'young never brighter than newborn');
  for (let i = 2; i < rows.length; i += 1) {
    assert.ok(num(rows[i], 'holes') >= num(rows[i - 1], 'holes'), \`holes non-decreasing \${ALL[i - 1]} -> \${ALL[i]} (\${JSON.stringify(own0)})\`);
    for (const k of DIMS) assert.ok(num(rows[i], k) <= num(rows[i - 1], k), \`\${k} non-increasing \${ALL[i - 1]} -> \${ALL[i]}\`);
  }
  // spent is ash: fewer, dimmer suns than the reader's own, more holes; fading on in SKY colours (R3's cooled suns by heat)
  const spent = rows[4];
  const own = (k) => (typeof own0[k] === 'number' ? Math.min(R[k].max, Math.max(R[k].min, own0[k])) : P[k === 'holes' || k === 'systems' || k === 'glow' ? 'RANGES' : 'LOOK_RANGES'][k].dflt);
  for (const k of ['systems', 'glow']) if (own(k) > R[k].min) assert.ok(spent[k] < own(k), \`spent: \${k} below the reader's own (ash)\`);
  if (own('holes') < R.holes.max) assert.ok(spent.holes > own('holes'), "spent: holes above the reader's own");
  for (const [i, stage] of ALL.entries()) assert.equal(rows[i].colours === 'sky', ['fading', 'spent', 'swallowed'].includes(stage) || own0.colours === 'sky', \`colours SKY exactly from fading on (\${stage})\`);`,
);
swap(
  `    for (const key of ['holes', 'systems', 'glow']) {
      const v = out.values[key];`,
  `    for (const key of MOVED) {
      const v = out.values[key];`,
);
swap(
  `    for (const k of Object.keys(own0)) if (!['holes', 'systems', 'glow'].includes(k)) assert.deepEqual(out.values[k], own0[k], \`other knob \${k} passes through\`);`,
  `    for (const k of Object.keys(own0)) if (![...MOVED, 'colours'].includes(k)) assert.deepEqual(out.values[k], own0[k], \`other knob \${k} passes through\`);
    if ('colours' in own0 && (home || !['fading', 'spent', 'swallowed'].includes(stage))) assert.equal(out.values.colours, own0.colours, 'colours pass through before fading');`,
);
swap("console.log(`phase layer: all 7 promises hold", "console.log(`phase layer (push 3b widened): all 7 promises hold");

fs.writeFileSync(file, crlf ? s.replace(/\n/g, '\r\n') : s);
console.log('edit-3b-3: ok');
