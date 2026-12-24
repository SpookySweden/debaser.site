// Several windows on one world, on a clock of their own: each with the hand's helper as the site runs it, all with one store in memory, their news as late as you like.
const { worldOf, TERRAIN } = require('./lib.cjs');
const path = require('node:path');
/** `slow`: no timer of a helper's comes sooner than that (ms); `look`: how long each look at the clock takes (ms). `late(from, to)`: how many ms later window `to` hears window `from`. */
function sea(H, { kind = 'temperate', nth = 10, late = () => 50, slow = 0, look = 0.01, w = worldOf(H, kind, nth), net = null } = {}) {
  const P = H.of(path.join(TERRAIN, 'rivers.ts')); if (net === null) { net = P.makeRivers(w); P.bakeRiversSome(net, Infinity); }
  const data = { ...net }; delete data.world; delete data.noise;
  // (From a morning of this winter on; every look at the clock takes a little, so that long work comes in slices as it does on a real one.)
  let clock = 1000; const EPOCH = 1.7981e12; const due = [];
  const wait = (f, ms) => void due.push({ at: clock + Math.max(0, ms), f, n: due.length });
  const all = H.store.memoryStore(late, wait);
  const S = { w, net: data, all, now: () => clock, step: () => Math.floor(((EPOCH + clock) * 90) / 1000), windows: [] };
  S.until = async (t) => { for (;;) { await new Promise((r) => setImmediate(r)); let n = -1; for (let k = 0; k < due.length; k += 1) if (due[k].at <= t && (n < 0 || due[k].at < due[n].at)) n = k; if (n < 0) break; const [d] = due.splice(n, 1); clock = Math.max(clock, d.at); d.f(); } clock = Math.max(clock, t); };
  S.for = (ms) => S.until(clock + ms);
  S.pending = () => due.length;
  /** The middle of a stretch of dry land about five tiles wide, green all over if asked: [face, x, y]. */
  const g = H.ground.groundsOf(w, net);
  S.dry = (green = false) => { const { places: P2 } = H; for (let n = 0; n < 4000; n += 1) { const f = n % 6, i = 100 + ((n * 733) % 1840), j = 100 + ((n * 1289) % 1840); const good = [[0, 0], [2, 0], [-2, 0], [0, 2], [0, -2]].every(([a, b]) => { const q = g(P2.keyOf(f, i + a, j + b)); return q.water.every((v) => v === 0) && q.ice.every((v) => v === 0) && q.top.every((v) => v > 0) && (!green || (q.green.every((v) => v > 400) && q.soil.every((v) => v > 1000))); }); if (good) return [f, i * 16 + 8, j * 16 + 8]; } throw new Error('no dry land'); };
  /** The steepest of the first forty such stretches: water runs off it. */
  S.hill = () => { const { places: P2 } = H; let best = null, most = -1; for (let n = 0, found = 0; n < 4000 && found < 40; n += 1) { const f = n % 6, i = 100 + ((n * 733) % 1840), j = 100 + ((n * 1289) % 1840); const five = [[0, 0], [2, 0], [-2, 0], [0, 2], [0, -2]].map(([a, b]) => g(P2.keyOf(f, i + a, j + b))); if (!five.every((q) => q.water.every((v) => v === 0) && q.ice.every((v) => v === 0) && q.top.every((v) => v > 0))) continue; found += 1; const steep = Math.hypot(five[1].top[136] - five[2].top[136], five[3].top[136] - five[4].top[136]); if (steep > most) { most = steep; best = [f, i * 16 + 8, j * 16 + 8]; } } S.steep = most / 64; return best; };
  /** Till these windows stand at the same step (a step is 11 ms, and each has its own beat): their lands can be laid beside each other then. */
  S.level = async (...ws) => { for (let n = 0; n < 400; n += 1) { const ats = ws.map((x) => x.held().sees.at); if (new Set(ats).size === 1 || ws.every((x) => x.land().awake.length === 0)) return true; await S.for(1.5); } return false; };
  S.open = (who = 1, store = all.open(who)) => {
    const me = { got: new Map(), eased: [], state: null, failed: null, peek: {}, store, first: null };
    const say = (m) => {
      if (m.type === 'state') { me.state = m; return; }
      if (m.type === 'failed') { me.failed = m.message; return; }
      const list = []; m.keys.forEach((key, n) => list.push({ key, rise: m.rise.slice(n * 256, n * 256 + 256), kind: m.kind.slice(n * 256, n * 256 + 256), eased: m.eased[n] === 1 }));
      me.first ??= list; me.hear?.(list, me.got); for (const l of list) me.got.set(l.key, l);
      wait(() => me.tell({ type: 'seen' }), 5);
    };
    const tell = H.helper.makeHand(say, { now: () => (clock += look), wait: (f, ms) => wait(f, Math.max(ms, slow)), shared: () => EPOCH + clock }, store, me.peek);
    me.tell = tell; tell({ type: 'world', world: w, net: data });
    me.land = () => me.peek.worlds.get(w.key).sees.land; me.held = () => me.peek.worlds.get(w.key);
    me.print = () => H.land.fingerprint(me.land());
    /** A hand held for `ms` from (x, y) of a face to (x + dx, y + dy), told every 16 ms as a picture does. */
    me.pour = async (what, face, x, y, ms, { dx = 0, dy = 0, width = 12, take = false } = {}) => { for (let t = 0; t < ms; t += 16) { const px = Math.round(x + (dx * t) / ms), py = Math.round(y + (dy * t) / ms); tell({ type: 'hold', hand: { what, key: H.places.keyOf(face, px >> 4, py >> 4), x: px & 15, y: py & 15, width, take } }); await S.for(16); } tell({ type: 'hold', hand: null }); };
    /** The same along a curve: `at(t)` says where, t from 0 to 1. */
    me.draw = async (what, face, at, ms, { width = 12, take = false } = {}) => { for (let t = 0; t < ms; t += 16) { const [px, py] = at(t / ms).map(Math.round); tell({ type: 'hold', hand: { what, key: H.places.keyOf(face, px >> 4, py >> 4), x: px & 15, y: py & 15, width, take } }); await S.for(16); } tell({ type: 'hold', hand: null }); };
    S.windows.push(me); return me;
  };
  return S;
}
/** How many places of what a window was told are water that was not. */
const water = (looks) => [...looks].reduce((n, l) => n + l.kind.filter((k) => k === 3).length, 0);
module.exports = { sea, water };
