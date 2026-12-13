// The ruler's reading inside a galaxy from the camera itself: how wide the view is at what it looks at (the visited sun, or the
// galaxy's middle), in LY between suns and in AU once a system is reached (the galaxy's two scales, until G0's rulers).
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..', '..', '..');
const edit = (rel, pairs) => {
  const f = path.join(root, rel);
  let s = fs.readFileSync(f, 'utf8');
  const nl = s.includes('\r\n') ? '\r\n' : '\n';
  s = s.replace(/\r\n/g, '\n');
  for (const [a, b] of pairs) {
    if (s.split(a).length !== 2) throw new Error(`anchor in ${rel}: ${a.slice(0, 70)}`);
    s = s.replace(a, b);
  }
  fs.writeFileSync(f, s.replace(/\n/g, nl));
  console.log('ok', rel);
};
edit('app/lib/backdrops/cyclical/dive.ts', [
  ["import { quietReadings } from './quiet';", "import { LY_PER_UNIT } from './layout';\nimport { quietReadings } from './quiet';"],
  [`/** A galaxy whose structure is not known yet is read as this wide on the ruler (a spiral's width, LY). */
const RULER_GALAXY_LY = 100_000;

/**
 * SCALE-STRETCH M2, THE RULER: how wide the view is in light-years at every rung, from THE one number (\`depthOf\`). On the web,
 * the web's own width (1 the whole cosmos). The web's zoom is not true scale (a galaxy fills the view at ZOOM.most, where the
 * cosmos would be a billion LY across), so inside a galaxy it is the galaxy's own width at the hand-over, narrower by each roll in.
 * Inside a system it still goes by the galaxy's zoom until G0's rulers (SCALE-STRETCH §17): near, not exact.
 */
function rulerReading(state: OmegaState, values: Values): Reading {
  const depth = Math.max(1e-9, depthOf(state, values));
  if (state.rung !== 'galaxy' || state.galaxy === null) return { id: 'ruler-ly', label: 'RULER', value: UNIVERSE_LY / depth, most: UNIVERSE_LY, quiet: true };
  const across = STRUCTURE_OF.get(state.galaxy)?.acrossLy ?? RULER_GALAXY_LY;
  return { id: 'ruler-ly', label: 'RULER', value: (across * ZOOM.most) / depth, most: UNIVERSE_LY, quiet: true };
}`, `/** Inside a system a galaxy unit is this many AU (\`structure.ts\`'s own, for its FROM SUN reading); a light-year in AU. */
const RULER_AU_PER_UNIT = 0.25;
const AU_PER_LY = 63_241;

/**
 * SCALE-STRETCH M2, THE RULER: how wide the view is, in light-years, at every rung. On the web, the web's own width from THE one
 * number (\`depthOf\`, 1 the whole cosmos). Inside a galaxy, from its camera: the view's width at what it looks at (the visited
 * sun, or the galaxy's middle), at the lens's cells per unit; between suns a unit is \`LY_PER_UNIT\` light-years, once a system
 * is reached \`RULER_AU_PER_UNIT\` AU (the galaxy's two scales: the marker steps down as you arrive, until G0's rulers, §17).
 */
function rulerReading(state: OmegaState, values: Values): Reading {
  const galaxy = state.galaxy;
  if (state.rung !== 'galaxy' || galaxy === null) return { id: 'ruler-ly', label: 'RULER', value: UNIVERSE_LY / Math.max(1e-9, depthOf(state, values)), most: UNIVERSE_LY, quiet: true };
  const { camera, visit } = galaxy;
  const sun = visit === null ? undefined : galaxy.systems[visit.system];
  const d = Math.hypot(camera.x - (sun?.x ?? 0), camera.y - (sun?.y ?? 0), camera.z - (sun?.z ?? 0));
  const units = (galaxy.w * Math.max(1e-6, d)) / Math.max(1e-9, camera.focal);
  const ly = scaleOf(state) >= 2 ? (units * RULER_AU_PER_UNIT) / AU_PER_LY : units * LY_PER_UNIT;
  return { id: 'ruler-ly', label: 'RULER', value: ly, most: UNIVERSE_LY, quiet: true };
}`],
]);
edit('Temp/check-cyclical-dive.cjs', [
  ["    ok(Math.abs(ruler - (st.acrossLy * S.ZOOM.most) / O.depthOf(spiral, v)) <= 1e-9 * ruler && ruler < st.acrossLy, `M2: the ruler's reading, the galaxy's width narrowed by depthOf (${Math.round(ruler)} LY across, the galaxy ${Math.round(st.acrossLy)})`);", `    const cam = spiral.galaxy.camera;
    const sun = sys[keptVisit.system];
    const want = (spiral.galaxy.w * Math.hypot(cam.x - sun.x, cam.y - sun.y, cam.z - sun.z)) / cam.focal;
    const scale = O.scaleOf(spiral);
    ok(Math.abs(ruler - (scale >= 2 ? (want * 0.25) / 63_241 : want * 23)) <= 1e-9 * ruler && ruler > 0 && ruler < st.acrossLy * 2, \`M2: the ruler's reading, the view's width at the visited sun (\${ruler.toPrecision(3)} LY across at scale \${scale})\`);`],
  ["  ok(/AU/.test(RO.whereLine(engine.meters(spiral, v, env)) ?? ''), 'the label says it in AU');\n", "  ok(/AU/.test(RO.whereLine(engine.meters(spiral, v, env)) ?? ''), 'the label says it in AU');\n  ok(meterOf(spiral, 'ruler-ly') < 0.01, `M2: at a planet the ruler reads in AU, a system's width (${meterOf(spiral, 'ruler-ly')} LY)`);\n"],
]);
