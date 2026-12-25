/*
 * SAME FOR ALL: parts of the resting map left out, one at a time, to see what makes two visitors' pictures differ (against `main`'s code of 25 December).
 * `camera`: both look from the view a page opens with at this moment, however long ago they came. The others: that part of the dark matter is not drawn.
 */
const D = 'cyclical/darkmatter.ts';
exports.LEAVE = {
  camera: [['cyclical/sim.ts', '  const least = 1 / k;\n', '  const least = 1 / k;\n  root.cam = { ...root.cam, z: least };\n  root.camTo = { ...root.camTo, z: least };\n']],
  threads: [[D, '  if (share <= 0) return;\n  let [wide, tall]', '  if (share <= 512) return;\n  let [wide, tall]']],
  far: [[D, '    drawFar(own.far, pixels', '    if (light < 0) drawFar(own.far, pixels']],
  sparks: [[D, 'if (!still && light > 0.02) sparks(', 'if (light < 0) sparks(']],
};
