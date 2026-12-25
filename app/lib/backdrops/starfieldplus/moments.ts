import { mix, pixel, type Box } from '../engine';
import { seeded, type Camera } from './universe';
import { overPage } from './on-page';

/**
 * MOMENTS (STARFIELDPLUS-2 step 2, SPEC-backgrounds.md "STARFIELDPLUS"; Luke, 2026-11-30: "lets make it the best it can be"):
 * rare things that happen in the sky, so a long look at the desk now and then catches something. A shooting star; now and
 * then a shower of them, all flying out of one point; a comet crossing slowly, its tail a stream of specks blown one way;
 * a far star flaring up and fading over some seconds.
 *
 * Each is born where the desk is bare (a spot no window covers), so it is seen rather than hidden behind the site. All of it
 * is at infinity, like the far stars (directions only), so it turns with the camera. Rare and calm: at MOMENTS 50 a shooting
 * star about every eight seconds, a comet every two minutes or so. Nothing happens in the first few seconds (so the still
 * frame shown when motion is off never has one), and MOMENTS 0 draws nothing and draws no random numbers (the sky exactly as
 * before). A simulated sky, not a picture: streaks, specks and dithered glows, nothing drawn by hand.
 */

/** Seconds before the first moment can happen. */
export const FIRST_AFTER = 4;
/** How many specks a comet's tail can hold. */
const MOST_SPECKS = 600;
/** Each speck: where it is (a direction), how it drifts, how old it is, how long it lasts. */
const SPECK = 8;
/** How many births are kept for the check. */
const BORN_KEPT = 32;

type Dir = { x: number; y: number; z: number };
type Meteor = Dir & { tx: number; ty: number; tz: number; speed: number; age: number; life: number; tail: number; bright: number; tone: number };
type Comet = Dir & { tx: number; ty: number; tz: number; speed: number; age: number; life: number; ax: number; ay: number; az: number; tone: number };
type Flare = { star: number; age: number; life: number; bright: number };
type Shower = Dir & { age: number; life: number; next: number };

export type Moments = {
  random: () => number;
  /** OMEGA: the last sixtieth of the world's time it was stepped to (`stepSharedMoments`). */
  tick?: number;
  meteors: Meteor[];
  comets: Comet[];
  flares: Flare[];
  shower: Shower | null;
  specks: Float32Array;
  speckAt: number;
  /** How many of each there have been (lone shooting stars; showers; comets; flares), and where on the screen the last ones were born (x, y pairs), for the check. */
  counts: { meteors: number; showers: number; comets: number; flares: number };
  born: number[];
};

export function newMoments(): Moments {
  return {
    random: seeded(2718),
    meteors: [],
    comets: [],
    flares: [],
    shower: null,
    specks: new Float32Array(MOST_SPECKS * SPECK),
    speckAt: 0,
    counts: { meteors: 0, showers: 0, comets: 0, flares: 0 },
    born: [],
  };
}

/** How often each happens at MOMENTS 100, a second. */
const RATE = { meteor: 0.25, shower: 1 / 100, comet: 1 / 70, flare: 1 / 30 };

const spot = { x: 0, y: 0 };
/** A spot on the screen no window covers (the last one tried, if the desk is all but covered). */
function bareSpot(m: Moments, w: number, h: number, solids: readonly Box[]): typeof spot {
  for (let tries = 0; tries < 24; tries += 1) {
    spot.x = 4 + m.random() * (w - 8);
    spot.y = 4 + m.random() * (h - 8);
    if (!solids.some((box) => spot.x >= box.x0 && spot.x < box.x1 && spot.y >= box.y0 && spot.y < box.y1)) break;
  }
  return spot;
}

/** The direction (unit) that shows at a spot on the screen. */
function dirAt(camera: Camera, w: number, h: number, sx: number, sy: number, out: Dir): Dir {
  const [a, b] = [(sx - w / 2) / camera.focal, -(sy - h / 2) / camera.focal];
  const [x, y, z] = [camera.fx + camera.rx * a + camera.ux * b, camera.fy + camera.ry * a + camera.uy * b, camera.fz + camera.rz * a + camera.uz * b];
  const l = Math.hypot(x, y, z);
  [out.x, out.y, out.z] = [x / l, y / l, z / l];
  return out;
}

/** A unit way square to `d`: `way` turned off it (or, if they line up, any). */
function squareTo(d: Dir, wx: number, wy: number, wz: number, out: { tx: number; ty: number; tz: number }): void {
  const along = wx * d.x + wy * d.y + wz * d.z;
  let [x, y, z] = [wx - along * d.x, wy - along * d.y, wz - along * d.z];
  let l = Math.hypot(x, y, z);
  if (l < 1e-6) [x, y, z, l] = [d.y, -d.x, 0, Math.hypot(d.x, d.y) || 1];
  [out.tx, out.ty, out.tz] = [x / l, y / l, z / l];
}

/** A way across the screen at a random angle, as a direction in the sky. */
function screenWay(m: Moments, camera: Camera): [number, number, number] {
  const turn = m.random() * Math.PI * 2;
  const [c, s] = [Math.cos(turn), Math.sin(turn)];
  return [camera.rx * c + camera.ux * s, camera.ry * c + camera.uy * s, camera.rz * c + camera.uz * s];
}

const where: Dir = { x: 0, y: 0, z: 0 };

function addMeteor(m: Moments, d: Dir, way: [number, number, number], fast: boolean): void {
  const meteor: Meteor = { ...d, tx: 0, ty: 0, tz: 0, speed: 0, age: 0, life: 0, tail: 0, bright: 0, tone: m.random() };
  squareTo(d, way[0], way[1], way[2], meteor);
  meteor.speed = fast ? 0.4 + m.random() * 0.25 : 0.25 + m.random() * 0.2;
  meteor.life = fast ? 0.35 + m.random() * 0.25 : 0.45 + m.random() * 0.45;
  meteor.tail = 0.12 + m.random() * 0.08;
  meteor.bright = 0.85 + m.random() * 0.15;
  m.meteors.push(meteor);
  // Counted: the lone ones (a shower counts once, as a shower).
  if (!fast) m.counts.meteors += 1;
}

function remember(m: Moments, x: number, y: number): void {
  m.born.push(x, y);
  if (m.born.length > BORN_KEPT * 2) m.born.splice(0, 2);
}

/** Longer asleep than this (sixtieths of a second), and what was under way is over: a comet's whole life. */
const SLEPT = 1800;
/**
 * SAME FOR ALL: OMEGA's step. Every sixtieth of the world's time has dice of its own, thrown once each however many pictures a second there are, so two
 * people who look the same way see the same shooting star. `since`: how long this sky has been looked at (seconds); `time`: the world's (seconds).
 */
export function stepSharedMoments(m: Moments, amount: number, since: number, time: number, ...view: [camera: Camera, w: number, h: number, solids: readonly Box[], stars: Float32Array, starCount: number]): void {
  const now = Math.round(time * 60);
  const before = m.tick ?? now - 1;
  m.tick = now;
  if (now < before || now - before > SLEPT) {
    [m.meteors, m.comets, m.flares, m.shower] = [[], [], [], null];
    m.specks.fill(0);
    return;
  }
  for (let tick = before + 1; tick <= now; tick += 1) {
    m.random = seeded(Math.imul(tick, 0x9e3779b1));
    stepMoments(m, amount, since - (now - tick) / 60, ...view);
  }
}

/**
 * One step (a sixtieth of a second, always forward): what is under way grows older, and now and then something new begins.
 * `amount` is MOMENTS (0 to 1); `stars` and `starCount` are the far stars, one of which may flare.
 */
export function stepMoments(m: Moments, amount: number, clock: number, camera: Camera, w: number, h: number, solids: readonly Box[], stars: Float32Array, starCount: number): void {
  const dt = 1 / 60;
  if (amount <= 0) {
    // MOMENTS 0: nothing, at once, and no random numbers drawn.
    if (m.meteors.length + m.comets.length + m.flares.length > 0 || m.shower !== null) {
      m.meteors.length = 0;
      m.comets.length = 0;
      m.flares.length = 0;
      m.shower = null;
      m.specks.fill(0);
    }
    return;
  }
  for (const meteor of m.meteors) meteor.age += dt;
  m.meteors = m.meteors.filter((meteor) => meteor.age < meteor.life + meteor.tail);
  for (const flare of m.flares) flare.age += dt;
  m.flares = m.flares.filter((flare) => flare.age < flare.life);
  stepComets(m, dt);
  const shower = m.shower;
  if (shower !== null) {
    shower.age += dt;
    shower.next -= dt;
    if (shower.age > shower.life) m.shower = null;
    else if (shower.next <= 0) {
      // Out of the radiant: a little way off it, flying on away from it.
      shower.next = 0.18 + m.random() * 0.45;
      const way = screenWay(m, camera);
      const off = 0.03 + m.random() * 0.1;
      const start = { x: 0, y: 0, z: 0, tx: 0, ty: 0, tz: 0 };
      squareTo(shower, way[0], way[1], way[2], start);
      const d = { x: shower.x + start.tx * off, y: shower.y + start.ty * off, z: shower.z + start.tz * off };
      const l = Math.hypot(d.x, d.y, d.z);
      [d.x, d.y, d.z] = [d.x / l, d.y / l, d.z / l];
      addMeteor(m, d, [start.tx, start.ty, start.tz], true);
    }
  }
  if (clock < FIRST_AFTER) return;
  const chance = (rate: number) => m.random() < rate * amount * dt;
  if (chance(RATE.meteor)) {
    const at = bareSpot(m, w, h, solids);
    remember(m, at.x, at.y);
    addMeteor(m, dirAt(camera, w, h, at.x, at.y, where), screenWay(m, camera), false);
  }
  if (m.shower === null && chance(RATE.shower)) {
    const at = bareSpot(m, w, h, solids);
    remember(m, at.x, at.y);
    m.shower = { ...dirAt(camera, w, h, at.x, at.y, where), age: 0, life: 6 + m.random() * 4, next: 0 };
    m.counts.showers += 1;
  }
  if (m.comets.length === 0 && chance(RATE.comet)) {
    const at = bareSpot(m, w, h, solids);
    remember(m, at.x, at.y);
    const d = dirAt(camera, w, h, at.x, at.y, where);
    const comet: Comet = { ...d, tx: 0, ty: 0, tz: 0, speed: 0.004 + m.random() * 0.004, age: 0, life: 16 + m.random() * 8, ax: 0, ay: 0, az: 0, tone: m.random() };
    const way = screenWay(m, camera);
    squareTo(d, way[0], way[1], way[2], comet);
    // The tail is blown one way, a quarter turn or so off the way the head goes (as if by a far sun's wind).
    const tail = { tx: 0, ty: 0, tz: 0 };
    const off = screenWay(m, camera);
    squareTo(d, off[0], off[1], off[2], tail);
    [comet.ax, comet.ay, comet.az] = [tail.tx, tail.ty, tail.tz];
    m.comets.push(comet);
    m.counts.comets += 1;
  }
  if (m.flares.length < 2 && starCount > 0 && chance(RATE.flare)) {
    // A far star in view on bare desk: try a few.
    for (let tries = 0; tries < 40; tries += 1) {
      const star = Math.floor(m.random() * starCount);
      const [x, y, z] = [stars[star * 3], stars[star * 3 + 1], stars[star * 3 + 2]];
      const depth = x * camera.fx + y * camera.fy + z * camera.fz;
      if (depth < 0.2) continue;
      const sx = w / 2 + ((x * camera.rx + y * camera.ry + z * camera.rz) / depth) * camera.focal;
      const sy = h / 2 - ((x * camera.ux + y * camera.uy + z * camera.uz) / depth) * camera.focal;
      if (sx < 4 || sx >= w - 4 || sy < 4 || sy >= h - 4) continue;
      if (solids.some((box) => sx >= box.x0 && sx < box.x1 && sy >= box.y0 && sy < box.y1)) continue;
      remember(m, sx, sy);
      m.flares.push({ star, age: 0, life: 5 + m.random() * 4, bright: 0.75 + m.random() * 0.25 });
      m.counts.flares += 1;
      break;
    }
  }
}

/** The comets move on; each sheds specks from its head, which drift off down its tail and fade. */
function stepComets(m: Moments, dt: number): void {
  const specks = m.specks;
  for (let n = 0; n < MOST_SPECKS; n += 1) {
    const i = n * SPECK;
    if (specks[i + 7] <= 0) continue;
    specks[i] += specks[i + 3] * dt;
    specks[i + 1] += specks[i + 4] * dt;
    specks[i + 2] += specks[i + 5] * dt;
    specks[i + 6] += dt;
    if (specks[i + 6] >= specks[i + 7]) specks[i + 7] = 0;
  }
  for (const comet of m.comets) {
    comet.age += dt;
    const turn = comet.speed * dt;
    [comet.x, comet.y, comet.z] = [comet.x + comet.tx * turn, comet.y + comet.ty * turn, comet.z + comet.tz * turn];
    const l = Math.hypot(comet.x, comet.y, comet.z);
    [comet.x, comet.y, comet.z] = [comet.x / l, comet.y / l, comet.z / l];
    if (comet.age > comet.life) continue;
    for (let k = 0; k < 2; k += 1) {
      const i = m.speckAt * SPECK;
      m.speckAt = (m.speckAt + 1) % MOST_SPECKS;
      const jitter = () => (m.random() - 0.5) * 0.004;
      const [push, spread] = [0.02 + m.random() * 0.025, (m.random() - 0.5) * 0.007];
      // Spread square to the tail: the way the head goes, a little either side.
      specks[i] = comet.x + jitter();
      specks[i + 1] = comet.y + jitter();
      specks[i + 2] = comet.z + jitter();
      specks[i + 3] = comet.ax * push + comet.tx * spread;
      specks[i + 4] = comet.ay * push + comet.ty * spread;
      specks[i + 5] = comet.az * push + comet.tz * spread;
      specks[i + 6] = 0;
      specks[i + 7] = 3 + m.random() * 2;
    }
  }
  m.comets = m.comets.filter((comet) => comet.age < comet.life + 5);
}

/** A 4 x 4 ordered dither, as the nebulae and the galaxy use. */
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((n) => (n + 0.5) / 16);
const seen = { x: 0, y: 0 };
/** Where a direction shows on the screen (false: behind, or far off it). */
function onScreen(camera: Camera, w: number, h: number, x: number, y: number, z: number): boolean {
  const depth = x * camera.fx + y * camera.fy + z * camera.fz;
  if (depth < 0.05) return false;
  seen.x = w / 2 + ((x * camera.rx + y * camera.ry + z * camera.rz) / depth) * camera.focal;
  seen.y = h / 2 - ((x * camera.ux + y * camera.uy + z * camera.uz) / depth) * camera.focal;
  return seen.x > -w && seen.x < 2 * w && seen.y > -h && seen.y < 2 * h;
}

/** One cell, `part` of the way to `colour`, unless something brighter is there; faint parts dithered. */
function cell(pixels: Uint32Array, w: number, h: number, x: number, y: number, colour: number, part: number): void {
  const [px, py] = [Math.floor(x), Math.floor(y)];
  if (px < 0 || px >= w || py < 0 || py >= h || part <= 0.02) return;
  if (part < 0.3 && part * 3.3 < BAYER[(py & 3) * 4 + (px & 3)]) return;
  const i = py * w + px;
  const old = pixels[i];
  const was = Math.max(old & 255, (old >> 8) & 255, (old >> 16) & 255) / 255;
  if (was > part) return;
  pixels[i] = overPage(BLACK, colour, Math.max(part, 0.3));
}
const BLACK = pixel(0, 0, 0);

export type MomentColours = {
  /** A shooting star's colour, by its tone. */
  streak: (tone: number) => number;
  /** A comet's colour, by its tone. */
  comet: (tone: number) => number;
  /** A far star's colour, by its number. */
  star: (n: number) => number;
  /** Whether that far star is lit where you stand: one that is out has no flare. */
  lit: (n: number) => boolean;
  white: number;
};

/** Draws what is under way: after the nebulae and before the systems, so a sun in front hides it. */
export function drawMoments(m: Moments, camera: Camera, w: number, h: number, pixels: Uint32Array, stars: Float32Array, colours: MomentColours): void {
  for (const meteor of m.meteors) drawMeteor(meteor, camera, w, h, pixels, colours);
  if (m.comets.length > 0) drawComets(m, camera, w, h, pixels, colours);
  for (const flare of m.flares) {
    const s = flare.star;
    if (!colours.lit(s)) continue;
    if (!onScreen(camera, w, h, stars[s * 3], stars[s * 3 + 1], stars[s * 3 + 2])) continue;
    // Up in under half a second, then fading slowly.
    const e = flare.bright * Math.min(1, flare.age / 0.4) * Math.exp(-Math.max(0, flare.age - 0.4) / (flare.life * 0.3));
    const colour = colours.star(s);
    const [cx, cy] = [Math.floor(seen.x), Math.floor(seen.y)];
    const arm = Math.round(1 + 4 * e);
    for (let r = 1; r <= arm; r += 1) {
      const part = e * (1 - (r - 1) / (arm + 0.5)) * 0.9;
      cell(pixels, w, h, cx + r, cy, colour, part);
      cell(pixels, w, h, cx - r, cy, colour, part);
      cell(pixels, w, h, cx, cy + r, colour, part);
      cell(pixels, w, h, cx, cy - r, colour, part);
    }
    // A faint dithered halo round it.
    const halo = 2 + 3 * e;
    for (let dy = -Math.ceil(halo); dy <= Math.ceil(halo); dy += 1) {
      for (let dx = -Math.ceil(halo); dx <= Math.ceil(halo); dx += 1) {
        const r = Math.hypot(dx, dy);
        if (r < 1.5 || r > halo || dx === 0 || dy === 0) continue;
        cell(pixels, w, h, cx + dx, cy + dy, colour, e * 0.28 * (1 - r / halo));
      }
    }
    const [px, py] = [cx, cy];
    if (px >= 0 && px < w && py >= 0 && py < h) pixels[py * w + px] = mix(colour, colours.white, 0.4 + 0.5 * e);
  }
}

const head = { x: 0, y: 0 };
function drawMeteor(meteor: Meteor, camera: Camera, w: number, h: number, pixels: Uint32Array, colours: MomentColours): void {
  // Bright in a moment, gone as fast; the tail runs on a little after the head burns out.
  const [age, life] = [meteor.age, meteor.life];
  const glow = meteor.bright * Math.sin(Math.PI * Math.min(1, age / life)) ** 0.6;
  const colour = colours.streak(meteor.tone);
  const STEPS = 8;
  let drawn = false;
  for (let k = 0; k <= STEPS; k += 1) {
    // Back along its path from the head: where it was a little earlier.
    const a = Math.min(age, life) - (k / STEPS) * meteor.tail;
    if (a < 0) break;
    const turn = a * meteor.speed;
    const [c, s] = [Math.cos(turn), Math.sin(turn)];
    if (!onScreen(camera, w, h, meteor.x * c + meteor.tx * s, meteor.y * c + meteor.ty * s, meteor.z * c + meteor.tz * s)) {
      drawn = false;
      continue;
    }
    const fade = age > life ? Math.max(0, 1 - (age - life) / meteor.tail) * 0.6 : glow;
    if (drawn) {
      // From the last point to this one, dimming down the tail.
      const n = Math.ceil(Math.max(Math.abs(seen.x - head.x), Math.abs(seen.y - head.y)));
      for (let j = 0; j < n; j += 1) {
        const t = j / n;
        const part = fade * (1 - (k - 1 + t) / STEPS) ** 0.8;
        cell(pixels, w, h, head.x + (seen.x - head.x) * t, head.y + (seen.y - head.y) * t, colour, part);
      }
    } else if (k === 0 && age <= life) {
      const [px, py] = [Math.floor(seen.x), Math.floor(seen.y)];
      if (px >= 0 && px < w && py >= 0 && py < h) pixels[py * w + px] = mix(colour, colours.white, 0.6 * glow);
    }
    // Two plain assignments, not [head.x, head.y] = [...]: the build's minifier takes a module-level object written only
    // by destructuring for a constant and turns it into [0, 0] = [...], which does not parse (step 2 build, 2026-11-30).
    head.x = seen.x;
    head.y = seen.y;
    drawn = true;
  }
}

function drawComets(m: Moments, camera: Camera, w: number, h: number, pixels: Uint32Array, colours: MomentColours): void {
  const specks = m.specks;
  const comet = m.comets[0];
  const colour = colours.comet(comet.tone);
  // In over two seconds and out over five (as its last specks fade).
  const shown = Math.max(0, Math.min(1, comet.age / 2, (comet.life + 5 - comet.age) / 5));
  for (let n = 0; n < MOST_SPECKS; n += 1) {
    const i = n * SPECK;
    if (specks[i + 7] <= 0) continue;
    if (!onScreen(camera, w, h, specks[i], specks[i + 1], specks[i + 2])) continue;
    const left = 1 - specks[i + 6] / specks[i + 7];
    cell(pixels, w, h, seen.x, seen.y, colour, left ** 1.5 * 0.8 * shown);
  }
  if (comet.age > comet.life || !onScreen(camera, w, h, comet.x, comet.y, comet.z)) return;
  // The head: a bright middle, the cells round it, a dithered haze.
  const [cx, cy] = [Math.floor(seen.x), Math.floor(seen.y)];
  for (let dy = -3; dy <= 3; dy += 1) {
    for (let dx = -3; dx <= 3; dx += 1) {
      const r = Math.hypot(dx, dy);
      if (r > 3.2) continue;
      cell(pixels, w, h, cx + dx, cy + dy, colour, shown * (r < 1.1 ? 0.9 : 0.55 * (1 - r / 3.6)));
    }
  }
  if (cx >= 0 && cx < w && cy >= 0 && cy < h) pixels[cy * w + cx] = mix(colour, colours.white, 0.7 * shown);
}
