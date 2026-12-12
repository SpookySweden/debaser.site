// DIVE part 4 in check-cyclical-dive: the galaxy's own picture, compared with OMEGA's, has its sky as OMEGA draws it.
const fs = require('fs');
const edit = (f, pairs) => {
  let s = fs.readFileSync(f, 'utf8');
  const crlf = s.includes('\r\n');
  s = s.replace(/\r\n/g, '\n');
  for (const [a, b] of pairs) { if (s.split(a).length !== 2) throw new Error(f + ': not once: ' + a.slice(0, 70)); s = s.replace(a, () => b); }
  fs.writeFileSync(f, crlf ? s.replace(/\n/g, '\r\n') : s);
};
edit('app/lib/backdrops/cyclical/dive.ts', [['function skyShown(state: OmegaState)', 'export function skyShown(state: OmegaState)']]);
edit('Temp/check-cyclical-dive.cjs', [
  ["const SFP = ST.starfieldplusEngine;", "const SFP = ST.starfieldplusEngine;\nconst GX = require(path.join(OUT, 'starfieldplus/galaxy.js'));\n// The galaxy's own picture with its sky as OMEGA draws it (DIVE part 4: the web's galaxies; check-cyclical-websky holds them).\nconst withSky = (state, draw) => {\n  GX.farSky.list = O.skyShown(state);\n  try {\n    draw();\n  } finally {\n    GX.farSky.list = null;\n  }\n};"],
  ["        SFP.render(state.galaxy, O.galaxyValues(state, v), own, palette, env);", "        withSky(state, () => SFP.render(state.galaxy, O.galaxyValues(state, v), own, palette, env));"],
  ["    SFP.render(state.galaxy, O.galaxyValues(state, v), alone, palette, env);", "    withSky(state, () => SFP.render(state.galaxy, O.galaxyValues(state, v), alone, palette, env));"],
  ["      SFP.render(state.galaxy, O.galaxyValues(state, v), bare, palette, env);", "      withSky(state, () => SFP.render(state.galaxy, O.galaxyValues(state, v), bare, palette, env));"],
]);
console.log('ok');
