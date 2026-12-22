// The few curved sums the rules need (powers, logs, waves), made only of + - * / and square roots, which every engine
// rounds alike. The built-in Math.pow, exp, log, cos, sin and hypot may differ in their last digit between browsers, and
// a mind choosing near a line could then choose differently in two people's windows. Good to about 14 digits.
const LN2 = 0.6931471805599453;
const HALF_PI = 1.5707963267948966;

/** 2 to a whole power, exactly (by doubling). */
function twoTo(n: number): number {
  let r = 1;
  let b = n < 0 ? 0.5 : 2;
  for (let k = Math.min(1100, Math.abs(n)); k > 0; k = Math.floor(k / 2)) {
    if (k % 2 === 1) r *= b;
    b *= b;
  }
  return r;
}

export function exp(x: number): number {
  if (Number.isNaN(x)) return NaN;
  if (x > 709) return Infinity;
  if (x < -745) return 0;
  const n = Math.round(x / LN2);
  const r = x - n * LN2;
  let term = 1;
  let sum = 1;
  for (let i = 1; i < 18; i++) {
    term = (term * r) / i;
    sum += term;
  }
  return sum * twoTo(n);
}

export function log(x: number): number {
  if (!(x > 0)) return x === 0 ? -Infinity : NaN;
  if (x === Infinity) return Infinity;
  let m = x;
  let e = 0;
  while (m > 1.4142135623730951) {
    m /= 2;
    e++;
  }
  while (m < 0.7071067811865476) {
    m *= 2;
    e--;
  }
  const z = (m - 1) / (m + 1);
  const zz = z * z;
  let term = z;
  let sum = 0;
  for (let i = 1; i < 42; i += 2) {
    sum += term / i;
    term *= zz;
  }
  return 2 * sum + e * LN2;
}

export function pow(a: number, b: number): number {
  if (b === 0) return 1;
  if (Number.isInteger(b) && Math.abs(b) <= 1024) {
    let r = 1;
    let q = a;
    for (let k = Math.abs(b); k > 0; k = Math.floor(k / 2)) {
      if (k % 2 === 1) r *= q;
      q *= q;
    }
    return b < 0 ? 1 / r : r;
  }
  if (a === 0) return b > 0 ? 0 : Infinity;
  return exp(b * log(a));
}

/** sin on the quarter turn round 0. */
function near(r: number): number {
  const rr = r * r;
  let term = r;
  let sum = r;
  for (let i = 1; i < 12; i++) {
    term = (-term * rr) / (2 * i * (2 * i + 1));
    sum += term;
  }
  return sum;
}

export function sin(x: number): number {
  const q = Math.round(x / HALF_PI);
  const r = x - q * HALF_PI;
  const k = ((q % 4) + 4) % 4;
  if (k === 0) return near(r);
  if (k === 2) return -near(r);
  const c = 1 - 2 * near(r / 2) * near(r / 2);
  return k === 1 ? c : -c;
}

export const cos = (x: number): number => sin(x + HALF_PI);

export const hypot = (x: number, y: number): number => Math.sqrt(x * x + y * y);
