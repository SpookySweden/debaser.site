/*
 * The colours of ROUNDS as it grades them: Unity's Post Processing v2, "High Definition Range" with the ACES tone curve,
 * as its published shaders do it (Colors.hlsl, ACES.hlsl, Lut3DBaker.compute). Light in and light out, both linear.
 * In plain numbers and no small lists, because a whole table of it is worked out between two maps.
 */
export const toLinear = (n) => (n <= 0.04045 ? n / 12.92 : ((n + 0.055) / 1.055) ** 2.4);
export const toScreen = (n) => (n <= 0.0031308 ? n * 12.92 : 1.055 * n ** (1 / 2.4) - 0.055);
/** LogC, by which the table is laid out: fine steps in the dark. The shader does the other way round. */
export const fromLog = (x) => (10 ** ((x - 0.386036) / 0.244161) - 0.047996) / 5.555556;

const bright = ([r, g, b]) => 0.2126 * r + 0.7152 * g + 0.0722 * b;
const clamp = (x) => Math.min(Math.max(x, 0), 1);
/** ACEScc and back, with the contrast between them. */
function bend(x, contrast) {
  const log = x < 2 ** -15 ? (Math.log2(2 ** -16 + Math.max(x, 0) * 0.5) + 9.72) / 17.52 : (Math.log2(x) + 9.72) / 17.52;
  const back = (log - 0.4135884) * contrast + 0.4135884;
  return back < -0.301369863 ? (2 ** (back * 17.52 - 9.72) - 2 ** -16) * 2 : 2 ** (back * 17.52 - 9.72);
}
const curve = (x) => (x * (278.5085 * x + 10.7772)) / (x * (293.6045 * x + 88.7122) + 80.6889);

/** `how`: hue in degrees, saturation and contrast in hundredths, exposure in stops, and lift, gamma, gain as the game keeps them. */
function settings({ hue = 0, sat = 0, exposure = 0, contrast = 0, lift = [1, 1, 1], gamma = [1, 1, 1], gain = [1, 1, 1] }) {
  // (ColorGradingRenderer takes a fifth of the lift, and four fifths of the other two.)
  const even = (v, part) => v.map((n) => (n - bright(v)) * part);
  return {
    hue: hue / 360, sat: sat / 100 + 1, contrast: contrast / 100 + 1, exposure: 2 ** exposure,
    lift: even(lift, 0.2), power: even(gamma, 0.8).map((n) => 1 / Math.max(n + 1, 1e-3)), gain: even(gain, 0.8).map((n) => Math.max(n + 1, 0)),
  };
}

function gradeInto(out, at, red, green, blue, set) {
  const { lift, power, gain } = set;
  let r = Math.max(red, 0) * set.exposure, g = Math.max(green, 0) * set.exposure, b = Math.max(blue, 0) * set.exposure;
  // To ACES, the contrast there, and on to ACEScg.
  let x = bend(0.439701 * r + 0.382978 * g + 0.177335 * b, set.contrast), y = bend(0.0897923 * r + 0.813423 * g + 0.0967616 * b, set.contrast), z = bend(0.017544 * r + 0.111544 * g + 0.870704 * b, set.contrast);
  r = (1.4514393161 * x - 0.2365107469 * y - 0.2149285693 * z) * gain[0] + lift[0];
  g = (-0.0765537734 * x + 1.1762296998 * y - 0.0996759264 * z) * gain[1] + lift[1];
  b = (0.0083161484 * x - 0.0060324498 * y + 0.9977163014 * z) * gain[2] + lift[2];
  r = r > 0 ? r ** power[0] : 0; g = g > 0 ? g ** power[1] : 0; b = b > 0 ? b ** power[2] : 0;
  // The hue, turned.
  if (set.hue) {
    const top = Math.max(r, g, b), wide = top - Math.min(r, g, b);
    if (wide > 1e-9) {
      let h = (top === r ? (g - b) / wide : top === g ? (b - r) / wide + 2 : (r - g) / wide + 4) / 6 + set.hue;
      h -= Math.floor(h);
      const s = wide / top, part = (k) => top * (1 - s + s * clamp(Math.abs(((h + k) % 1) * 6 - 3) - 1));
      r = part(1); g = part(2 / 3); b = part(1 / 3);
    }
  }
  const light = 0.2126729 * r + 0.7151522 * g + 0.072175 * b;
  r = light + (r - light) * set.sat; g = light + (g - light) * set.sat; b = light + (b - light) * set.sat;
  // AcesTonemap, the fitted one: the glow of the dark, the reds, then the curve.
  x = 0.6954522414 * r + 0.1406786965 * g + 0.1638690622 * b; y = 0.0447945634 * r + 0.8596711185 * g + 0.0955343182 * b; z = -0.0055258826 * r + 0.0040252103 * g + 1.0015006723 * b;
  const top = Math.max(x, y, z), low = Math.min(x, y, z), full = (Math.max(top, 1e-4) - Math.max(low, 1e-4)) / Math.max(top, 1e-2);
  const yc = (x + y + z + 1.75 * Math.sqrt(Math.max(z * (z - y) + y * (y - x) + x * (x - z), 0))) / 3;
  const s = (full - 0.4) / 0.2, t = Math.max(1 - Math.abs(s / 2), 0), more = 0.025 * (1 + Math.sign(s) * (1 - t * t));
  const glow = 1 + (yc <= 0.16 / 3 ? more : yc >= 0.16 ? 0 : more * (0.08 / yc - 0.5));
  x *= glow; y *= glow; z *= glow;
  const hue = x === y && y === z ? 0 : Math.atan2(Math.sqrt(3) * (y - z), 2 * x - y - z) * 180 / Math.PI;
  const near = clamp(1 - Math.abs(2 * hue / 135)), weight = (near * near * (3 - 2 * near)) ** 2;
  x += weight * full * (0.03 - x) * 0.18;
  r = Math.max(1.4514393161 * x - 0.2365107469 * y - 0.2149285693 * z, 0); g = Math.max(-0.0765537734 * x + 1.1762296998 * y - 0.0996759264 * z, 0); b = Math.max(0.0083161484 * x - 0.0060324498 * y + 0.9977163014 * z, 0);
  const grey = 0.272229 * r + 0.674082 * g + 0.0536895 * b;
  r = curve(grey + (r - grey) * 0.96); g = curve(grey + (g - grey) * 0.96); b = curve(grey + (b - grey) * 0.96);
  // The dim surround, and a little less colour for it.
  const was = 0.2722287168 * r + 0.6740817658 * g + 0.0536895174 * b, dim = was > 1e-9 ? was ** 0.9811 / was : 1;
  r *= dim; g *= dim; b *= dim;
  const last = 0.272229 * r + 0.674082 * g + 0.0536895 * b;
  r = last + (r - last) * 0.93; g = last + (g - last) * 0.93; b = last + (b - last) * 0.93;
  const [p, q, w] = [0.6624541811 * r + 0.1340042065 * g + 0.156187687 * b, 0.2722287168 * r + 0.6740817658 * g + 0.0536895174 * b, -0.0055746495 * r + 0.0040607335 * g + 1.0103391003 * b];
  x = 0.987224 * p - 0.00611327 * q + 0.0159533 * w; y = -0.00759836 * p + 1.00186 * q + 0.0053302 * w; z = 0.00307257 * p - 0.00509595 * q + 1.08168 * w;
  out[at] = clamp(3.2409699419 * x - 1.5373831776 * y - 0.4986107603 * z);
  out[at + 1] = clamp(-0.9692436363 * x + 1.8759675015 * y + 0.0415550574 * z);
  out[at + 2] = clamp(0.0556300797 * x - 0.2039769589 * y + 1.0569715142 * z);
}

/** One colour through one grading. */
export function grade([r, g, b], how) {
  const out = [0, 0, 0];
  gradeInto(out, 0, r, g, b, settings(how));
  return out;
}

/** The whole grading as a cube of colours, `size` a side, red first: for a 3D texture. The exposure stays with the shader.
 *  It gives a slice of it each time it is asked, so that nobody has to wait for all of it; the last one is the cube. */
export function* cubeInSlices(how, size = 33) {
  const [out, set, steps] = [new Float32Array(size ** 3 * 4), settings({ ...how, exposure: 0 }), Array.from({ length: size }, (_, n) => fromLog(n / (size - 1)))];
  let at = 0;
  for (let b = 0; b < size; b += 1) {
    for (let g = 0; g < size; g += 1) for (let r = 0; r < size; r += 1) {
      gradeInto(out, at, steps[r], steps[g], steps[b], set);
      out[at + 3] = 1;
      at += 4;
    }
    yield null;
  }
  return out;
}
export function cube(how, size = 33) {
  const slices = cubeInSlices(how, size);
  for (;;) { const { done, value } = slices.next(); if (done) return value; }
}

/** What the camera on the players and the map does to all of it, whichever map (the profile "Default"). */
export const MAIN = { sat: 15, exposure: 1.5, contrast: 45, lift: [0.8398813, 0.9223522, 1], gamma: [0.884216, 0.913161933, 1], gain: [1, 0.643631637, 0.30867672] };
