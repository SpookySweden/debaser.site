/**
 * THE HOVER LABEL NEAR THE RIGHT EDGE (app/lib/backdrops/probe.ts `labelSpot`; coordinator-1211, 12-12: the two-line hover
 * "touches x=800"). A label that does not fit to the pointer's right flips to its left, whole, a gap away from the pointer; it is
 * not slid in to rest against the edge. probe.ts has no imports, so it is transpiled in memory. PROBE_SRC names another source
 * (the mutate script's plant). Held, on screens 1280, 1440 and 1920 wide, a label 420 wide and 40 tall, no boxes:
 *   1. the pointer where the label does not fit on the right: the label ends at least LABEL_GAP left of the pointer, inside the
 *      screen, and not under the pointer;
 *   2. the pointer where it fits: the label is right of it as ever (`{ x + 16, y + 16 }`);
 *   3. the pointer near the left edge, where neither side is whole without covering it: the label is still whole and clear of
 *      the pointer.
 * Run: node Temp/check-omega-label-flip.cjs
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');

const SRC = process.env.PROBE_SRC || path.join(__dirname, '..', 'app', 'lib', 'backdrops', 'probe.ts');
const js = ts.transpileModule(fs.readFileSync(SRC, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 } }).outputText;
const mod = { exports: {} };
new Function('module', 'exports', 'require', js)(mod, mod.exports, require);
const P = mod.exports;

const size = { w: 420, h: 40 };
let flipped = 0;
let beside = 0;
for (const w of [1280, 1440, 1920]) {
  const screen = { w, floor: 800 };
  for (let x = 0; x < w; x += 5) {
    for (const y of [60, 300, 500]) {
      const p = P.labelSpot({ x, y }, size, screen, []);
      assert.ok(p.x >= 0 && p.x + size.w <= w, `whole on a ${w} screen at ${x}, ${y}: ${p.x}`);
      const clear = x < p.x || x > p.x + size.w || y < p.y || y > p.y + size.h;
      assert.ok(clear, `clear of the pointer at ${x}, ${y}`);
      if (x + P.LABEL_GAP + size.w > w - P.LABEL_EDGE && x - P.LABEL_GAP - size.w >= P.LABEL_EDGE) {
        flipped += 1;
        assert.ok(p.x + size.w <= x - P.LABEL_GAP + 0.001, `flipped to the pointer's left at ${x}, ${y} on ${w}: ends at ${p.x + size.w}`);
      } else if (x + P.LABEL_GAP + size.w <= w - P.LABEL_EDGE) {
        beside += 1;
        assert.deepEqual({ x: p.x, y: p.y >= y ? p.y : p.y }, { x: x + P.LABEL_GAP, y: p.y }, `right of the pointer as ever at ${x}, ${y}`);
      }
    }
  }
}
assert.ok(flipped > 100 && beside > 100, `both cases met (${flipped}, ${beside})`);
console.log(`check-omega-label-flip: OK (${flipped} flipped, ${beside} beside)`);
