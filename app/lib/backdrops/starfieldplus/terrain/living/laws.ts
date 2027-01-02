/**
 * LIVING: ONE PLACE (docs/lanes/living-place/REPORT.md). The numbers its simulations go by, each with where it comes from; "ours" means nobody measured it. None is there to bring a story about: if one is wrong, change it here and the valley answers.
 * Water is counted in sixteenths of a millimetre over a cell, grass in kilos a hectare, warmth in tenths of a degree.
 */
export const MM = 16;
/** A SHARE OF A STORE IN WHOLE COUNTS: what is over a whole one is decided by chance at the place, that day, for that law (`turn`), so that over the days a place gives exactly its share. Never round a share down (a small store would stand still for ever: once all springs of a valley stopped on one day with water still in the ground) nor up (a small one would be gone too soon). The dice must not hang together from day to day or from law to law: with dice that go round in a fixed order a herd grew by a sixth too little. `Temp/living/small.cjs` watches it. */
export const part = (x: number, c: number, turn: number): number => {
  const i = Math.floor(x), over = x - i; if (over === 0) return i;
  let h = Math.imul(c ^ Math.imul(turn, 0x9e3779b1), 0x85ebca6b); h = Math.imul(h ^ (h >>> 13) ^ turn, 0xc2b2ae35); h ^= h >>> 16; return (h >>> 0) < over * 4294967296 ? i + 1 : i;
};
export const LIVE = {
  /** So much rain (mm, in the middle of its track) for each hour a storm is over the valley. */ stormHour: 12,
  /** What leaves, litter and the top of the ground hold before any water runs (mm): open land, and wood. */ wets: [1, 3],
  /** Of the land farther off than a storm is wide, so many in a hundred lie under one on a day of storms (showers stand scattered: 10 to 30; the number is ours). */ scattered: 15,
  /** Warmth falls by so many tenths for each 1,000 dm of height (6.5 degrees a kilometre). A slope of 1 in 2 that faces the sun is so much warmer than flat land, one that faces away so much colder (tenths; ours, from 1.5 at the steepest). */
  lapse: 65, facing: 15,
  /** SKY. So many days of 1,000 are wet, in a middling time; on top of the dry and wet months FRONTS of so many days each, `strong` against the usual chance, so that rain follows rain and a front comes through a dry month too. Warm days over `thunder` bring storms in so many of 100 wet ones (some 20 to 25 a year in a middling valley). Fitted on 11 stations' daily rain (GHCN-Daily, Central Europe, 80 years, 500 to 900 mm), then judged before 21 others it had never seen: nine of ten valleys right in all of eleven measures, wet days, dry spells and heaviest days among them. Nothing is known of it for land under 560 mm. */
  wetDays: 470, fronts: { days: 3, strong: 2 }, thunder: 140, storms: 33,
  /** A storm's cell covers about half the valley; lightning strikes so often in it. (1 to 3 strikes a square km a year in the middle of Europe: EUCLID. 62 square km, some 20 storms a year: 3 to 9 a storm.) */
  strikes: 5,
  /** SNOW falls under this warmth, and melts so many mm a day for each degree over nought (degree-day factor, 2 to 6 in the books), by depth and never by share: so a drift melts last. */
  snows: 10, melts: 3.5,
  /** Wind lays new snow where it is sheltered: three times as much behind a ridge, half as much before it, at the most; then all of it is divided by its mean, so that none is made. */
  lee: 3, bare: 0.5,
  /** WATER the roots' ground holds (mm): under meadow, wood, on stone, in a marsh. */
  holds: { meadow: 110, wood: 160, stone: 25, reed: 200 },
  /** What it takes in an hour when wet (mm): meadow, wood, stone; trodden bare; burnt black. (Infiltration: sandy loam under grass 20 to 40, forest floors over 60, compacted ground under 10. After a severe fire ground sheds water: runoff peaks some 10 times higher and more in the first year, back to usual after two to four: Shakesby and Doerr 2006, Earth-Science Reviews 74.) */
  takes: { meadow: 30, wood: 70, stone: 8, reed: 10, worn: 5, black: 6 }, healed: 900,
  /** It is open sky's own again after: a share a day of what is more than `keeps` percent of its room sinks down to the water table, and of that so much a day comes out at the spring below (a slow store of some 45 days: the usual for hill country). */
  keeps: 60, sinks: 10, springs: 45,
  /** THE ROCK UNDER IT: broken hard rock holds water in `holds` of 1,000 of itself (crystalline rock: 1 in 100), takes up to so many mm a day (10^-14.1 m2; both Gleeson and others 2014, GLHYMPS), and gives so slowly (days; fitted to a measured stream of 36 square km in granite hills, the Fischbach in the Odenwald: Hydrology 2023, 10, 222). Only rock that lies higher than the brook below it drains to it, down to so many metres: so hilltops feed the brooks for months and the floor of a valley doesn't. (Which rock a valley stands on no world knows yet: all stand on this one.) */
  rock: { holds: 10, takes: 5, days: 114, down: 100 },
  /** What a warm day drinks (sixteenths of mm for each tenth of a degree, over 12 hours of light: 3.2 mm at 20 degrees, some 750 mm a year in a land of 13 degrees). */
  drinks: 0.26,
  /** How fast water goes: down a hillside, in a brook (m a second). A brook begins where so many cells drain to it. */
  overland: 0.08, brook: 1.2, begins: 80,
  /** A BROOK'S PLACE IS MOSTLY GROUND: a place is 31 m wide, a brook some two. Rain goes into it and grass grows on it like anywhere; only where the water is as wide as the place itself (metres) is it all water. */ ground: 31,
  /** GRASS: the most it makes on a good day (kg a hectare), what never goes (roots and foot), the most that stands; withers so much of a day (in 1,000) when thirsty, when cold, by age; straw rots so much of a day when warm and wet. */
  grass: { makes: 55, foot: 550, most: 7000, thirst: 45, cold: 30, age: 8, rots: 7 },
  /** WOOD'S FLOOR: needles and leaves fall (kg a hectare a day), and rot (in 100,000 a day, warm and wet). */
  litter: { falls: 11, rots: 130, most: 20000 },
  /** FIRE: less grass than this carries none (kg a hectare; grass under half a tonne to a tonne doesn't carry fire: Cheney and Sullivan, Grassfires). Grass burns from half cured on, is fully ready at nine tenths; its straw takes fire under 24 of 100 wet, a wood's floor under 20. */
  fire: { least: 900, cured: [50, 90], straw: [24, 8], floor: [20, 8], catches: 740, strikes: 300, day: 90, night: 30 },
  /** HERDS, kilos. A grown one weighs `full`, no more than `most`; in how good flesh a herd is, in 100 of what it should weigh: under `thin` it bears no calf, under `starves` the thinnest die. A calf weighs `calf` and is mostly grown in some `grownIn` days. It eats so many thousandths of its weight a day, a lean one more; so many it needs (digested) to keep going. Of 100 kg of green and of straw so much goes through it; of what is over 100 so much grows on it. (Cattle of 450 kg: eats 2.2 in 100, alive/laws.ts; green is digested by some 65 in 100, straw by 45 to 50; the rest ours.) `straw`: of dead grass it gets down only so many thousandths of its weight, lean or not, for it lies long in the paunch (Beef Cattle Handbook BCH-5201, after the NRC: poor hay 1 to 2 in 100 of its weight, of straw at the most 2 and more likely 1.5); so on straw alone it keeps seven of the eleven it needs, and lives through the poor months off its own fat. `mothers`: calves to a hundred when all are in flesh. `dies`: of a hundred a year by age and hunters (ours). `feeds`: kilos rotted on a cell to one step of `rich`. */
  herd: { full: 450, most: 480, calf: 36, grownIn: 420, thin: 80, starves: 67, eats: 22, hungry: 26, straw: 15, keeps: 11, through: [35, 52], grows: 45, mothers: 42, dies: 18, feeds: 60 },
  /** A river is over its banks when it runs higher than in a usual year's greatest: the middle one of the last years' peaks. */
  years: 5,
} as const;
