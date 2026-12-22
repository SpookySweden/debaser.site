// The world's random numbers: one generator for every roll the simulation makes (docs/MASTER_PLAN.md rule 2: no
// Math.random inside simulation code). It comes from a seed and its state can be saved and put back, so the same seed
// (and the same saved state) always gives the same rolls. sfc32, started from the seed by splitmix32 (the generator
// the year simulator has always seeded with). Live play seeds it from the real time (main.ts); the year simulator
// and the engine from their seed, and they point the browser's Math.random at it too, so Phaser's own random helpers
// (Phaser.Math.Between, Utils.Array.GetRandom...) roll from the same stream.
let s: [number, number, number, number] = start(0);

function start(seed: number): [number, number, number, number] {
  let x = seed >>> 0;
  const mix = () => {
    x = (x + 0x9e3779b9) >>> 0;
    let z = x;
    z = Math.imul(z ^ (z >>> 16), 0x85ebca6b);
    z = Math.imul(z ^ (z >>> 13), 0xc2b2ae35);
    return (z ^ (z >>> 16)) >>> 0;
  };
  return [mix(), mix(), mix(), mix()];
}

// A number from 0 (included) to 1 (not included).
export function worldRandom(): number {
  rollWatch?.();
  let [a, b, c, d] = s;
  const t = (((a + b) >>> 0) + d) >>> 0;
  d = (d + 1) >>> 0;
  a = b ^ (b >>> 9);
  b = (c + (c << 3)) >>> 0;
  c = ((c << 21) | (c >>> 11)) >>> 0;
  c = (c + t) >>> 0;
  s = [a >>> 0, b, c, d];
  return t / 4294967296;
}

// Called before every roll, when set (the engine's --rolls: finding which roll two runs disagree on).
let rollWatch: (() => void) | null = null;
export function watchRolls(f: (() => void) | null): void {
  rollWatch = f;
}

// Starts it again from a seed.
export function seedWorldRandom(seed: number): void {
  s = start(seed);
}

// Where it has got to (to save), and putting that back.
export function worldRandomState(): number[] {
  return [...s];
}

export function setWorldRandomState(state: number[]): void {
  if (state.length === 4 && state.every((n) => Number.isFinite(n))) s = [state[0] >>> 0, state[1] >>> 0, state[2] >>> 0, state[3] >>> 0];
}
