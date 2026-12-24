/* An example of a law for `warped.cjs`: how the hook works, and no more: everything drifts and is drawn out to the right, more the nearer that side. */
'use strict';
module.exports = (x, y, minute) => { const t = Math.max(0, (minute - 36) / 14), far = 1.6 - x, pull = 0.5 * t * t; return { x: x + (pull * 0.4) / Math.max(0.15, far), y: 0.25 + (y - 0.25) * (1 - 0.35 * pull), there: x + (pull * 0.4) / Math.max(0.15, far) < 1.05 - 0.6 * t * t ? 1 : 0, red: Math.min(1, t * 0.6), dim: 1 - 0.3 * t }; };
