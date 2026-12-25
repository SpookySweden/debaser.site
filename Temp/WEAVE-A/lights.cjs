// The light each depth is seen in (over.cjs): one law, the exposure alone goes by depth. `cut`: where the rope is enlarged, in the original and in ours.
// glow 2: a gas shines by the square of how thick it lies (true). of: a slice so thick takes 1 - 1/e of what is behind it. sheath: so do the gas's skirts, a cell round it. hide: starlight is dimmed by hardly any of that.
const law = { glow: 2, takes: 1, of: 1.5, sheath: 1, hide: 0.1 }, BY = [0, 2, 2.5, 4, 11, 15];
const fixed = (() => { try { return require("./heats.json"); } catch { return null; } })();
/** Straight between two depths, on the logarithm where it is a share. */
const run = (list, d) => { const k = Math.min(list.length - 2, Math.floor(d)); return list[k] + (list[k + 1] - list[k]) * (d - k); };
const at = (d) => ({ ...law, by: 2 ** run(BY.map((v) => Math.log2(v || 2)), d), ...(fixed ? { heats: ["cold", "hot", "top"].map((n) => run([fixed[1][n], ...[1, 2, 3, 4, 5].map((k) => fixed[k][n])], d)) } : {}) });
module.exports = { 1: at(1), 2: at(2), 3: at(3), 4: at(4), 5: at(5), at, run, cut: { 1: [[100, 20, 120, 75], [132, 70, 120, 75]], 2: [[60, 70, 120, 75], [132, 70, 120, 75]], 3: [[177, 80, 120, 75], [132, 70, 120, 75]], 4: [[188, 72, 120, 75], [60, 100, 120, 75]], 5: [[120, 75, 120, 75], [132, 70, 120, 75]] } };
