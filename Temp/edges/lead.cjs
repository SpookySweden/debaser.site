/**
 * THE LEAD: which kind of ground lies at a place, and by how much it leads over the next. One sum of reasons for every height one looks from: climate, then the
 * hollows and slopes of the land at six sizes, then plates of soil. A coarser look leaves the smaller reasons out and changes none of the larger, so a border lies where it lay.
 * Plain sums, no state, nothing remembered: the same place and fineness give the same answer.
 *
 *   const { makeLead } = require('./lead.cjs');
 *   const lead = makeLead({ height, climate, pole, seed, shift });
 *   const o = lead(x, y, z, g);      // a unit way, and how many metres of ground a cell covers there
 *   o.kind  one of KIND (a name: 'GRASS', 'STRAW', 'MOSS', 'BROAD', 'NEEDLE', 'ROCK', 'SAND', 'SNOW')
 *   o.by    how far it leads (0 on a border; 0.1 is well inside); o.wood, o.snow, o.rock, o.sand: each one's own lead over what lies round it, plus or minus
 *
 *   height(x, y, z, want)   metres over the sea of a unit way, true ones (not raised for the picture), read with samples no wider than `want` metres
 *   climate(x, y, z)        { heat, rain, drunk }: degrees at the height of the SEA, and rain 0 to 1; `drunk: true` if the rain has been divided by what warmth drinks already (else it is reckoned here, and twice would be wrong). It may be slow and smooth: all raggedness is made here
 *   shift(x, y, z, g)       optional: { wood, snow, rock, sand }, added to each lead: how a parent's share moves the nought (`noughtFor`)
 * The object handed back is the same one every time: read it before asking again.
 */
const R = 6371000;
/** Too warm a day's climb: degrees lost by a metre. */
const LAPSE = 0.0065;
/** Size of a hollow (metres), and how much its water counts: each size about two thirds of the one above, or a border would be all crumbs. */
const HOLLOWS = [[16000, 0.15], [5000, 0.1], [1600, 0.066], [500, 0.044], [160, 0.03], [50, 0.02]];
const PLATES = [[2400, 0.034, 21], [400, 0.024, 22], [70, 0.018, 23]];
const PLATES_MOST = 0.076;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
/** A reason comes in when its patch is four cells wide and is whole at eight. */
const told = (wide, g) => { const t = clamp((wide / g - 4) / 4, 0, 1); return t * t * (3 - 2 * t); };
const hash = (i, j, k, s) => { let x = Math.imul(i, 0x9e3779b1) ^ Math.imul(j, 0x85ebca6b) ^ Math.imul(k, 0x27d4eb2f) ^ Math.imul(s, 0xc2b2ae35); x = Math.imul(x ^ (x >>> 15), 0x2c1b3c6d); x = Math.imul(x ^ (x >>> 12), 0x297a2d39); return ((x ^ (x >>> 15)) >>> 0) / 4294967296; };

/** Plates: the ground belongs to its nearest seed, and has one worth for the whole plate (-1 to 1): crisp rims, no drawn line. */
function plate(x, y, z, size, s) {
  const k = R / size; const w = 0.16;
  const X = x * k + w * Math.sin(y * k * 4.1 + z * k * 2.3 + s); const Y = y * k + w * Math.sin(z * k * 3.7 + x * k * 2.9 + s * 2); const Z = z * k + w * Math.sin(x * k * 4.3 + y * k * 2.1 + s * 3);
  const i = Math.floor(X); const j = Math.floor(Y); const l = Math.floor(Z); let best = 99; let worth = 0;
  for (let c = -1; c <= 1; c += 1) for (let b = -1; b <= 1; b += 1) for (let a = -1; a <= 1; a += 1) {
    const I = i + a; const J = j + b; const L = l + c; const h = hash(I, J, L, s);
    const dx = I + h - X; const dy = J + ((h * 1024) % 1) - Y; const dz = L + ((h * 1048576) % 1) - Z; const d = dx * dx + dy * dy + dz * dz;
    if (d < best) { best = d; worth = hash(I, J, L, s + 7) * 2 - 1; }
  }
  return worth;
}

/** The steepest that soil can lie on (rise over run) as a look of this fineness sees it: a coarse look sees gentler slopes than there are. Where the parent's share of rock is known, `shift` puts it right. */
const holdsSoil = (g) => Math.max(0.08, 0.62 * (Math.max(g, 8) / 8) ** -0.27);

function makeLead({ height, climate, pole = [0, 1, 0], seed = 1, shift = null }) {
  const o = { kind: 'GRASS', by: 0, wood: 0, snow: 0, rock: 0, sand: 0, wet: 0, heat: 0, steep: 0 };
  return function lead(x, y, z, g) {
    // East and north of here.
    let ex = pole[1] * z - pole[2] * y; let ey = pole[2] * x - pole[0] * z; let ez = pole[0] * y - pole[1] * x; let l = Math.hypot(ex, ey, ez);
    if (l < 1e-6) { ex = 1; ey = 0; ez = 0; l = 1; } ex /= l; ey /= l; ez /= l;
    const nx = y * ez - z * ey; const ny = z * ex - x * ez; const nz = x * ey - y * ex;
    const lat = x * pole[0] + y * pole[1] + z * pole[2]; const poleward = lat >= 0 ? 1 : -1;
    const at = (a, b, want) => { const A = a / R; const B = b / R; const X = x + ex * A + nx * B; const Y = y + ey * A + ny * B; const Z = z + ez * A + nz * B; const m = Math.hypot(X, Y, Z); return height(X / m, Y / m, Z / m, want); };

    // THE LAND'S REASONS: water gathers in a hollow and stays in the shade of a slope that looks away from the sun.
    let low = 0; let cool = 0;
    for (const [size, much] of HOLLOWS) {
      const k = told(size * 0.4, g); if (k <= 0) break;
      const d = size * 0.5; const want = Math.max(size / 7, 1.5); const n = at(0, d, want); const s = at(0, -d, want); const e = at(d, 0, want); const w = at(-d, 0, want); const c = at(0, 0, want);
      const deep = ((n + s + e + w) / 4 - c) / (size * 0.022); const away = ((s - n) * poleward) / (size * 0.2);
      low += k * much * (deep / (1 + Math.abs(deep))); cool += k * much * 0.5 * (away / (1 + Math.abs(away)));
    }
    // (A slope is told over a patch some eight cells wide, as every other reason: over one cell it would be all crumbs. And the wall behind counts: the steeper of two sizes, the wider a little less.)
    const slopeOver = (step, want) => Math.hypot(at(step, 0, want) - at(-step, 0, want), at(0, step, want) - at(0, -step, want)) / (2 * step);
    const step = Math.max(g * 4, 5); const steep = slopeOver(step, Math.max(g * 2.5, 1.5));
    const h = Math.max(0, height(x, y, z, Math.max(g * 2.5, 1.5))); const c = climate(x, y, z); const heat = c.heat - LAPSE * h; const rain = c.rain;

    // THE LEADS. All in one measure: 0.1 is a tenth of the way from no rain to all of it, some 4 degrees, or a sixth more slope than soil can bear.
    const most = holdsSoil(g * 4); const bears = (steep - most) / most;
    const move = shift === null ? null : shift(x, y, z, g);
    let soil = 0;
    const tell = () => {
      const wet = rain + low + cool + soil;
      // Snow lies where the year is cold, longest in hollows and shade, and on no wall.
      o.snow = Math.min((-1 - heat) * 0.025 + 0.6 * (low + cool), 0.5 * (1.35 - steep / most)) + (move?.snow ?? 0);
      // Rock shows where soil can't hold, first on ribs; in a hollow or on a ledge the green stays.
      o.rock = 0.5 * bears - 0.9 * low - 0.5 * soil + (move?.rock ?? 0);
      // A wood needs more water the warmer it is, some warmth, and ground to root in.
      o.wood = Math.min(wet - (0.44 + (c.drunk === true ? 0 : 0.009 * Math.max(0, heat - 14))), (heat - 1.5) * 0.03 + 0.5 * (soil - low * 0.5), 0.02 + 0.5 * (1 - steep / most) + 0.9 * low) + (move?.wood ?? 0);
      o.sand = 0.17 + (c.drunk === true ? 0 : 0.003 * Math.max(0, heat - 15)) - wet + (move?.sand ?? 0);
      o.wet = wet;
    };
    tell();
    // (Plates are dear and small: asked for only where they can still turn something over.)
    if (Math.min(Math.abs(o.snow), Math.abs(o.rock), Math.abs(o.wood), Math.abs(o.sand)) < PLATES_MOST) {
      for (const [size, much, s] of PLATES) { const k = told(size * 0.6, g); if (k > 0) soil += k * much * plate(x, y, z, size, s + seed * 64); }
      if (soil !== 0) tell();
    }
    o.heat = heat; o.steep = steep;
    // Who wins, the strongest reason first; and by how much: the nearest thing that would have to change.
    if (o.snow > 0) { o.kind = 'SNOW'; o.by = o.snow; }
    else if (o.rock > 0) { o.kind = 'ROCK'; o.by = Math.min(o.rock, -o.snow); }
    else if (o.sand > 0) { o.kind = 'SAND'; o.by = Math.min(o.sand, -o.rock, -o.snow); }
    else if (o.wood > 0) { o.kind = heat < 8 ? 'NEEDLE' : 'BROAD'; o.by = Math.min(o.wood, -o.rock, -o.snow); }
    else { o.kind = heat < 1.5 ? 'MOSS' : o.wet < 0.31 ? 'STRAW' : 'GRASS'; o.by = Math.min(-o.wood, -o.sand, -o.rock, -o.snow); }
    return o;
  };
}

/**
 * THE PARENT'S SHARE. `leads`: one kind's own lead (o.wood ...) at some 64 places spread evenly over a parent's sample; `share`: how much of it the parent says is that kind.
 * What comes back, added to the lead by `shift`, makes the share come out. Work it out at the parent's samples and go evenly between them, or its squares show. Never more than `most`:
 * a share may not talk a wood on to a wall. Leave it out where a thing is a line by itself (shore, cliff, what somebody made).
 */
function noughtFor(leads, share, most = 0.12) {
  const sorted = Float64Array.from(leads).sort().reverse(); const n = sorted.length; const at = clamp(share, 0, 1) * n; const i = Math.round(at);
  const nought = i <= 0 ? sorted[0] + 1e-3 : i >= n ? sorted[n - 1] - 1e-3 : (sorted[i - 1] + sorted[i]) / 2;
  return clamp(-nought, -most, most);
}
/** Does a single tree stand here? `wood` the lead at its own place at the finest, `r` its own number 0 to 1: thick within, thinning out over the last stretch. */
const treeStands = (wood, r) => wood + (r - 0.5) * 0.15 > -0.012;

module.exports = { makeLead, noughtFor, treeStands, told, holdsSoil };
