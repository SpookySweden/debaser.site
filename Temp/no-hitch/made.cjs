#!/usr/bin/env node
/*
 * NO HITCH: a galaxy made ahead is the same galaxy, and no piece of the making is long.
 *   node Temp/no-hitch/made.cjs <old root> [new root]     HOME and twelve galaxies made by both, compared to the last number; the longest pieces of the new one
 */
const crypto = require('node:crypto');
const { loader } = require('./kit.cjs');
const [old, fresh = '.'] = process.argv.slice(2);
const seen = (value, h, held = new Set()) => {
  if (value === null || typeof value !== 'object') { h.update(typeof value === 'function' ? 'f' : `${typeof value}${Object.is(value, -0) ? '-0' : String(value)}`); return; }
  if (held.has(value)) return;
  held.add(value);
  if (ArrayBuffer.isView(value)) { h.update(new Uint8Array(value.buffer, value.byteOffset, value.byteLength)); return; }
  for (const key of Object.keys(value).sort()) { h.update(key); seen(value[key], h, held); }
};
const hash = (value) => { const h = crypto.createHash('sha1'); seen(value, h); return h.digest('hex').slice(0, 12); };
const SPECS = [['home', 1998]];
for (const kind of ['spiral', 'giant', 'dwarf']) for (const seed of [11, 202, 30303, 987654]) SPECS.push([kind, seed]);
function all(root, timed) {
  const L = loader(root);
  const [S, P] = [L('cyclical/structure.ts'), L('cyclical/places.ts')];
  L('cyclical/sim.ts');
  return SPECS.map(([kind, seed]) => {
    const spec = kind === 'home' ? { kind: 'spiral', heart: P.HOME_HEART, home: true, tilt: 1 } : { kind, heart: P.heartOf(kind, seed) };
    const steps = S.buildSteps(seed, spec);
    const took = [];
    for (;;) {
      const t = performance.now();
      const r = steps.next();
      took.push(performance.now() - t);
      if (r.done) {
        const most = Math.max(...took);
        if (timed) console.log(`${kind.padEnd(7)} ${String(seed).padEnd(7)} ${took.reduce((a, b) => a + b, 0).toFixed(0).padStart(4)} ms in ${String(took.length).padStart(4)} pieces; longest ${took.map((ms, n) => [ms, n]).sort((a, b) => b[0] - a[0]).slice(0, 5).map(([ms, n]) => `${ms.toFixed(1)} (${n})`).join(', ')}${most > 6 ? '  LONG' : ''}`);
        return hash([r.value, r.value.portrait.moreClouds?.()]);
      }
    }
  });
}
const now = all(fresh, true);
if (old) {
  const was = all(old, false);
  const red = SPECS.filter((_, n) => was[n] !== now[n]);
  console.log(red.length === 0 ? `all ${SPECS.length} galaxies the same` : `NOT the same: ${red.map((s) => s.join(' ')).join(', ')}`);
  process.exit(red.length === 0 ? 0 : 1);
}
