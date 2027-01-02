// WORLDS BY THEIR SUN (terrain/by-sun.ts, `?bysun=1`): what lives, the sea, snow, rock and sky have the colour their sun gives them. By the inks the site draws with, every rocky world of the sky.
//   node Temp/check-terrain-by-sun.cjs            the claims, then each planted fault, which must turn one red
//   node Temp/check-terrain-by-sun.cjs --claims   the claims alone
const os = require('node:os');
const path = require('node:path');
const { execFile } = require('node:child_process');
const { load, paletteOf, ROOT, TERRAIN } = require('./terrain-readable/lib.cjs');
const { worldsOf } = require('./by-sun/worlds.cjs');
const parts = (c) => [c & 255, (c >>> 8) & 255, (c >>> 16) & 255];
const light = (c) => { const [r, g, b] = parts(c); return 0.3 * r + 0.59 * g + 0.11 * b; };
const apart = (a, b) => Math.hypot(...parts(a).map((v, n) => v - parts(b)[n]));
const mean = (a) => a.reduce((s, v) => s + v, 0) / Math.max(1, a.length);
const LIVES = ['GRASS', 'FOREST', 'BOREAL', 'JUNGLE', 'WETLAND'];

function claims(plants = []) {
  let TC = null, RK = null;
  const L = load({ plants, more: (get) => { TC = get(path.join(ROOT, 'app', 'lib', 'backdrops', 'starfieldplus', 'true-colour.ts')); RK = get(path.join(TERRAIN, 'rock-ink.ts')); } });
  const { BY_SUN } = L.get('by-sun-switch.ts'), { makeAir, AIR_BINS } = L.get('atmosphere.ts'), S = L.get('by-sun.ts'), B = L.G_BIOME, T = L.T.TONES, BIOMES = L.get('biome.ts').BIOMES;
  const palette = paletteOf(L), white = palette.white;
  const all = worldsOf(L).filter((w) => w.thick > 0.15 && w.kind !== 'metal' && w.kind !== 'airless');
  const factsOf = (w) => ({ key: w.hw.key, thick: w.thick, water: w.water, age: L.HUE.hueAge(w.hw), light: w.light, metal: w.kind === 'metal' });
  const inksOf = (w) => ({ world: RK.rockInk(factsOf(w), palette), sun: palette[L.dyes.SUN_HEAT[Math.min(5, Math.floor(w.heat * 6))]] });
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
  // 2. Under a sun like ours what lives, the sea, ice and snow and the sky are as they are today, given one and the same rock (the natural half of a world's inks; a few numbers of 255 for rounding).
  let most = 0;
  for (const w of all.slice(0, 120)) { const [a, b] = [inked(w, 0.4), inked(w, null)]; if (w.look === 'fully') continue; for (let n = 0; n < a.length / 2; n += 1) { const [x, y] = [parts(a[n]), parts(b[n])]; for (let c = 0; c < 3; c += 1) most = Math.max(most, Math.abs(x[c] - y[c])); } }
  const sky = apart(skyOf(0.4), makeAir(palette, palette.ash, white, 0.8, 0.02, 'temperate').sky[AIR_BINS - 1]);
  said.push(claim('OURS', most <= 4 && sky <= 4, `the most any ink moves under our own sun: ${most} of 255, its sky ${sky.toFixed(1)}`));
  // 3. The switch does something: every world under a red sun is changed, by its own sun.
  const reds = all.filter((w) => w.heat < 0.1), oranges = all.filter((w) => w.heat >= 0.12 && w.heat < 0.22), hots = all.filter((w) => w.heat > 0.7);
  const same = reds.filter((w) => { const [a, b] = [L.PAL.huedPaletteOf(w.hw, palette, inksOf(w)), inked(w, null)]; return apart(level(a, 'FOREST', 1), level(b, 'FOREST', 1)) < 12; });
  said.push(claim('OWN SUN', same.length === 0 && reds.length > 20, `${same.length} of ${reds.length} worlds of red suns as they were`));
  // 4. Life under a red sun is dark, on worlds of their own colour too, and never green; yet not so dark that its shape is lost.
  // (Every sun the sky draws in its reddest ink, up to a sixth: at the edge of red a wood that was only scaled is still green.)
  let [green, darkest, lightest] = [0, 999, 0];
  for (const w of all.filter((o) => o.heat < 1 / 6)) { const pal = L.PAL.huedPaletteOf(w.hw, palette, inksOf(w)); for (const half of [0, 1]) for (const k of LIVES) { const c = level(pal, k, half), [r, g, b] = parts(c); if (g > r + 12 && g > b + 12) green += 1; darkest = Math.min(darkest, light(c)); lightest = Math.max(lightest, light(c)); } }
  said.push(claim('DARK LEAVES', green === 0 && lightest < 125, `${green} green leaves under red suns; the lightest ${lightest.toFixed(0)} of 255`));
  said.push(claim('LEAST LIGHT', darkest >= 0.15 * 255 - 2, `the darkest ${darkest.toFixed(0)} of 255, at least ${(0.15 * 255).toFixed(0)}`));
  // 4b. Red as it is drawn: a sun in the sky's reddest ink has leaves of plum and not of bronze, rivers that are not blue, and a salmon sky.
  const redSaid = [0.03, 0.07, 0.1].map((h) => { const t = S.heatBySun(h), pal = inked({ ...reds[0], look: 'not' }, t), g = parts(level(pal, 'GRASS')), river = parts(level(pal, 'SHELF')), up = parts(skyOf(t)); return { ok: light(level(pal, 'GRASS')) < 72 && g[0] > g[1] + 8 && g[2] > g[1] - 12 && river[0] > river[2] + 12 && up[0] > up[2] + 25, h, g, river, up }; });
  said.push(claim('RED AS DRAWN', redSaid.every((o) => o.ok), redSaid.map((o) => `${o.h}: grass ${o.g.join(',')} river ${o.river.join(',')} sky ${o.up.join(',')}`).join('; ')));
  // 4d. From plum to olive there is no rust: on the way, and on a lit slope too, no meadow of middling light is a brown: clearly redder than green, and its blue the least. (Plum has more blue than green.)
  let rust = 0, rustAt = '';
  for (const w of all.slice(0, 40)) for (let n = 0; n <= 20; n += 1) { const h = n / 64, pal = L.PAL.huedPaletteOf(w.hw, palette, inksOf(w), false, S.asSeen(h)); for (const tone of [2, 3]) { const c = pal[B.GRASS * T + tone], [r, g, b] = parts(c); if (light(c) > 96 && g > b && (r - g) / r > rust) { rust = (r - g) / r; rustAt = `${parts(c).join(',')} at ${h.toFixed(2)}`; } } }
  said.push(claim('NO RUST', rust < 0.24, `the brownest meadow that is not dark: ${rust.toFixed(2)}, ${rustAt}`));
  // 4c. A leaf is a leaf: on a world painted in its rock's colour what lives has the same ink as on any other; and its sand is paler than that rock, never a purer colour.
  let strayed = 0, pure = 0;
  for (const w of all.filter((o) => o.look !== 'not').slice(0, 90)) for (const h of [0.05, 0.4, 0.8]) { const pal = inked(w, h); if (w.look === 'graded') for (const k of LIVES) strayed = Math.max(strayed, apart(level(pal, k, 1), level(pal, k))); }
  said.push(claim('A LEAF IS A LEAF', strayed === 0, `the most a leaf on coloured rock strays from any other: ${strayed.toFixed(0)}`));
  // (On the rustiest rock there is, under a red sun: how far its sand stands from any other world's.)
  const rusty = L.PAL.huedPaletteOf(all.find((o) => o.look === 'graded' && o.heat < 0.1).hw, palette, { world: RK.rockInk({ key: '1998:s1p0', thick: 0.7, water: 0.1, age: 0.8, light: 1, metal: false }, palette), sun: palette.salmon }, false, 0.05);
  pure = apart(level(rusty, 'COLD_DESERT', 1), level(rusty, 'COLD_DESERT'));
  said.push(claim('SAND IS PALE', pure < 13 && pure > 4, `dry soil on the rustiest rock stands ${pure.toFixed(0)} from a plain one`));
  // 5. In order: the hotter the sun, the lighter the grass.
  const grass = (list) => mean(list.map((w) => light(level(L.PAL.huedPaletteOf(w.hw, palette, inksOf(w)), 'GRASS'))));
  const steps = [0.02, 0.12, 0.3, 0.6, 1].map((h) => mean(all.slice(0, 60).map((w) => light(level(inked(w, h), 'GRASS')))));
  said.push(claim('IN ORDER', steps.every((v, n) => n === 0 || v > steps[n - 1] - 1), `grass from the reddest sun to the bluest: ${steps.map((v) => v.toFixed(0)).join(' ')} (as dealt: red ${grass(reds).toFixed(0)}, orange ${grass(oranges).toFixed(0)}, hot ${grass(hots).toFixed(0)})`));
  // 6. Water is never lost beside what lives: apart as colours, under every sun.
  let least = 999, where = '';
  for (const w of all.slice(0, 80)) for (const h of [0.02, 0.08, 0.15, 0.25, 0.4, 0.7, 1]) { const pal = L.PAL.huedPaletteOf({ ...w.hw, seas: {} }, palette, inksOf(w), false, h); for (const k of ['GRASS', 'FOREST', 'BOREAL', 'SAVANNA']) for (const s of ['SEA', 'SHELF', 'BRINE', 'BRINE_DEEP']) { const d = apart(level(pal, k), level(pal, s)); if (d < least) { least = d; where = `${k} beside ${s} under ${h}`; } } }
  said.push(claim('WATER', least >= 24, `the nearest: ${least.toFixed(0)} apart, ${where}`));
  // 7. The sky: blue under ours, redder than blue under a red sun, blue again under a hot one; dust keeps its own colour.
  const skies = [0.02, 0.15, 0.4, 1].map(skyOf).map(parts);
  said.push(claim('SKY', skies[0][0] > skies[0][2] && skies[2][2] > skies[2][0] + 30 && skies[3][2] > skies[3][0], `noon sky under 0.02, 0.15, 0.4, 1: ${skies.map((c) => c.join(',')).join('  ')}`));
  const dust = parts(skyOf(1, 'desert'));
  said.push(claim('DUST', dust[0] > dust[2], `a desert's noon sky under the hottest sun: ${dust.join(',')}`));
  // 8. Evenly: a sun that reddens with its years never makes a jump (a step of `heatShown`).
  let jump = 0, at = 0;
  for (const w of [...reds.slice(0, 6), ...oranges.slice(0, 6), ...hots.slice(0, 6)]) for (let n = 0; n < 64; n += 1) { const [a, b] = [inked(w, S.asSeen(n / 64)), inked(w, S.asSeen((n + 1) / 64))]; for (const k of [...LIVES, 'SEA', 'SHELF', 'DUNES', 'ROCK', 'SNOW']) for (const half of [0, 1]) { const d = apart(level(a, k, half), level(b, k, half)); if (d > jump) { jump = d; at = `${k}${half} at ${(n / 64).toFixed(2)}`; } } }
  said.push(claim('NO JUMP', jump < 26, `the largest change of any ink in one step of a sun's reddening: ${jump.toFixed(1)}, ${at}`));
  // 9. The dot from afar goes by the same light.
  const faces = reds.map((w) => [null, S.heatBySun(w.heat)].map((h) => TC.faceInk(w.kind, palette, inksOf(w).world, inksOf(w).sun, w.hw, h)));
  const turned = faces.filter(([a, b]) => apart(a, b) > 12).length;
  said.push(claim('FROM AFAR', turned > reds.length * 0.5, `${turned} of ${reds.length} dots under red suns have turned with their sun`));
  // 10. A world's own colour comes of its rock: more air and years on the same iron rust it; no air leaves it grey; and no world with air and ice has rock of ice's colour.
  const of = (o) => parts(RK.rockInk({ key: '1998:s1p0', thick: 0.7, water: 0.1, age: 0.8, light: 1, metal: false, ...o }, palette)), warm = (c) => c[0] - c[2];
  said.push(claim('CAUSED', warm(of({})) > warm(of({ thick: 0 })) + 30 && Math.abs(warm(of({ thick: 0 }))) < 25, `rock under air ${of({}).join(',')}, the same without ${of({ thick: 0 }).join(',')}`));
  const ices = all.filter((w) => w.kind === 'ice').map((w) => ({ c: inksOf(w).world, ice: level(inked(w, 0.4), 'ICE') }));
  const nearest = Math.min(...ices.map((o) => apart(o.c, o.ice)));
  said.push(claim('ROCK IN ICE', nearest > 90, `${ices.length} ice worlds, the nearest their rock comes to their ice: ${nearest.toFixed(0)}`));
  BY_SUN.on = false;
  return { red, said };
}
const PLANTS = [
  ['OFF', 'by-sun.ts', '(BY_SUN.on && sunHeat !== undefined ?', '(sunHeat !== undefined ?'],
  ['OURS', 'by-sun.ts', 'export const OURS = 0.4;', 'export const OURS = 0.2;'],
  ['OWN SUN', 'palette.ts', "if (heat !== undefined) base = mode === 'natural' ? kindUnder(b, base, heat) : litBySun(base, heat);", ''],
  ['DARK LEAVES', 'by-sun.ts', 'Math.min(1, Math.max(0, (0.3 - heat) / 0.18, (heat - 0.5) / 0.25))', '0'],
  ['RED AS DRAWN', 'by-sun.ts', '? asSeen(sunHeat) : undefined', '? sunHeat : undefined'],
  ['RED AS DRAWN', 'by-sun.ts', 'const MIRRORS = 0.6;', 'const MIRRORS = 0;'],
  ['NO RUST', 'by-sun.ts', 'const hue = mix(plum, olive, Math.min(1, t / LATE)), want = light(plum) * (light(olive) / Math.max(1, light(plum))) ** t,', 'const hue = litBy(heat)[row].reduce((all, v, n) => all + (v << (8 * n)), 255 * 2 ** 24) >>> 0, want = 1.4 * light(hue),'],
  ['A LEAF IS A LEAF', 'palette.ts', 'b[k] = a[k];\n  // (WORLDS BY THEIR SUN: sand', ';\n  // (WORLDS BY THEIR SUN: sand'],
  ['SAND IS PALE', 'palette.ts', 'b[k] = mix(b[k], a[k], 0.55);', ';'],
  ['LEAST LIGHT', 'by-sun.ts', 'export const LEAST = 0.15;', 'export const LEAST = 0;'],
  ['IN ORDER', 'by-sun.ts', '? leafLit(row, heat) :', '? leafLit(row, 1 - heat) :'],
  ['SKY', 'atmosphere.ts', 'heat === undefined ? ink : airUnder(ink, heat, dusty)', 'ink'],
  ['DUST', 'by-sun.ts', '(dusty ? inLight(ink, heat) : dayAir(ink, heat))', '(dayAir(ink, heat))'],
  ['NO JUMP', 'by-sun.ts', '1 - Math.exp(-(((heat - OURS) / 0.15) ** 2))', '(heat < 0.25 || heat > 0.55 ? 1 : 0)'],
  ['CAUSED', 'rock-ink.ts', 'const s = stuffsOf(w);', 'const s = stuffsOf({ ...w, thick: hash32(w.key.length, w.key.charCodeAt(w.key.length - 1), 7) / 4294967296 });'],
  ['ROCK IN ICE', 'rock-ink.ts', 'ice: cold * (1 - air) * (1 - 0.75 * w.age)', 'ice: cold * 3'],
  ['WATER', 'by-sun.ts', 'const SWALLOWS = 0.7;', 'const SWALLOWS = 0;'],
];
const one = process.argv.indexOf('--plant');
if (require.main === module && one > 0) {
  // (One planted fault, in a process of its own: several go side by side.)
  const [name, file, from, to] = PLANTS[Number(process.argv[one + 1])];
  let got;
  try { got = claims([[file, from, to]]).red; } catch (e) { got = [`threw: ${e.message}`]; }
  console.log(`${got.includes(name) ? 'caught' : 'MISSED'} the plant for ${name} (red: ${got.join(', ') || 'none'})`);
  process.exitCode = got.includes(name) ? 0 : 1;
} else if (require.main === module) (async () => {
  const { red, said } = claims();
  console.log(said.join('\n'));
  let bad = red.length;
  if (!process.argv.includes('--claims')) {
    const left = PLANTS.map((_, n) => n);
    await Promise.all(Array.from({ length: Math.max(1, Math.min(4, os.availableParallelism())) }, async () => {
      for (let n = left.shift(); n !== undefined; n = left.shift()) await new Promise((done) => {
        execFile(process.execPath, [__filename, '--plant', String(n)], (error, out) => { console.log(out.trim() || `MISSED plant ${n}: it said nothing`); if (error) bad += 1; done(); });
      });
    }));
  }
  console.log(bad === 0 ? 'ALL HOLD, every plant caught' : `${bad} wrong`);
  process.exitCode = bad === 0 ? 0 : 1;
})();
