// THE LAND'S BEDS' bench (docs/lanes/land-beds/): the bones' own, with the beds on or off (`others`: the beds of the bones' own lane instead), and WITHOUT the old ice: with ice the dry place of the bones' FEEDBACK lies under a smooth cap.
const X = require('../land-bones/lib.cjs'), Y = require('../world-ladder/lib.cjs'), path = require('node:path');
function open({ beds = true, others = false, bones = true, ice = false, ...opts } = {}) { const L = Y.open(opts, ice ? 'rain,seas,ice' : 'rain,seas'), of = (n) => L.get(path.join(L.bench.TERRAIN, 'grown', `${n}.ts`)); L.LAKES = of('lakes'); of('bones-switch').GROWN.bones = bones; L.PILE = of('pile'); Object.assign(of('pile-switch').GROWN, { pile: beds, others }); return L; }
const DRY = { world: 'temperate:2', q: [-0.8800565, -0.3509965, 0.3198468] }, GREEN = { world: 'temperate:8', q: [-0.8617041, -0.2555291, 0.438373] };
module.exports = { ...X, open, DRY, GREEN, DOCS: path.join(__dirname, '..', '..', 'docs', 'lanes', 'land-beds') };
