/**
 * THE FROZEN SEA WITHOUT DOTS (terrain/globe.ts), as the lines themselves: [what stands there, what comes in its place]. haze.cjs draws with them; `node Temp/fifty-worlds/pale-ice.cjs <repo>` writes them in.
 * Three flat tones with one step in between, light to shade; the borders torn by moving the place that is asked, by patches fixed to the ground (as the paper ball does), never by the screen's dots.
 */
const ICE = [
  ['/** A plain block\'s tones, hazed (scratch). */', `/**
 * THE FROZEN SEA, in flat tones. It was dithered as water is; but water's tones lie close together and ice's far apart, so its dots shouted. Its tones: dark, shade, ONE STEP BETWEEN, light (what was its lit tone lay so
 * near the light one that only the ring between them showed). Their borders are torn: the light is asked for a little beside the place, by patches fixed to the ground, the finer ones coming in as the ground comes near.
 */
let ICE_TEAR: Noise | null = null;
const ICE_TORN = 0.3;
const iceTorn = (n: Noise, x: number, y: number, z: number, fp: number): number => {
  let sum = 0;
  for (let f = 5; f * fp < 0.32; f *= 2.1) {
    const k = f * fp * 6.25;
    sum += ((k < 1 ? 1 : 2 - k) * snoise(n, x * f, y * f, z * f)) / f;
  }
  return sum * ICE_TORN;
};
/** Its tone from the sea's: shade up to 1.7, the step between up to 2.3, from there on light. */
const iceTone = (tv: number): number => (tv < 1 ? tv : tv < 1.7 ? 1 + (tv - 1) / 0.7 : tv < 2.3 ? 2 + (tv - 1.7) / 0.6 : 3 + tv - 2.3);
/** ...and its inks for that. */
const stepIce = (pal: Uint32Array): void => {
  for (const k of [BIOME.SEA_ICE * TONES, (BIOME.SEA_ICE + BIOMES) * TONES]) {
    pal[k + 3] = pal[k + 2];
    pal[k + 2] = mix(pal[k + 1], pal[k + 2], 0.5);
  }
};

/** A plain block's tones, hazed (scratch). */`],
  ["import { hash32, makeNoise, snoise } from './noise';", "import { hash32, makeNoise, snoise, type Noise } from './noise';"],
  ['  const air = makeAir(v.palette, v.colour, v.sun, v.airHeight > 0 ? w.thick : 0, v.airHeight, w.kind);\n', `  if (w.eight && !read && v.inks === undefined) {
    for (const p of [pal, palNear]) stepIce(p);
    for (let n = 0; n < SOFT_AT.length; n += 1) [soft.far[n], soft.near[n]] = [pal[SOFT_AT[n]], palNear[SOFT_AT[n]]];
  }
  const air = makeAir(v.palette, v.colour, v.sun, v.airHeight > 0 ? w.thick : 0, v.airHeight, w.kind);
`],
  ['  const sampleNumbers = { read,', '  ICE_TEAR = eight && !read && v.inks === undefined ? w.hillNoise : null;\n  const sampleNumbers = { read,'],
  ['        tv = 0.7 + mu * (mu > 0 ? 2.4 : 5);\n', `        tv = 0.7 + mu * (mu > 0 ? 2.4 : 5);
        if (ICE_TEAR !== null && biome === BIOME.SEA_ICE) tv = iceTone(tv + 2.4 * iceTorn(ICE_TEAR, qx, qy, qz, fp));
`],
  ['(!eight || SEA_OF[b00] === 1 || VEG_OF[b00] === 1);', '(!eight || (SEA_OF[b00] === 1 && b00 !== BIOME.SEA_ICE) || VEG_OF[b00] === 1);'],
  ['if (one && sea === k00) tv = tl + (tr - tl) * fu + bayer - 0.5;', 'const dot = eight && biome === BIOME.SEA_ICE ? 0 : bayer - 0.5;\n            if (one && sea === k00) tv = tl + (tr - tl) * fu + dot;'],
  ['(t00 * w00 + t10 * w10 + t01 * w01 + t11 * w11) / tw : sTv[s]) + bayer - 0.5;', '(t00 * w00 + t10 * w10 + t01 * w01 + t11 * w11) / tw : sTv[s]) + dot;'],
];
/** Under broken cloud flat ground was still dotted, and by tones the block had not made ready (another block's stood there). */
const FAIR = [['const tv = t + bayer;', 'const tv = t + (dithered ? bayer : 0.5);']];
/** A storm's cloud: a cell is dark or it is light, by how strong the storm is there. */
const STORM = [['fury > 0.05 && bayer < fury * 1.2', 'fury > 0.42']];
/** Not a cure: counts how often a cell under broken cloud was given a tone the block had not made ready. */
const COUNT = [['const tv = t + bayer;', 'const tv = t + bayer;\n                if (!dithered) { const q = tv < 0 ? 0 : tv >= most ? most : tv | 0; const S = (globalThis.STALE ??= [0, 0]); S[0] += 1; if (q < toneLow || q > toneHigh) S[1] += 1; }']];
const plants = (list) => list.map(([a, b]) => ['globe.ts', a, b]);
module.exports = { ICE, FAIR, STORM, COUNT, plants };
if (require.main === module) {
  const fs = require('node:fs'); const f = require('node:path').join(process.argv[2], 'app/lib/backdrops/starfieldplus/terrain/globe.ts'); const crlf = fs.readFileSync(f, 'utf8').includes('\r\n'); let s = fs.readFileSync(f, 'utf8').replace(/\r\n/g, '\n');
  for (const [a, b] of [...ICE, ...FAIR, ...STORM]) { if (!s.includes(a)) throw new Error(`not there: ${a.slice(0, 80)}`); s = s.split(a).join(b); }
  fs.writeFileSync(f, crlf ? s.replace(/\n/g, '\r\n') : s); console.log('written into', f);
}
