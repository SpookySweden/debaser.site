/**
 * LIVING: THE SHARED MAPS of one valley, 256 x 256 places of some 31 m, and THE BOOK. No simulation asks another anything: each reads the maps as they stand and writes its own.
 */
import type { Falls } from './gusts';
import type { Sky, SkyData } from '../../../../life/core/sim/Sky';
import { N, type Piece } from '../alive/land';
import { placesOf, type Places } from '../alive/places';
import { whole } from '../alive/whole';
import type { Square } from '../round/squares';
import type { Land } from './neighbours';
import { flowOf, type Flow } from './flow';
import { LIVE, MM } from './laws';
import { skyOf } from './weather';

/** A line of the book: which day, what, where (a cell), how great, and BECAUSE OF WHICH EARLIER LINES, each with how much of it was that one's (in 100). `says`: the numbers beside it. */
export type Line = { no: number; day: number; /** Who did it or whom it befell, where that is somebody. */ who?: string; what: 'dry' | 'fire' | 'flood' | 'hunger' | 'snow'; at: number; size: number; because: readonly (readonly [number, number])[]; says: Record<string, number> };
/** A herd as it is today. */
export type Beasts = { no: number; many: number; ground: number; x: number; y: number; at: number; short: number; hungry: number; /** Kilos its young still have to grow. */ lack: number; /** Kilos of the whole herd; days without water; where it drank today (-1: nowhere). */ body: number; dry: number; water: number; /** In which neighbour it is (`near`); -1 or not told: in the valley. `ground` is then one of that land's. */ out?: number };
/** WHAT PEOPLE MAKE OF A PLACE (map 4): wild, or one of the field's states, or a wood that was cut. Nobody writes it yet: the people do (step 4). */
export const USE = { WILD: 0, TILLED: 1, SOWN: 2, STANDING: 3, STUBBLE: 4, RESTING: 5, STUMPS: 6 } as const;
/** Laws that can be left out, to see what hung on them. */
export type Cut = { /** Water that lies (`lying.ts`); without it the old reading: land beside a brook counts as under water as high as the brook runs. */ lies?: boolean; fire?: boolean; herds?: boolean; snowWind?: boolean; /** Each neighbour has dry months and fronts of its own, as if it lay in another country (the law until 2 January 2027). */ skies?: boolean; /** The herds can't leave over the edge, though there are neighbours. */ out?: boolean; /** Dead grass fills a beast no more than green does: it eats as much of either (the law until 2 January 2027). */ straw?: boolean; /** Another throw of the herds' dice (births, deaths by age), to see what hangs on chance. */ dice?: number };
export type Maps = {
  P: Piece; F: Flow; L: Places; sky: Sky; /** The village's numbers for a sky: the neighbours' are made of them too. */ data: SkyData; cut: Cut; day: number;
  /** 1 GROUND: earth taken away or laid down (sixteenths of mm); what its roots' ground holds. */ earth: Int32Array; holds: Int32Array;
  /** 2 WATER (sixteenths of mm): running, in the roots' ground, in the water table, as snow. (What runs is kept in the wider numbers: a great river brings more in a day than 32 bits hold. Whole all the same.) */ run: Float64Array; soil: Int32Array; table: Int32Array; /** In the broken rock under it, and how much of that rock can hold what a brook will get. */ rock: Int32Array; rocks: Int32Array; snow: Int32Array;
  /** 3 WARMTH: tenths of a degree off the day's warmth at the sea. (Whoever burns something may write to it, and takes back what was given when the fire is out.) */ off: Int16Array;
  /** 4 COVER: green and straw (kilos a hectare of open ground), wood and what it can be (in 100), its floor's litter, silt's gift (0 to 400), how wet straw and the wood's floor are (0 to 100). */
  green: Int16Array; straw: Int16Array; wood: Uint8Array; woodTo: Uint8Array; litter: Int16Array; rich: Int16Array; damp: Uint8Array; floor: Uint8Array; /** What a storm let fall there today (sixteenths of mm). */ wetted: Int16Array; /** `USE`. */ use: Uint8Array;
  /** 5 BURNT: burning now; days since (0: not within memory); which line of the book. */ fire: Uint8Array; ash: Int16Array; burntBy: Int32Array;
  /** 6 TREAD: hooves and feet of the last months, feet by their weight; what was eaten of late (kilos a hectare) and by whom. */ worn: Int32Array; eaten: Int16Array; eater: Int8Array;
  /** What ran where at its most today (sixteenths of mm over a cell, a second, times 1,000), at which hour, how much of it from black ground and from melting (in 100); this year's most, the last years'; where a river stands out of its bed today (decimetres). */
  peak: Float64Array; when: Uint8Array; black: Uint8Array; melt: Uint8Array; most: Float64Array; /** ...and what ran on the driest day of this year so far, and of the last one: a brook that ran all year has more than nothing. */ least: Float64Array; lasts: Float64Array; years: Float64Array[]; usual: Float64Array; flood: Uint8Array;
  /** WATER THAT LIES (map 2 too; `lying.ts`): how much stands on a place, what is on its way to the next one right and above, who is awake. */ pond: Float64Array; flowX: Float64Array; flowY: Float64Array; /** ...and to the one its water goes to, where that lies over a corner. */ flowD: Float64Array; awake: Uint8Array; wakes: number[]; /** Wet on leaves, litter and the top of the ground. */ skin: Int32Array; /** Minutes water stood there today. */ stood: Uint16Array; /** How deep it stood there when the day began: a puddle that is only still there is no flood. */ lay: Uint8Array; /** Today's storm, place by place (gusts.ts). */ falls: Falls | null; /** What lies on the ground of beasts, kilos a cell: dung, trodden grass, the dead; and what has rotted of it and isn't yet counted into `rich`. */ dung: Int32Array; fed: Int32Array; /** Until which hour a storm's day goes on by five minutes (none: midnight). For who wants to see the night after it; the next day must not be worked out after that. */ until?: number;
  /** Water of the black ground and of melting, on its way. */ runB: Float64Array; runM: Float64Array; /** Water still on its way from beyond the edge. */ beyond: number[];
  /** Earth on its way in each brook today (sixteenths of mm over a cell). */ mud: Int32Array;
  /** Told what runs in each brook at the end of each step (ten minutes, or an hour) of a wet day, for whoever wants to watch a flood come (a film); null: nobody does. */ hour: ((hour: number, flow: Float64Array) => void) | null;
  /** Told every five rounds of a fire's day, for the same. */ blaze: ((round: number) => void) | null;
  herds: Beasts[]; book: Line[]; /** The dry time that is on now, if it is (a line of the book). */ dry: number; dryDays: number;
  /** Every drop and every grain: what came, what went. */ tally: { rain: number; given: number; drunk: number; gone: number; worn: number; laid: number; /** (Kilos: the herds' book, herds.ts.) */ taken: number; trodden: number; eaten: number; dung: number; breathed: number; grown: number; dead: number; hunted: number; came: number; rotted: number };
  /** THE LAND BEYOND THE EDGE (neighbours.ts): its real neighbours, coarsely; none: nobody can leave. */ near: Land[]; /** How much longer ways by foot are than the straight line (neighbours.ts). */ rough: number; /** The book of what herds do out there, ours and theirs (kilos): the same lines as inside, and how much of OUR herds' bodies went over the edge and came back. */ outside: Record<'eaten' | 'dung' | 'breathed' | 'grown' | 'dead' | 'hunted' | 'came' | 'went' | 'back' | /** (Days of a herd: all of them; those on which it stood in a neighbour, hungry, and no ground it could reach held a day's food. There the real land would go on: our nine places are a fence again, only a wider one.) */ 'days' | 'rim', number>;
};
export function mapsOf(P: Piece, data: SkyData, of: (i: number, j: number) => Square, cut: Cut = {}, F = flowOf(P, of), L = placesOf(P)): Maps {
  const M = N * N, I = () => new Int32Array(M), m: Maps = {
    P, F, L, sky: skyOf(P, data), data, cut, day: 0, earth: I(), holds: I(), run: new Float64Array(M), soil: I(), table: I(), rock: I(), rocks: I(), snow: I(), off: new Int16Array(M), green: new Int16Array(M), straw: new Int16Array(M), wood: P.wood.slice(), woodTo: P.wood.slice(), litter: new Int16Array(M), rich: new Int16Array(M), damp: new Uint8Array(M).fill(100), floor: new Uint8Array(M).fill(100), wetted: new Int16Array(M), use: new Uint8Array(M),
    fire: new Uint8Array(M), ash: new Int16Array(M), burntBy: I().fill(-1), worn: I(), eaten: new Int16Array(M), eater: new Int8Array(M).fill(-1), peak: new Float64Array(M), when: new Uint8Array(M), black: new Uint8Array(M), melt: new Uint8Array(M), most: new Float64Array(M), least: new Float64Array(M).fill(1e12), lasts: new Float64Array(M), years: [], usual: new Float64Array(M), flood: new Uint8Array(M), pond: new Float64Array(M), flowX: new Float64Array(M), flowY: new Float64Array(M), flowD: new Float64Array(M), awake: new Uint8Array(M), wakes: [], skin: new Int32Array(M), stood: new Uint16Array(M), lay: new Uint8Array(M), falls: null, dung: I(), fed: I(), runB: new Float64Array(M), runM: new Float64Array(M), beyond: F.inlets.map(() => 0),
    mud: I(), hour: null, blaze: null, herds: cut.herds === false ? [] : L.herds.map((h) => ({ no: h.no, many: h.many, ground: h.home, x: L.grounds[h.home].seed % N, y: Math.floor(L.grounds[h.home].seed / N), at: L.grounds[h.home].seed, short: 0, hungry: 0, lack: 0, body: undefined as unknown as number, dry: 0, water: -1 })), book: [], dry: -1, dryDays: 0, tally: { rain: 0, given: 0, drunk: 0, gone: 0, worn: 0, laid: 0, taken: 0, trodden: 0, eaten: 0, dung: 0, breathed: 0, grown: 0, dead: 0, hunted: 0, came: 0, rotted: 0 }, near: [], rough: 1, outside: { eaten: 0, dung: 0, breathed: 0, grown: 0, dead: 0, hunted: 0, came: 0, went: 0, back: 0, days: 0, rim: 0 } };
  const { holds } = LIVE, sunny = P.lat < 0 ? -1 : 1;
  for (let c = 0; c < M; c += 1) {
    const x = c % N, y = (c - x) / N, v0 = Math.max(0, y - 1), v1 = Math.min(N - 1, y + 1);
    // (A face's rows go north on the faces round the middle, which is where valleys with seasons lie; on the two polar faces the sunny side would be told wrongly, so nothing is told there.)
    const slope = P.f >= 2 && P.f <= 3 ? 0 : ((P.high[v1 * N + x] - P.high[v0 * N + x]) * 100) / (P.far[1] * Math.max(1, v1 - v0));
    m.off[c] = whole((-P.high[c] * LIVE.lapse) / 10000 + (sunny * Math.max(-50, Math.min(50, slope)) * LIVE.facing) / 50);
    m.holds[c] = P.deep[c] === 255 ? 0 : whole(((P.meadow[c] * holds.meadow + P.wood[c] * holds.wood + P.stone[c] * holds.stone + P.reed[c] * holds.reed) * MM) / 100) + 5 * MM;
    m.soil[c] = whole(m.holds[c] * 0.7); m.table[c] = P.deep[c] === 255 ? 0 : 40 * MM; m.rocks[c] = P.deep[c] === 255 ? 0 : whole((Math.min(F.over[c], LIVE.rock.down * 10) * 100 * LIVE.rock.holds * MM) / 1000); m.rock[c] = Math.min(m.rocks[c], 40 * MM); m.green[c] = 600; m.straw[c] = 700; m.litter[c] = P.wood[c] > 0 ? 8000 : 0;
  }
  return m;
}
/** Grass stands on so much of a cell (in 100): its meadow, and what was wood until it burnt. */
export const open = (m: Maps, c: number): number => m.P.meadow[c] + m.woodTo[c] - m.wood[c];
