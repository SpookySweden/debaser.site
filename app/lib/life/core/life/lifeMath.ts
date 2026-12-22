// The rules that turn a character's life pixels into the bar and the heart.
// No game imports on purpose: tools/check-life.ts runs this file directly in Node to check them.
//
// A character's heart is made of PIXELS. By default it has one pink pixel for every pixel the character is drawn with.
// Purple ("corrupted") and gold pixels REPLACE pink ones; brown and silver (armour) are EXTRA pixels on top.
// The bar shows every pixel: the body's first (purple, gold, pink), then the armour's (brown, silver) at its right end.
// The heart shows only the body's: bar pixel 1 = heart pixel 1, and so on, up to the last body pixel.
// Gold pixels are tough: hurt takes them, hunger never does (see "the body's pixels as they come and go" below).

export type PixelKind = 'purple' | 'gold' | 'pink' | 'brown' | 'silver';
export const PIXEL_KINDS: readonly PixelKind[] = ['purple', 'gold', 'pink', 'brown', 'silver'];

// Armour pixels: on the bar, never on the heart. Damage takes them first.
export function isArmour(kind: PixelKind): boolean {
  return kind === 'brown' || kind === 'silver';
}

// Shape of /public/data/life.json.
export interface LifeConfig {
  order: PixelKind[]; // bar order, left to right; damage takes pixels from the right end
  colours: Record<PixelKind, string[]> & { lost: string; background: string }; // a kind with 2+ colours alternates them
  player: Record<Exclude<PixelKind, 'pink'>, number>; // how many of each extra kind the player starts with
  debug: { step: number; bigStep: number; pixels?: { cloth: number; metal: number } }; // life lost / gained by the debug keys (keys.json); bigStep with Shift; pixels = the givePixels key's
  gold?: { maxShare: number }; // at most this share of a full heart can be gold (potions: see gildBody)
}

// How many of a full heart's `max` pixels may be gold (life.json gold.maxShare, rounded down).
export function goldMost(c: LifeConfig, max: number): number {
  return Math.max(0, Math.floor(max * (c.gold?.maxShare ?? 0)));
}

export interface Point {
  x: number;
  y: number;
}

// Stops the game with a clear message if life.json is wrong.
export function checkLifeConfig(c: LifeConfig): void {
  const fail = (msg: string): never => {
    throw new Error(`life.json: ${msg}`);
  };
  const order = [...c.order].sort().join(',');
  if (order !== [...PIXEL_KINDS].sort().join(',')) fail(`"order" must list each of ${PIXEL_KINDS.join(', ')} exactly once`);
  for (const kind of [...PIXEL_KINDS, 'lost', 'background'] as const) if (!c.colours[kind]?.length) fail(`"colours" needs "${kind}"`);
  for (const [kind, n] of Object.entries(c.player))
    if (!Number.isInteger(n) || n < 0) fail(`"player.${kind}" must be a whole number, 0 or more (it is ${n})`);
  const share = c.gold?.maxShare ?? 0;
  if (!(share >= 0 && share <= 1)) fail(`"gold.maxShare" must be between 0 and 1 (it is ${share})`);
}

// The pixels in bar order: the body's (in life.json's order), then the armour's (in life.json's order).
// `basePixels` = how many pixels the character is drawn with.
export function heartSlots(c: LifeConfig, basePixels: number, extra: LifeConfig['player']): PixelKind[] {
  const replaced = extra.purple + extra.gold;
  if (replaced > basePixels)
    throw new Error(`life.json: ${replaced} purple + gold pixels, but the character only has ${basePixels} pixels for them to replace`);
  const count: Record<PixelKind, number> = { ...extra, pink: basePixels - replaced };
  const kinds = (armour: boolean) => c.order.filter((k) => isArmour(k) === armour).flatMap((kind) => Array<PixelKind>(count[kind]).fill(kind));
  return [...kinds(false), ...kinds(true)];
}

// A heart grows (or shrinks) from `max` to `newMax` body pixels (your child growing up: one pink pixel for every
// pixel it's drawn with): how many of them are left. The same share of it as before, to the nearest pixel, except
// that a full heart stays full, an empty one stays empty, and one that isn't full never becomes full (nor empty).
export function grownLeft(left: number, max: number, newMax: number): number {
  if (newMax <= 0) return 0;
  if (max <= 0 || left >= max) return newMax;
  if (left <= 0) return 0;
  return Math.min(Math.max(1, Math.round((left / max) * newMax)), Math.max(1, newMax - 1));
}

// ---------- the body's pixels as they come and go ----------
// A body is its pixels (`kinds`: purple, gold and pink, one for every pixel the character is drawn with) and how
// many of them are still there (`left`). The ones still there come first, then the lost ones, each part in
// life.json's order. The bar (and so the heart: bar pixel 1 = heart pixel 1) is drawn from it as it is: what's there
// from the left (the bottom tip of the heart), the lost ones after it (the top of the heart).
//   HURT (bites, blows, the black hole...) takes the last pixel still there: pink, then gold, then purple.
//   HUNGER takes the last one that ISN'T GOLD: pink, then purple. It never takes gold: a character down to its gold
//   pixels is starving, but hunger can't take it any lower (that's why only gold.maxShare of a heart can be gold).
//   A gold pixel lost (to hurt) is USED UP: it becomes a lost pink one, so eating brings it back pink.
//   EATING brings lost pixels back in life.json's order: purple first (the curse's corruption sticks), then pink.
export interface Body {
  kinds: PixelKind[];
  left: number;
}

export type Loss = 'hurt' | 'hunger';

// Puts a body in order: the pixels still there first, then the lost ones, each part in life.json's order.
export function tidyBody(c: LifeConfig, kinds: PixelKind[], left: number): PixelKind[] {
  const by = (a: PixelKind, b: PixelKind) => c.order.indexOf(a) - c.order.indexOf(b);
  return [...kinds.slice(0, left).sort(by), ...kinds.slice(left).sort(by)];
}

// How many of the pixels still there (or, with `lost`, of the lost ones) are of `kind`.
export function countBody(body: Body, kind: PixelKind, lost = false): number {
  return (lost ? body.kinds.slice(body.left) : body.kinds.slice(0, body.left)).filter((k) => k === kind).length;
}

// Takes up to `n` pixels away, by hurt or hunger (see above). `lost` = how many went (hunger stops at the gold).
export function loseBody(c: LifeConfig, body: Body, n: number, by: Loss): { body: Body; lost: number; gold: number } {
  const kinds = [...body.kinds];
  let left = body.left;
  let lost = 0;
  let gold = 0;
  for (let i = 0; i < n && left > 0; i++) {
    let at = left - 1;
    if (by === 'hunger') while (at >= 0 && kinds[at] === 'gold') at--;
    if (at < 0) break; // nothing but gold left: hunger can't take it
    const [kind] = kinds.splice(at, 1);
    left--;
    lost++;
    if (kind === 'gold') gold++;
    kinds.push(kind === 'gold' ? 'pink' : kind); // a lost gold pixel is used up: it comes back pink
  }
  return { body: { kinds: tidyBody(c, kinds, left), left }, lost, gold };
}

// Brings up to `n` lost pixels back (eating, healing): purple first, then pink (gold never comes back by itself).
export function gainBody(c: LifeConfig, body: Body, n: number): Body {
  const left = Math.min(body.kinds.length, body.left + Math.max(0, n));
  return { kinds: tidyBody(c, body.kinds, left), left };
}

// A potion: up to `n` pink pixels turn gold, but never more than `most` gold in all. Lost pink pixels come back gold
// first (it heals them), then pink ones still there turn gold. `made` = how many turned gold.
export function gildBody(c: LifeConfig, body: Body, n: number, most: number): { body: Body; made: number } {
  const kinds = [...body.kinds];
  let left = body.left;
  let made = 0;
  const room = Math.min(n, most - countBody(body, 'gold'));
  for (let i = 0; i < room; i++) {
    const lost = kinds.indexOf('pink', left);
    if (lost >= 0) {
      kinds.splice(lost, 1);
      kinds.splice(left, 0, 'gold');
      left++;
    } else {
      const there = left > 0 ? kinds.lastIndexOf('pink', left - 1) : -1;
      if (there < 0) break; // no pink pixel left to turn
      kinds[there] = 'gold';
    }
    made++;
  }
  return { body: { kinds: tidyBody(c, kinds, left), left }, made };
}

// The curse: one pink pixel turns purple (one still there if it can, else a lost one: it comes back purple). Never
// gold. False if there's no pink pixel at all.
export function corruptBody(c: LifeConfig, body: Body): Body | null {
  const kinds = [...body.kinds];
  let at = kinds.findIndex((k, i) => k === 'pink' && i < body.left);
  if (at < 0) at = kinds.indexOf('pink', body.left);
  if (at < 0) return null;
  kinds[at] = 'purple';
  return { kinds: tidyBody(c, kinds, body.left), left: body.left };
}

// Mending (BEN when he's devoted, a key): one purple pixel turns back to pink (one still there if it can, else a
// lost one). Null if none is purple.
export function uncorruptBody(c: LifeConfig, body: Body): Body | null {
  const kinds = [...body.kinds];
  let at = body.left > 0 ? kinds.lastIndexOf('purple', body.left - 1) : -1;
  if (at < 0) at = kinds.indexOf('purple', body.left);
  if (at < 0) return null;
  kinds[at] = 'pink';
  return { kinds: tidyBody(c, kinds, body.left), left: body.left };
}

// A body as saved: `left` pixels still there, `gold` of them gold (its purple pixels as they are now). The purple
// ones it has come first among those still there, as before gold existed.
export function restoreBody(c: LifeConfig, kinds: PixelKind[], left: number, gold: number): Body {
  const max = kinds.length;
  const purple = kinds.filter((k) => k === 'purple').length;
  left = Math.max(0, Math.min(max, Math.round(left)));
  const g = Math.max(0, Math.min(Math.round(gold), left, max - purple));
  const purpleThere = Math.min(purple, left - g);
  const there: PixelKind[] = [...Array<PixelKind>(purpleThere).fill('purple'), ...Array<PixelKind>(g).fill('gold'), ...Array<PixelKind>(left - g - purpleThere).fill('pink')];
  const gone: PixelKind[] = [...Array<PixelKind>(purple - purpleThere).fill('purple'), ...Array<PixelKind>(max - left - (purple - purpleThere)).fill('pink')];
  return { kinds: tidyBody(c, [...there, ...gone], left), left };
}

// The body grows (or shrinks) to `pixels` pixels (your child growing up): it keeps the share of its heart it has
// (grownLeft), its purple pixels and its gold ones (never fewer gold than it had, if they fit).
export function regrowBody(c: LifeConfig, body: Body, pixels: number): Body {
  const purple = Math.min(body.kinds.filter((k) => k === 'purple').length, pixels);
  const gold = Math.min(countBody(body, 'gold'), pixels - purple);
  const kinds = [...Array<PixelKind>(purple).fill('purple'), ...Array<PixelKind>(pixels - purple).fill('pink')];
  const left = Math.min(pixels, Math.max(gold, grownLeft(body.left, body.kinds.length, pixels)));
  return restoreBody(c, kinds, left, gold);
}

// The colour of bar pixel `i`: its kind's colour (shades alternate within a kind), or the "lost" colour if it is gone.
// `bodyLeft` = how many body pixels are still there, counted from the left; `armourLeft` = how many armour pixels,
// counted from the first armour pixel.
export function pixelColour(c: LifeConfig, slots: PixelKind[], i: number, bodyLeft: number, armourLeft = Infinity): string {
  const body = slots.filter((k) => !isArmour(k)).length;
  if (i < body ? i >= bodyLeft : i - body >= armourLeft) return c.colours.lost;
  const kind = slots[i];
  const shades = c.colours[kind];
  return shades[(i - slots.indexOf(kind)) % shades.length];
}

// ---------- heart shapes ----------
// A heart of width w: a top row with two bumps (split by a 1px notch if w is odd, 2px if even), `full` full-width rows,
// then rows 2 narrower each time down to the tip (1px wide if w is odd, 2px if even).
function heartRows(w: number, full: number): number[][] {
  const notch = w % 2 ? 1 : 2;
  const edge = w >= 7 ? 1 : 0; // big hearts have rounded top corners
  const bump = (w - notch) / 2 - edge; // pixels in each bump
  const top: number[] = [];
  for (let i = 0; i < bump; i++) top.push(edge + i, w - 1 - edge - i);
  const rows: number[][] = [top];
  for (let r = 0; r < full; r++) rows.push(range(0, w));
  for (let n = w - 2; n >= 1; n -= 2) rows.push(range((w - n) / 2, (w + n) / 2));
  return rows;
}

function range(from: number, to: number): number[] {
  return Array.from({ length: to - from }, (_, i) => from + i);
}

// Every heart size we can make, smallest first: widths 3 to 63, each with a few heights.
const SHAPES = (() => {
  const shapes: { w: number; rows: number[][]; size: number }[] = [];
  for (let w = 3; w <= 63; w++)
    for (let full = w <= 6 ? 0 : 1; full <= Math.max(1, Math.floor((w - 3) / 2)); full++) { // only small hearts may skip the full rows
      const rows = heartRows(w, full);
      shapes.push({ w, rows, size: rows.reduce((n, r) => n + r.length, 0) });
    }
  return shapes.sort((a, b) => a.size - b.size || a.w - b.w);
})();

// The heart for `count` pixels: the smallest heart shape with room for them all, as points in bar order.
// Pixels fill from the bottom tip upwards, centre-out within each row, so a heart losing pixels empties from the top.
// (If the shape has spare room, the spare spots are the very last ones: outer pixels of the top bumps, left empty.)
export function heartShape(count: number): { w: number; h: number; pixels: Point[] } {
  const shape = SHAPES.find((s) => s.size >= count);
  if (!shape) throw new Error(`a heart can't have ${count} pixels (the biggest heart has ${SHAPES[SHAPES.length - 1].size})`);
  const centre = (shape.w - 1) / 2;
  const order: Point[] = [];
  for (let y = shape.rows.length - 1; y >= 0; y--) {
    const xs = [...shape.rows[y]].sort((a, b) => Math.abs(a - centre) - Math.abs(b - centre) || a - b);
    for (const x of xs) order.push({ x, y });
  }
  return { w: shape.w, h: shape.rows.length, pixels: order.slice(0, count) };
}
