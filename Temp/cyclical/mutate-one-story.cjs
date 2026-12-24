/**
 * The plants for check-omega-one-story: each a copy of what it compiled (Temp/one-story-out: run the check first) with one fault put
 * back, which the check must see. Each names words its complaint must hold, so a plant can't pass by crashing. Four at a time.
 *   node Temp/cyclical/mutate-one-story.cjs
 */
const fs = require('node:fs');
const path = require('node:path');
const { execFile } = require('node:child_process');

const TEMP = path.join(__dirname, '..');
const OUT = path.join(TEMP, 'one-story-out');
const CHECK = path.join(TEMP, 'check-omega-one-story.cjs');
const C = 'backdrops/cyclical/';
// KNOWN, NOT SEEN (2026-12-24; so on main 3992234e too): 'WHOLE over the turn forgets its cycle' and "the last universe's bars said as this one's", since 70e64affc
// (2026-12-22) restated the check to the new law, a galaxy that is gone is left and the web is kept over the turn, and these two were not aimed again;
// 'a knot counts only its brightest', from where is not known.
const PLANTS = [
  ['the hover names the moment by another set of names', `${C}sim.js`, 'const act = (0, cosmology_1.actAt)(rails.f).name', "const act = require('./cycle').phaseAt(rails.f).word", 'the corner'],
  ['a knot not lit yet said to have gone out', `${C}sim.js`, ': lit ?', ': rails.t >= 0.25 ?', 'ever lit'],
  ['a knot counts only its brightest', `${C}sim.js`, 'if (rails.matterIn[i] !== 1)', 'if (rails.matterIn[i] !== 1 && rails.friction[i] >= 0.1)', 'whose own hovers'],
  ['a knot counts suns', `${C}sim.js`, "'GALAXIES'} ALIGHT`", "'SUNS'} BURNING`", 'SUNS BURNING'],
  ['a galaxy kept over the turn gives its years as ever', `${C}readout.js`, 'if (cycle !== moment.n)', 'if (false)', 'kept from the last cycle'],
  ["the last universe's bars said as this one's", `${C}readout.js`, 'other ?', 'false ?', 'entropy'],
  ["the screen's shape left out of the view", `${C}sim.js`, 'Math.min(1, aspect / (rails_1.W / rails_1.H))', '1', 'off the sides'],
  ['its years where the universe has none', `${C}readout.js`, '!(0, cosmology_1.measuresAt)(moment.f).age ||', 'false ||', 'no years where'],
  // (Since 2026-12-24 the corner says nothing at all of a galaxy not lit yet: the fault is that it does.)
  ['a galaxy spoken of before it lights', `${C}readout.js`, "if (scale >= 1 && fate_1.STAGES[of('galaxy-stage') ?? -1] === 'unlit')", 'if (false)', 'not lit yet'],
  ['a colour no galaxy comes to', `${C}map-key.js`, 'exports.LEAST_LEFT = 0.1', 'exports.LEAST_LEFT = 0', 'comes to'],
  ['WHOLE over the turn forgets its cycle', `${C}dive.js`, '?? phase.of ??', '??', 'WHOLE over the turn'],
  ['its place on the web that is gone is still said', `${C}dive.js`, '(life.n === n && state.cosmos.n === n)', 'true', 'a web that is gone'],
  ['its years run on through the stillness', `${C}dive.js`, "phase.place.stage === 'swallowed' ? phase.place.years", 'true ? phase.place.years', 'its years'],
  ['the view measured on the box at its widest', `${C}width-words.js`, 'viewLy * trueShare(f)', 'viewLy', 'ALL only when'],
  ['the nearest galaxy measured at the widest, in the corner', `${C}readout.js`, 'apart * share', 'apart', 'one distance'],
  ['the nearest galaxy measured at the widest, in both', `${C}width-words.js`, 'const distanceShare = (f) =>', 'const distanceShare = (f) => 1; const unused = (f) =>', 'not at its widest'],
  ["the heart at its size at the cycle's end", `${C}dive.js`, 'reading.value = heart.suns', 'void 0', 'the hover says'],
  ['one pace unnamed', `${C}readout.js`, 'if (worlds === null)', "if (worlds !== null)\n        return (0, time_scale_1.scaleWords)(worlds);\n    if (worlds === null)", 'both paces'],
  ['nothing said where the years stop', `${C}readout.js`, ' · NO YEARS LEFT TO COUNT', '', 'both paces'],
  ['the key: spirals the most', `${C}map-key.js`, "'ARMS ROUND A HEART'", "'ARMS ROUND A HEART; MOST OF THE SKY'", 'the key says'],
  ['a small black hole', `${C}sandbox.js`, 'DROPS A BLACK HOLE', 'DROPS A SMALL BLACK HOLE', 'hundreds of millions'],
  ['the label asked for once', 'backdrops/probe.js', 'exports.PROBE_AGAIN_MS = 1000', 'exports.PROBE_AGAIN_MS = 1e9', 'under a still hand'],
];

async function plant([name, file, from, to, says], k) {
  const dir = path.join(TEMP, `one-story-plant-${k}`);
  fs.rmSync(dir, { recursive: true, force: true });
  fs.cpSync(OUT, dir, { recursive: true });
  try {
    const target = path.join(dir, file);
    const text = fs.readFileSync(target, 'utf8');
    if (!text.includes(from)) return `NO PLACE ${name}`;
    fs.writeFileSync(target, text.replace(from, () => to));
    const said = await new Promise((done) => execFile(process.execPath, [CHECK], { env: { ...process.env, ONE_STORY_OUT: dir }, maxBuffer: 1e8 }, (error, out, err) => done(error === null ? null : `${out}${err}`)));
    const why = said === null ? '' : (/AssertionError[^:]*: (.*)/.exec(said)?.[1] ?? said.slice(-300));
    return said === null ? `MISSED   ${name}` : why.includes(says) ? `RED      ${name}: ${why.slice(0, 150)}` : `CRASHED  ${name}: ${why.slice(0, 300)}`;
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

(async () => {
  const lines = [];
  const next = PLANTS.map((each, k) => [each, k]);
  await Promise.all(
    Array.from({ length: 4 }, async () => {
      for (let job = next.shift(); job !== undefined; job = next.shift()) lines.push(await plant(...job));
    }),
  );
  console.log(lines.sort().join('\n'));
  const bad = lines.filter((line) => !line.startsWith('RED'));
  console.log(bad.length === 0 ? `mutate-one-story: all ${lines.length} plants seen` : `mutate-one-story: ${bad.length} NOT SEEN`);
  process.exitCode = bad.length === 0 ? 0 : 1;
})();
