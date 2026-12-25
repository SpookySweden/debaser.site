/**
 * ROCK AND WHAT LIES UNDER IT, AS THEY LOOK (docs/lanes/lit-rock/BRIEF.md). The map has one dark ink for ranges seen from space; where a cell covers less than some 700 m rock has an ink of its own, paler, so that a wall in the sun stands out of the wood round it.
 * Where rock lies is told by the land (`grown/leads.ts`), once; here a kind only gets its ink, and light and shade come after it, as over everything.
 */
/** Under a sun like ours. Each is told as so many times the ink it takes the place of, so it turns with the sun's heat as that one does. */
export const ROCK = { ink: [116, 108, 112], map: [86, 82, 92], line: [98, 94, 101] } as const;
/** From how many metres a cell on rock turns to its own ink, and where it has it wholly. */
export const OWN = { from: 700, whole: 300 } as const;
const times = (to: readonly number[], from: readonly number[]): string => `vec3(${to.map((v, c) => (v / from[c]).toFixed(4)).join(', ')})`;
/** For the country's look (`paper-country.ts`): its ink of rock at so many metres a cell. */
export const rockWords = `vec3 rockInk(vec3 a, float metres) { return a * mix(vec3(1), ${times(ROCK.ink, ROCK.map)}, 1.0 - smoothstep(${Math.log2(OWN.whole).toFixed(3)}, ${Math.log2(OWN.from).toFixed(3)}, log2(metres))); }`;
/** ...and for the line's own drawing (`words.ts`, the skins). */
export const ROCK_NEAR = times(ROCK.ink, ROCK.line);
