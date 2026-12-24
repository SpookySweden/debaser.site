import { hashSeed } from '../world/random';
import { cos } from './steady';

// THE WEATHER over a village: how warm and how wet each day is, worked out from the seed and the day alone, so any day can be
// asked for and nothing is kept. No year is made good or bad: a drought is a run of dry spells that happened to meet.

export interface SkyData {
  swing: { atZero: number; perDegree: number; least: number; most: number }; // degrees the middle of summer and of winter lie either side of the place's own warmth: far in a cold land, hardly at all in a hot one
  coldestDay: number; // of the year
  mild: number; // the warmth of the land the seasons' dates are written for (survival.json)
  warmSpell: number; // degrees a spell may run off what's usual
  rain: { base: number; byHumidity: number; spell: number; shower: number }; // 1 = what a crop drinks in a mild month
  soak: number; // how fast the ground takes up and gives off water (a share a day)
  drinks: number; // how much a warm day takes out of it
  drains: number; // the share a day that runs off of what's more than it can hold (1)
}

export type Climate = { temperature: number; humidity: number };

/** The most water the ground ever stands in (1 = all it can hold). */
export const MOST_WATER = 1.5;
const SPELL = 45; // days: a dry month, a wet month
const SHOWER = 8;
const WARM = 20;

export class Sky {
  constructor(
    private data: SkyData,
    private seed: number,
    readonly climate: Climate,
  ) {}

  // (`temperature` = in a land of that warmth, not this one.) The warmth a day of the year usually has here: what somebody who knows the place goes by.
  usual(dayOfYear: number, temperature = this.climate.temperature): number {
    const s = this.data.swing;
    const swing = Math.min(s.most, Math.max(s.least, s.atZero + s.perDegree * temperature));
    return temperature - swing * cos((2 * Math.PI * (dayOfYear - this.data.coldestDay)) / 365);
  }

  // `day` = counted from the village's first; `dayOfYear` = 0-364.
  warmth(day: number, dayOfYear: number): number {
    return this.usual(dayOfYear) + this.data.warmSpell * this.drift(1, day, WARM);
  }

  rain(day: number): number {
    const r = this.data.rain;
    const usual = r.base + (r.byHumidity * this.climate.humidity) / 100;
    return Math.max(0, usual + r.spell * this.drift(2, day, SPELL) + r.shower * this.drift(3, day, SHOWER));
  }

  // The water in the ground a day later.
  soaked(water: number, day: number, dayOfYear: number): number {
    const warm = Math.min(1, Math.max(0.1, this.warmth(day, dayOfYear) / 20));
    return Math.min(MOST_WATER, Math.max(0, water + this.data.soak * (this.rain(day) - this.data.drinks * warm * water) - this.data.drains * Math.max(0, water - 1)));
  }

  // -1 to 1, drifting smoothly from one roll to the next, `every` days apart.
  private drift(what: number, day: number, every: number): number {
    const at = day / every;
    const k = Math.floor(at);
    const roll = (i: number) => (hashSeed(this.seed ^ Math.imul(what, 0x51ed270b), i) / 4294967296) * 2 - 1;
    const t = at - k;
    return roll(k) + (roll(k + 1) - roll(k)) * t * t * (3 - 2 * t);
  }
}
