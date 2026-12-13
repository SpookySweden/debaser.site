// The ruler's reading inside a galaxy: the galaxy's own width at the hand-over (ZOOM.most), narrower by each roll in (the web's
// zoom is not true scale: 93e9 / ZOOM.most would say a billion LY there). Out on the web, the web's own width.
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
  [`/**
 * SCALE-STRETCH M2, THE RULER: how wide the view is in light-years at every rung, from THE one number (\`depthOf\`: the web's
 * zoom, 1 the whole cosmos). Inside a system it still goes by the galaxy's own units until G0's rulers (SCALE-STRETCH §17).
 */
function rulerReading(state: OmegaState, values: Values): Reading {
  return { id: 'ruler-ly', label: 'RULER', value: UNIVERSE_LY / Math.max(1e-9, depthOf(state, values)), most: UNIVERSE_LY, quiet: true };
}`, `/** A galaxy whose structure is not known yet is read as this wide on the ruler (a spiral's width, LY). */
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
}`],
]);
edit('Temp/check-cyclical-dive.cjs', [
  ["    ok(Math.abs(ruler - 93e9 / O.depthOf(spiral, v)) <= 1e-9 * ruler && ruler < 93e9, `M2: the ruler's reading from depthOf (${Math.round(ruler)} LY across)`);", "    ok(Math.abs(ruler - (st.acrossLy * S.ZOOM.most) / O.depthOf(spiral, v)) <= 1e-9 * ruler && ruler < st.acrossLy, `M2: the ruler's reading, the galaxy's width narrowed by depthOf (${Math.round(ruler)} LY across, the galaxy ${Math.round(st.acrossLy)})`);"],
]);
