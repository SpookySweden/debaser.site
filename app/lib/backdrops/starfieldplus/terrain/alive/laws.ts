/**
 * ALIVE (docs/lanes/life-on-the-land/BRIEF.md): the numbers a herd lives by, each with where it comes from. None is there to make a picture fuller: if one is wrong, change it here and the land answers.
 * Whole numbers all, for they decide.
 */
export const LAWS = {
  /** Dry grass a grazer the size of a cow eats a day (kg). 2.2 to 2.3 in 100 of its weight, some 450 kg: Nebraska Extension, 2018 beef report ("Evaluating methods of estimating forage intake by grazing cattle"). */
  eats: 10,
  /** Of a year's grass this share may be taken, then the share of that kept for hunger years: 1 / 2 / 3 = 17 in 100. (South Dakota State Extension S-0013-51 counts 25 in 100 for grazing all season long, so a wild herd stands a little under a farmer's.) */
  half: 2, hunger: 3,
  /** Fewer than this is no herd; more than this go as two (the brief's own: what one grazing ground feeds for a week). */
  least: 10, most: 100,
  /** A year's grass by its rain, g a square metre = 0.6 (mm - 56), so 6 kg a hectare for each mm over 56 (Sala and others 1988, "Primary production of the central grassland region of the United States", Ecology 69); no more than 6 tonnes, for past there soil and light set the end. */
  perMm: 6, dryMm: 56, mostGrass: 6000,
  /** The land's rain runs 0 to 1; 1 is a rainforest's year, taken as so many mm. (Ours, not measured: it puts the land's own middle, 0.4, at 800 mm, a good meadow's.) */
  mmAtOne: 2000,
  /** What stands on a hectare when the year begins: last year's straw and the green at its foot (kg). And what no mouth gets at (kg): some four centimetres. */
  start: 1300, foot: 550,
  /** Kilos on a hectare to a centimetre of height: 300 lb an acre an inch (Penn State Extension, "Determining pasture yield") is 132. */
  perCm: 132,
  /** Grazing ground: hectares it may have (in tenths), the most it leans (in 100: 15 degrees is 27), how far from water (metres). The last was 5,000 in the brief: cattle seldom graze more than 3.2 km from water (Holechek's rules, in Rangelands 42/3, 2020; Oregon State Extension BEEF-056). */
  ground: { least: 30, most: 100, lean: 27, water: 3200 },
  /** A bank they go down to drink: no steeper (in 100). */
  bank: 25,
  /** Land they never set foot on: steeper than 35 degrees, water deeper than this (decimetres). Our cells are some 30 m wide, and METRE's own ground in them is up to twice as steep as they say (measured on a gorge's wall: cells of 65 in 100 held faces of 200): so a cell over 45 in 100 counts as a wall. */
  steepest: 45, deepest: 10,
  /** Going from place to place, metres a minute: 44 on average, and 13 while grazing (Sensors 24/13, 4067, 2024). */
  walk: 45,
  /** Minutes at the water: the most in a day was 17 (Journal of Range Management, steers in Arizona, 1951 and 1952; there they drank 1.6 to 1.9 times a day). */
  drink: 17,
  /** From this warmth at noon on (tenths of a degree) they look for shade and drink twice: beef cattle begin to suffer at 77 F (University of New Hampshire Extension, 2025). No farther to shade than this (metres). */
  hot: 250, shade: 900,
  /** Grass begins to grow over this warmth, and grows best from the second to the third (tenths): general knowledge of cool grasses. */
  grows: 50, best: 170, tooHot: 300,
  /** A noon is so much warmer than its day, a night so much colder (tenths). */
  noon: 50,
  /** Animals over one cell of a way in a day until it is bare, and until its grass is only pressed. (Trampling trials use 25 to 500 passes; at 500 much of the green is gone, bare soil comes later: Cole, USFS INT-464. Hooves count for more than feet, and a herd spreads over some four lanes.) It mends in so many days: a season. */
  bare: 900, pressed: 120, mends: 100,
} as const;
