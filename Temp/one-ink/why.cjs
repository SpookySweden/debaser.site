// Of what the rest is made: the two drawings with one cause at a time taken away. node Temp/one-ink/why.cjs
const C = require('./compose.cjs'), d = C.read('home-four-noon'), { I } = C, way = 0.5, T = I.inksFor(0.4, way);
const G = d.ground.at, M = d.map.at, N = d.W * d.H * d.ss * d.ss, a = C.lay(d, 'ground', { way }), b = C.lay(d, 'map', { way });
const say = (n, x, y) => console.log(n.padEnd(58), JSON.stringify(C.apart(d, x, y)));
say('as they are', a, b);
const only = (f) => { const x = a.slice(); for (let i = 0; i < N; i += 1) if (!f(i)) x[i * 3] = -1; return x; };
say('only where the map says meadow and the ground no water', only((i) => M[i * 14] === 3 && G[i * 12] !== 12), b);
// The ground with every matter the meadow's mean: only light is left.
const D2 = { ...d, ground: { ...d.ground, at: G.slice() } }; const m = T.kinds.GRASS; for (let i = 0; i < N; i += 1) if (G[i * 12] >= 0 && G[i * 12] !== 12) { D2.ground.at[i * 12] = 5; for (let c = 0; c < 3; c += 1) D2.ground.at[i * 12 + 1 + c] = 1; }
const lightOnly = C.lay(D2, 'ground', { way, matters: (t) => ({ ...t.matters, GRASS: m }) }); const x2 = lightOnly.slice(); for (let i = 0; i < N; i += 1) if (M[i * 14] !== 3 || G[i * 12] === 12) x2[i * 3] = -1; say('the same, every matter one ink: the light alone', x2, b);
// The map with the ground's light: what lies where alone.
const D3 = { ...d, map: { ...d.map, at: M.slice() } }; for (let i = 0; i < N; i += 1) if (G[i * 12] >= 0 && M[i * 14] >= 0) { D3.map.at[i * 14 + 1] = G[i * 12 + 5] / 1.22; D3.map.at[i * 14 + 2] = (G[i * 12 + 4] - 0.55) / 0.45; }
say('meadow, both the ground’s light: what lies where alone', only((i) => M[i * 14] === 3 && G[i * 12] !== 12), C.lay(D3, 'map', { way }));
