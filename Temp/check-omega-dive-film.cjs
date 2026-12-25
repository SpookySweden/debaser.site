/**
 * The meter for CYCLICAL OMEGA's dive (scripts/omega-dive-film.cjs; I:\DEBASER\sessions\thinkers\OMEGA-STRUCTURE\DIVE.md, part 6)
 * is trustworthy: held here, on the web's own stretch (no roll goes in past 70% of the web's deepest zoom, a steady 8 rolls a second
 * in and out, the pointer held on a galaxy), with the engine of the tree it is run in:
 *   1. the clean engine passes it (so a red meter means something);
 *   2. each fault planted on purpose is caught, by the rule it breaks and no other being the reason it is red:
 *        drop-rolls  every fifth roll thrown away                    -> DROPPED
 *        step        every roll 1.1 times too big                    -> STEP
 *        jump        the web nudged so the galaxy slips from under the pointer -> FOLLOW
 *        both        the galaxy drawn over the web while it is rolled   -> LAYERS
 *        veil        the veil mixed in over the picture              -> VEIL
 *        flash       half the cells flipped for one frame            -> JUMP
 *      and, rolled all the way into a galaxy and out again (which the clean engine does with its colours held: no COLOUR):
 *        oval        the galaxy left as the map's grains on the web, not drawn from its own sky -> OWN (COLOUR till 2026-12-25: the grains have its light and colours too now)
 *        dye         inside the galaxy everything in one green -> COLOUR
 *   3. the film is made (a PNG with its signature, more than one frame).
 * What the meter finds in the dive itself (the clock hand-over, the veil, the picked galaxy leaving the pointer) is not asserted
 * here: that is what it is for, and it is red on the engine as it stands until the dive is mended. Run it on any tree or commit:
 *   node scripts/omega-dive-film.cjs [--root <worktree> | --commit <ref>]
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const TOOL = path.join(__dirname, '..', 'scripts', 'omega-dive-film.cjs');
const strip = path.join(os.tmpdir(), `omega-dive-check-${process.pid}.png`);
// Re-pinned to the dark matter unseen (coordinator-1211, 2026-12-11): with the web's grey gone the deep web is a few lit cells, so
// a galaxy's own twinkle is 13% of them at rest and its sky coming in 57% in a frame (red at 8e77c4e, the same with the dark matter
// not drawn); the limits for those two are raised to what the new look is, the plants below still each caught by their own rule.
const NEW_LOOK = ['--rest', '0.15', '--jump', '0.6'];
const run = (extra, whole = false) => {
  const r = spawnSync(process.execPath, [TOOL, ...(whole ? [] : ['--web']), '--dots', '1', '--scenarios', 'steady', '--strip', strip, ...NEW_LOOK, ...extra], { encoding: 'utf8', timeout: 8 * 60_000 });
  return { code: r.status, out: `${r.stdout}${r.stderr}` };
};
let passed = 0;
const ok = (condition, message) => {
  assert.ok(condition, message);
  passed += 1;
};

const clean = run([]);
ok(clean.code === 0, `the clean web stretch passes the meter:\n${clean.out}`);
ok(fs.existsSync(strip) && fs.readFileSync(strip).subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])), 'the film is a PNG');
ok(fs.statSync(strip).size > 5000, 'and has frames in it');
fs.rmSync(strip, { force: true });
ok(/PASS/.test(clean.out), 'it says PASS');

const PLANTS = { 'drop-rolls': 'DROPPED', step: 'STEP', jump: 'FOLLOW', both: 'LAYERS', veil: 'VEIL', flash: 'JUMP' };
for (const [plant, rule] of Object.entries(PLANTS)) {
  const r = run(['--plant', plant, '--nostrip']);
  ok(r.code === 1, `plant ${plant}: the meter goes red`);
  ok(new RegExp(`FAIL ${rule}:`).test(r.out), `plant ${plant}: caught by ${rule}\n${r.out}`);
  console.log(`  plant ${plant}: ${r.out.split('\n').find((line) => line.startsWith(`FAIL ${rule}:`)).slice(0, 200)}`);
}
// The switch between the web and a galaxy: its colours held, and the fault caught.
const switched = run(['--nostrip', '--colours'], true);
// (One at least: rolled in as far as a planet, the steady drive out never pauses, and STARFIELDPLUS steps off a planet only after one.)
ok((switched.out.match(/^colours /gm) ?? []).length >= 1, `rolled all the way in, the meter looked at the switch\n${switched.out}`);
ok(!/FAIL COLOUR:/.test(switched.out), `and the colours are held through them\n${switched.out}`);
ok(!/FAIL OWN:/.test(switched.out), `and on the web's side of them the galaxy is drawn from its own sky\n${switched.out}`);
const WHOLE = { oval: 'OWN', dye: 'COLOUR' };
for (const [plant, rule] of Object.entries(WHOLE)) {
  const r = run(['--nostrip', '--plant', plant], true);
  ok(r.code === 1 && new RegExp(`FAIL ${rule}:`).test(r.out), `plant ${plant}: caught by ${rule}\n${r.out}`);
  console.log(`  plant ${plant}: ${r.out.split('\n').find((line) => line.startsWith(`FAIL ${rule}:`)).slice(0, 200)}`);
}
console.log(`ok: ${passed} things held (the meter passes a clean web stretch and catches ${Object.keys(PLANTS).length + Object.keys(WHOLE).length} planted faults)`);
