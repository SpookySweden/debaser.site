// UV1a: at most STAMP_LOOK.most stamps a frame, the biggest on the screen first (coordinator-1218's cost question: the cost goes with the
// count, up to 234 at the busiest knot; the small ones, 4 to 8 cells, read nearly as their plain ovals). Plus the check's claim.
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
  [`  let drawn = 0;
  c.stamped = 0;
  let flat = true;`, `  let drawn = 0;
  c.stamped = 0;
  const allowed = ink === null ? null : stampsAllowed(c, limit);
  let flat = true;`],
  ['      const stamp = ink === null ? null : stampFor(c, j, ink, SMUDGE.cells - drawn);', '      const stamp = ink === null || allowed === null || allowed[j] === 0 ? null : stampFor(c, j, ink, SMUDGE.cells - drawn);'],
  [`/** UV1a's look: a step of age (of POTENTIAL_STEPS' 32), how far a bright cell goes to white, and the pan (cells a frame) that is gliding fast. */
export const STAMP_LOOK = { age: 4, bright: 0.55, pan: 3 };`, `/**
 * UV1a's look: a step of age (of POTENTIAL_STEPS' 32), how far a bright cell goes to white, the pan (cells a frame) that is gliding fast,
 * and the most stamps a frame (the biggest on the screen; coordinator-1218 2026-12-18: the cost goes with the count).
 */
export const STAMP_LOOK = { age: 4, bright: 0.55, pan: 3, most: 64 };
let ALLOWED = new Uint8Array(0);
/** Which of the crowd may be stamped this frame: of those shaped (nearer than \`limit\`), the STAMP_LOOK.most biggest on the screen. */
function stampsAllowed(c: Crowd, limit: number): Uint8Array {
  if (ALLOWED.length < c.n) ALLOWED = new Uint8Array(Math.max(1024, c.n * 2));
  const sizeOf = (j: number): number => ((c.trait[j] & 3) === 1 ? c.r[j] * longOf(c.zoom[j]) : c.r[j]);
  const shaped: number[] = [];
  for (let j = 0; j < c.n; j += 1) {
    ALLOWED[j] = 0;
    if (c.colour[j] !== 0 && c.away[j] < limit && c.dot[j] >= 0) shaped.push(j);
  }
  if (shaped.length > STAMP_LOOK.most) shaped.sort((a, b) => sizeOf(b) - sizeOf(a));
  for (let q = 0; q < Math.min(STAMP_LOOK.most, shaped.length); q += 1) ALLOWED[shaped[q]] = 1;
  return ALLOWED;
}`],
]);
edit('Temp/check-cyclical-uv1a.cjs', [
  [`  ok(full > 0 && cut < full, \`5. with the budget cut to half what they spend, fewer are stamped (\${cut} of \${full})\`);`, `  ok(full > 0 && cut < full, \`5. with the budget cut to half what they spend, fewer are stamped (\${cut} of \${full})\`);
  // The most a frame, the biggest first.
  const most = S.STAMP_LOOK.most;
  S.STAMP_LOOK.most = 8;
  both(F1, knot1.x, knot1.y, 40);
  S.STAMP_LOOK.most = most;
  const c = crowdNow();
  const sizeOf = (j) => ((c.trait[j] & 3) === 1 ? c.r[j] * S.longOf(c.zoom[j]) : c.r[j]);
  const stampedSet = new Set((c.stampedDots ?? []).slice(0, c.stamped));
  let smallest = Infinity;
  const others = [];
  for (let j = 0; j < c.n; j += 1) {
    if (c.colour[j] === 0 || c.zoom[j] < S.SMUDGE.blend) continue;
    if (stampedSet.has(c.dot[j])) smallest = Math.min(smallest, sizeOf(j));
    else if ((c.trait[j] & 3) !== 0) others.push(sizeOf(j));
  }
  const bigger = others.filter((s) => s > smallest * 1.5).length;
  say(\`most 8: \${c.stamped} stamped (\${full} at \${most}), the smallest \${smallest.toFixed(1)} cells; \${bigger} unstamped galaxies half as big again\`);
  ok(c.stamped > 0 && c.stamped <= 8 && full <= most, \`5. at most STAMP_LOOK.most stamps a frame (\${c.stamped} at 8, \${full} at \${most})\`);
  ok(bigger <= 2, \`5. and the biggest are the ones stamped (\${bigger} unstamped galaxies half as big again as the smallest stamped)\`);`],
  [' *      the budget cut to half what they spend fewer are stamped; none is under STAMPS.least cells;', ' *      the budget cut to half what they spend fewer are stamped; none is under STAMPS.least cells; at most STAMP_LOOK.most a frame,\n *      the biggest first;'],
]);
edit('Temp/cyclical/uv1a/mutate-uv1a.cjs', [
  [`  'STAMPS.on ignored':`, `  'no most a frame': [SIM, '  for (let q = 0; q < Math.min(STAMP_LOOK.most, shaped.length); q += 1) ALLOWED[shaped[q]] = 1;', '  for (let q = 0; q < shaped.length; q += 1) ALLOWED[shaped[q]] = 1;'],
  'the smallest stamped first': [SIM, '  if (shaped.length > STAMP_LOOK.most) shaped.sort((a, b) => sizeOf(b) - sizeOf(a));', '  if (shaped.length > STAMP_LOOK.most) shaped.sort((a, b) => sizeOf(a) - sizeOf(b));'],
  'STAMPS.on ignored':`],
]);
console.log('ok');
