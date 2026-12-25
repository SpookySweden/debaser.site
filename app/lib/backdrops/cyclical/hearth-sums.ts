/**
 * Sines, exponentials and logarithms worked out by hand, of `+ - * /`, `sqrt` and `floor` alone: those give the same last place in every browser, the built-in ones don't.
 * HEARTH's gas is one of the few things where a last place grows into another picture (`hearth-gas.ts`). Right to about fourteen places.
 */
const LN2 = 0.6931471805599453;
const HALF_PI = 1.5707963267948966;
export const TAU = 6.283185307179586;

export function expOf(x: number): number {
  if (x < -700) return 0;
  const k = Math.floor(x / LN2 + 0.5);
  const r = x - k * LN2;
  let s = 1;
  for (let n = 13; n > 0; n -= 1) s = 1 + (s * r) / n;
  let two = k < 0 ? 0.5 : 2;
  for (let n = k < 0 ? -k : k; n > 0; n = Math.floor(n / 2)) {
    if (n % 2 === 1) s *= two;
    two *= two;
  }
  return s;
}

/** (Of what is more than nothing.) */
export function logOf(x: number): number {
  let k = 0;
  let m = x;
  while (m > 1.4142135623730951) { m /= 2; k += 1; }
  while (m < 0.7071067811865476) { m *= 2; k -= 1; }
  const s = (m - 1) / (m + 1);
  const q = s * s;
  let sum = 0;
  for (let n = 21; n > 0; n -= 2) sum = sum * q + 1 / n;
  return 2 * s * sum + k * LN2;
}

export function sinOf(x: number): number {
  const k = Math.floor(x / HALF_PI + 0.5);
  const r = x - k * HALF_PI;
  const q = r * r;
  const way = ((k % 4) + 4) % 4;
  let s = 1;
  if (way % 2 === 0) for (let n = 16; n > 0; n -= 2) s = 1 - (s * q) / (n * (n + 1));
  else for (let n = 16; n > 0; n -= 2) s = 1 - (s * q) / (n * (n - 1));
  if (way % 2 === 0) s *= r;
  return way < 2 ? s : -s;
}
export const cosOf = (x: number): number => sinOf(x + HALF_PI);

export function tanhOf(x: number): number {
  const e = expOf(2 * x);
  return (e - 1) / (e + 1);
}

function atanOf(x: number): number {
  // (Halved twice, so that the sum is short.)
  let v = x / (1 + Math.sqrt(1 + x * x));
  v /= 1 + Math.sqrt(1 + v * v);
  const q = v * v;
  let s = 0;
  for (let n = 25; n > 0; n -= 2) s = 1 / n - s * q;
  return 4 * v * s;
}
export function atan2Of(y: number, x: number): number {
  if (x > 0) return atanOf(y / x);
  if (x < 0) return atanOf(y / x) + (y < 0 ? -2 : 2) * HALF_PI;
  return y > 0 ? HALF_PI : y < 0 ? -HALF_PI : 0;
}

/** A sine from a table, for what is asked a million times: smooth to a millionth. */
const TURNS = 8192;
let table: Float64Array | null = null;
export function quickSin(x: number): number {
  if (table === null) {
    table = new Float64Array(TURNS + 1);
    for (let n = 0; n <= TURNS; n += 1) table[n] = sinOf((n / TURNS) * TAU);
  }
  const at = (x / TAU - Math.floor(x / TAU)) * TURNS;
  const n = Math.floor(at);
  return table[n] + (table[n + 1 > TURNS ? 1 : n + 1] - table[n]) * (at - n);
}
