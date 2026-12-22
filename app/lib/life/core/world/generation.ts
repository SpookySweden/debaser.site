// The ground of the infinite world (docs/MASTER_PLAN.md step 30; settings in public/data/generation.json): every tile is
// a pure function of the seed and its place, so chunks come out the same in any order, in any process, and borders
// always agree. No imports, clock or random numbers, and no Math.sin or Math.pow (their last digits may differ between
// browsers): only whole-number hashing and + - * /, floor, sqrt. Nothing in the game uses it yet: step 31 draws it.

type Range = [number, number];
export type Field = { scale: number; octaves: number; salt: number; gain: number };
export type Biome = { id: string; temperature: Range; humidity: Range; volcanic?: boolean };
export type Feature = { id: string; salt: number; chance: Record<string, number>; food?: boolean; on?: string };
export type FieldName = 'continent' | 'temperature' | 'humidity' | 'erosion' | 'weirdness' | 'ridge';
export type GenerationData = {
  tile: number;
  chunkTiles: number;
  crumbTiles: number;
  stageChunks: number;
  fields: Record<FieldName, Field>;
  temperature: { min: number; max: number; warmRowC: number; dropPerTile: number; turnEveryTiles: number; noiseC: number };
  humidity: { middle: number; noise: number; waterBonus: number; coastEnd: number };
  spawn: { x: number; y: number; innerTiles: number; outerTiles: number; keepNoise: number; temperature: number; humidity: number; continent: number; erosion: number; weirdness: number };
  volcanic: { x: number; everyTiles: number; heatC: number; widthTiles: number; wobbleTiles: number };
  surfaces: { seaLevel: number; riverWidth: number; rockFrom: number };
  biomes: Biome[];
  features: Feature[];
};
export type Surface = 'land' | 'water' | 'river' | 'rock';
export type Tile = {
  x: number;
  y: number;
  temperature: number;
  humidity: number;
  biome: string;
  surface: Surface;
  continent: number;
  erosion: number;
  weirdness: number;
  feature: string | null;
  food: boolean;
};
export type Chunk = { cx: number; cy: number; tiles: Tile[] };

// The big grid each smaller one sits in: a floor, so negative places work the same as positive ones.
export const chunkOfTile = (data: GenerationData, x: number, y: number) => ({ cx: Math.floor(x / data.chunkTiles), cy: Math.floor(y / data.chunkTiles) });
export const crumbOfTile = (data: GenerationData, x: number, y: number) => ({ qx: Math.floor(x / data.crumbTiles), qy: Math.floor(y / data.crumbTiles) });
export const stageOfChunk = (data: GenerationData, cx: number, cy: number) => ({ sx: Math.floor(cx / data.stageChunks), sy: Math.floor(cy / data.stageChunks) });

// xmur3: a text to a whole number.
function seedHash(text: string): number {
  let h = 1779033703 ^ text.length;
  for (let i = 0; i < text.length; i++) {
    h = Math.imul(h ^ text.charCodeAt(i), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  h = Math.imul(h ^ (h >>> 16), 2277735313);
  h = Math.imul(h ^ (h >>> 13), 3266489909);
  return (h ^ (h >>> 16)) | 0;
}
// A round of murmur3.
function round(h: number, k: number): number {
  k = Math.imul(k, 0xcc9e2d51);
  k = (k << 15) | (k >>> 17);
  h ^= Math.imul(k, 0x1b873593);
  h = (h << 13) | (h >>> 19);
  return (Math.imul(h, 5) + 0xe6546b64) | 0;
}
// Beyond 32 bits a place's high part counts too, so far-away places don't repeat near ones.
const HIGH = 4294967296;
function hash2(salt: number, x: number, y: number): number {
  let h = round(round(salt, x | 0), y | 0);
  if (x >= HIGH || x < -HIGH) h = round(h, Math.floor(x / HIGH) | 0);
  if (y >= HIGH || y < -HIGH) h = round(h, Math.floor(y / HIGH) | 0);
  h = Math.imul(h ^ (h >>> 16), 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
  return (h ^ (h >>> 16)) >>> 0;
}

// A number from 0 up to 1 for a place, from the seed and a salt alone (Plane.ts: what a stage is called, what comes out of a chunk).
export const rollAt = (seed: number, salt: number, x: number, y: number) => hash2(round(seedHash(`roll ${seed}`), salt), x, y) / HIGH;

const DIAGONAL = 0.7071067811865476;
const GRAD_X = [1, -1, 0, 0, DIAGONAL, -DIAGONAL, DIAGONAL, -DIAGONAL];
const GRAD_Y = [0, 0, 1, -1, DIAGONAL, DIAGONAL, -DIAGONAL, -DIAGONAL];
const fade = (t: number) => t * t * t * (t * (t * 6 - 15) + 10);
const clamp = (v: number, lo: number, hi: number) => (v < lo ? lo : v > hi ? hi : v);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const round2 = (v: number) => Math.round(v * 100) / 100;
const round3 = (v: number) => Math.round(v * 1000) / 1000;

// Gradient noise at the middle of tile (x, y), about -0.7 to 0.7. x, y and the scale are whole numbers, so nothing
// is lost however far from the middle of the world it is.
function noise(salt: number, x: number, y: number, scale: number): number {
  const x0 = Math.floor(x / scale);
  const y0 = Math.floor(y / scale);
  const u = (x - x0 * scale + 0.5) / scale;
  const v = (y - y0 * scale + 0.5) / scale;
  const corner = (ix: number, iy: number, dx: number, dy: number) => {
    const g = hash2(salt, ix, iy) & 7;
    return GRAD_X[g] * dx + GRAD_Y[g] * dy;
  };
  const fu = fade(u);
  return lerp(lerp(corner(x0, y0, u, v), corner(x0 + 1, y0, u - 1, v), fu), lerp(corner(x0, y0 + 1, u, v - 1), corner(x0 + 1, y0 + 1, u - 1, v - 1), fu), fade(v));
}

type Octave = { salt: number; scale: number; offX: number; offY: number; amp: number };

// Everything worked out from the seed once: the octaves of each field and each feature's dice. It keeps nothing about
// any tile or chunk.
export function makeGenerator(data: GenerationData, seed: number | string) {
  const base = seedHash(String(seed));
  const octaves = (f: Field) => {
    const list: Octave[] = [];
    let amp = 1;
    let scale = f.scale;
    let total = 0;
    for (let i = 0; i < f.octaves; i++) {
      const salt = hash2(base, f.salt, i) | 0;
      list.push({ salt, scale: Math.max(2, Math.round(scale)), offX: hash2(salt, 1, 0) & 0xffff, offY: hash2(salt, 2, 0) & 0xffff, amp });
      total += amp;
      amp /= 2;
      scale /= 2;
    }
    return { list, gain: f.gain / total };
  };
  const compiled = Object.fromEntries(Object.entries(data.fields).map(([k, f]) => [k, octaves(f)])) as Record<FieldName, ReturnType<typeof octaves>>;
  const field = (name: FieldName, x: number, y: number) => {
    const f = compiled[name];
    let sum = 0;
    for (const o of f.list) sum += o.amp * noise(o.salt, x + o.offX, y + o.offY, o.scale);
    return clamp(sum * f.gain, -1, 1);
  };
  const features = data.features.map((f) => ({ ...f, on: f.on ?? 'land', dice: hash2(base, f.salt, 0) | 0 }));

  const { temperature: T, humidity: H, spawn, volcanic: V, surfaces: S } = data;

  // How much the spawn pulls this place: all but keepNoise near it, nothing far away.
  const spawnPull = (x: number, y: number) => {
    const dx = x - spawn.x;
    const dy = y - spawn.y;
    const d2 = dx * dx + dy * dy;
    if (d2 >= spawn.outerTiles * spawn.outerTiles) return 0;
    if (d2 <= spawn.innerTiles * spawn.innerTiles) return 1 - spawn.keepNoise;
    const t = (Math.sqrt(d2) - spawn.innerTiles) / (spawn.outerTiles - spawn.innerTiles);
    return (1 - fade(t)) * (1 - spawn.keepNoise);
  };
  // The volcanic ridge's heat here. It's only asked for the wobble when it could matter.
  const ridgeHeat = (x: number, y: number) => {
    const half = V.everyTiles / 2;
    const m = (x - V.x + half) % V.everyTiles;
    const dx = (m < 0 ? m + V.everyTiles : m) - half;
    if (Math.abs(dx) >= V.widthTiles + V.wobbleTiles) return 0;
    const d = Math.abs(dx + field('ridge', x, y) * V.wobbleTiles);
    return d >= V.widthTiles ? 0 : V.heatC * fade(1 - d / V.widthTiles);
  };
  const biomeOf = (t: number, h: number) => {
    for (const b of data.biomes) if (t >= b.temperature[0] && t <= b.temperature[1] && h >= b.humidity[0] && h <= b.humidity[1]) return b;
    return data.biomes[data.biomes.length - 1]; // never: validateGeneration refuses a table with holes
  };

  const tile = (x: number, y: number): Tile => {
    const pull = spawnPull(x, y);
    const continent = lerp(field('continent', x, y), spawn.continent, pull);
    const erosion = lerp(field('erosion', x, y), spawn.erosion, pull);
    const weirdness = lerp(field('weirdness', x, y), spawn.weirdness, pull);

    // Warm on some rows, cold on others, and back again.
    const d = Math.abs(y - spawn.y) % (2 * T.turnEveryTiles);
    const fromWarm = d <= T.turnEveryTiles ? d : 2 * T.turnEveryTiles - d;
    const wild = T.warmRowC - T.dropPerTile * fromWarm + field('temperature', x, y) * T.noiseC;
    const temperature = round2(clamp(lerp(wild + ridgeHeat(x, y), spawn.temperature, pull), T.min, T.max));

    const damp = clamp((H.coastEnd - continent) / (H.coastEnd - S.seaLevel), 0, 1);
    const humid = H.middle + field('humidity', x, y) * H.noise + damp * H.waterBonus;
    const humidity = round2(clamp(lerp(humid, spawn.humidity, pull), 0, 100));

    const biome = biomeOf(temperature, humidity);
    let surface: Surface = 'land';
    if (!biome.volcanic) {
      if (continent < S.seaLevel) surface = 'water';
      else if (Math.abs(weirdness) < S.riverWidth) surface = 'river';
      else if (erosion > S.rockFrom) surface = 'rock';
    }

    let feature: string | null = null;
    let food = false;
    for (const f of features) {
      const chance = f.on === surface ? f.chance[biome.id] : undefined;
      if (chance && hash2(f.dice, x, y) / HIGH < chance) {
        feature = f.id;
        food = !!f.food;
        break;
      }
    }
    return { x, y, temperature, humidity, biome: biome.id, surface, continent: round3(continent), erosion: round3(erosion), weirdness: round3(weirdness), feature, food };
  };

  // The tiles of a chunk, row by row, each worked out on its own.
  const chunk = (cx: number, cy: number): Chunk => {
    const n = data.chunkTiles;
    const tiles: Tile[] = new Array(n * n);
    for (let r = 0; r < n; r++) for (let q = 0; q < n; q++) tiles[r * n + q] = tile(cx * n + q, cy * n + r);
    return { cx, cy, tiles };
  };
  return { tile, chunk };
}

// What's wrong with a generation table, in plain words (nothing = fine): a temperature and humidity in no band would be
// a tile with no biome, a feature in a biome that doesn't exist does nothing.
export function validateGeneration(data: GenerationData): string[] {
  const problems: string[] = [];
  const ids = new Set(data.biomes.map((b) => b.id));
  if (!data.biomes.some((b) => b.volcanic)) problems.push('no biome is marked volcanic');
  for (let t = data.temperature.min; t <= data.temperature.max; t += 0.25)
    for (let h = 0; h <= 100; h += 0.25)
      if (!data.biomes.some((b) => t >= b.temperature[0] && t <= b.temperature[1] && h >= b.humidity[0] && h <= b.humidity[1])) {
        problems.push(`temperature ${t}, humidity ${h} falls in no biome`);
        return problems;
      }
  const salts = new Set<number>();
  for (const f of data.features) {
    for (const b of Object.keys(f.chance)) if (!ids.has(b)) problems.push(`feature ${f.id} names a biome that doesn't exist: ${b}`);
    if (salts.has(f.salt)) problems.push(`two features share the salt ${f.salt}`);
    salts.add(f.salt);
  }
  return problems;
}
