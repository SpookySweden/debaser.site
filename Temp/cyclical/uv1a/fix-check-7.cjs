// The plants' misses, closed: (1) the lone galaxy is one with fuel left (an early moment's knot joins the views), so an ink never aged
// shows; (2) a claim at a blending zoom: every stamp is handed its galaxy's own part, and lights about that share of its cells.
// (3) 'the cap passed' comes out of the plants: the shaped limit already keeps the stamps under SMUDGE.cells (a galaxy is shaped only
// inside it), so stampable's `left` never binds here and the plant changes no cell.
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..', '..', '..');
const edit = (file, pairs) => {
  const f = path.join(ROOT, file);
  let s = fs.readFileSync(f, 'utf8');
  for (const [a, b] of pairs) {
    if (s.split(a).length !== 2) throw new Error(`${file}: no fit: ${a.slice(0, 80)}`);
    s = s.replace(a, () => b);
  }
  fs.writeFileSync(f, s);
};
edit('Temp/check-cyclical-uv1a.cjs', [
  ["const knot2 = knotAt(F2);\nsay(`knots: ${JSON.stringify(knot1)} at ${F1}, ${JSON.stringify(knot2)} at ${F2}`);",
    "const knot2 = knotAt(F2);\n// (An early moment, its galaxies with fuel left: the busiest knot of the twelve moments cost-uv1a.cjs looks over.)\nconst F0 = 0.155;\nconst knot0 = knotAt(F0);\nsay(`knots: ${JSON.stringify(knot0)} at ${F0}, ${JSON.stringify(knot1)} at ${F1}, ${JSON.stringify(knot2)} at ${F2}`);"],
  [`  let outside = 0;
  let apart = 0;
  for (const [f, k] of [[F1, knot1], [F2, knot2]]) {`, `  let outside = 0;
  let apart = 0;
  for (const [f, k] of [[F0, knot0], [F1, knot1], [F2, knot2]]) {`],
  ['c: { ...c, dot: c.dot.slice(0, c.n),', 'c: { ...c, pot: Float32Array.from(c.dot.slice(0, c.n), (d) => (d >= 0 ? hM.state.cosmos.rails.potential[d] : 0)), dot: c.dot.slice(0, c.n),'],
  [`for (const v of views) {
  for (let s = 0; s < v.c.stampedDots.length; s += 1) {
    const j = loneOf(v.c, v.c.stampedDots[s]);
    if (j < 0 || (v.c.trait[j] & 3) === 0 || v.c.zoom[j] < S.SMUDGE.shapeFrom) continue;
    const size = v.c.r[j] * S.longOf(v.c.zoom[j]);
    if (size >= 6 && (lone === null || size > lone.size)) lone = { v, j, stamp: v.c.stampedStamps[s], dot: v.c.stampedDots[s], size };
  }
}`, `// (One with fuel left first, two age steps of it at least, so its older colours are not all the same; else the biggest.)
for (const fuelled of [true, false]) {
  for (const v of views) {
    for (let s = 0; s < v.c.stampedDots.length; s += 1) {
      const j = loneOf(v.c, v.c.stampedDots[s]);
      if (j < 0 || (v.c.trait[j] & 3) === 0 || v.c.zoom[j] < S.SMUDGE.shapeFrom) continue;
      if (fuelled && Math.round(v.c.pot[j] * 31) < 2 * S.STAMP_LOOK.age) continue;
      const size = v.c.r[j] * S.longOf(v.c.zoom[j]);
      if (size >= 6 && (lone === null || size > lone.size)) lone = { v, j, stamp: v.c.stampedStamps[s], dot: v.c.stampedDots[s], size };
    }
  }
  if (lone !== null) break;
}`],
  ["/* ------------------------------------------------------------------ 6. no pop */", `/* ------------------------------------------------------------------ 6. coming near, grain by grain */
{
  // At a zoom where galaxies blend from plain smudges into their shapes, stampAt watched: what part each stamp is handed, and how many
  // of its cells it lights against the whole stamp's.
  const real = ST.stampAt;
  const calls = [];
  ST.stampAt = (pixels, w, h, cx, cy, stamp, cells, ink, young, part) => {
    const n = real(pixels, w, h, cx, cy, stamp, cells, ink, young, part);
    calls.push({ cx, cy, part, n, full: real(new Uint32Array(w * h), w, h, cx, cy, stamp, cells, ink, young, 1) });
    return n;
  };
  try {
    both(F0, knot0.x, knot0.y, 13.5);
  } finally {
    ST.stampAt = real;
  }
  const c = crowdNow();
  let checked = 0;
  const wrongPart = [];
  let blended = 0;
  const offShare = [];
  for (const call of calls) {
    let j = -1;
    for (let q = 0; q < c.n && j < 0; q += 1) if (Math.abs(c.x[q] - call.cx) < 1e-3 && Math.abs(c.y[q] - call.cy) < 1e-3) j = q;
    if (j < 0 || j === c.stood) continue;
    const z = c.zoom[j];
    const want = z >= S.SMUDGE.shapeFrom ? 1 : (z - S.SMUDGE.blend) / (S.SMUDGE.shapeFrom - S.SMUDGE.blend);
    checked += 1;
    if (call.part === undefined || Math.abs(call.part - want) > 1e-6) wrongPart.push(\`\${call.part} for \${want.toFixed(3)}\`);
    if (want < 0.9 && call.full >= 16) {
      blended += 1;
      if (Math.abs(call.n / call.full - want) > 0.25) offShare.push(\`\${call.n} of \${call.full} at \${want.toFixed(2)}\`);
    }
  }
  say(\`blending (zoom 13.5): \${checked} stamps matched, \${blended} part-shown with 16 cells or more; part wrong \${wrongPart.slice(0, 3)}; share off \${offShare.slice(0, 3)}\`);
  ok(checked > 0 && wrongPart.length === 0, \`6. COMING NEAR: every stamp is handed its galaxy's own part (\${wrongPart.length} of \${checked} not: \${wrongPart.slice(0, 3)})\`);
  ok(blended > 0 && offShare.length === 0, \`6. and lights about that share of its cells (\${offShare.length} of \${blended} off by more than a quarter: \${offShare.slice(0, 3)})\`);
}

/* ------------------------------------------------------------------ 7. no pop */`],
  ["/* ------------------------------------------------------------------ 7. cost */", "/* ------------------------------------------------------------------ 8. cost */"],
  [" *   6. NO POP: from zoom 10.5 to 17 a quarter step at a time, no step changes more of the screen than twice BASE's most;\n *   7. COST:",
    " *   6. COMING NEAR: at zoom 13.5 every stamp is handed its galaxy's own part (the blend from a plain smudge) and lights about that\n *      share of its cells;\n *   7. NO POP: from zoom 10.5 to 17 a quarter step at a time, no step changes more of the screen than twice BASE's most;\n *   8. COST:"],
]);
edit('Temp/cyclical/uv1a/mutate-uv1a.cjs', [
  ["  'the cap passed': [STAMPS, '  return now.left >= costOf(cells, flat);', '  return true;'],\n", "  // (No plant of stampable's `left`: a galaxy is shaped only inside SMUDGE.cells, so here that test never binds and the plant changes no cell.)\n"],
]);
console.log('ok');
