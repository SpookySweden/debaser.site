/**
 * CALM MEADOW (docs/lanes/calm-meadow/BRIEF.md): from above a meadow is one green; straw stands on dry crests and sedge in wet hollows, decided and never mixed. One rule for the squares close by (`ground-words.ts`) and all
 * others (`meadow` in `words.ts`), so a patch is the same patch from every height.
 *
 * `uCalm`: 0 as one stands in the grass, 1 from above; whoever draws tells it by the eye's height. Not told it is 0, and then every number is what it was: from the bank the far half of the valley is drawn from the very squares
 * one flies over at 17 m, so what a sample covers can't tell the two apart (REPORT.md, 1).
 */
export const CALM_RULE = `
uniform float uCalm;
/* How calm at a sample so wide (metres): not at all under 3 cm, wholly over 6; and the country's and the map's squares (over 20 m) stay as they are, for there a single sample of straw is a field with straight sides. */
float calmAt(float px) { return uCalm * smoothstep(0.03, 0.06, px) * (1.0 - smoothstep(8.0, 20.0, px)); }
/* What grows at a wetness, in MATTERS' order: 9 reed, 8 sedge, 5 grass, 6 straw. sure: how far past its border straw or sedge must be: nothing as one stands there, SURE from above, so that what is only just dry or wet stays grass. */
const float SURE = 0.04;
int meadowKind(float wet, float sure) { return wet > 0.93 + sure ? 9 : wet > 0.74 + sure ? 8 : wet > 0.36 - sure ? 5 : 6; }
/* A wave comes in from 4 samples wide and is whole at 8. */
float waveIn(float wave, float px) { return clamp((wave / px - 4.0) * 0.25, 0.0, 1.0); }
`;
/** THE SMALLEST PATCH: 81 samples round one, a row of nine bits each, straw and wet. What holds no five by five of its own there is grass, or a hole filled where three in four of the 81 are straw, or wet: so a small patch goes and no new one is made. */
export const CALM_PATCH = `
int patchKind(int kind, int straw[9], int wet[9]) {
  int own[9], a = 0, b = 0; for (int j = 0; j < 9; j += 1) { own[j] = kind == 6 ? straw[j] : kind >= 8 ? wet[j] : 511 & ~(straw[j] | wet[j]); for (int i = 0; i < 9; i += 1) { a += (straw[j] >> i) & 1; b += (wet[j] >> i) & 1; } }
  for (int j = 0; j < 5; j += 1) { int row = own[j] & own[j + 1] & own[j + 2] & own[j + 3] & own[j + 4]; for (int i = 0; i < 5; i += 1) if (((row >> i) & 31) == 31) return kind; }
  return a > 60 ? 6 : b > 60 ? 8 : 5;
}
`;
/** The meadow's inks from above: its own for grass (the map's), and two that are its nearest neighbours, so that one reads one floor with a dry side and a wet one: straw half way to what it is close by, sedge the grass's own ink, darker and
 * bluer (close by it is nearly black brown, which from above looks like a burn). Reeds are sedge from there. */
export const CALM_INK = 'vec3 calmInk(int on) { return on == 6 ? mix(uInk[0], uGrown[1], 0.5) : on == 7 ? mix(uInk[0], uGrown[2], 0.5) : on >= 8 ? uInk[0] * vec3(0.70, 0.85, 1.05) : uInk[0]; }';

/** The valley's sums stay word for word in their file (a check holds them to it); what is calmed is put in here, each place found once. */
const PLACES: readonly (readonly [string, string])[] = [
  ['int grows(Matter o, vec2 p, float fine) {\n  vec2 pj = p + (fine < 0.2 ? 0.26 *', 'int grows(Matter o, vec2 p, float fine) {\n  float calm = calmAt(fine), rough = 1.0 - calm; vec2 pj = p + (fine < 0.2 ? rough * 0.26 *'],
  ['e = 0.06 * noise(p / 6.1, SEED + 231) + 0.16 * noise(p / 15.0, SEED + 456); if (fine < 1.0) e += 0.06 * noise(p / 1.6, SEED + 232); if (fine < 0.25) e += 0.07 *', 'e = mix(1.0, waveIn(6.1, fine), calm) * 0.06 * noise(p / 6.1, SEED + 231) + 0.16 * noise(p / 15.0, SEED + 456); if (fine < 1.0) e += rough * 0.06 * noise(p / 1.6, SEED + 232); if (fine < 0.25) e += rough * 0.07 *'],
  ['float wt = o.wet + e + 0.3 * r1;', 'float wt = o.wet + e + rough * 0.3 * r1; int kind = meadowKind(wt, 0.0);'],
  ['if (wt > 0.93) return REED; if (wt > 0.74) return SEDGE;', 'if (kind >= SEDGE) return kind;'],
  ['+ 0.26 * r2 < 0.2) return HEATH; return wt > 0.36 ? GRASS : DRY;', '+ rough * 0.26 * r2 < 0.2) return HEATH; return kind;'],
  ['s += k * 0.28 * noise(p / 5.0, SEED + 501);', 's += k * mix(0.28, 0.10, calmAt(px)) * noise(p / 5.0, SEED + 501);'],
  ['s += k * 0.5 * noise(p / 0.9, SEED + 502);', 's += k * mix(0.5, 0.2, calmAt(px)) * noise(p / 0.9, SEED + 502);'],
  ['s += k * (noise(p / 0.7, SEED + 505) > 0.15 ? -0.75 : 0.22);', 's += (1.0 - calmAt(px)) * k * (noise(p / 0.7, SEED + 505) > 0.15 ? -0.75 : 0.22);'],
];
export function calmed(words: string): string {
  let out = words;
  for (const [from, to] of PLACES) { if (out.split(from).length !== 2) throw new Error(`calm-words: not there once: ${from}`); out = out.replace(from, () => to); }
  return out;
}
