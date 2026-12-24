import { worldRandom } from './worldRandom';

// Plain maths and random picks for the rules, with Phaser's own formulas (node_modules/phaser/src/math, utils/array),
// so nothing in the rules needs Phaser (docs/MASTER_PLAN.md step 16). Every roll comes from the world's seeded
// generator (in seeded runs Math.random pointed at it already, so the rolls are the same as before).

// A whole number from min to max, both included (Phaser.Math.Between).
export function between(min: number, max: number): number {
  return Math.floor(worldRandom() * (max - min + 1) + min);
}

// A number from min up to (not including) max (Phaser.Math.FloatBetween).
export function floatBetween(min: number, max: number): number {
  return worldRandom() * (max - min) + min;
}

// One of the list, at random; null if it's empty (Phaser.Utils.Array.GetRandom: it rolls even then).
export function pick<T>(list: readonly T[]): T {
  const v = list[Math.floor(worldRandom() * list.length)];
  return (v === undefined ? null : v) as T;
}

// v kept between min and max (Phaser.Math.Clamp).
export function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

// From a to b, t of the way (Phaser.Math.Linear).
export function linear(a: number, b: number, t: number): number {
  return (b - a) * t + a;
}

// A colour written "#rrggbb" (or "#rgb", "0x...") as a number, as Phaser.Display.Color.HexStringToColor(hex).color
// gives it (0 if it can't be read).
export function hexColour(hex: string): number {
  const full = hex.replace(/^(?:#|0x)?([a-f\d])([a-f\d])([a-f\d])$/i, (_m, r, g, b) => r + r + g + g + b + b);
  const m = /^(?:#|0x)?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(full);
  return m ? (parseInt(m[1], 16) << 16) | (parseInt(m[2], 16) << 8) | parseInt(m[3], 16) : 0;
}
