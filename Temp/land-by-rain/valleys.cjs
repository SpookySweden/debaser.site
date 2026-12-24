// VALLEYS SEEN FROM THE GROUND: from standing height beside a river (stand.cjs's own places), four ways round, in the site's own drawing: does a side valley lie there with one side in light and one in shade, at a tenth of the picture or more?
//   node Temp/land-by-rain/valleys.cjs [--kind temperate --nth 3] [--who new,old] [--plants]
// A row of the picture is read from left to right by the heights it hits: a VALLEY is a floor with a shoulder on either hand DEEP over it at the least, its SIDES the way from floor to shoulder. Lit and shaded: the light the drawing itself gave those samples (globe.ts sTv: one is one ink lighter), the two sides' means LIGHTS apart.
// (The sun stands at 0.62: from there down the light goes evenly over gentle slopes, `terrain/nightlight.ts` EVEN_FROM, on main since 2026-12-24, and the same valleys are fainter: at 0.5 they are seen at 13 of 18 places, not 17.)
// And THE RIVER ITSELF: over the ground straight across it, a flat floor, and to both hands a side that rises SIDE within ACROSS.
const { withLand, readBy, bench } = require('./view.cjs'); const { places, turned, step } = require('./stand.cjs');
const DEEP = 0.03, LIGHTS = 0.7, SIDE = 0.05, ACROSS = 0.03, W = 480, H = 270, AWAY = 1.003;
/** How many dots of a picture's height such valleys are to be seen on, each side a twentieth of its width at the least and both together under two thirds of it (what is wider is the lie of the whole land). */
function tall(probe) {
  const { sH, sHit, sTv, PROBE_AT } = probe; const { GW, SN } = PROBE_AT; const GH = Math.floor(H / SN); const LEAST = W / 20 / SN, MOST = (W * 2) / 3 / SN; let rows = 0;
  /** The shoulder on one hand: the highest place before the ground falls again by half as much as a valley is deep. */
  const shoulder = (run, f, by) => { let top = f; for (let k = f + by; k >= 0 && k < run.length; k += by) { const h = sH[run[k]]; if (h > sH[run[top]]) top = k; else if (h < sH[run[top]] - DEEP / 2 || h < sH[run[f]]) break; } return top; };
  const has = (run) => { for (let f = 2; f < run.length - 2; f += 1) { const h = sH[run[f]]; if (h > sH[run[f - 1]] || h > sH[run[f + 1]]) continue; const l = shoulder(run, f, -1), r = shoulder(run, f, 1); if (sH[run[l]] - h < DEEP || sH[run[r]] - h < DEEP || f - l < LEAST || r - f < LEAST || r - l > MOST) continue; let lit = 0, dark = 0; for (let k = l; k < f; k += 1) lit += sTv[run[k]] / (f - l); for (let k = f + 1; k <= r; k += 1) dark += sTv[run[k]] / (r - f); if (Math.abs(lit - dark) >= LIGHTS) return true; } return false; };
  for (let y = 0; y < GH; y += 1) { const run = []; for (let x = 0; x <= GW; x += 1) { const s = y * GW + x; if (x < GW && sHit[s]) run.push(s); else { if (run.length > 4 && has(run)) { rows += 1; run.length = 0; break; } run.length = 0; } } }
  return rows * SN;
}
/** Every place of one world: [how tall its side valleys stand in the best of four pictures, whether the river there has a floor and two sides]. */
function look(L, land, { kind, nth, who = 'new', many = 3 }) {
  const out = []; for (const at of ['side', 'valley']) for (const p of places(L, land, at, many)) {
    for (const n of L.live.wantedAt(p.g, AWAY - 1, 1.6)) L.pieces.whole(L.pieces.pieceSteps(land, n)); let best = 0;
    readBy(L, who === 'new' ? land : null); for (let a = 0; a < 4; a += 1) bench.fly(L, { kind, nth, path: 'still', frames: 1, away: AWAY, over: { g: p.g, t: turned(p.g, p.t, (a * Math.PI) / 2) }, clouds: false, W, H, sunHigh: 0.62 }, (f) => { best = Math.max(best, tall(f.probe)); });
    const across = turned(p.g, p.t, Math.PI / 2); const h = (d) => { const q = step(p.g, across, d); if (who === 'new') { L.ground.groundAt(land, ...q, 0.0009); return L.TL.UNDER[0]; } return L.T.sample(land.w, ...q, 0.0009, false); };
    let low = Infinity; for (let d = -0.004; d <= 0.004; d += 0.0005) low = Math.min(low, h(d)); const rises = [-1, 1].map((s) => { let m = 0; for (let d = 0.002; d <= ACROSS; d += 0.001) m = Math.max(m, h(s * d) - low); return m; }); let floor = 0; for (let d = -0.012; d <= 0.012; d += 0.0005) if (h(d) - low < 0.012) floor += 0.0005;
    out.push({ at, wide: best, rises, floor });
  } return out;
}
module.exports = { look, H, SIDE };
if (require.main === module) { const args = process.argv.slice(2); const opt = (n, d) => { const i = args.indexOf(`--${n}`); return i < 0 ? d : args[i + 1]; }; const kind = opt('kind', 'temperate'), nth = +opt('nth', 3); const L = withLand(); L.FIN.READ.on = true; const { w } = bench.worldOf(L, kind, nth); const land = L.pieces.makeLand(w); land.world = L.pieces.whole(L.pieces.worldSteps(w)); for (const who of opt('who', 'new,old').split(',')) for (const r of look(L, land, { kind, nth, who })) console.log(`${kind} ${nth} ${who} ${r.at.padEnd(6)} lit-and-shaded valleys over ${r.wide} dots of ${H}; the river's sides ${r.rises.map((v) => v.toFixed(3))}, floor ${r.floor.toFixed(4)}`); }
