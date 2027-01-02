'use strict';
/** The darkest place of a world, where its shadow's middle meets it: the share left, how much day there is, and where. */
function darkest(EC, e) { let out = { left: 1, day: 0, at: null }; for (const sun of e) for (const b of sun.before) { const u = [sun.x - b.x, sun.y - b.y, sun.z - b.z], ul = Math.hypot(...u), c = u.map((v) => v / ul), m = b.x * c[0] + b.y * c[1] + b.z * c[2], h = m * m - (b.x ** 2 + b.y ** 2 + b.z ** 2 - 1), s = h >= 0 ? m - Math.sqrt(h) : m, at = [b.x - s * c[0], b.y - s * c[1], b.z - s * c[2]], l = Math.hypot(...at), left = EC.leftAt(e, at[0] / l, at[1] / l, at[2] / l); if (left < out.left) out = { left, day: EC.LEFT.day, at: at.map((v) => v / l) }; } return out; }
module.exports = { darkest };
