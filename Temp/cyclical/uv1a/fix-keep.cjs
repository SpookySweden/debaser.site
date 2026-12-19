// UV1a, coordinator-1218's ruling (2026-12-18): the cap of STAMP_LOOK.most stamps keeps a little memory so no galaxy blinks between its
// stamp and its oval: one stamped last frame (in the same picture) keeps its stamp while it stays within the top most + keep; a new one
// needs the top most. Plus the check's slow-roll claim and the plant of the cap with no memory.
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..', '..', '..');
const edit = (file, pairs) => {
  const f = path.join(ROOT, file);
  const raw = fs.readFileSync(f, 'utf8');
  const crlf = raw.includes('\r\n');
  let s = raw.replace(/\r\n/g, '\n');
  for (const [a, b] of pairs) {
    if (s.split(a).length !== 2) throw new Error(`${file}: no fit: ${a.slice(0, 80)}`);
    s = s.replace(a, () => b);
  }
  fs.writeFileSync(f, crlf ? s.replace(/\n/g, '\r\n') : s);
};
edit('app/lib/backdrops/cyclical/sim.ts', [
  ['  const allowed = ink === null ? null : stampsAllowed(c, limit);', '  const allowed = ink === null ? null : stampsAllowed(c, limit, pixels);'],
  [`  c.shaped = drawn;
}`, `  c.shaped = drawn;
  if (ink !== null) STAMPED_LAST.set(pixels, new Set((c.stampedDots ?? []).slice(0, c.stamped)));
}`],
  [` * and the most stamps a frame (the biggest on the screen; coordinator-1218 2026-12-18: the cost goes with the count).
 */
export const STAMP_LOOK = { age: 4, bright: 0.55, pan: 3, most: 64 };
let ALLOWED = new Uint8Array(0);
/** Which of the crowd may be stamped this frame: of those shaped (nearer than \`limit\`), the STAMP_LOOK.most biggest on the screen. */
function stampsAllowed(c: Crowd, limit: number): Uint8Array {`, ` * the most stamps a frame (the biggest on the screen; coordinator-1218 2026-12-18: the cost goes with the count) and how far down the
 * ranks one stamped last frame keeps its stamp (so two of a size do not swap a stamp for an oval every frame).
 */
export const STAMP_LOOK = { age: 4, bright: 0.55, pan: 3, most: 64, keep: 8 };
let ALLOWED = new Uint8Array(0);
/** The dots stamped in the last frame drawn into each picture (the cap's memory). */
const STAMPED_LAST = new WeakMap<Uint32Array, Set<number>>();
/**
 * Which of the crowd may be stamped this frame: of those shaped (nearer than \`limit\`), the STAMP_LOOK.most biggest on the screen, and
 * any stamped last frame in this picture that is still within the top most + keep.
 */
function stampsAllowed(c: Crowd, limit: number, pixels: Uint32Array): Uint8Array {
  const last = STAMPED_LAST.get(pixels);`],
  ['  for (let q = 0; q < Math.min(STAMP_LOOK.most, shaped.length); q += 1) ALLOWED[shaped[q]] = 1;', `  const kept = STAMP_LOOK.most + STAMP_LOOK.keep;
  for (let q = 0; q < Math.min(kept, shaped.length); q += 1) {
    if (q < STAMP_LOOK.most || (last !== undefined && last.has(c.dot[shaped[q]]))) ALLOWED[shaped[q]] = 1;
  }`],
]);
edit('Temp/check-cyclical-uv1a.cjs', [
  ["  ok(c.stamped > 0 && c.stamped <= 8 && full <= most, `5. at most STAMP_LOOK.most stamps a frame (${c.stamped} at 8, ${full} at ${most})`);",
    "  const keep = S.STAMP_LOOK.keep;\n  ok(c.stamped > 0 && c.stamped <= 8 + keep && full <= most + keep, `5. at most STAMP_LOOK.most stamps a frame, and keep more held over (${c.stamped} at 8, ${full} at ${most}; keep ${keep})`);\n  // No blinking: over a slow roll in, 120 frames at the busiest knot, no galaxy goes between its stamp and its oval more than once.\n  {\n    const was = new Map();\n    const flips = new Map();\n    hM.at(F0);\n    const root = hM.state.cosmos.root;\n    let roll = { ...root.cam, x: knot0.x, y: knot0.y, z: 22 };\n    Object.assign(root, { cam: { ...roll }, camTo: { ...roll }, glide: null, roamed: true });\n    hM.frame(16);\n    for (let k = 0; k < 120; k += 1) {\n      roll = { ...roll, z: roll.z * 1.004 };\n      Object.assign(root, { cam: { ...roll }, camTo: { ...roll } });\n      hM.frame(16);\n      const cr = crowdNow();\n      const now = new Set((cr.stampedDots ?? []).slice(0, cr.stamped));\n      const here = new Set();\n      for (let j = 0; j < cr.n; j += 1) {\n        const d = cr.dot[j];\n        if (d < 0 || cr.colour[j] === 0) continue;\n        here.add(d);\n        const on = now.has(d);\n        if (was.has(d) && was.get(d) !== on) flips.set(d, (flips.get(d) ?? 0) + 1);\n        was.set(d, on);\n      }\n      for (const d of [...was.keys()]) if (!here.has(d)) was.delete(d);\n    }\n    const most2 = Math.max(0, ...flips.values());\n    const blinkers = [...flips.values()].filter((n) => n > 1).length;\n    say(`slow roll (120 frames, zoom 22 to ${roll.z.toFixed(1)}): ${flips.size} galaxies changed, ${blinkers} more than once (the most ${most2})`);\n    ok(blinkers === 0, `5. NO BLINKING: over a slow roll of 120 frames no galaxy goes between stamp and oval more than once (${blinkers} did; the most ${most2} times)`);\n  }"],
]);
edit('Temp/cyclical/uv1a/mutate-uv1a.cjs', [
  ["  'STAMPS.on ignored':", "  'the cap with no memory': [SIM, '    if (q < STAMP_LOOK.most || (last !== undefined && last.has(c.dot[shaped[q]]))) ALLOWED[shaped[q]] = 1;', '    if (q < STAMP_LOOK.most) ALLOWED[shaped[q]] = 1;'],\n  'STAMPS.on ignored':"],
  ["  'no most a frame': [SIM, '  for (let q = 0; q < Math.min(STAMP_LOOK.most, shaped.length); q += 1) ALLOWED[shaped[q]] = 1;', '  for (let q = 0; q < shaped.length; q += 1) ALLOWED[shaped[q]] = 1;'],", "  'no most a frame': [SIM, '  const kept = STAMP_LOOK.most + STAMP_LOOK.keep;\\n  for (let q = 0; q < Math.min(kept, shaped.length); q += 1) {\\n    if (q < STAMP_LOOK.most || (last !== undefined && last.has(c.dot[shaped[q]]))) ALLOWED[shaped[q]] = 1;\\n  }', '  for (let q = 0; q < shaped.length; q += 1) ALLOWED[shaped[q]] = 1;'],"],
]);
console.log('ok');
