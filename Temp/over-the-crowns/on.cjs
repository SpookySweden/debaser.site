// THE SWITCH, ON FOR THESE BENCHES. In the line it stands off (app/.../round/crown-switch.ts); whoever loads this first gets every page's bundle with the crowns on. Loaded before any stage, for a stage takes the bundler as it finds it.
const B = require('../round-ground/build.cjs'), was = B.bundle, OFF = 'CROWNS_ON: boolean = false', TRUE = 'CROWNS_ON: boolean = true', stands = require('node:fs').readFileSync(require('node:path').join(__dirname, '../../app/lib/backdrops/starfieldplus/terrain/round/crown-switch.ts'), 'utf8').includes(TRUE);
/** The switch as a planted change (none, once it stands on in the line). */
const ON = stands ? [] : [['round/crown-switch.ts', OFF, TRUE]]; B.bundle = (plants = []) => was([...ON, ...plants]);
module.exports = { ON };
