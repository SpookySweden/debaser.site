/* SECOND SUNS 4: the other worlds' fingerprints as check-terrain-eye.cjs takes them (the readable ground off): node Temp/SECOND-SUNS/pin.cjs [none]   `none`: with no sun given to the air. */
const fs = require('node:fs'), path = require('node:path'), os = require('node:os');
const { makeLoader, TERRAIN } = require('../terrain-bake2/loader.cjs');
const over = {};
if (process.argv[2] === 'none') {
  const f = path.join(TERRAIN, 'globe.ts');
  const t = fs.readFileSync(f, 'utf8');
  if (!t.includes('airFrame({ suns: airSuns')) throw new Error('its line is gone');
  over[f] = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'pin-')), 'globe.ts');
  fs.writeFileSync(over[f], t.replace('airFrame({ suns: airSuns', 'airFrame({ suns: []'));
}
const load = makeLoader(over);
load(path.join(TERRAIN, 'finish.ts')).READ.on = false;
console.log(JSON.stringify(require('../eye-digest.cjs').digest(undefined, 3, load), null, 1));
