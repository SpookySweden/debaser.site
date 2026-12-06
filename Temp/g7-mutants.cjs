// Push 7a red first: copies of the compiled engine, each with one thing broken, for the descent check to catch
// (`node Temp/check-starfieldplus-descent.cjs Temp/g7-mut-<name>`). Each case is a list of [file, find, put].
const fs = require('fs');
const path = require('path');
const from = path.join(__dirname, 'starfieldplus-descent-out');
const cases = {
  // R1202-08 undone: the night side flat again.
  notexture: [['ground.js', /if \(r < 4\)\s*return;/, 'return;']],
  // The night texture one flat tone.
  flat: [['ground.js', /pixels\[i\] = p < exports\.SEA \? deep : p < exports\.LOWLAND \? mid : high;/, 'pixels[i] = high;']],
  // The ground's lights without the MAN-MADE switch (its stretches read and its lights drawn either way).
  nogate: [
    ['ground.js', /look\.manmade && reach < r - 1 &&/, 'reach < r - 1 &&'],
    ['ground.js', /if \(look\.manmade && land && e <= 0\.62\) \{/, 'if (land && e <= 0.62) {'],
  ],
  // City lights at sea as well (the stretch read at sea, and the sea's dots taken as land's).
  citysea: [
    ['ground.js', /if \(look\.manmade && land && e <= 0\.62\) \{/, 'if (look.manmade && e <= 0.62) {'],
    ['ground.js', /\(land \? gather > 0 : e >= exports\.SEA - 0\.05\)/, '(gather > 0 || e >= exports.SEA - 0.05)'],
    ['ground.js', /const could = land \?/, 'const could = true ?'],
    ['ground.js', /if \(land\) \{\s*\/\/ Cities gather/, 'if (true) { // Cities gather'],
  ],
  // No ripple: the ground drawn whole the moment its rung is reached.
  noripple: [['sim.js', /const groundPart = groundRung === null \? 0 : [^;]*;/, 'const groundPart = groundRung === null ? 0 : groundRung.rung === 1 ? 1 : 0;']],
  // A boat's light measured on the ground's longer step: smeared over several dots where the ground is foreshortened.
  smear: [['ground.js', /if \(det > 1e-30\) \{/, 'if (false) {']],
  // The night texture on every big planet, out in the open sky too.
  opensky: [['sim.js', /if \(mine && groundPart < 1\)/, 'if (groundPart < 1)']],
};
for (const [name, edits] of Object.entries(cases)) {
  const to = path.join(__dirname, `g7-mut-${name}`);
  fs.rmSync(to, { recursive: true, force: true });
  fs.cpSync(from, to, { recursive: true });
  for (const [file, find, put] of edits) {
    const at = path.join(to, 'backdrops', 'starfieldplus', file);
    const src = fs.readFileSync(at, 'utf8');
    if (!find.test(src)) throw new Error(`${name}: not found: ${find}`);
    fs.writeFileSync(at, src.replace(find, put));
  }
  console.log(name, 'ready');
}
