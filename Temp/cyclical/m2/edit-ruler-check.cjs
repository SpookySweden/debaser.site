// check-cyclical-readout gains M2 THE RULER: where widths sit, the families, the ticks, and the strip drawn with its marker.
const fs = require('fs');
const path = require('path');
const f = path.join(__dirname, '..', '..', 'check-cyclical-readout.cjs');
let s = fs.readFileSync(f, 'utf8');
const nl = s.includes('\r\n') ? '\r\n' : '\n';
s = s.replace(/\r\n/g, '\n');
const a = "  assert.ok(!shown(NOW).includes('data-cyclical-where'), 'no readings for the scale: no line drawn');\n}\n";
if (s.split(a).length !== 2) throw new Error('anchor');
s = s.replace(a, a + `
// SCALE-STRETCH M2, THE RULER: 120,000 LY at the top, 300 M at the bottom, a tick per factor of ten, the families in order, and
// the marker where the view's width is ('ruler-ly'), drawn down the right edge only with the readout.
{
  const LY = O.LY_M;
  assert.equal(O.rulerAt(120_000 * LY), 0, 'the ruler: 120,000 LY at the top');
  assert.equal(O.rulerAt(300), 1, 'the ruler: 300 M at the bottom');
  assert.equal(O.rulerAt(93e9 * LY), 0, 'the ruler: the cosmos, wider than the top, held at the top');
  assert.equal(O.rulerAt(1), 1, 'the ruler: under 300 M, held at the bottom');
  for (let e = 3; e < 21; e += 1) assert.ok(O.rulerAt(10 ** e) > O.rulerAt(10 ** (e + 1)), \`the ruler: wider is higher (1e\${e} M)\`);
  assert.equal(O.RULER_TICKS.length, 21, \`the ruler: a tick per factor of ten and its two ends (\${O.RULER_TICKS.length})\`);
  const families = [[100_000 * LY, 'GALAXY'], [5 * LY, 'BETWEEN SUNS'], [1.5e11, 'SYSTEM'], [7.7e8, 'WORLD AND MOONS'], [1.27e7, 'WORLD'], [1_000, 'GROUND']];
  for (const [mm, want] of families) assert.equal(O.rulerBand(mm), want, \`the ruler: \${mm} M is \${want}\`);
  assert.deepEqual(O.RULER_NAMES.map((n) => n.name), ['GALAXY', 'BETWEEN SUNS', 'SYSTEM', 'WORLD AND MOONS', 'WORLD', 'GROUND'], 'the ruler: the families, widest first');
  for (let i = 1; i < O.RULER_NAMES.length; i += 1) assert.ok(O.RULER_NAMES[i].at > O.RULER_NAMES[i - 1].at, 'the ruler: each name below the wider one');
  assert.equal(O.rulerMark([]), null, 'the ruler: no reading, no marker');
  const mark = O.rulerMark(m({ 'ruler-ly': 5 }));
  assert.ok(mark !== null && mark.band === 'BETWEEN SUNS' && Math.abs(mark.at - O.rulerAt(5 * LY)) < 1e-12, 'the ruler: 5 LY across marks BETWEEN SUNS');
  world.values = { readout: 'on', minutes: 60 };
  world.meters = [{ id: 'entropy', value: 37, history: [] }, ...m({ scale: 2, kind: 1, 'heart-ly': 26_000, 'ruler-ly': 5 }).map((x) => ({ ...x, history: [] }))];
  const drawn = shown(NOW);
  assert.equal((drawn.match(/data-cyclical-ruler=/g) ?? []).length, 1, 'the ruler: drawn once with the readout');
  assert.ok(drawn.includes('data-ruler-band="BETWEEN SUNS"') && drawn.includes(\`data-ruler-at="\${O.rulerAt(5 * LY).toFixed(4)}"\`), 'the ruler: its marker at the view\\'s width');
  assert.equal((drawn.match(/cyclical-ruler-tick/g) ?? []).length, O.RULER_TICKS.length, 'the ruler: every tick drawn');
  assert.ok(/cyclical-ruler [^"]*max-sm:hidden/.test(drawn) && /data-cyclical-ruler="" [^>]*|aria-hidden="true"[^>]*data-cyclical-ruler/.test(drawn), 'the ruler: hidden under 640 wide, and from readers');
  world.meters = world.meters.filter((x) => x.id !== 'ruler-ly');
  assert.ok(!shown(NOW).includes('data-cyclical-ruler'), 'the ruler: none without its reading');
  world.values = { readout: 'off', minutes: 60 };
  world.meters = [...world.meters, ...m({ 'ruler-ly': 5 }).map((x) => ({ ...x, history: [] }))];
  assert.ok(!shown(NOW).includes('data-cyclical-ruler'), 'the ruler: none with READOUT off');
}
`);
fs.writeFileSync(f, s.replace(/\n/g, nl));
console.log('ok');
