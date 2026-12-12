// DIVE part 4's plants against check-cyclical-websky: each fault in the compiled websky.js must turn the check red.
const fs = require('fs');
const { execSync } = require('child_process');
const f = 'Temp/cyclical-dive-out/backdrops/cyclical/websky.js';
const keep = fs.readFileSync(f, 'utf8');
const plants = [
  ['light 1', 'light: 0.6,', 'light: 1,'],
  ['flatness its own', 'flat: oval.flat,', 'flat: 0.3 + ((0, rails_1.hash)(i, 91, 5) / 4294967296) * 0.5,'],
  ['tilt its own', 'lean: oval.lean,', 'lean: oval.lean + 0.4,'],
  ['size a fifth over', 'size: (half * depth) / camera.focal,', 'size: (half * 1.2 * depth) / camera.focal,'],
  ['heights dropped', 'web.height - open * lift[i],', 'web.height,'],
];
try {
  for (const [name, a, b] of plants) {
    if (keep.split(a).length !== 2) throw new Error('not once: ' + a);
    fs.writeFileSync(f, keep.replace(a, () => b));
    let out = '';
    try {
      out = execSync('node Temp/check-cyclical-websky.cjs', { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
    } catch (e) {
      out = (e.stdout || '') + (e.stderr || '');
    }
    const caught = (out.match(/AssertionError[^\n]*/) || [null])[0];
    console.log(caught ? 'CAUGHT' : 'MISSED', name, caught ? caught.slice(0, 160) : '');
  }
} finally {
  fs.writeFileSync(f, keep);
}
