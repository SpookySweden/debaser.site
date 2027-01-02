/**
 * THE WEB IN DEPTH (`web-words.ts`): ONE SINE FOR EVERYBODY. Browsers may differ in the last digit of `Math.sin` and its kin; plus, minus, times,
 * divided and the root are the same everywhere. The web's helper thread is a world of its own: `installSame(Math)` there puts these in
 * their place, so that every line that runs in it (the site's own files too) gets the same numbers on every machine. The page's own
 * `Math` is never touched.
 *
 * The sums are fdlibm's (Sun Microsystems, 1993: "Permission to use, copy, modify, and distribute this software is freely granted,
 * provided that this notice is preserved"), good to about the last digit. (`a ** b` can't be reached this way: what the web reads of the
 * site's files uses it for whole powers only, and the potential is rounded before anything is decided by it, `web-hull.ts`.)
 */
const F = new Float64Array(1);
const I = new Int32Array(F.buffer); // (low word first: every machine a browser runs on)
const { floor, sqrt, abs } = Math;
const HALF_PI = 1.5707963267948966;
const P1 = 1.57079632673412561417;
const P1T = 6.07710050650619224932e-11;
const P2 = 6.0771005063039659766e-11;
const P2T = 2.02226624879595063154e-21;

function two(k: number): number {
  if (k < -1022) return two(k + 600) * two(-600);
  if (k > 1023) return two(k - 600) * two(600);
  I[0] = 0;
  I[1] = (k + 1023) << 20;
  return F[0];
}
function kSin(x: number, y: number): number {
  const z = x * x;
  const v = z * x;
  const r = 8.33333333332248946124e-3 + z * (-1.98412698298579493134e-4 + z * (2.75573137070700676789e-6 + z * (-2.50507602534068634195e-8 + z * 1.58969099521155010221e-10)));
  return x - (z * (0.5 * y - v * r) - y - v * -1.66666666666666324348e-1);
}
function kCos(x: number, y: number): number {
  const z = x * x;
  const r = z * (4.16666666666666019037e-2 + z * (-1.38888888888741095749e-3 + z * (2.48015872894767294178e-5 + z * (-2.75573143513906633035e-7 + z * (2.0875723212981748279e-9 + z * -1.13596475577881948265e-11)))));
  const h = 0.5 * z;
  const w = 1 - h;
  return w + (1 - w - h + (z * r - x * y));
}
let R0 = 0;
let R1 = 0;
/** Which quarter of the circle, and what is left of it (`R0`, `R1`). */
function quarter(x: number): number {
  const n = floor(x / HALF_PI + 0.5);
  let r = x - n * P1;
  let w = n * P1T;
  if (abs(r) < 1e-3 * abs(x)) {
    const t = r;
    w = n * P2;
    r = t - w;
    w = n * P2T - (t - r - w);
  }
  R0 = r - w;
  R1 = r - R0 - w;
  return ((n % 4) + 4) % 4;
}
function sin(x: number): number {
  if (!(abs(x) < 1e9)) return x - x;
  if (abs(x) < 0.78) return kSin(x, 0);
  const q = quarter(x);
  return q === 0 ? kSin(R0, R1) : q === 1 ? kCos(R0, R1) : q === 2 ? -kSin(R0, R1) : -kCos(R0, R1);
}
function cos(x: number): number {
  if (!(abs(x) < 1e9)) return x - x;
  if (abs(x) < 0.78) return kCos(x, 0);
  const q = quarter(x);
  return q === 0 ? kCos(R0, R1) : q === 1 ? -kSin(R0, R1) : q === 2 ? -kCos(R0, R1) : kSin(R0, R1);
}
const tan = (x: number): number => sin(x) / cos(x);

const LN2H = 6.9314718036912381649e-1;
const LN2L = 1.90821492927058770002e-10;
const LN2 = 6.931471805599453094e-1;
function exp(x: number): number {
  if (x !== x) return x;
  if (x > 709.78) return Infinity;
  if (x < -745.13) return 0;
  const k = floor(x / LN2 + 0.5);
  const h = x - k * LN2H;
  const l = k * LN2L;
  const r = h - l;
  const t = r * r;
  const c = r - t * (1.66666666666666019037e-1 + t * (-2.77777777770155933842e-3 + t * (6.61375632143793436117e-5 + t * (-1.6533902205465251539e-6 + t * 4.13813679705723846039e-8))));
  return (k === 0 ? 1 - ((r * c) / (c - 2) - r) : 1 - (l - (r * c) / (2 - c) - h)) * two(k);
}
let LK = 0;
let LF = 0;
/** A number as its power of two (`LK`) and what is over 1 of the rest (`LF`). */
function apart(v: number): void {
  let x = v;
  let k = 0;
  if (x < 2.2250738585072014e-308) {
    x *= 18014398509481984;
    k = -54;
  }
  F[0] = x;
  let h = I[1];
  k += (h >> 20) - 1023;
  h &= 0xfffff;
  const i = (h + 0x95f64) & 0x100000;
  I[1] = h | (i ^ 0x3ff00000);
  LK = k + (i >> 20);
  LF = F[0] - 1;
}
function log(x: number): number {
  if (x !== x || x < 0) return NaN;
  if (x === 0) return -Infinity;
  if (x === Infinity) return x;
  apart(x);
  const f = LF;
  const k = LK;
  const s = f / (2 + f);
  const z = s * s;
  const w = z * z;
  const r = z * (6.66666666666673513e-1 + w * (2.857142874366239149e-1 + w * (1.818357216161805012e-1 + w * 1.479819860511658591e-1))) + w * (3.999999999940941908e-1 + w * (2.222219843214978396e-1 + w * 1.531383769920937332e-1));
  const h = 0.5 * f * f;
  return k * LN2H - (h - (s * (h + r) + k * LN2L) - f);
}
function whole(x: number, count: number): number {
  let r = 1;
  let b = x;
  for (let n = count; n > 0; n = floor(n / 2)) {
    if (n % 2 === 1) r *= b;
    b *= b;
  }
  return r;
}
function pow(x: number, y: number): number {
  if (y === 0) return 1;
  if (x !== x || y !== y) return NaN;
  if (y === 1) return x;
  if (y === 0.5 && x >= 0) return sqrt(x);
  if (y === floor(y) && abs(y) <= 1024) return y > 0 ? whole(x, y) : 1 / whole(x, -y);
  if (x < 0) return y === floor(y) ? (abs(y) % 2 === 1 ? -exp(y * log(-x)) : exp(y * log(-x))) : NaN;
  if (x === 0) return y > 0 ? 0 : Infinity;
  return exp(y * log(x));
}
const AT = [3.33333333333329318027e-1, -1.99999999998764832476e-1, 1.42857142725034663711e-1, -1.1111110405462355788e-1, 9.09088713343650656196e-2, -7.69187620504482999495e-2, 6.66107313738753120669e-2, -5.83357013379057348645e-2, 4.97687799461593236017e-2, -3.6531572744216915527e-2, 1.62858201153657823623e-2];
const AH = [4.63647609000806093515e-1, 7.85398163397448278999e-1, 9.82793723247329054082e-1, HALF_PI];
const AL = [2.26987774529616870924e-17, 3.06161699786838301793e-17, 1.39033110312309984516e-17, 6.12323399573676603587e-17];
function atan(v: number): number {
  if (v !== v) return v;
  let x = abs(v);
  let i = -1;
  if (x > 1e18) return v > 0 ? HALF_PI : -HALF_PI;
  if (x >= 0.4375) {
    if (x < 0.6875) [i, x] = [0, (2 * x - 1) / (2 + x)];
    else if (x < 1.1875) [i, x] = [1, (x - 1) / (x + 1)];
    else if (x < 2.4375) [i, x] = [2, (x - 1.5) / (1 + 1.5 * x)];
    else [i, x] = [3, -1 / x];
  }
  const z = x * x;
  const w = z * z;
  const s = z * (AT[0] + w * (AT[2] + w * (AT[4] + w * (AT[6] + w * (AT[8] + w * AT[10]))))) + w * (AT[1] + w * (AT[3] + w * (AT[5] + w * (AT[7] + w * AT[9]))));
  const r = i < 0 ? x - x * s : AH[i] - (x * s - AL[i] - x);
  return v < 0 ? -r : r;
}
const PI = 3.141592653589793;
function atan2(y: number, x: number): number {
  if (x !== x || y !== y) return NaN;
  const down = y < 0 || (y === 0 && 1 / y < 0);
  const left = x < 0 || (x === 0 && 1 / x < 0);
  if (y === 0) return left ? (down ? -PI : PI) : y;
  if (x === 0) return down ? -HALF_PI : HALF_PI;
  if (abs(x) === Infinity) {
    const a = abs(y) === Infinity ? (left ? (3 * PI) / 4 : PI / 4) : left ? PI : 0;
    return down ? -a : a;
  }
  const a = atan(abs(y / x));
  const r = left ? PI - (a - 1.2246467991473531772e-16) : a;
  return down ? -r : r;
}
const asin = (x: number): number => (abs(x) > 1 ? NaN : atan2(x, sqrt((1 - x) * (1 + x))));
const acos = (x: number): number => (abs(x) > 1 ? NaN : 2 * atan2(sqrt(1 - x), sqrt(1 + x)));
function sinh(x: number): number {
  if (abs(x) < 0.3) {
    const z = x * x;
    return x * (1 + (z / 6) * (1 + (z / 20) * (1 + (z / 42) * (1 + (z / 72) * (1 + z / 110)))));
  }
  const e = exp(abs(x));
  const r = 0.5 * (e - 1 / e);
  return x < 0 ? -r : r;
}
function cosh(x: number): number {
  const e = exp(abs(x));
  return 0.5 * (e + 1 / e);
}
const tanh = (x: number): number => (x !== x ? x : x > 22 ? 1 : x < -22 ? -1 : sinh(x) / cosh(x));
/** `acosh`, `asinh`, `atanh` by their own sums (`block-fields.ts` asks for the first). */
const acosh = (x: number): number => (x < 1 ? NaN : log(x + sqrt(x * x - 1)));
const asinh = (x: number): number => (x < 0 ? -log(-x + sqrt(x * x + 1)) : log(x + sqrt(x * x + 1)));
const atanh = (x: number): number => 0.5 * log((1 + x) / (1 - x));
function hypot(...a: number[]): number {
  let top = 0;
  for (const v of a) {
    const q = abs(v);
    if (q !== q) return NaN;
    if (q > top) top = q;
  }
  if (top === 0 || top === Infinity) return top;
  let s = 0;
  if (top > 1e-140 && top < 1e140) {
    for (const v of a) s += v * v;
    return sqrt(s);
  }
  for (const v of a) {
    const q = v / top;
    s += q * q;
  }
  return top * sqrt(s);
}
function cbrt(x: number): number {
  if (x === 0 || x !== x || abs(x) === Infinity) return x;
  const a = abs(x);
  let r = exp(log(a) / 3);
  r -= (r * r * r - a) / (3 * r * r);
  return x < 0 ? -r : r;
}
function log2(x: number): number {
  if (x > 0 && x < Infinity) {
    apart(x);
    if (LF === 0) return LK;
  }
  return log(x) / LN2;
}
const log10 = (x: number): number => log(x) / 2.302585092994045684;
const log1p = (x: number): number => (abs(x) < 1e-5 ? x - 0.5 * x * x + (x * x * x) / 3 : log(1 + x));
const expm1 = (x: number): number => (abs(x) < 1e-5 ? x + 0.5 * x * x + (x * x * x) / 6 : exp(x) - 1);

export const SAME = { sin, cos, tan, exp, log, pow, atan, atan2, asin, acos, sinh, cosh, tanh, acosh, asinh, atanh, hypot, cbrt, log2, log10, log1p, expm1 } as const;
/** Puts them in the place of this thread's own. */
export const installSame = (to: object = Math): void => void Object.assign(to, SAME);
