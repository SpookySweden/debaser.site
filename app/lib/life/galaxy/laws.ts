/**
 * THE LAWS OF A GALAXY'S PEOPLES, every number of them in one place. What a choice weighs, how a mind picks among choices, how
 * hunger turns into desperation and how guilt holds it back are NOT here: they are the characters' own (`core/sim/brainMath.ts`,
 * `data/brain.json`, `data/hardtimes.json`, `data/minds.json`), used as they are. Here stands only what a people needs beyond that.
 * Years are years; a people's numbers and a world's room are counted in full green worlds (1: one whole world, full).
 */

/** One step (rates below are a CENTURY's: a step's are `CENTURIES` times that), how long a history is, and the universe's age when it begins (the first minds, after the last of the greening). */
export const TIME = { step: 200, years: 1_000_000, from: 450e6 } as const;
export const CENTURIES = TIME.step / 100;

/**
 * WAKING. What brings minds about on a green world: how far life has come over it (from its first wet shore to its last dry plain
 * takes `settled` years, as `life/worlds.ts` has it), how many ways of living it
 * offers (coasts: neither all land nor all sea), a moon that keeps its seasons steady; and old works near by, or the goods of others
 * passing in its sky, wake it sooner (`works`, `traffic` times). On a world with many ways of living a second people may wake beside the first
 * (`beside`). Minds may come at any time: it is a chance, the same every year, not a date. CHOSEN, not known, is the one number `mean`: how long
 * the best of worlds waits for them, on the mean. `where.ts` lets worlds go green over 150 million
 * years; with a wait as long as that, hardly two peoples would ever meet. Nobody is made to wake: where few worlds are green, or none has been so
 * for long, a galaxy may stay silent.
 */
export const WAKE = { mean: 30e6, settled: 450e6, moon: 1.5, coasts: 0.65, works: 2.5, traffic: 2, held: 0.5, beside: 0.5, numbers: 0.02, every: 1_000 } as const;

/**
 * WHO WAS THERE ALREADY. A galaxy green for long has had minds before one looks: by the same chance, added up over its green years. Then its history is
 * played from `years` before year 0, from at most `most` of those peoples (after so long it no longer tells how many they were), so that it begins with
 * their ruins, their grudges and their empty lanes.
 */
export const BEFORE = { years: 400_000, most: 6, apart: 100_000 } as const;

/** Light years one travels in a year on a lane: at first, and how much more at its height; a trunk, a trace, the dark beside them. */
export const PACE = { least: 10, more: 30, trunk: 1.5, trace: 0.5, dark: 0.2, darkReach: 900, darkWays: 3, darkFrom: 0.5 } as const;
export const LIGHT_YEARS_A_UNIT = 23;

/** ROOM of worlds nobody could live on bare: rocky ones under domes, giants' skies (each times what its people know). */
export const ROOM = { rocky: 0.16, giant: 0.1, moon: 0.03, /** A green world holds this much more for a people that knows all: it is food that runs short, not ground to stand on. */ built: 1.2 } as const;
/** FOOD a green world bears for each part of its room, more with knowing; domes grow a little of their own, and who lives where nothing green grows is fed from elsewhere: that costs so much more a head (`carried`), and the domes and the ships on the way must be kept up whoever lives there (`keep`, more with the years from home). Fewer than `fewest` cannot keep a dome at all. */
export const FOOD = { bare: 1.05, known: 0.75, domes: 0.2, carried: 0.35, keep: 0.06, fewest: 0.015 } as const;
/** GROWTH a century, and how fast the hungry die; a people with nothing left to reach for has fewer children. */
export const GROW = { most: 0.1, from: 0.9, starve: 0.05, listless: 0.25 } as const;
/** KNOWING, 0 to 1: a century's gain; what it takes to leave one's world; learning from those one deals with. */
export const KNOW = { most: 0.6, start: 0.04, gain: 0.0022, leaves: 0.25, grown: 0.34, learn: 0.01, taught: 3, lost: 0.985, /** What the few and the lonely can keep: `bare`, and more with heads and with others to learn from; what is past that is forgotten, slowly. */ bare: 0.3, heads: 0.35, others: 0.35, forgets: 0.004 } as const;

/** THE SKY'S SWING: lean and good ages on a world; a world without a moon to hold it steady swings harder, and so does a cold one. */
export const SWING = { steady: 0.14, moonless: 0.3, cold: 0.1, periods: [4_300, 11_000, 41_000], every: 600 } as const;
/** THE GROUND tires when more live on it than it bears easily, and heals when left. A burnt world begins again from `burnt`. */
export const GROUND = { easy: 0.8, tires: 0.0035, heals: 0.0022, least: 0.25, burnt: 0.05, bears: 0.4 } as const;

/** How a people's HEART follows what it has to eat (the characters' heart: full at 1, hard times under `hardtimes.json` below). */
export const HEART = { from: 0.55, up: 0.05, down: 0.06 } as const;

/** PARTING: years from home at which a far sun begins to live its own life, for how long it must, and the fewest who can. */
export const PART = { far: 950, loyal: 160, after: 2_500, numbers: 0.12, every: 600 } as const;

/**
 * HOLDING TOGETHER, 0 to 1. Danger at the border binds a people; long ease with nothing left to reach for loosens it, the loyal more slowly
 * (what historians since Ibn Khaldun have seen in empires). Loose, it bears fewer children, fights badly, and at `apart` a large one comes
 * apart: each part keeps only `keeps` of what all knew together.
 */
export const ONE = { start: 0.85, binds: 0.004, loosens: 0.0011, loyal: 200, apart: 0.22, suns: 4, keeps: 0.62, after: 0.55, fades: 0.004 } as const;

/** GOODS: what both sides gain in food, what a third takes for letting them through its ground, the fewest years between two tries. */
/** They grow together: after `deep` years of it goods are `more` times as much of what each lives by, and as much is missing when they stop. */
export const GOODS = { gain: 0.16, deep: 20_000, more: 1.5, share: 0.3, toll: 0.3, /** What the goods that pass a sun add to its worth, each by its size, and the most. */ passing: 1.6, most: 1.2, again: 3_000, gift: 0.12 } as const;

/**
 * SICKNESS breaks out where too many live on worn ground and strangers' goods come by; it goes along the lanes with the goods and among a people's own suns,
 * kills `dies` of those it finds, and does not come back to them for `spared` years. It takes more than lives: what a people held together by and what it knew.
 */
export const SICK = { every: 600, breaks: 0.0025, crowd: 0.95, worn: 0.75, goes: 0.55, dies: 0.38, spared: 30_000, heart: 0.35, one: 0.12, know: 0.05 } as const;

/** WAR: how fast a front moves for a given odds, what ground is worth to who stands on it, how a war tires, who dies. */
export const WAR = {
  tide: 0.035, chance: 0.04, home: 1.35, supply: 900, fronts: 3, dies: 0.012, taken: 0.45, weary: 0.0035, perSun: 0.06, rests: 0.004, noFront: 2_500, /** The share of its food a war eats. */ eats: 0.07,
  /** Years before the same two fight again, more for each war that brought nothing. */
  again: 4_000, burnBelow: 10, burnHate: -6, surprise: 1.35, /** How long two peoples fight for the one world they both live on. */ oneWorld: 1_600,
} as const;
/** A RAID takes this much of what the other side grows, for so many years. */
export const RAID = { share: 0.12, years: 800, dies: 0.03, again: 1_500 } as const;

/** CROWDED: numbers against food. A people in balance stands at about `plain`; only past it does a neighbour's ground look like room, `full` more being the worst. */
export const CROWD = { plain: 1.06, full: 0.22 } as const;

/** What a people can choose, and its weight. Those of the characters' own list keep theirs (`hardtimes.json`, `brain.json`). */
export const CHOICE = { every: 2_400, least: 600, atWar: 800, /** Years before it goes back to a sun it gave up, or moves house again. */ back: 20_000, tend: 0.3, close: 0.6, open: 0.6, war: 0.95, peace: 0.95, leave: 0.55, flee: 0.8, build: 0.6, stance: 0.7 } as const;

/** WORKS: what it takes to build, what each does, how near one leans those who wake beside it. */
export const WORKS = { know: 0.9, years: 12_000, again: 40_000, swarm: { light: 0.5, room: 0.6, food: 0.5, dims: 0.45 }, ring: { room: 1.2, food: 0.9 }, lean: 0.2, most: 3, lasts: 150_000 } as const;

/** What a people remembers of another: what it is worth (-10 to 10 in all) and how many years it lasts (none: for good). */
export const MEMORY = {
  first: { value: 1, lastsMs: 6_000 },
  traded: { value: 1.2, lastsMs: 8_000, stack: 4 },
  fedMe: { value: 3, lastsMs: 15_000, stack: 3 },
  /** How like its own the other's ways are, and the other's crowds at a border lane: renewed while it lasts. */
  ways: { value: 1, lastsMs: 6_000 },
  pressesOnUs: { value: -0.8, lastsMs: 6_000 },
  gotThereFirst: { value: -1.5, lastsMs: 9_000, stack: 3 },
  refusedMe: { value: -2, lastsMs: 9_000, stack: 3 },
  shutMeOut: { value: -3.5, lastsMs: 16_000, stack: 2 },
  raidedMe: { value: -3, lastsMs: 18_000, stack: 3 },
  madeWarOnMe: { value: -3.5, lastsMs: 60_000, stack: 3 },
  tookMySun: { value: -2, lastsMs: 90_000, stack: 5 },
  tookMyHome: { value: -5 },
  burntMyWorld: { value: -6 },
  madePeace: { value: 1.5, lastsMs: 12_000, stack: 2 },
  stoodByMe: { value: 4, lastsMs: 30_000, stack: 2 },
  leftMeToIt: { value: -3, lastsMs: 20_000, stack: 2 },
  kin: { value: 1.5, lastsMs: 25_000 },
  leftUs: { value: -2, lastsMs: 15_000 },
  shieldedMe: { value: 3, lastsMs: 40_000 },
  taughtMe: { value: 4.5, lastsMs: 50_000 },
  usedMe: { value: -6, lastsMs: 60_000 },
  reared: { value: 5, lastsMs: 60_000 },
  letMeGo: { value: 3, lastsMs: 50_000 },
} as const;
export type MemoryName = keyof typeof MEMORY;

/** `alike`: how far apart two peoples' four values may lie, on the mean, before each finds the other strange; `most`: what it is worth. `pressed`: numbers against food at which a neighbour presses. */
export const NEIGHBOURS = { alike: 38, most: 2.5, pressed: 1.08, lanes: 4, every: 3_500 } as const;

/** What others think of a deed, as `data/acts.json` has it for the characters' own. */
export const ACTS = {
  feed: { label: 'FED {name}', values: { SHARING: 1 }, size: 2.5, lastsMs: 12_000, stack: 3, seenRadius: 0 },
  refuse: { label: 'LET {name} GO HUNGRY', values: { SHARING: -0.5 }, size: 2, lastsMs: 9_000, stack: 3, seenRadius: 0 },
  close: { label: 'CLOSED THE WAY TO {name}', values: { SHARING: -0.7, LOYALTY: -0.3 }, size: 2, lastsMs: 12_000, stack: 2, seenRadius: 0 },
  raid: { label: 'RAIDED {name}', values: { SHARING: -1, LOYALTY: -0.5 }, size: 2.5, lastsMs: 15_000, stack: 3, seenRadius: 0 },
  war: { label: 'MADE WAR ON {name}', values: { LIFE: -1, STRENGTH: 0.6 }, size: 2.5, lastsMs: 25_000, stack: 3, seenRadius: 0 },
  burn: { label: 'BURNT A WORLD OF {name}', values: { LIFE: -1.5, STRENGTH: 0.1 }, size: 5, lastsMs: 90_000, stack: 3, seenRadius: 0 },
  use: { label: 'USED THE YOUNG {name}', values: { LIFE: -0.6, SHARING: -0.6, STRENGTH: 0.3 }, size: 3, lastsMs: 30_000, stack: 2, seenRadius: 0 },
  teach: { label: 'TAUGHT THE YOUNG {name}', values: { SHARING: 0.8, LIFE: 0.4 }, size: 2.5, lastsMs: 30_000, stack: 2, seenRadius: 0 },
  forsake: { label: 'LEFT {name} ALONE IN A WAR', values: { LOYALTY: -1 }, size: 2.5, lastsMs: 20_000, stack: 2, seenRadius: 0 },
} as const;
export type ActName = keyof typeof ACTS;

/** The temper a world gives those who wake on it, added to the four values (LIFE, SHARING, LOYALTY, STRENGTH). */
export const TEMPER = {
  /** Cold: nobody lives through a winter alone. */
  cold: [0, 10, 25, 0],
  /** Much light and little sea: water is kept, and fought over. */
  dry: [-10, -25, 0, 25],
  /** Nearly all sea: no borders to draw. */
  sea: [10, 25, -10, -10],
  /** Two suns: no year like the last; one learns to take what comes. */
  twin: [-10, 0, 10, 20],
  /** No moon: the sky swings; they have known the lean ages. */
  moonless: [-10, -5, 10, 10],
  /** Moons: steady skies. */
  mooned: [10, 5, 0, -10],
} as const;

/** What others call near: who thinks how well of whom (the characters' own lines). */
export const LIKES = { hate: -4, like: 2, love: 5 } as const;
