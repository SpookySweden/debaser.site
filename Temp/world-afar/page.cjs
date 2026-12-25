// THE PAGE'S OWN THREAD over the prepared world, from afar: `open()` as Temp/fly-the-land/see.cjs gives it, and three things more to ask: `far` (so many cells of radius, at rest), `ball` (how it stood), `slow` (what the page's thread needs).
//   node Temp/world-afar/page.cjs [cells,...]     pictures into Temp/world-afar/out/page-<cells>.png
const fs = require('node:fs'), path = require('node:path'), C = require('../check-fly-the-land.cjs'), see = require('../fly-the-land/see.cjs'), L = require('./lib.cjs'), { png } = require('../world-ladder/lib.cjs');
const MORE = `
  async far({ cells, turn = 0 }) { const s = await seen(); let state = null; const h = S.LAND.hand, own = h.step; h.step = (...a) => (state = own(...a)); step(); h.step = own;
    const [{ radiusOf, visitDistance }, { galaxyValues }] = await Promise.all(['starfieldplus/framing', 'cyclical/dive'].map((n) => import('./backdrops/' + n + '.js'))), g = state.galaxy, v = g.visit, gv = galaxyValues(state, parseValues(CYCLICAL_DEF, {})), room = Number.isNaN(g.aim.r) ? Math.min(g.w, g.h) / 2 : g.aim.r;
    if (turn) { v.yaw = (v.yaw ?? 0) + turn; v.turned = (v.turned ?? 0) + Math.abs(turn); } v.terrain = null; v.arrive = 1; const to = (D) => { v.zoom = v.shown = (D * radiusOf(g, v, gv)) / Math.max(1e-9, visitDistance(g, v, gv, room, 1)); }; for (let k = 0; k < 40; k += 1) { to(5); step(2); await rest(0); if (Math.abs(Math.hypot(...s.afar.d.at) - 5) < 0.02 && Math.abs(s.afar.d.cy - first.h / 2) < 2) break; } // (until the ground's camera has let go)
    for (let k = 0; k < 9; k += 1) { const { cell } = s.afar.d; to(Math.sqrt(1 + 1 / (cells * cell) ** 2)); step(2); await rest(0); } return { r: s.afar.r, zoom: v.zoom, away: Math.hypot(...s.afar.d.at), cx: s.afar.d.cx, cy: s.afar.d.cy }; },
  /** The colour it would be a point of just now. */ async point() { let its = null; const h = S.LAND.hand, own = h.small; h.small = (w, v) => { if (w) its = w; return own(w, v); }; step(); h.small = own; const c = h.ink(its); return c === null ? null : [c & 255, (c >>> 8) & 255, (c >>> 16) & 255]; },
  /** A planted fault: the page doesn't know the point's own colour. */ async blind() { S.LAND.hand.ink = () => null; return true; },
  async ball() { const s = await seen(), a = s.afar; return a === null ? null : { ...a.d, r: a.r, away: Math.hypot(...a.d.at), look: { ...a.look, ink: [], grown: [], matters: [] } }; },
  async say() {`;
const open = async (o = {}) => { const b = o.B ?? await C.browser(), text = fs.readFileSync(path.join(__dirname, '../fly-the-land/on.js'), 'utf8').replace('\n  async say() {', () => MORE); const T = await see.open({ ...o, B: { newPage: async () => { const p = await b.newPage(); await p.route('**/on.js', (r) => r.fulfill({ contentType: 'text/javascript', body: text })); return p; } } }), close = T.close; T.browser = b; T.close = async () => { await close(); T.server.close(); if (!o.B) await b.close(); }; return T; };
module.exports = { open };
if (require.main === module) (async () => {
  const T = await open(), t0 = Date.now(), at = () => `${((Date.now() - t0) / 1000).toFixed(1)} s`; const r = await T.ask('ready'); console.log('ready', r.land, r.words, r.failed, at());
  for (const cells of (process.argv[2] ?? '150,60,41,39,20,10,4,2.4').split(',').map(Number)) { const f = await T.ask('far', { cells }), s = await T.ask('steps', { n: 4 }); png(path.join(L.OUT, `page-${cells}.png`), await T.cells(), T.w, T.h); console.log(cells, JSON.stringify(f), s.failed, s.words.at(-1), at()); }
  console.log(T.wrong.slice(0, 5)); await T.close(); process.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });
