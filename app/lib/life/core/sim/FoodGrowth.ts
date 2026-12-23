import { pow, hypot } from './steady';
import { dev } from '../shapes';
import type { Stage as MainScene } from '../Stage';
import { LAKE_FISH } from '../shapes';
import { hashSeed, hashText } from '../world/random';
import { DAY_MS, type DayClock } from './DayClock';
import type { Spot } from './Needs';
import { worldRandom } from './worldRandom';

// Shape of "growth" in /public/data/survival.json.
export interface GrowthData {
  tickMs: number; // how often every food spot is checked (game time)
  kinds: Record<string, FoodKind>; // by the food source's texture (berry_bush, apple_tree, lake_fish)
  seasons: SeasonsData;
  soil: { range: [number, number]; patchShare: number }; // how good the ground is under each spot (from the seed)
  picked: { halfLifeDays: number; slowBy: number }; // over-picked spots grow back more slowly
  old: { land: GrowthRules; lake: GrowthRules }; // the old Game of Life rules (Dev Tools: OLD RULE: FOOD GROWS BY NEIGHBOURS)
}

// One kind of food: an empty spot of it grows food again in about `days` days in the best of conditions (its best
// season, good soil, not picked lately, plain weather); by season, how readily it grows (0-1+, by season name);
// soil = whether the ground under it counts (fish: no); weather = whether the weather's growth counts (fish: no);
// shared = its spots share how hard they've been picked (the lake's fish are one stock: fishing anywhere thins it).
export interface FoodKind {
  days: number;
  seasons: Record<string, number>;
  soil: boolean;
  weather: boolean;
  shared: boolean;
}

// The seasons, by the world's calendar (its date is the real date): each starts on `from` ("MM-DD") in the northern
// hemisphere; in the southern one they're half a year on. Food grows by the season, and changes smoothly from the
// middle of one to the middle of the next.
export interface SeasonsData {
  hemisphere: 'north' | 'south';
  list: { name: string; from: string }[];
}

// Game of Life rules for one group of food spots (the old rule: see "growth.old" in survival.json).
export interface GrowthRules {
  radius: number; // px: spots of the same group this close are neighbours
  birth: number[]; // an empty spot with this many neighbours (with food) may grow food
  birthChance: number;
  spontaneous: number; // chance an empty spot grows food anyway, so food never dies out
  witherFrom: number; // a spot with food and this many neighbours or more may wither (overcrowded)
  witherChance: number;
}

// Food growing back, by circumstances. Every tickMs every empty food spot may grow food again: its kind's own pace
// (a berry bush in a couple of days, an apple tree slower, fish in the lake), times
//  - the season (by the date, as the warmth has it where the spot is: berries in summer, apples in autumn, little in winter),
//  - the weather (the same the fields have: Farming.overBush; dry, drowned or frozen ground grows less, and takes some of what hangs),
//  - the soil under it (each spot's own, from the world's seed: some ground is better than other),
//  - how hard it has been picked lately (each pick counts, fading by half every halfLifeDays, against being picked
//    every time it grows: an over-picked spot recovers more slowly; the lake's fish are one stock, so fishing
//    anywhere in it counts for all of it).
// Nothing depends on how many neighbouring spots have food any more: Dev Tools' OLD RULE: FOOD GROWS BY NEIGHBOURS
// brings back the old Game of Life rules (land and lake each with their own: growth.old).
const seasonMemo: { at: number; of: object | null; values: Map<string, number> } = { at: NaN, of: null, values: new Map() };

export class FoodGrowth {
  private next: number;
  private pickedLately = new Map<string, number>(); // by spot ("x,y"), or by kind for shared ones ("kind:lake_fish")
  private soilOf = new Map<string, number>(); // each spot's soil, worked out once

  constructor(
    private data: GrowthData,
    private clock: DayClock,
    private main: MainScene,
    private boost: (s: Spot) => number = () => 1, // food on land grows this many times as readily there right now (the weather)
    private averageBoost: (s: Spot) => number = boost, // ...and as the weather usually is at this time of year
    private loses: (s: Spot) => number = () => 0, // the share of the food hanging there that today's weather takes
    private when: (s: Spot, share: number) => number = (_s, share) => share, // the date it's like there, as the seasons above have it (Farming.dateOver)
  ) {
    if (!(data.tickMs > 0)) throw new Error('survival.json: "growth.tickMs" must be more than 0');
    for (const s of main.foodSpots)
      if (!data.kinds[s.texture]) throw new Error(`survival.json: growth.kinds has no "${s.texture}" (a food source in the stage)`);
    this.next = data.tickMs;
    // Each pick counts towards how hard that spot has been picked lately.
    main.worldEvents.on('food-picked', (s: Spot) => {
      const key = this.pickKey(s);
      this.pickedLately.set(key, (this.pickedLately.get(key) ?? 0) + 1);
    });
  }

  // When it next checks, for saving (and setting it back when a saved world is loaded).
  get nextTick(): number {
    return this.next;
  }

  set nextTick(at: number) {
    this.next = at;
  }

  // How hard each spot has been picked lately, for saving: [spot or kind, picks (fading)].
  save(): { next: number; picked: [string, number][] } {
    return { next: this.next, picked: [...this.pickedLately].map(([k, n]): [string, number] => [k, Math.round(n * 1000) / 1000]) };
  }

  restore(s: { next: number; picked?: [string, number][] }): void {
    this.next = s.next;
    for (const [k, n] of s.picked ?? []) if (n > 0) this.pickedLately.set(k, n);
  }

  // Every spot forgets how hard it was picked lately (Dev Tools' REST THE LAND).
  rest(): void {
    this.pickedLately.clear();
  }

  // Is the old rule (Game of Life: food grows by how many neighbouring spots have food) switched back on in Dev Tools?
  get oldRule(): boolean {
    return dev.toggles.oldFoodGrowth;
  }

  // Call every frame.
  update(): void {
    while (this.clock.elapsed >= this.next) {
      this.next += this.data.tickMs;
      this.tick();
    }
  }

  // How many checks there are in a day.
  get perDay(): number {
    return DAY_MS / this.data.tickMs;
  }

  tick(): void {
    // How hard each spot has been picked lately fades (by half every halfLifeDays).
    const fade = pow(0.5, this.data.tickMs / Math.max(1, this.data.picked.halfLifeDays * DAY_MS));
    for (const [k, n] of this.pickedLately) {
      if (n * fade < 0.01) this.pickedLately.delete(k);
      else this.pickedLately.set(k, n * fade);
    }
    if (this.oldRule) return this.oldTick();
    const spots = this.main.foodSpots;
    // (What the weather takes goes first: what has just grown has not hung in it yet.)
    const lost = spots.filter((s) => this.main.hasFood(s) && this.data.kinds[s.texture].weather && this.loses(s) > 0 && worldRandom() < this.loses(s) / this.perDay);
    for (const s of lost) this.main.setFood(s, false);
    const chances = this.chancesIfEmpty();
    const growing = spots.filter((s, i) => !this.main.hasFood(s) && worldRandom() < chances[i]);
    for (const s of growing) this.main.setFood(s, true);
  }

  // How readily each food spot would grow food at the next check if it were empty (0-1), as things are now. The
  // crowding statistic (Crowding.ts) counts the food growing back with it, with the weather as it is on average
  // (`average`: one shower doesn't make room for a newcomer), and `sustained`: what it can keep giving, picked as
  // hard as it can be (see factors). (The old rule: by its rules, with the food around it now and the weather now.)
  // (`spots` = only these, in this order: one settlement's: step 33.)
  chancesIfEmpty(average = false, sustained = false, spots: readonly Spot[] = this.main.foodSpots): number[] {
    if (this.oldRule) {
      const all = this.oldChances();
      if (spots === this.main.foodSpots) return all;
      const at = new Map(this.main.foodSpots.map((s, i) => [s, i]));
      return spots.map((s) => all[at.get(s) ?? -1] ?? 0);
    }
    return spots.map((s) => {
      const f = this.factors(s, average, sustained);
      return Math.min(1, f.base * f.season * f.weather * f.soil * f.picked);
    });
  }

  // Why a spot grows back as readily as it does (Dev Info, the Census window's WHY page): its kind's pace in the best
  // of conditions (a chance a check), and what each circumstance multiplies it by.
  // `strain` = how hard it has been picked lately, against being picked every time it grows at its best pace (1).
  // (`average` = the weather as it is on average, not now. `sustained` = what it can keep giving: as if it were picked
  // every time it grows, as people living on it would, unless it has been picked even harder than that lately. A spot
  // left alone for a while grows back faster for a time, but that doesn't last once people live on it: see
  // steadyStrain.)
  factors(s: Spot, average = false, sustained = false): { base: number; season: number; weather: number; soil: number; picked: number; strain: number } {
    const kind = this.data.kinds[s.texture];
    const base = this.data.tickMs / Math.max(1, kind.days * DAY_MS);
    const season = this.seasonFactor(s.texture, s);
    const weather = kind.weather ? (average ? this.averageBoost(s) : this.boost(s)) : 1;
    const soil = kind.soil ? this.soil(s) : 1;
    const now = this.strainOf(s);
    const strain = sustained ? Math.max(now, this.steadyStrain(s.texture, season * weather * soil)) : now;
    return { base, season, weather, soil, picked: 1 / (1 + this.data.picked.slowBy * strain), strain };
  }

  // How hard a spot of this kind ends up picked (its strain: see strainOf) if it's picked every time it grows, for as
  // long as it takes to settle, growing at `pace` of its best pace (season x weather x soil): the more it's picked,
  // the slower it grows, so the fewer picks there are to count. Worked out by trying, a few times over.
  steadyStrain(texture: string, pace: number): number {
    const kind = this.data.kinds[texture];
    if (!kind || !(pace > 0)) return 0;
    const half = Math.max(0.001, this.data.picked.halfLifeDays);
    const picksIfEvery = (days: number) => 1 / Math.max(1e-9, 1 - pow(0.5, days / half)); // picks counted, fading
    const fullPace = picksIfEvery(kind.days);
    let s = 0;
    for (let i = 0; i < 12; i++) {
      const days = kind.days / (pace / (1 + this.data.picked.slowBy * s)); // between picks, at that strain
      s = (s + picksIfEvery(days) / fullPace) / 2;
    }
    return s;
  }

  // How hard a spot has been picked lately (its picks, fading by half every halfLifeDays; a shared kind's picks are
  // shared out over its spots), against the picks it would have had lately if it was picked every time it grew, at
  // its kind's best pace (`days`): 1 = as hard as it could be picked in the best of times; 0 = left alone.
  strainOf(s: Spot): number {
    const kind = this.data.kinds[s.texture];
    if (!kind) return 0;
    const picks = this.pickedLately.get(this.pickKey(s)) ?? 0;
    const perSpot = kind.shared ? picks / Math.max(1, this.spotsOf(s.texture)) : picks;
    const fullPace = 1 / Math.max(0.001, 1 - pow(0.5, kind.days / Math.max(0.001, this.data.picked.halfLifeDays)));
    return perSpot / fullPace;
  }

  // ---------- the season ----------

  // Where in the year the world's date is (0-1 from 1 January), counted in the northern hemisphere's seasons (the
  // southern one's are half a year on).
  private yearShare(): number {
    const d = new Date(this.clock.now);
    const start = Date.UTC(d.getUTCFullYear(), 0, 1);
    const end = Date.UTC(d.getUTCFullYear() + 1, 0, 1);
    const share = (d.getTime() - start) / (end - start);
    return this.data.seasons.hemisphere === 'south' ? (share + 0.5) % 1 : share;
  }

  // The seasons as shares of the year: where each starts and where its middle is.
  private seasonSpans(): { name: string; from: number; mid: number }[] {
    const list = this.data.seasons.list;
    const at = (from: string) => {
      const [m, d] = from.split('-').map(Number);
      return (Date.UTC(2001, (m || 1) - 1, d || 1) - Date.UTC(2001, 0, 1)) / (365 * DAY_MS);
    };
    const starts = list.map((s) => at(s.from));
    return list.map((s, i) => {
      const end = i + 1 < list.length ? starts[i + 1] : starts[0] + 1;
      return { name: s.name, from: starts[i], mid: (starts[i] + (end < starts[i] ? end + 1 : end)) / 2 };
    });
  }

  // The season the world's date is in now (its name), and how far into it (0-1).
  get season(): { name: string; through: number } {
    const spans = this.seasonSpans();
    if (!spans.length) return { name: '', through: 0 };
    const t = this.yearShare();
    for (let i = 0; i < spans.length; i++) {
      const from = spans[i].from;
      let to = i + 1 < spans.length ? spans[i + 1].from : spans[0].from + 1;
      if (to < from) to += 1;
      for (const x of [t, t + 1]) if (x >= from && x < to) return { name: spans[i].name, through: (x - from) / (to - from) };
    }
    return { name: spans[spans.length - 1].name, through: 0 };
  }

  // How readily this kind of food grows now, by the season: its value for each season, changing smoothly from the
  // middle of one season to the middle of the next.
  // (`at` = the spot it grows at: a cold land's spring comes later than a mild one's, and its autumn sooner: `when`.)
  seasonFactor(texture: string, at?: Spot): number {
    const share = this.yearShare();
    const date = at ? this.when(at, share) : share;
    const key = `${texture} ${date}`;
    // (worked out once for each kind at each moment of the world's date: it's asked for every food spot, many times an
    // hour. Nothing kept but the same sum's answer, outside the world's state: `seasonMemo`.)
    if (seasonMemo.at !== this.clock.now || seasonMemo.of !== this) {
      seasonMemo.at = this.clock.now;
      seasonMemo.of = this;
      seasonMemo.values.clear();
    }
    let v = seasonMemo.values.get(key);
    if (v === undefined) {
      v = this.seasonNow(texture, date);
      seasonMemo.values.set(key, v);
    }
    return v;
  }

  private seasonNow(texture: string, t: number): number {
    const values = this.data.kinds[texture]?.seasons ?? {};
    const spans = this.seasonSpans();
    if (!spans.length) return 1;
    const value = (i: number) => values[spans[(i + spans.length) % spans.length].name] ?? 1;
    // The two middles the date lies between (going round the end of the year).
    for (let i = 0; i < spans.length; i++) {
      const a = spans[i].mid;
      let b = i + 1 < spans.length ? spans[i + 1].mid : spans[0].mid + 1;
      if (b < a) b += 1;
      for (const x of [t, t + 1]) if (x >= a && x < b) return value(i) + (value(i + 1) - value(i)) * ((x - a) / (b - a));
    }
    return value(0);
  }

  // ---------- the soil ----------

  // How good the ground under a spot is (soil.range): from the world's seed and the stage, so the same spot always
  // has the same soil. Part of it is the patch it's in (its chunk: patchShare), so some stretches are better than
  // others; the rest is the spot's own.
  soil(s: Spot): number {
    const key = `${s.x},${s.y}`;
    let v = this.soilOf.get(key);
    if (v === undefined) {
      const seed = this.main.worldData.seed ^ hashText(`${this.main.currentStage.id}:soil`);
      const own = hashSeed(seed, s.x * 4096 + s.y) / 4294967296;
      const patch = hashSeed(seed, -1 - Math.floor(s.x / this.main.chunkPx)) / 4294967296;
      const { range, patchShare } = this.data.soil;
      const mix = patch * patchShare + own * (1 - patchShare);
      v = range[0] + (range[1] - range[0]) * mix;
      this.soilOf.set(key, v);
    }
    return v;
  }

  // ---------- picking ----------

  // Where a pick of this spot is counted: the spot itself, or (shared, like the lake's fish) its kind.
  private pickKey(s: Spot): string {
    return this.data.kinds[s.texture]?.shared ? `kind:${s.texture}` : `${s.x},${s.y}`;
  }

  private spotsCount = new Map<string, number>();
  private spotsOf(texture: string): number {
    let n = this.spotsCount.get(texture);
    if (n === undefined) this.spotsCount.set(texture, (n = this.main.foodSpots.filter((s) => s.texture === texture).length));
    return n;
  }

  // ---------- the old rule (Dev Tools) ----------

  // One check by the old Game of Life rules: every spot counts its neighbours with food first, then all the growing
  // and withering happens together. Land (bushes, trees) and the lake (fish) have their own rules; rain helps land.
  private oldTick(): void {
    const spots = this.main.foodSpots;
    const has = spots.map((s) => this.main.hasFood(s));
    const changes: [Spot, boolean][] = [];
    spots.forEach((s, i) => {
      const r = this.group(s);
      const n = this.neighbours(spots, has, i);
      if (has[i]) {
        if (n >= r.witherFrom && worldRandom() < r.witherChance) changes.push([s, false]);
      } else {
        const b = r === this.data.old.land ? this.boost(s) : 1;
        if ((r.birth.includes(n) && worldRandom() < r.birthChance * b) || worldRandom() < r.spontaneous * b) changes.push([s, true]);
      }
    });
    for (const [s, food] of changes) this.main.setFood(s, food);
  }

  private oldChances(): number[] {
    const spots = this.main.foodSpots;
    const has = spots.map((s) => this.main.hasFood(s));
    return spots.map((s, i) => {
      const r = this.group(s);
      const b = r === this.data.old.land ? this.boost(s) : 1;
      const birth = r.birth.includes(this.neighbours(spots, has, i)) ? Math.min(1, r.birthChance * b) : 0;
      return 1 - (1 - birth) * (1 - Math.min(1, r.spontaneous * b));
    });
  }

  // Land (bushes, trees) or the lake (fish): which old rules a spot follows.
  private group(s: Spot): GrowthRules {
    return s.texture === LAKE_FISH ? this.data.old.lake : this.data.old.land;
  }

  // How many spots of the same group within its radius have food (`has` = which spots have food).
  private neighbours(spots: readonly Spot[], has: boolean[], i: number): number {
    const s = spots[i];
    const r = this.group(s);
    let n = 0;
    spots.forEach((o, j) => {
      if (j !== i && has[j] && this.group(o) === r && hypot(o.x - s.x, o.y - s.y) <= r.radius) n++;
    });
    return n;
  }
}
