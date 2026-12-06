// The saved row's size with every knob of every background moved (as Temp/check-backdrops.cjs builds it), with POINTER in:
// the number for push 1's line. Run after `npm run checks -- --only check-backdrops` has compiled Temp/backdrops-out.
//   node Temp/cyclical/row-room.cjs
const path = require('node:path');
const OUT = path.join(__dirname, '..', 'backdrops-out');
const K = require(path.join(OUT, 'lib/backdrops/knobs.js'));
const store = require(path.join(OUT, 'lib/backdrops/store.js'));
const registry = require(path.join(OUT, 'lib/backdrops/registry.js'));
const defs = registry.BACKDROP_DEFS;
const scenesOf = (make) => Object.fromEntries(defs.map((def) => [def.id, make(def)]));
const moved = (def) =>
  K.parseValues(def, Object.fromEntries(def.knobs.map((knob) => [knob.key, knob.kind === 'range' ? (def.defaults[knob.key] === knob.max ? knob.min : knob.max) : knob.kind === 'switch' ? !def.defaults[knob.key] : knob.options[knob.options.length - 1].value])));
const most = { scenes: scenesOf((def) => ({ values: moved(def), extras: { locks: def.knobs.map((knob) => knob.key), sway: Object.fromEntries(def.knobs.filter((knob) => knob.kind === 'range').map((knob) => [knob.key, [knob.min, knob.max]])) } })), backdrop: 'fluid' };
const row = JSON.stringify(store.rowObject(most));
const values = JSON.stringify(store.rowObject({ scenes: scenesOf((def) => ({ values: moved(def), extras: { locks: [], sway: {} } })), backdrop: 'fluid' }));
const cyclical = defs.find((def) => def.id === 'cyclical');
console.log(`every knob moved, sways and locks too (trimmed to fit): ${row.length} characters; every knob moved, no sways or locks: ${values.length}; ROW_ROOM ${store.ROW_ROOM}; the table's limit 4096`);
console.log(`CYCLICAL OMEGA moved: ${JSON.stringify(moved(cyclical))}`);
process.exit(row.length <= store.ROW_ROOM && values.length <= store.ROW_ROOM ? 0 : 1);
