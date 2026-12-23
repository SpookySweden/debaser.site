// PAPER FITS: how light a world's fresh water is, chosen once for the world after its leaves: the blue that stands farthest from the nearest of what it touches.
const ratio = (a, b) => (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
/** `lands`: the lightnesses of what lies beside fresh water on that world. */
function waterFor(lands, from = 0.03, to = 0.32) { let best = from, top = 0; for (let y = from; y <= to + 1e-9; y += 0.005) { const m = Math.min(...lands.map((l) => ratio(y, l))); if (m > top + 1e-6) { top = m; best = y; } } return [best, top]; }
module.exports = { waterFor };
if (require.main === module) {
  // (LIVING GROUND's INKS.md gives how far each leaf stands from water of 0.171 under each sun; its lightness from that. Crust and needle, grass and broadleaf keep their order.)
  const W = 0.221; const by = (r, up) => (up ? W * r : W / r) - 0.05;
  const SUNS = { 'orange 0.1': [by(1.24, false), by(1.81, false), by(2.4, false)], 'orange 0.15': [by(1.02, false), by(1.64, false), by(2.37, false)], '0.2': [by(1.19, true), by(1.48, false), by(2.33, false)], 'ours 0.3-0.5': [0.283, 0.121, 0.047], 'hot 0.75': [by(1.65, true), by(1.04, false), by(1.63, false)], 'blue 1': [by(1.8, true), by(1.2, true), by(1.17, false)], 'red 0.05': [by(1.9, false), by(3.1, false), 0.013] };
  for (const [n, [g, b, k]] of Object.entries(SUNS)) { const [y, m] = waterFor([g, b, k, 0.44]); console.log(n.padEnd(14), 'grass', g.toFixed(3), 'broadleaf', b.toFixed(3), 'needle', k.toFixed(3), ' water', y.toFixed(3), 'worst', m.toFixed(2), '| at 0.17 worst', Math.min(...[g, b, k, 0.44].map((l) => ratio(0.171, l))).toFixed(2)); }
}
