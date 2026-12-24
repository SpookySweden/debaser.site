/* Ways the evening's light may go by how far a piece of sky is from the sun, each laid over the tree's `glowOf` (sunair.ts) for `dome.cjs`. */
const NOW = "const lit = g.lit * thrown(c);";
/** Haze throws light forward (Henyey and Greenstein's own curve, `k` how much forward), less what it throws straight back: 1 toward the sun, nothing at one's back. */
const thrown = (k, by = 1) => [[NOW, `const q0 = ${((1 - k) ** 2).toFixed(5)} / (${(1 + k * k).toFixed(5)} - ${(2 * k).toFixed(5)} * c); const lit = Math.min(1, ${by} * g.lit * (q0 * Math.sqrt(q0) - ${(((1 - k) / (1 + k)) ** 3).toFixed(5)}) * ${(1 / (1 - ((1 - k) / (1 + k)) ** 3)).toFixed(5)});`]];
exports.NOW = NOW;
exports.LAWS = { side: [[NOW, 'const lit = g.lit * (c >= 0.7 ? 1 : c <= -0.1 ? 0 : smooth((c + 0.1) / 0.8));']], was: [[NOW, 'const lit = g.lit;']], thrown20: thrown(0.2), thrown35: thrown(0.35), thrown50: thrown(0.5) };
// (...and so much of its strength: `35x85`, thrown 0.35 forward, 85 in 100 of it.)
for (const k of [35, 42, 50]) for (const by of [100, 90, 80, 70, 55]) exports.LAWS[`${k}x${by}`] = thrown(k / 100, by / 100);
