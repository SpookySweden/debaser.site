import { pixel, type EngineEnv, type Palette } from '../engine';
import { putMass, weightInks } from '../seeing/weigh-web';
import { ease, STILL_FROM } from './cycle';
import { massIn, shellAt } from './drawing-in';
import { bandSeen, gatherBand, layFalls, rowsOf } from './mass-band';
import { darksOf, dustOf, layDark, type MassAsk } from './mass-draw';
import { layLineOf, line, nowOf, onesOf, type MassView } from './mass-holes';
import { discAt, layDiscs, ONE_HOLE } from './one-hole';
import { LAST_SWALLOW, W, type Cycle, type HolePlaces, type RailState } from './rails';

/**
 * WEIGHT in THE DRAWING OUT: a map of what weighs, and none of the light (`mass-draw.ts` draws that). At the top of the scale the great dark, all of it up to its edge, with every swelling and neck, and the holes; before the edge its pull,
 * falling off evenly, and the farther the more it has taken; and the galaxies and the dust at the places they are drawn out to, each its own small weight. The sheet of the living map (`weigh-web.ts`) is not laid: it goes round, and is made
 * from the ripples where they were; drawn out the threads show by how much of the dust comes together.
 */
/** The pull before the edge: how far up the scale at the edge itself, and how far it reaches, in widths of the map: at the least, and as much more once everything is taken. */
const PULL = { top: 0.72, least: 0.05, more: 0.45 };
/** How far up the scale each of the dust's four tones is. */
const DUST = [0.1, 0.17, 0.25, 0.34];
const BAYER4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

export function weighMass(pixels: Uint32Array, { w, h, still }: Pick<EngineEnv, 'w' | 'h' | 'still'>, view: MassView, cycle: Cycle & HolePlaces, rails: RailState, ask: MassAsk, palette: Palette, groundGiven: number, sizeOf: (i: number) => number): void {
  const { f } = rails;
  const now = nowOf(cycle, f, w, view);
  const { side, s, t } = now;
  const nearer = (s * W) / w;
  const zoom = nearer < 1.5 ? 1 : nearer;
  const ground = groundGiven === 0 ? pixel(0, 0, 0) : groundGiven;
  const tones = weightInks(palette, ground);
  const most = tones.length - 1;
  const top = tones[most];
  layFalls(t);
  const rows = rowsOf(now, h);
  const own = DUST.map((v) => tones[Math.round(v * most)]);
  const dust = dustOf(cycle, rails, now, w, h, rows, { key: `weight ${ground} ${top} `, layer: 'weight', of: palette, ground, dust: 0, deep: 0, red: 0, dull: 0, place: 0, heat: tones, tones: own }, still === true, () => now, true);
  if (side === 1) pixels.set(dust);
  else for (let y = 0; y < h; y += 1) for (let x = 0, i = y * w, j = i + w - 1; x < w; x += 1) pixels[j - x] = dust[i + x];

  // The dark's edge as it stands in each row, and the holes.
  const ones = ask.holes != null && ONE_HOLE.on ? onesOf(cycle, now, w, h, ask.holes, zoom) : null;
  const { darks, marks } = ones ?? darksOf(cycle, now, w, h, rails.holeX, rails.holeY, ask, zoom);
  const there = layLineOf(now, h, darks, marks);
  // (Before it its pull: never less than what is there already, and in the scale's own tones, by a dither.)
  const reach = s * (PULL.least + PULL.more * massIn(shellAt(t)));
  if (there) for (let y = 0; y < h; y += 1) for (let x = Math.max(0, Math.floor(line[y])), end = Math.min(w, line[y] + reach); x < end; x += 1) {
    const v = PULL.top * (1 - Math.max(0, x + 0.5 - line[y]) / reach) * most;
    const at = side === 1 ? x : w - 1 - x;
    const n = Math.floor(v + (BAYER4[((y & 3) << 2) | (at & 3)] + 0.5) / 16);
    if (n <= 0) continue;
    const i = y * w + at;
    const k = own.indexOf(pixels[i]);
    if (k < 0 || Math.round(DUST[k] * most) < n) pixels[i] = tones[n];
  }
  // The galaxies, those just before the edge as well.
  const put = (i: number, x: number, y: number): void => putMass(pixels, w, h, tones, side === 1 ? x : w - x, y, sizeOf(i), false);
  gatherBand(cycle, rails, now, w, h, rows, { ...ask, own: false }, null, true, put);
  for (const { i, x, y } of bandSeen()) put(i, x, y);
  if (ones !== null) for (const one of ones.shown) layDiscs(pixels, w, h, one.discs, one.neck, top);
  else for (const d of darks) if (d.near === 0) layDiscs(pixels, w, h, [discAt(side === 1 ? d.x : w - d.x, d.y, d.r)], 0, top);
  if (there) layDark(pixels, w, h, side, darks, top);

  // At the end all of it thins out, for at POINT B nothing is seen here either.
  if (f > LAST_SWALLOW) {
    const gone = ease((f - LAST_SWALLOW) / (STILL_FROM - LAST_SWALLOW));
    for (let i = 0; i < w * h; i += 1) if ((BAYER4[((Math.floor(i / w) & 3) << 2) | (i % w & 3)] + 0.5) / 16 < gone) pixels[i] = 0;
  }
}
