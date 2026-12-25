/*
 * FROM THE ROPE TO ONE GALAXY (`cyclical/toward-*.ts`, `TOWARD.on`, off unless the address ends in ?journey=toward), in plain node, cycle 456 (runs) and 480 (the page):
 *  strands: 40 galaxies by dice, half anywhere in the room (so mostly in hollows), half in the matter: at 3.9 million light-years strands from at least two sides run to each;
 *  matter: cloth, haze and falling gas, as they are laid into the picture, together within a tenth of what the run has there;
 *  off: with the switch off the page's own pictures, cell for cell, and no file of this is fetched;
 *  way: every roll from zoom 24 to the galaxy whole, in and out: it is never more than 1.25 cells from its place, no roll narrows by more than 1.25, no picture has under a third or over three times the light of the one before, none is over 90 in 100 black but the last few.
 *   node Temp/check-omega-toward.cjs [--only a,b] [--plant name] [--plants: each fault in turn]
 */
'use strict';
const { spawn } = require('node:child_process'), opt = (n, d = null) => { const i = process.argv.indexOf(`--${n}`); return i < 0 ? d : process.argv[i + 1]; };
const PLANTS = {
  nopull: ['strands:0:7', 'toward-pull.ts', 'const much = (mass * g) / top / (4 * Math.PI);', 'const much = (0 * mass * g) / top / (4 * Math.PI);'],
  twice: ['matter', 'toward-make.ts', 'CLOTH = { cold: HAZE.half,', 'CLOTH = { cold: 0 * HAZE.half,'],
  asked: ['off', 'toward-door.ts', 'DOOR = { far: null, wanted: false,', 'DOOR = { far: null, wanted: true,'],
  leap: ['way', 'toward-door.ts', 'export const mostNow = (state: CyclicalState): number => far()?.mostNow(state) ?? ZOOM.most;', 'export const mostNow = (state: CyclicalState): number => { void state; return ZOOM.most; };'],
  gone: ['way', 'toward-pane.ts', 'const share = towardShare(way);', 'const share = 0 * towardShare(way); pixels.fill(ground0(state));', 'let pane: Pane | null = null;', 'let pane: Pane | null = null;\nconst ground0 = (s: OmegaState): number => (s.cosmos.ground === 0 ? 0xff000000 : s.cosmos.ground);'],
};
const GROUPS = [['strands:0:14'], ['strands:14:27'], ['strands:27:40'], ['matter'], ['off'], ['way']];
const run = (args) => new Promise((done) => { let said = ''; const p = spawn(process.execPath, ['--max-old-space-size=3800', __filename, ...args]); p.stdout.on('data', (d) => { said += d; }); p.stderr.on('data', (d) => { said += d; }); p.on('close', (code) => done({ code, said })); });
/** Two at a time: each holds the web's runs. */
async function queue(list, each) { const todo = [...list]; await Promise.all([0, 1].map(async () => { for (let it = todo.shift(); it !== undefined; it = todo.shift()) await each(it); })); }
if (process.argv.includes('--plants')) (async () => { let red = 0; await queue(Object.keys(PLANTS), async (n) => { const { code, said } = await run(['--only', PLANTS[n][0], '--plant', n]), seen = code === 1 && /RED/.test(said) && !/Error/.test(said); if (!seen) red += 1; console.log(`  ${seen ? 'ok  ' : 'NOT SEEN'} ${n}: ${seen ? said.split('\n').filter((l) => /RED/.test(l)).map((l) => l.trim().slice(0, 170)).slice(0, 2).join(' | ') : said.slice(-500)}`); }); process.exit(red ? 1 : 0); })();
else if (opt('only') === null) (async () => { const t = Date.now(); let red = 0, sides = []; await queue(GROUPS, async (g) => { const { code, said } = await run(['--only', g.join()]); console.log(said.trimEnd()); if (code !== 0) red += 1; }); console.log(red ? 'RED' : `all of it holds (${Math.round((Date.now() - t) / 1000)} s)`); process.exit(red ? 1 : 0); })();
else {
  const plant = opt('plant'), P = plant === null ? null : PLANTS[plant], loaded = []; let red = 0; const ok = (t, s) => { if (!t) red += 1; console.log(`  ${t ? 'ok  ' : 'RED '} ${s}`); };
  const planted = (file, source) => { loaded.push(file.replace(/.*[\\/]/, '')); if (P !== null && file.replace(/\\/g, '/').endsWith(`/${P[1]}`)) for (let i = 2; i < P.length; i += 2) { if (!source.includes(P[i])) throw new Error(`the plant ${plant} finds nothing to change`); source = source.replace(P[i], P[i + 1]); } return source; };
  const does = {
    strands(from, to) { const V = require('./THE-VIEW/load.cjs'); V.engine(planted); const K = require('./ROPE-TO-GALAXY/kit.cjs'), Z = K.L('web-zoom.ts'), T = K.L('toward-pull.ts'), LY = T.MAP_WIDE.ly, c = K.chain({ at: [0.5, 0.25, 0], suns: 0, scale: 6e4 }, 1), dice = V.random(4021), whole = c.runs[1], top = c.gs.at(-1), few = [];
      const places = Array.from({ length: 40 }, (_, i) => { const room = [dice(), dice() * 0.5, dice() * 0.5 - 0.25], j = Math.floor(dice() * whole.count) * 4; return i % 2 ? room : [0, 1, 2].map((q) => whole.dots[j + q] + whole.middle[q]); });
      const sides = []; for (let n = +from; n < +to; n += 1) { const at = places[n]; let above = whole; c.law.pull = T.pullOf(at, 1.3e12, 6e4, top); for (let k = 2; k <= 5; k += 1) above = Z.nearer(c.law, above, at, 0.68 * K.wideOf(k), c.gs, 260000, [64, 64, 64], true);
        // (By direction, where its matter crosses the shell between 0.9 and 1.7 million light-years, and whether as much of it goes on between 0.35 and 0.9: a side is a patch of sky 40 degrees wide with over three times its even share of what is there, and at least a hundredth of even matter.)
        const [out, inn] = [new Float64Array(400), new Float64Array(400)], ways = Array.from({ length: 400 }, (_, i) => { const z = 1 - (2 * i + 1) / 400, r = Math.sqrt(1 - z * z), a = i * 2.399963; return [r * Math.cos(a), r * Math.sin(a), z]; }), d = above.dots; let all = 0, all2 = 0;
        for (let i = 0; i < d.length; i += 4) { const r = Math.hypot(d[i], d[i + 1], d[i + 2]) * LY; if (r > 1.7e6 || r < 3.5e5) continue; const l = r > 9e5 ? out : inn; if (l === out) all += 1; else all2 += 1; for (let q = 0; q < 400; q += 1) if ((d[i] * ways[q][0] + d[i + 1] * ways[q][1] + d[i + 2] * ways[q][2]) * LY / r > 0.94) l[q] += 1; }
        const share = 0.03, got = []; for (const q of [...out.keys()].sort((a, b) => out[b] - out[a])) if (all > 0 && out[q] > 1.6 * share * all && all2 > 0 && inn[q] > 0.5 * share * all2 && got.every((g) => ways[g].reduce((s, v, i) => s + v * ways[q][i], 0) < 0.72)) got.push(q);
        sides.push(got.length); if (got.length < 2) few.push(`${n} (${n % 2 ? 'room' : 'matter'}: ${got.length} sides, ${all} and ${all2} dots)`); }
      ok(few.length === 0, `strands ${from} to ${to}: from at least two sides to every one of ${sides.length} galaxies (sides: ${sides.join(' ')})${few.length ? `; too few: ${few.slice(0, 4).join(', ')}${few.length > 4 ? ` and ${few.length - 4} more` : ''}` : ''}`); },
    matter() { const V = require('./THE-VIEW/load.cjs'); V.engine(planted); const K = require('./ROPE-TO-GALAXY/kit.cjs'), { places } = require('./WEAVE-PAGE/ten.cjs'), T = K.L('web-throw.ts'), M = K.L('toward-make.ts'), A = K.L('toward-halo.ts'), U = K.L('toward-pull.ts'), LY = U.MAP_WIDE.ly, one = U.EVEN * LY ** 3;
      const at = places()[1], suns = 1.3e12, c = K.chain({ at, suns: 0, scale: 6e4 }, 3), galaxy = { seed: 5974, suns, disc: 5.2e4, up: [0, 0.6, -0.8], age: 'grown' }, step = M.makeToward(() => ({ law: c.law, gs: c.gs, steps: c.gs.length - 1, runs: c.runs, pin: 1, at })), asked = { key: 'a', pin: 1, galaxy, scale: 6e4, minute: 27, until: 27, w: 384, h: 216, lens: 0.5, off: [0, 0], wides: [3e6] };
      let k = 0; for (; k < 60 && (M.MADE_OF.now === null || M.MADE_OF.now.ground === null || M.MADE_OF.now.leaves.some((l) => l.k === 5)); k += 1) step(asked); const its = M.MADE_OF.now, edge = A.edgeOf(suns) / LY, P = K.wideOf(5);
      // (Laid by the page's own thrower, all of the ball at once and from so far that nothing is nearer: one slice, no heap dimming another. So the sum over the cells is matter.)
      Object.assign(T.THROW, { slices: 1, haze: 1e12, half: 1.5, most: 1.5, first: 1.5 }); const w = 384, h = 384, lens = 0.004, wide = 1.7 * P, room = K.L('web-weave.ts').newWeaveRoom(256);
      const laid = (o) => { const into = T.slicesOf(room, w, h), lit = new Float32Array(w * h * 4), far = new Float32Array(w * h), size = wide / 2 / lens; T.throwWoven(its.held[5], into, { at: [0, 0, -size], middle: [0, 0, 0], ball: 0, ...o }, { right: [1, 0, 0], down: [0, 1, 0], ahead: [0, 0, 1], lens, size, w, h, depth: 5, fine: 1 }, 1, [0, 0, 1], 6); into.put(lit, far); let s = 0; for (let i = 0; i < lit.length; i += 4) s += lit[i]; return s; };
      const run = laid({}), cloth = laid({ ball: -edge, ...M.CLOTH }), by = run / (() => { let s = 0; const d = its.near.dots; for (let i = 0; i < d.length; i += 4) if (Math.hypot(d[i], d[i + 1], d[i + 2]) < 0.68 * P) s += its.near.d ** 3; return s; })();
      let haze = 0; for (let i = 0; i < its.haze.at.length; i += 4) haze += its.haze.at[i + 3] * A.clothAt(Math.hypot(...its.haze.at.subarray(i, i + 3)), edge); let gas = 0; for (let i = 6; i < its.halo.gas.length; i += 7) gas += its.halo.gas[i] / one; const lost = its.halo.inside[1] / one, parts = [cloth / run, (haze * by) / run, (gas * by) / run, (lost * by) / run], all = parts.reduce((a, b) => a + b);
      ok(Math.abs(all - 1) < 0.1, `matter: cloth ${parts[0].toFixed(3)}, haze ${parts[1].toFixed(3)}, falling gas ${parts[2].toFixed(3)}, hot or used up about the galaxy ${parts[3].toFixed(3)}: together ${all.toFixed(3)} of all there is`); },
  };
  module.exports = { does, ok };
  (async () => { for (const n of opt('only').split(',')) { const [name, ...rest] = n.split(':'); const it = does[name] ?? require('./ROPE-TO-GALAXY/check-page.cjs')[name]; await it(...(does[name] ? rest : [{ ok, planted: P === null ? null : planted, loaded, note: planted }])); } process.exit(red ? 1 : 0); })();
}
