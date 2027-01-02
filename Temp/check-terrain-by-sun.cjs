// WORLDS BY THEIR SUN (terrain/by-sun.ts, `?bysun=1`): what lives, the sea, snow, rock and sky have the colour their sun gives them. By the inks the site draws with, every rocky world of the sky.
//   node Temp/check-terrain-by-sun.cjs            the claims, then each planted fault, which must turn one red
//   node Temp/check-terrain-by-sun.cjs --claims   the claims alone
const path = require('node:path');
const { load, paletteOf, ROOT } = require('./terrain-readable/lib.cjs');
const { worldsOf } = require('./by-sun/worlds.cjs');
const parts = (c) => [c & 255, (c >>> 8) & 255, (c >>> 16) & 255];
const light = (c) => { const [r, g, b] = parts(c); return 0.3 * r + 0.59 * g + 0.11 * b; };
const apart = (a, b) => Math.hypot(...parts(a).map((v, n) => v - parts(b)[n]));
const mean = (a) => a.reduce((s, v) => s + v, 0) / Math.max(1, a.length);
const LIVES = ['GRASS', 'FOREST', 'BOREAL', 'JUNGLE', 'WETLAND'];

function claims(plants = []) {
  let TC = null;
  const L = load({ plants, more: (get) => { TC = get(path.join(ROOT, 'app', 'lib', 'backdrops', 'starfieldplus', 'true-colour.ts')); } });
  const { BY_SUN } = L.get('by-sun-switch.ts'), { makeAir, AIR_BINS } = L.get('atmosphere.ts'), S = L.get('by-sun.ts'), B = L.G_BIOME, T = L.T.TONES, BIOMES = L.get('biome.ts').BIOMES;
  const palette = paletteOf(L), white = palette.white;
  const all = worldsOf(L).filter((w) => w.thick > 0.15 && w.kind !== 'metal' && w.kind !== 'airless');
  const inksOf = (w) => ({ world: palette[L.dyes.PLANET_DYES[Math.floor((w.tone % 1) * L.dyes.PLANET_DYES.length)]], sun: palette[L.dyes.SUN_HEAT[Math.min(5, Math.floor(w.heat * 6))]] });
  const inked = (w, heat) => L.PAL.huedPaletteOf(w.hw, palette, inksOf(w), false, heat);
  const level = (pal, kind, half = 0) => pal[(B[kind] + half * BIOMES) * T + 2];
  const skyOf = (heat, of = 'temperate') => makeAir(palette, palette.ash, white, 0.8, 0.02, of, heat).sky[AIR_BINS - 1];
  const red = [];
  const claim = (name, ok, said) => { if (!ok) red.push(name); return `${ok ? 'holds' : 'RED  '} ${name}: ${said}`; };
  const said = [];
  // 1. Off, nothing reads a sun: the inks are those of no heat at all.
  BY_SUN.on = false;
  let moved = 0;
  for (const w of all) { const [a, b] = [L.PAL.huedPaletteOf(w.hw, palette, inksOf(w)), inked(w, null)]; if (a.some((c, n) => c !== b[n])) moved += 1; }
  said.push(claim('OFF', moved === 0, `${moved} of ${all.length} worlds changed with the switch off`));
  BY_SUN.on = true;
  // 2. Under a sun like ours everything is as it is today (a number of 255 for rounding).
  let most = 0;
  for (const w of all.slice(0, 120)) { const [a, b] = [inked(w, 0.4), inked(w, null)]; for (let n = 0; n < a.length; n += 1) { const [x, y] = [parts(a[n]), parts(b[n])]; for (let c = 0; c < 3; c += 1) most = Math.max(most, Math.abs(x[c] - y[c])); } }
  const sky = apart(skyOf(0.4), makeAir(palette, palette.ash, white, 0.8, 0.02, 'temperate').sky[AIR_BINS - 1]);
  said.push(claim('OURS', most <= 4 && sky <= 4, `the most any ink moves under our own sun: ${most} of 255, its sky ${sky.toFixed(1)}`));
  // 3. The switch does something: every world under a red sun is changed, by its own sun.
  const reds = all.filter((w) => w.heat < 0.1), oranges = all.filter((w) => w.heat >= 0.12 && w.heat < 0.22), hots = all.filter((w) => w.heat > 0.7);
  const same = reds.filter((w) => { const [a, b] = [L.PAL.huedPaletteOf(w.hw, palette, inksOf(w)), inked(w, null)]; return apart(level(a, 'FOREST', 1), level(b, 'FOREST', 1)) < 12; });
  said.push(claim('OWN SUN', same.length === 0 && reds.length > 20, `${same.length} of ${reds.length} worlds of red suns as they were`));
  // 4. Life under a red sun is dark, on worlds of their own colour too, and never green; yet not so dark that its shape is lost.
  let [green, darkest, lightest] = [0, 999, 0];
  for (const w of reds) { const pal = L.PAL.huedPaletteOf(w.hw, palette, inksOf(w)); for (const half of [0, 1]) for (const k of LIVES) { const c = level(pal, k, half), [r, g, b] = parts(c); if (g > r + 12 && g > b + 12) green += 1; darkest = Math.min(darkest, light(c)); lightest = Math.max(lightest, light(c)); } }
  said.push(claim('DARK LEAVES', green === 0 && lightest < 110, `${green} green leaves under red suns; the lightest ${lightest.toFixed(0)} of 255`));
  said.push(claim('LEAST LIGHT', darkest >= 0.13 * 255 - 2, `the darkest ${darkest.toFixed(0)} of 255, at least ${(0.13 * 255).toFixed(0)}`));
  // 5. In order: the hotter the sun, the lighter the grass.
  const grass = (list) => mean(list.map((w) => light(level(L.PAL.huedPaletteOf(w.hw, palette, inksOf(w)), 'GRASS'))));
  const steps = [0.02, 0.12, 0.3, 0.6, 1].map((h) => mean(all.slice(0, 60).map((w) => light(level(inked(w, h), 'GRASS')))));
  said.push(claim('IN ORDER', steps.every((v, n) => n === 0 || v > steps[n - 1] - 1), `grass from the reddest sun to the bluest: ${steps.map((v) => v.toFixed(0)).join(' ')} (as dealt: red ${grass(reds).toFixed(0)}, orange ${grass(oranges).toFixed(0)}, hot ${grass(hots).toFixed(0)})`));
  // 6. Water is never lost beside what lives: apart as colours, under every sun.
  let least = 999, where = '';
  for (const w of all.slice(0, 80)) for (const h of [0.02, 0.08, 0.15, 0.25, 0.4, 0.7, 1]) { const pal = inked(w, h); for (const k of ['GRASS', 'FOREST']) for (const s of ['SEA', 'SHELF']) { const d = apart(level(pal, k), level(pal, s)); if (d < least) { least = d; where = `${k} beside ${s} under ${h}`; } } }
  said.push(claim('WATER', least >= 24, `the nearest: ${least.toFixed(0)} apart, ${where}`));
  // 7. The sky: blue under ours, redder than blue under a red sun, blue again under a hot one; dust keeps its own colour.
  const skies = [0.02, 0.15, 0.4, 1].map(skyOf).map(parts);
  said.push(claim('SKY', skies[0][0] > skies[0][2] && skies[2][2] > skies[2][0] + 30 && skies[3][2] > skies[3][0], `noon sky under 0.02, 0.15, 0.4, 1: ${skies.map((c) => c.join(',')).join('  ')}`));
  const dust = parts(skyOf(1, 'desert'));
  said.push(claim('DUST', dust[0] > dust[2], `a desert's noon sky under the hottest sun: ${dust.join(',')}`));
  // 8. Evenly: a sun that reddens with its years never makes a jump (a step of `heatShown`).
  let jump = 0, at = 0;
  for (const w of [...reds.slice(0, 6), ...oranges.slice(0, 6), ...hots.slice(0, 6)]) for (let n = 0; n < 64; n += 1) { const [a, b] = [inked(w, n / 64), inked(w, (n + 1) / 64)]; for (const k of [...LIVES, 'SEA', 'SHELF', 'DUNES', 'ROCK', 'SNOW']) for (const half of [0, 1]) { const d = apart(level(a, k, half), level(b, k, half)); if (d > jump) { jump = d; at = `${k}${half} at ${(n / 64).toFixed(2)}`; } } }
  said.push(claim('NO JUMP', jump < 26, `the largest change of any ink in one step of a sun's reddening: ${jump.toFixed(1)}, ${at}`));
  // 9. The dot from afar goes by the same light.
  const faces = reds.map((w) => [null, S.heatShown(w.heat)].map((h) => TC.faceInk(w.kind, palette, inksOf(w).world, inksOf(w).sun, w.hw, h)));
  const turned = faces.filter(([a, b]) => apart(a, b) > 12).length;
  said.push(claim('FROM AFAR', turned > reds.length * 0.5, `${turned} of ${reds.length} dots under red suns have turned with their sun`));
  BY_SUN.on = false;
  return { red, said };
}
const PLANTS = [
  ['OFF', 'by-sun.ts', '(BY_SUN.on ? sunHeat : undefined)', '(sunHeat)'],
  ['OURS', 'by-sun.ts', 'export const OURS = 0.4;', 'export const OURS = 0.2;'],
  ['OWN SUN', 'palette.ts', "if (heat !== undefined) base = mode === 'natural' ? kindUnder(b, base, heat) : litBySun(base, heat);", ''],
  ['DARK LEAVES', 'palette.ts', 'mix(b[k], a[k], leafWins(heat))', 'b[k]'],
  ['LEAST LIGHT', 'by-sun.ts', 'export const LEAST = 0.13;', 'export const LEAST = 0;'],
  ['IN ORDER', 'by-sun.ts', 'const now = litBy(heat)[row]', 'const now = litBy(1 - heat)[row]'],
  ['SKY', 'atmosphere.ts', 'heat === undefined ? ink : airUnder(ink, heat, dusty)', 'ink'],
  ['DUST', 'by-sun.ts', '(dusty ? inLight(ink, heat) : dayAir(ink, heat))', '(dayAir(ink, heat))'],
  ['NO JUMP', 'palette.ts', 'contrastInk(plain[BIOME.SEA * TONES + 2], [inks.sun, inks.world].filter(hot)', 'contrastInk(a[BIOME.SEA * TONES + 2], [inks.sun, inks.world].filter(hot)'],
  ['WATER', 'by-sun.ts', 'const row = LIVING.get(kind) ?? WATER.get(kind);', "const row = LIVING.get(kind) ?? (WATER.has(kind) ? 'broad' : undefined);"],
];
if (require.main === module) {
  const { red, said } = claims();
  console.log(said.join('\n'));
  let bad = red.length;
  if (!process.argv.includes('--claims')) for (const [name, file, from, to] of PLANTS) {
    let got;
    try { got = claims([[file, from, to]]).red; } catch (e) { got = [`threw: ${e.message}`]; bad += 1; }
    const ok = got.includes(name);
    if (!ok) bad += 1;
    console.log(`${ok ? 'caught' : 'MISSED'} the plant for ${name} (red: ${got.join(', ') || 'none'})`);
  }
  console.log(bad === 0 ? 'ALL HOLD, every plant caught' : `${bad} wrong`);
  process.exit(bad === 0 ? 0 : 1);
}
