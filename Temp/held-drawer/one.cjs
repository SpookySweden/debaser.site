/*
 * HOLD THE DRAWER's bench: the site's own engine, flown down to a world; the ground's drawing alone is timed, by the machine's own clock. Every tenth picture comes right after a great clearing of memory
 * (`--expose-gc`): does it take as long as its neighbours?     `slow` the clearing; `free` whether the ground last drawn can be cleared away once its world, or its galaxy, is let go.
 */
'use strict';
const K = require('../worlds-let-go/kit.cjs');
const at = (l, f) => { const s = [...l].sort((a, b) => a - b); return s[Math.min(s.length - 1, Math.floor(s.length * f))]; };
const turn = () => new Promise((r) => setTimeout(r, 0));

/** The way down, twice (the first is for the engine to learn our code by): how long a picture after a clearing takes, beside the others. */
async function slow({ which, plants }) {
  const p = await K.open({ which, plants, W: 600, H: 323 }), draws = p.G.terrainDraw;
  let ms = 0;
  p.G.terrainDraw = (...a) => { const from = performance.now(); try { return draws(...a); } finally { ms += performance.now() - from; } };
  const list = K.worldsOf(p, 2), after = [], others = [];
  for (const [n, one] of [list[0], list[1], list[0], list[1]].entries()) {
    let k = 0, cleared = false;
    K.visit(p, one, { look: 30, low: 0.02, each: (part) => {
      // (Not the four after one either: what was thrown away is learnt again in them.)
      if (part === 'down' && n >= 2) { if (cleared) after.push(ms); else if (k % 10 > 4) others.push(ms); }
      ms = 0; k += 1; cleared = false;
      if (part === 'down' && n >= 1 && k % 10 === 0) { global.gc(); cleared = true; }
    } });
  }
  return { after: at(after, 0.5), others: at(others, 0.5), n: after.length };
}

/** The ground last drawn, its world let go and nothing drawn since: is it still held? `left`: the whole galaxy left, for another sky. */
async function free({ which, plants, left }) {
  const p = await K.open({ which, plants: [['let-go.ts', 'bytes: 40_000_000', 'bytes: 0'], ...plants] }), ts = p.g.terrain, I = p.L('starfieldplus/terrain/index.ts');
  const list = K.worldsOf(p, 1);
  K.visit(p, list[0], { look: 30, low: 0.1 });
  const key = p.drawn.key, ground = new WeakRef(ts.seen.get(key).tiles.roots[0]);
  p.drawn.view = undefined;
  if (left) { const other = { ...ts, worlds: new Map(), seen: new Map(), made: undefined, madeDetail: undefined, followed: new Set(), rest: undefined, gone: undefined }; for (let n = 0; n < 400; n += 1) I.keepWorlds(other, [], null, true, 0); }
  else for (let n = 0; n < 40; n += 1) I.keepWorlds(ts, p.g.systems, null, true, 0);
  const went = !ts.seen.has(key);
  for (let n = 0; n < 4; n += 1) { await turn(); global.gc(); }
  return { went, held: ground.deref() !== undefined };
}
module.exports = { slow, free };
