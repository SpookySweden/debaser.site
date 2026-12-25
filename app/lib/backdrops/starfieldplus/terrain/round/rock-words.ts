/**
 * ROCK AND WHAT LIES UNDER IT, AS THEY LOOK (docs/lanes/lit-rock/BRIEF.md). The map has one dark ink for ranges seen from space; where a cell covers less than some 700 m rock has an ink of its own, paler, so that a wall in the sun stands out of the wood round it.
 * Where rock lies is told by the land (`grown/leads.ts`), once; here a kind only gets its ink, and light and shade come after it, as over everything.
 */
/** Under a sun like ours. Each is told as so many times the ink it takes the place of, so it turns with the sun's heat as that one does. */
export const ROCK = { ink: [116, 108, 112], map: [86, 82, 92], line: [98, 94, 101] } as const;
/** RUBBLE under a face: paler than the rock it fell from, for its broken sides are fresh and all lie another way. */
export const RUBBLE = { ink: [134, 128, 128], line: [96, 91, 97] } as const;
/** Its number among the inks of the country's ground, one the map has left free; and which of the two a sample is that rock's ink leads (`shares`: rock first, then stones). */
export const RUBBLE_NUMBER = 14, ROCK_NUMBER = 11;
export const rubbleOr = (ink: number, shares: ArrayLike<number>): number => (ink === ROCK_NUMBER && shares[1] > shares[0] ? RUBBLE_NUMBER : ink);
/** From how many metres a cell on rock turns to its own ink, and where it has it wholly. */
export const OWN = { from: 700, whole: 300 } as const;
const times = (to: readonly number[], from: readonly number[]): string => `vec3(${to.map((v, c) => (v / from[c]).toFixed(4)).join(', ')})`;
/** For the country's look (`paper-country.ts`): its ink of rock at so many metres a cell. */
export const rockWords = `const float RUBBLE = ${RUBBLE_NUMBER}.0; vec3 rockInk(vec3 a, float metres, bool loose) { return a * mix(vec3(1), loose ? ${times(RUBBLE.ink, ROCK.map)} : ${times(ROCK.ink, ROCK.map)}, 1.0 - smoothstep(${Math.log2(OWN.whole).toFixed(3)}, ${Math.log2(OWN.from).toFixed(3)}, log2(metres))); }`;
/** ...and for the line's own drawing (`words.ts`, the skins). */
export const ROCK_NEAR = times(ROCK.ink, ROCK.line), RUBBLE_NEAR = times(RUBBLE.ink, RUBBLE.line);
