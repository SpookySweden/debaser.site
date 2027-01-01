// The valley from straight above, out of its maps alone: a bench picture, to see whether a law is right. `picture(V, m, file)`.
const { png } = require('../world-ladder/lib.cjs');
function picture(V, m, file, { per = 3, marks = [] } = {}) {
  const { P } = m, N = 256, w = N * per, px = new Uint8Array(w * w * 3);
  for (let y = 0; y < w; y += 1) for (let x = 0; x < w; x += 1) {
    const cx = Math.floor(x / per), cy = N - 1 - Math.floor(y / per), c = cy * N + cx, E = Math.min(N - 1, cx + 1) + cy * N, U = Math.min(N - 1, cy + 1) * N + cx, load = m.green[c] + m.straw[c], tree = m.wood[c] > 50 && ((cx * 7 + cy * 13) % 10 < 9);
    let ink = load < 900 ? [172, 180, 92] : m.straw[c] * 2 > load * 1.2 ? [196, 178, 104] : [98, 148, 66]; if (tree) ink = [32, 74, 60]; else if (P.stone[c] > 55) ink = [124, 118, 116]; else if (P.reed[c] > 50) ink = [92, 112, 62];
    if (m.worn[c] > 900) ink = [122, 84, 56]; if (m.ash[c] > 0 && m.ash[c] < 150) ink = [38, 32, 36]; else if (m.ash[c] > 0 && m.ash[c] < 365 && load < 1200) ink = [84, 74, 60]; if (m.fire[c] > 0) ink = [250, 120, 30]; if (m.snow[c] > 8 * 16) ink = [226, 232, 242];
    const s = Math.max(-0.3, Math.min(0.25, ((P.high[c] - P.high[E]) * 0.7 + (P.high[c] - P.high[U]) * -0.7) / 120)); if (P.deep[c] === 255) ink = [52, 92, 150]; else if (m.F.gathers[c] > 1200) ink = m.mud[c] > 3e5 ? [150, 110, 70] : [60, 110, 176]; else if (m.flood[c] > 0) ink = [150, 128, 96];
    for (let q = 0; q < 3; q += 1) px[(y * w + x) * 3 + q] = Math.max(0, Math.min(255, ink[q] * (1 - s)));
  }
  for (const [c, ink] of marks) { const X = (c % N) * per, Y = (N - 1 - (c >> 8)) * per; for (let b = -3; b <= 3; b += 1) for (let a = -3; a <= 3; a += 1) { const k = ((Y + b) * w + X + a) * 3; if (k >= 0 && k < px.length - 2) { px[k] = ink[0]; px[k + 1] = ink[1]; px[k + 2] = ink[2]; } } }
  png(file, px, w, w);
}
module.exports = { picture };
