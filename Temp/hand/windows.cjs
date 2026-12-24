// Several windows on one world, on a clock of their own: each with the hand's helper as the site runs it, all with one store in memory, their news as late as you like.
const { worldOf, TERRAIN } = require('./lib.cjs');
const path = require('node:path');
/** `late(from, to)`: how many ms later window `to` hears window `from`. */
function sea(H, { kind = 'temperate', nth = 10, late = () => 50, w = worldOf(H, kind, nth), net = null } = {}) {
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
  S.open = (who = 1, store = all.open(who)) => {
    const me = { got: new Map(), eased: [], state: null, failed: null, peek: {}, store, first: null };
    const say = (m) => {
      if (m.type === 'state') { me.state = m; return; }
      if (m.type === 'failed') { me.failed = m.message; return; }
      const list = []; m.keys.forEach((key, n) => list.push({ key, rise: m.rise.slice(n * 256, n * 256 + 256), kind: m.kind.slice(n * 256, n * 256 + 256), eased: m.eased[n] === 1 }));
      me.first ??= list; me.hear?.(list, me.got); for (const l of list) me.got.set(l.key, l);
      wait(() => me.tell({ type: 'seen' }), 5);
    };
    const tell = H.helper.makeHand(say, { now: () => (clock += 0.01), wait, shared: () => EPOCH + clock }, store, me.peek);
    me.tell = tell; tell({ type: 'world', world: w, net: data });
    me.land = () => me.peek.worlds.get(w.key).sees.land; me.held = () => me.peek.worlds.get(w.key);
    me.print = () => H.land.fingerprint(me.land());
    /** A hand held for `ms` from (x, y) of a face to (x + dx, y + dy), told every 16 ms as a picture does. */
    me.pour = async (what, face, x, y, ms, { dx = 0, dy = 0, width = 12, take = false } = {}) => { for (let t = 0; t < ms; t += 16) { const px = Math.round(x + (dx * t) / ms), py = Math.round(y + (dy * t) / ms); tell({ type: 'hold', hand: { what, key: H.places.keyOf(face, px >> 4, py >> 4), x: px & 15, y: py & 15, width, take } }); await S.for(16); } tell({ type: 'hold', hand: null }); };
    S.windows.push(me); return me;
  };
  return S;
}
module.exports = { sea };
