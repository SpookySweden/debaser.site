// The valley's own land (Temp/valley/land.cjs) as things-made.ts asks for one (`Land`): so the sums can be held beside the bench tool's lists on the same ground, with the same dice.
module.exports = function valleyLand(R, land) {
  const { TO, BANK } = R, K = [0, 0, 0, 0, 0];
  return { seed: land.seed, life: land.W.life, sand: land.W.sand, area: 1, ground: (x, y, o) => land.ground(x, y, o), matter: (x, y, o) => land.matter(x, y, o), high: (x, y) => land.high(x, y),
    water(x, y) { const c = land.channel(x, y); return c.reach < 0 ? null : { ws: c.ws, river: c.reach === 0 }; }, beside(x, y, e, n) { TO[0] = x + e; TO[1] = y + n; }, out(x, y) { TO[0] = x; TO[1] = y; }, into(x, y) { TO[0] = x; TO[1] = y; },
    rolled: land.L.rolled, trees: [], reaches: land.L.reaches.map((r, k) => ({ own: k, long: r.P.length - 1 })), bank(k, s, up, side) { if (!land.bank(k, s, up, side, K)) return false; for (let c = 0; c < 5; c += 1) BANK[c] = K[c]; return true; } };
};
