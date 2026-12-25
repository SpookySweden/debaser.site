// The film: falling from depth 1 to depth 5 past a rope (12 s), then once round it (8 s). Each frame by itself, so any number of hands can share them. node film.cjs <folder> <hand> <hands> [frames 300] [only n]
// What goes from depth to depth: the finer patch comes in from its middle out as the coarser one goes, both the same matter; every scale runs straight between the depths, none is read from the picture.
"use strict";
const fs = require("fs"), P = require("./png.cjs"), { scene, see, viewOf, WHERE, N } = require("./lay.cjs"), O = require("./over.cjs"), L = require("./lights.cjs"), [, , out, me, hands, all = 300, only] = process.argv, FALL = 0.6, where = WHERE.film; fs.mkdirSync(out, { recursive: true });
const ease = (t) => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); }, places = where.places;
const todo = []; for (let f = 0; f < +all; f++) if (only !== undefined ? f === +only : f % +hands === +me) todo.push(f); let ms = 0;
for (const f of todo) {
  const u = f / (+all - 1), fall = Math.min(1, u / FALL), g = fall < 0.08 ? (fall * fall) / 0.16 : fall > 0.92 ? 0.92 - (1 - fall) ** 2 / 0.16 : fall - 0.04, depth = 1 + 4 * (g / 0.92), turn = 40 * fall - 40 + 360 * ease((u - FALL) / (1 - FALL)), t0 = performance.now();
  const low = Math.min(5, Math.floor(depth)), part = depth - low, share = low < 5 ? ease((part - 0.3) / 0.5) : 0, view = viewOf(5, { turn, size: N.sizeAt(depth), where: { ...where, aside: [0, 0] } }); view.depth = depth;
  // (As many galaxies as the original of a depth has: none till depth 3, most at 4, few at 5.)
  const deal = depth <= 3 ? 0 : depth <= 4 ? 1 : 1 - 0.88 * (depth - 4), list = share <= 0 ? [{ scene: scene(low, places.slice(0, low)) }] : share >= 1 ? [{ scene: scene(low + 1, places.slice(0, low + 1)) }] : [{ scene: scene(low, places.slice(0, low)), share }, { scene: scene(low + 1, places.slice(0, low + 1)), share }];
  const s = see(view, list, { some: Math.max(0, deal) }), p = O.paint(depth, s, L.at(depth)); ms += performance.now() - t0; P.write(`${out}/${String(f).padStart(4, "0")}.png`, P.scale(p, 3));
}
console.log(`hand ${me}: ${todo.length} frames, ${(ms / todo.length / 1000).toFixed(2)} s each`);
