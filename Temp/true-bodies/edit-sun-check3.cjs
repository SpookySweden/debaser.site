// scratch (TRUE BODIES G2): check-omega-true-sun.cjs gains claim 4 (a world let loose, lying on its sun, is drawn meeting it) with the
// freeInFrame call line patched in on the fly while STARFIELD has not added it to sim.ts; and the plant that bypasses the sphere.
const fs = require('node:fs');
const file = require('node:path').join(__dirname, '..', 'check-omega-true-sun.cjs');
let s = fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n');
const swap = (a, b) => { if (s.split(a).length !== 2) throw new Error('not exactly once: ' + a.slice(0, 90)); s = s.replace(a, b); };
swap("const PLANTS = {", `// The one line STARFIELD adds to its \`freeInFrame\` (until it is in sim.ts the check puts it in a copy; once it is there this does nothing).
const FREE_HOOK = [
  '  if (b.kind === PLANET && b.of !== undefined) {\\n    shiftInFrame(state, at, b.of >> 4, rf, gearG, rulerSun);',
  '  if (b.kind === PLANET && b.of !== undefined) {\\n    if (RATIOS.SUN !== 1) widenFree(state, b.of >> 4, b, at);\\n    shiftInFrame(state, at, b.of >> 4, rf, gearG, rulerSun);',
];
const PLANTS = {`);
swap("  'worlds-not-widened':", "  // A loose body widened but not laid on the sun (the sphere bypassed).\n  'sphere-bypassed': ['sim.ts', 'seenNear(FREE_OWN, FREE_OFFSET, b.r * size, -2, FREE_SPHERES, 1, at);', 'at.x = FREE_OWN.x; at.y = FREE_OWN.y; at.z = FREE_OWN.z;', /4\\. A WORLD LET LOOSE/],\n  'worlds-not-widened':");
swap("    const plant = planted ? PLANTS[PLANT] : undefined;", "    if (planted && path.dirname(file) === appDir && path.basename(file) === 'sim.ts' && !source.includes('widenFree(state, b.of >> 4, b, at)')) {\n      assert.equal(source.split(FREE_HOOK[0]).length, 2, 'the freeInFrame hook text is in sim.ts exactly once');\n      source = source.replace(FREE_HOOK[0], FREE_HOOK[1]);\n    }\n    const plant = planted ? PLANTS[PLANT] : undefined;");
swap("const scene = (X, gear, sun, frame, values = V) => {", "const scene = (X, gear, sun, frame, values = V, prep = null) => {");
swap("    const pixels = new Uint32Array(W * H);\n    engine.render(state, V, pixels, palette, env);", "    if (prep !== null) prep(state, k);\n    const pixels = new Uint32Array(W * H);\n    engine.render(state, V, pixels, palette, env);");
swap("console.log(fails.length === 0", `claim('4. A WORLD LET LOOSE and lying on its sun is drawn meeting it (a falling body), where the widening alone would draw it 52 radii out', () => {
  const P = WM.at ? null : null;
  const POW = mine(path.join(APP, 'powers.ts'));
  let body = null;
  const S = scene(WM, true, true, 'in', V, (state, k) => {
    const system = state.systems[k];
    const off = state.sb.off;
    const sunR = system.radius * state.drawnSize;
    const r = 0.06;
    // a world let loose from this system (kind PLANET, of = system x 16 + planet), at rest, one sun radius and its own radius out along the sun's x
    body = POW.addFree(state.sb, POW.PLANET, { x: system.x + off[k * 3] + sunR + r * state.drawnSize, y: system.y + off[k * 3 + 1], z: system.z + off[k * 3 + 2] }, { x: 0, y: 0, z: 0 }, 0.0001, r, 0.5, 0.5);
    body.of = k * 16;
  });
  assert.ok(!Number.isNaN(body.sx) && !Number.isNaN(S.sun[0]), \`the body (\${body.sx}, \${body.sy}) and the sun (\${S.sun[0]}) were drawn\`);
  const R = sunRadiusCells(S);
  const apart = Math.hypot(body.sx - S.sun[0], body.sy - S.sun[1]);
  const touching = R + body.sr;
  assert.ok(Math.abs(apart - touching) <= Math.max(1.5, 0.15 * touching), \`the body is \${apart.toFixed(1)} cells from the sun's middle, the two radii are \${touching.toFixed(1)} (the sun \${R.toFixed(1)}, the body \${body.sr.toFixed(1)})\`);
});

console.log(fails.length === 0`);
fs.writeFileSync(file, s);
