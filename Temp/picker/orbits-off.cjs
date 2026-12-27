/* The picture as it is, and the same with ORBITS at 0: the glow put out first, and no step between the two. */
'use strict';
module.exports = (me) => {
  const was = me.v, shot = () => Uint32Array.from(me.draw());
  // (Values of their own each time: the sky lays them anew only for another set.)
  me.v = { ...was, glow: 0 }; me.rest(20);
  const on = shot(); me.v = { ...me.v, orbits: 0 }; const off = shot(); me.v = was;
  return { on, off };
};
