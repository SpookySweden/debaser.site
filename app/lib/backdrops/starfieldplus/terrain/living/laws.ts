/**
 * LIVING: ONE PLACE (docs/lanes/living-place/REPORT.md). The numbers its simulations go by, each with where it comes from; "ours" means nobody measured it. None is there to bring a story about: if one is wrong, change it here and the valley answers.
 * Water is counted in sixteenths of a millimetre over a cell, grass in kilos a hectare, warmth in tenths of a degree.
 */
export const MM = 16;
export const LIVE = {
  /** Warmth falls by so many tenths for each 1,000 dm of height (6.5 degrees a kilometre). A slope of 1 in 2 that faces the sun is so much warmer than flat land, one that faces away so much colder (tenths; ours, from 1.5 at the steepest). */
  lapse: 65, facing: 15,
  /** SKY. A day in so many is wet, of 1,000, in a middling time (Europe's middle has some 120 to 170 days of over 1 mm a year; here a few less and heavier). Warm days over `thunder` bring storms in so many of 100 wet ones. */
  wetDays: 260, thunder: 140, storms: 60,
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
  /** What a warm day drinks (sixteenths of mm for each tenth of a degree, over 12 hours of light: 3.2 mm at 20 degrees, some 750 mm a year in a land of 13 degrees). */
  drinks: 0.26,
  /** How fast water goes: down a hillside, in a brook (m a second). A brook begins where so many cells drain to it. */
  overland: 0.08, brook: 1.2, begins: 80,
  /** GRASS: the most it makes on a good day (kg a hectare), what never goes (roots and foot), the most that stands; withers so much of a day (in 1,000) when thirsty, when cold, by age; straw rots so much of a day when warm and wet. */
  grass: { makes: 55, foot: 550, most: 7000, thirst: 45, cold: 30, age: 8, rots: 7 },
  /** WOOD'S FLOOR: needles and leaves fall (kg a hectare a day), and rot (in 100,000 a day, warm and wet). */
  litter: { falls: 11, rots: 130, most: 20000 },
  /** FIRE: less grass than this carries none (kg a hectare; grass under half a tonne to a tonne doesn't carry fire: Cheney and Sullivan, Grassfires). Grass burns from half cured on, is fully ready at nine tenths; its straw takes fire under 24 of 100 wet, a wood's floor under 20. */
  fire: { least: 900, cured: [50, 90], straw: [24, 8], floor: [20, 8], catches: 740, strikes: 300, day: 90, night: 30 },
  /** HERDS: calves to a hundred animals in spring; what dies of a hundred in a year at the number the land feeds well (hunters, age, winter: numbers, no figures yet), more when there are more. */
  calves: 24, dies: 24,
  /** A river is over its banks when it runs higher than in a usual year's greatest: the middle one of the last years' peaks. */
  years: 5,
} as const;
