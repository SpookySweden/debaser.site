#!/usr/bin/env node
/*
 * NO HITCH: the threads of the map laid and slid as ever: the map at rest, old beside new, cell for cell, while one set of threads gives way to the next several times over.
 *   node Temp/no-hitch/same.cjs <old root> [new root]
 */
const { side } = require('./kit.cjs');
const [old, fresh = '.'] = process.argv.slice(2);
let red = 0;
for (const [w, h, f] of [[384, 216, 0.43], [480, 270, 0.62]]) {
  const [a, b] = [side(old, { f, w, h }), side(fresh, { f, w, h })];
  let off = 0;
  for (let k = 0; k < 330; k += 1) {
    a.picture();
    b.picture();
    if (Buffer.compare(Buffer.from(a.px.buffer), Buffer.from(b.px.buffer)) !== 0) { off += 1; if (off === 1) console.log(`   first at picture ${k}`); }
  }
  console.log(`${w} x ${h}, ${f} of the hour: ${330 - off} of 330 pictures the same`);
  red += off;
}
process.exit(red === 0 ? 0 : 1);
