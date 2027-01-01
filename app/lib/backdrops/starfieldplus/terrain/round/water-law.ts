/**
 * WATER THAT GIVES BACK THE SKY (docs/lanes/living-place/): ONE LAW for all of it, brown and clear, river, lake and sea. The flatter one looks the more of the sky it shows and the less of itself; so far water belongs to the sky and water under one's feet to its bed.
 * `WATER_ON` is its ONE SWITCH, read once when the programs' words are put together. OFF: every program's words are what they were before it, letter for letter.
 * What stands beside the water is not mirrored here yet; the bench's tool that is its model does that as well (`Temp/living/water-look.cjs`).
 */
export const WATER_ON: boolean = false;
/** `least`, `power`: the share of sky = least + (1 - least) (1 - sine of the slant) ^ power. `silt`, `clear`: its own colour under a full sun. `sky`: how much brighter the sky is given back than it is drawn, for the eye is opened to the land: by day, with the sun down. All set by eye beside the film's pictures. */
export const WATER = { least: 0.5, power: 1.1, silt: [0.675, 0.549, 0.376], clear: [0.094, 0.212, 0.314], sky: [1.9, 1.2], shade: 0.74, /** Ripples tilt what is given back by so much, up and down (sine). */ tilt: 0.1 } as const;
const v3 = (v: readonly number[]): string => `vec3(${v.map((x) => x.toFixed(3)).join(', ')})`;
/** In the land's look, before its `main`. The sky by height is the site's own law (sky over the ground: the low ink fading by the cube toward the one overhead): `uThere` low toward where one looks, `uOver` overhead. */
export const WATER_WORDS = `uniform vec3 uOver;
vec3 skyBack(float z) { float low = 1.0 - clamp(z, 0.0, 1.0); return mix(uOver, uThere, low * low * low); }
/* slant: the sine of how steeply one looks down. own: its own colour. sun: how much sun falls there. high: the sine of the sun's height. rip: -1 to 1, what a ripple does here. */
vec3 waterInk(float slant, vec3 own, float sun, float high, float rip) {
  float day = smoothstep(-0.14, 0.34, high), share = ${WATER.least.toFixed(2)} + ${(1 - WATER.least).toFixed(2)} * pow(1.0 - slant, ${WATER.power.toFixed(2)});
  vec3 back = (skyBack(slant - ${WATER.tilt.toFixed(2)}) + 2.0 * skyBack(slant) + skyBack(slant + ${WATER.tilt.toFixed(2)})) * 0.25 * mix(${WATER.sky[1].toFixed(2)}, ${WATER.sky[0].toFixed(2)}, day);
  return (own * (0.06 + 0.94 * day) * mix(${WATER.shade.toFixed(2)}, 1.0, sun) * (1.0 - share) + back * share) * (1.0 + 0.05 * rip); }
`;
/** Its own colours, for the words that choose one. */
export const SILT = v3(WATER.silt), CLEAR = v3(WATER.clear);
/** Overhead, where nobody has told it: what the low sky goes over into (by day's own two inks; at dusk whoever has the sky tells it: `Look.over`). */
export const overOf = (there: ArrayLike<number>): [number, number, number] => [there[0] * 0.55, there[1] * 0.62, there[2] * 0.78];
