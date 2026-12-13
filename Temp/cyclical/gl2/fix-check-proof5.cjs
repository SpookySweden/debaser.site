const fs = require('fs');
const c = 'Temp/check-cyclical-great.cjs';
let t = fs.readFileSync(c, 'utf8');
const start = t.indexOf('  // GALAXY-LIFE 19 (Luke T1): thinned so about 40 at most run at once.');
const end = t.indexOf('  assert.ok(Math.abs(thinned - able * G.GREAT.thin)');
if (start < 0 || end < start) throw new Error('block');
t = t.slice(0, start) + t.slice(end);
const anchor = '// ---------------------------------------------------------------------------------------------------------------------\n// 2. The count, exactly.';
if (t.split(anchor).length !== 2) throw new Error('anchor');
const block = `// ---------------------------------------------------------------------------------------------------------------------
// 1b. The shape of the hour (GALAXY-LIFE 19.6). Two facts, kept apart.
{
  // Proof 5: the busiest minute for ALL lit meetings begun (A and B; cycles 7, 54, 101 together) falls after the turn of the
  // gaps (f 0.6, minute 36), and before the half hour when the universe never widens (WIDEST 1).
  const busiestBegun = (widest) => {
    const keep = cosmo.WIDTH.widest;
    cosmo.WIDTH.widest = widest;
    const bins = new Array(61).fill(0);
    try {
      for (const n of [7, 54, 101]) for (const m of G.meetingsOf(cycleOf(n))) if (m.tally !== 'C') bins[Math.floor(m.start * 60)] += 1;
    } finally {
      cosmo.WIDTH.widest = keep;
    }
    let best = 0;
    for (let i = 0; i < 61; i += 1) if (bins[i] > bins[best]) best = i;
    return best;
  };
  const wide = busiestBegun(3);
  assert.ok(wide >= 36, \`proof 5: the busiest minute for lit meetings begun falls after the turn (minute \${wide}; the second count: 37)\`);
  const flat = busiestBegun(1);
  assert.ok(flat < 30, \`proof 5: at WIDEST 1 it falls before the half hour (minute \${flat}; 24 when written)\`);
  // A fact of its own (not proof 5): the GREAT ones under way, thinned by GREAT.thin, run about 40 at most at once, busiest near
  // the half hour (minutes 23 to 28 on all 20 cycles; cycle 336 is the busiest, Temp/cyclical/gl2/thin-share2.cjs).
  const busy = G.keptOf(G.meetingsOf(cycleOf(336)), 'gassy');
  let most = 0;
  let at = 0;
  for (let s = 0; s <= 240; s += 1) {
    const f = s / 240;
    let on = 0;
    for (const m of busy) if (m.start <= f && m.end > f) on += 1;
    if (on > most) {
      most = on;
      at = f;
    }
  }
  assert.ok(most <= 40 && most >= 20, \`the busiest cycle has about 40 great at most under way at once (\${most})\`);
  assert.ok(at * 60 >= 20 && at * 60 <= 32, \`the great ones under way are busiest near the half hour (minute \${Math.round(at * 60)})\`);
}

`;
t = t.replace(anchor, block + anchor);
fs.writeFileSync(c, t);
const mf = 'Temp/cyclical/mutate-great.cjs';
let s = fs.readFileSync(mf, 'utf8');
const at = s.indexOf('\n];', s.indexOf('const PLANTS'));
const P = (name, from, to) => `  { name: ${JSON.stringify(name)}, from: ${JSON.stringify(from)}, to: ${JSON.stringify(to)} },`;
s = s.slice(0, at) + '\n' + [
  P('proof 5 at WIDEST 3: the search starts late enough to hide nothing, but runs on flat ground (width read as 1 + 0)', 'const width = widthAt(f);', 'const width = widthAt(f) * 0 + 1;'),
  P('proof 5 at WIDEST 1: the search starts at minute 27 (the early rush lost)', 'const first = Math.ceil(GREAT.from * GREAT.steps);', 'const first = Math.ceil(0.45 * GREAT.steps);'),
  P('great under way busiest late: gassy keeps the late ones instead of the young', 'm.lighter >= 1 && m.youngest < GREAT.gas', 'm.lighter >= 1 && m.start > 0.6'),
].join('\n') + s.slice(at);
fs.writeFileSync(mf, s);
console.log('ok');
