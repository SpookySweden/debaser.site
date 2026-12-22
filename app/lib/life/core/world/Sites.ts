import { cos, sin, hypot } from '../sim/steady';
import type { GenerationData, makeGenerator, rollAt } from './generation';
import type { featureSpot } from './tileArt';

// Where people can settle (docs/MASTER_PLAN.md step 33; settings in `settlements` in public/data/generation.json).
// Worked out from the seed and the plane alone, so nothing about a site is kept and it comes out the same in any order.
// It's handed the generator's tools (`SiteTools`) so `npm test` can run it in plain Node.

export type SettlementsData = {
  sites: number; // how many, the stage's own field counted
  tries: number; // places tried for each before settling for the best so far
  spread: number; // how much further than settlementApart a site may be from the one it's measured from (a share)
  food: { tiles: number; most: number; least: number };
  foodPerFounder?: number; // a new site's founding families: one for every this many of its food spots, at least 2, at most founders // how far from the middle its real food reaches, the most of it, the least a site must have
  radius: number; // px: a home this close to a site's middle belongs to the settlement there
  fieldRadius: number; // ...to the field's middle (the old field is wide)
  link: number; // px: homes off every site further apart than this are separate settlements
  homes: number; // px: how far from a site's middle its founders, and those who settle there, make their homes
  founders: number; // how many live at each new site in a new world (the first two are parents, `children` of the next are theirs)
  children: number;
  strangerChance: number; // at an arrival time, the chance a stranger comes to a settlement with room
  anvil: { x: number; y: number }; // where a site's anvil stands, from its middle
  road: { everyMs: number; tiles: number; turnBack: number }; // on a journey: how often it looks for food, how far (tiles), and how far from home it may still turn back (px)
  salt: number;
  names: string[];
};

export type SiteGeneration = GenerationData & { settlementApart: number; settlements: SettlementsData };

// A site: its id (for good), its name, its middle in world pixels, how near a home must be to belong to it, and its
// real food (the tile features nearest its middle). `field` = the stage's own field, with its own food.
export interface Site {
  id: string;
  name: string;
  x: number;
  y: number;
  radius: number;
  field: boolean;
  food: { texture: string; x: number; y: number }[];
  anvil: { x: number; y: number; name: string } | null;
}

export interface SiteTools {
  makeGenerator: typeof makeGenerator;
  rollAt: typeof rollAt;
  featureSpot: typeof featureSpot;
}

// The food features nearest a tile, up to `most` (land food only: fish would need a lake's near shore to stand on).
function foodNear(gen: ReturnType<typeof makeGenerator>, tools: SiteTools, data: SiteGeneration, tx: number, ty: number): Site['food'] {
  const { tiles, most } = data.settlements.food;
  const isFood = new Set(data.features.filter((f) => f.food && f.id !== 'lake_fish').map((f) => f.id));
  const found: { texture: string; x: number; y: number; d: number }[] = [];
  for (let dy = -tiles; dy <= tiles; dy++)
    for (let dx = -tiles; dx <= tiles; dx++) {
      const t = gen.tile(tx + dx, ty + dy);
      if (!t.feature || !isFood.has(t.feature)) continue;
      found.push({ texture: t.feature, ...tools.featureSpot(t.x, t.y), d: dx * dx + dy * dy });
    }
  found.sort((a, b) => a.d - b.d || a.x - b.x || a.y - b.y);
  return found.slice(0, most).map(({ texture, x, y }) => ({ texture, x, y }));
}

// Every site of a world. `field` = the stage's own field (the first site), in world pixels.
export function makeSites(data: SiteGeneration, seed: number, field: { id: string; name: string; x: number; y: number }, tools: SiteTools): Site[] {
  const s = data.settlements;
  const { rollAt } = tools;
  const gen = tools.makeGenerator(data, seed);
  const apart = data.settlementApart * data.tile;
  const sites: Site[] = [{ ...field, radius: s.fieldRadius, field: true, food: [], anvil: null }];
  for (let k = 1; k < s.sites; k++) {
    let best: { x: number; y: number; food: Site['food'] } | null = null;
    for (let a = 0; a < s.tries; a++) {
      const roll = (j: number) => rollAt(seed, s.salt + j, k, a);
      const from = sites[Math.floor(roll(0) * sites.length)];
      const angle = roll(1) * Math.PI * 2;
      const far = apart * (1 + roll(2) * s.spread);
      const tx = Math.round((from.x + cos(angle) * far) / data.tile);
      const ty = Math.round((from.y + sin(angle) * far) / data.tile);
      const x = tx * data.tile + 8;
      const y = ty * data.tile + 8;
      if (sites.some((o) => hypot(o.x - x, o.y - y) < apart)) continue;
      const middle = gen.tile(tx, ty);
      if (middle.surface !== 'land') continue;
      const food = foodNear(gen, tools, data, tx, ty);
      if (!best || food.length > best.food.length) best = { x, y, food };
      if (food.length >= s.food.least) break;
    }
    if (!best) continue; // (nowhere far enough, in all those tries: one site fewer)
    const name = s.names[Math.floor(rollAt(seed, s.salt + 3, k, 0) * s.names.length)];
    const n = sites.filter((o) => o.name.startsWith(name)).length;
    sites.push({
      id: `site-${k}`,
      name: n ? `${name} ${n + 1}` : name,
      x: best.x,
      y: best.y,
      radius: s.radius,
      field: false,
      food: best.food,
      anvil: { x: best.x + s.anvil.x, y: best.y + s.anvil.y, name: `ANVIL OF SITE ${k}` },
    });
  }
  return sites;
}
