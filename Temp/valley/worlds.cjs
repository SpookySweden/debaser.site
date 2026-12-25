// OTHER WORLDS: the causes of a place as knobs, and what they turn. A world is told by a few numbers; everything else here is worked out from them, by + - * / and the root alone, so it is the same everywhere.
//   weight   how hard it pulls, the Earth's pull 1            air     how much of it lies over one, the Earth's 1 (0: none)
//   warmth   the year's mean there, in degrees                water   how much falls or flows, today's valley 1 (0: none)
//   age      0 young to 1 old, as the site has it             stone   what the ground is made of: beds (sandstone and shale), basalt, dust (broken rock on rock)
//   life     0 none, 1 crusts and mats, 2 grass, 3 trees      light   how much its sun gives, today's 1; `sun`: how hot it burns, in kelvin
//   and what has been: `ice` lay in it, `lava` came down it, it was `struck` (no air to stop what falls)
// WHERE THE NUMBERS COME FROM: the site's own bodies (starfieldplus/bodies.ts, terrain/planet.ts `worldBasics`, terrain/hue.ts `hueAge`, terrain/biome.ts, and the weight as cyclical/edit-model.ts works it out: density / 5.51 times
// the width in Earths). `site.cjs` reads them again and says where these differ.
const { clamp, smooth } = require('./num.cjs');
/** The third root, by Newton's way (six goes from nearby are enough for a double). */
const root3 = (v) => { let r = v > 1 ? v / 2 + 0.5 : 0.5 + v / 2; for (let n = 0; n < 40; n += 1) r = (2 * r + v / (r * r)) / 3; return r; };

const PLACES = {
  wet: { name: 'A YOUNG WET WORLD', number: 3, body: null, weight: 1, air: 1, warmth: 10, water: 1, age: 0.5, stone: 'beds', life: 3, light: 1, sun: 5772 },
  dry: { name: 'THE SAME VALLEY, DRY', number: 3, body: null, weight: 1, air: 1, warmth: 10, water: 0.05, age: 0.5, stone: 'beds', life: 3, light: 1, sun: 5772 }, // (One knob from today's: its water, as the site's desert s75p0 has it.)
  ice: { name: 'A WORLD OF ICE', number: 352610557 % 65536, body: 's5p2', weight: 0.71, air: 0.47, warmth: -40, water: 0.38, age: 0.24, stone: 'beds', life: 0, light: 0.24, sun: 3996 },
  airless: { name: 'A MOON WITHOUT AIR', number: 2826371069 % 65536, body: 's51p0m1', weight: 0.67, air: 0, warmth: -10, water: 0, age: 0.48, stone: 'dust', life: 0, light: 1.31, sun: 3937, planet: { across: 27.3, light: 1 } },
  lava: { name: 'A HOT WORLD OF LAVA', number: 190344626 % 65536, body: 's235p0', weight: 2.53, air: 0.47, warmth: 55, water: 0.11, age: 0.07, stone: 'basalt', life: 0, light: 2.11, sun: 8895 },
  mats: { name: 'WET, LONG BEFORE TREES', number: 168767687 % 65536, body: 's32p1', weight: 1.93, air: 0.47, warmth: 8, water: 0.62, age: 0.08, stone: 'basalt', life: 1, light: 0.8, sun: 5619 },
};

/** What the knobs turn. At today's valley every one of these is just 1 (or not there), and the maker makes the very same bits as before there were any knobs. */
function world(knobs = PLACES.wet) {
  const k = { ...PLACES.wet, ...knobs }, g = k.weight, r3 = root3(g), W = { ...k };
  // A FACE stands until its own weight breaks it: what stands by friction stands alike everywhere, what stands by the strength of the stone stands as much higher as it weighs less.
  W.stands = 1 / g;
  // WATER cuts by the drag on its bed, which grows with the weight to the power 0.7 (Irwin and others, 2004); here the third root, squared. It ran once on every world that has air, whatever it does today.
  W.cuts = r3 * r3;
  // (Rain on ground without roots runs off at once: less of it is needed before it cuts.)
  W.sheds = k.life >= 2 || k.stone === 'beds' ? 1 : 0.4;
  // A BLOCK breaks as it falls, into the smaller pieces the harder it lands: its size goes by one over the third root (Grady's way of telling pieces by how fast a thing is torn).
  W.blocks = 1 / r3;
  // A STEM bends under its own weight: as high as one over the third root of the weight (Greenhill, 1881); the thirst of its top (0.01 megapascal a metre, Koch and others 2004) binds only trees far taller than these.
  W.tall = 1 / r3;
  // WATER today: ice under naught degrees; flowing where there is enough of it (a quarter of today's keeps a river); else its bed lies dry.
  W.struck = k.air < 0.01; W.frozen = !W.struck && k.warmth < -2; W.flows = !W.struck && !W.frozen && k.water > 0.25; W.lava = !W.struck && k.stone === 'basalt' && k.warmth > 45; W.sand = !W.struck && !W.frozen && !W.flows && !W.lava;
  // LIFE takes what the water leaves it: no trees without a river's worth of it, grass only in the lowest and wettest places.
  W.life = W.struck || W.lava || W.frozen ? 0 : k.water < 0.25 ? Math.min(2, k.life) : k.life;
  W.roots = W.life >= 2 && W.flows; // (Without roots no bank holds: the river spreads into many shallow ones, as rivers did before there were land plants.)
  /** How wet the ground is for it, times what the lie of the land says. */
  W.damp = W.flows ? 1 : W.sand ? smooth(k.water * 4) * 0.8 + 0.28 : 0.1;
  /** How much of a sand grain's weight the air can lift: the wavelength of the smallest dune goes as sand's density over the air's (Claudin and Andreotti, 2006), today's air 20 m. */
  W.dune = k.air > 0 ? 20 / k.air : 0;
  // ICE is as thick as its foot can bear: thickness times its slope is 100 kilopascal over its weight (Nye). In metres, half as much, for ice as cold and thinly fed as this.
  W.bears = 50000 / (917 * 9.81 * g);
  // LAVA stands as thick as its own strength lets it before it runs on: strength over weight and slope (Hulme, 1974); 20,000 pascal for a flow about to stop.
  W.stiff = 20000 / (2600 * 9.81 * g);
  // THE AIR BETWEEN: half the air, twice as far; none, no end.
  W.sees = k.air > 0 ? 1 / clamp(k.air, 0.2, 3) : 1e6; W.thick = k.air >= 1 ? 0.8 : k.air;
  // THE EYE gets used to a brighter or a darker sun, but not wholly.
  W.eye = clamp(0.86 + 0.14 * (k.light < 1 ? k.light : 1 + (k.light - 1) * 0.35), 0.86, 1.06);
  // ITS SUN'S INK, half as strong as it is, for the eye takes any one light for white after a while.
  const T = [[2800, 255, 188, 128], [4000, 255, 214, 170], [5772, 255, 244, 226], [7500, 236, 240, 255], [10000, 206, 222, 255], [14000, 186, 208, 255]]; let q = 0; while (q < 4 && k.sun > T[q + 1][0]) q += 1; { const t = clamp((k.sun - T[q][0]) / (T[q + 1][0] - T[q][0])); W.sunInk = [1, 2, 3].map((c) => Math.round((T[q][c] + (T[q + 1][c] - T[q][c]) * t + T[2][c]) / 2)); }
  W.kind = W.frozen ? 'ice' : W.lava ? 'volcanic' : W.sand ? 'desert' : 'temperate';
  W.key = Object.keys(PLACES).find((n) => PLACES[n] === knobs) ?? '';
  return W;
}
const HOME = world(PLACES.wet);
module.exports = { PLACES, world, HOME, root3 };
