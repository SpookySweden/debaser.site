#!/usr/bin/env node
/* NO HITCH: STARFIELDPLUS, whose picture is now drawn as steps run to their end: is it as quick as it was?   node Temp/no-hitch/plus.cjs [old commit or folder]   ms a picture, by turns, 40 each */
const path = require('node:path');
const { loader, said } = require('./kit.cjs');
const sides = [process.argv[2] ?? 'e6fb2f761', path.join(__dirname, '..', '..')].map((root) => {
  const L = loader(root);
  const [E, S] = [L('engine.ts'), L('starfieldplus/sim.ts')];
  const v = L('knobs.ts').parseValues(L('starfieldplus/def.ts').STARFIELD_PLUS_DEF, { cell: 5 });
  const env = { w: 384, h: 216, pointer: null, solids: [], random: () => 0.5, ground: 0 };
  const palette = Object.fromEntries(E.DYES.map((name, n) => [name, E.pixel((n * 97 + 20) % 256, (n * 57 + 140) % 256, (n * 151 + 60) % 256)]));
  const px = new Uint32Array(384 * 216);
  const state = S.starfieldplusEngine.init(env, v);
  return { list: [], picture: () => { const t = performance.now(); S.starfieldplusEngine.step(state, v, env); S.starfieldplusEngine.render(state, v, px, palette, env); return performance.now() - t; } };
});
for (let k = 0; k < 300; k += 1) for (const s of sides) s.picture();
for (let turn = 0; turn < 30; turn += 1) for (const s of sides) for (let k = 0; k < 40; k += 1) s.list.push(s.picture());
sides.forEach((s, n) => console.log(['before', 'now   '][n], said(s.list).map((x) => x.toFixed(2)).join(' / ')));
