/* The picture as it is, and the same with ORBITS at 0: the glow put out first, and no step between them. What changes by itself from one drawing to the next (land still coming in) is told by drawing it a third time, and left out. */
'use strict';
module.exports = (me) => {
  const was = me.v, shot = () => Uint32Array.from(me.draw());
  // (Values of their own each time: the sky lays them anew only for another set.)
  const lit = { ...was, glow: 0 }, dark = { ...lit, orbits: 0 }; me.v = lit; me.rest(20);
  const on = shot(); me.v = dark; const off = shot(); me.v = { ...lit }; const again = shot(); me.v = was;
  let still = 0; for (let i = 0; i < on.length; i += 1) if (on[i] !== again[i]) on[i] = off[i]; else still += 1;
  if (still < 0.9 * on.length) throw new Error(`only ${still} of ${on.length} cells stand still`);
  return { on, off };
};
