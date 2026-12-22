// The empty sky's own light, by how warm it is, in every layer: brightest channel of what is seen at shine 1. node Temp/SEEING/sky.cjs
const { L, palette } = require('./pictures.cjs'); const Y = L.of('seeing/layers.ts'); const out = Y.newSeen();
for (const kelvin of [3, 60, 120, 200, 500, 900, 1500, 2600, 3000]) console.log(String(kelvin).padStart(5) + ' K', Y.LAYERS.map((l) => { Y.seeSky({ shine: 1, kelvin }, Y.eyeOf(l, palette), out); return l + ' ' + Math.max(out.r, out.g, out.b).toFixed(2); }).join('  '));
