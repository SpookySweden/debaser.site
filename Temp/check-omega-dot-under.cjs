/*
 * THE GALAXY UNDER THE HAND (`cyclical/sim.ts` `dotUnder`): sought at every picture while a hand rests on the map, among all there are. The quick search answers as the plain one does, everywhere.
 *   1 the same dot, or none, at thousands of places: three universes, from the web's first hour to its meetings and its last, five zooms, near and far reach, across the seams of the world
 * (How much quicker it is only a ride says: asked again and again in a row both take the same, 0.17 ms; once in each picture, as the map does, the plain one took 2 on the laptop: `map-at-rest/mouse.cjs`.)
 * Run: node Temp/check-omega-dot-under.cjs [--only 1] [--plants]
 */
'use strict';
const assert = require('node:assert/strict'), { spawnSync } = require('node:child_process'), path = require('node:path'), L = require('./THE-VIEW/load.cjs');
const argv = process.argv.slice(2), plant = argv.includes('--plant') ? argv[argv.indexOf('--plant') + 1] : null;
// (Its first line stands in the file twice: by the words above it, which are there once.)
const HERE = '// (Asked at every picture while a hand rests on the map', FROM = "  const flags = MEET.on ? (pairsAt(state)?.flags ?? null) : null;\n", TILL = "    if (d < bestD) {\n      best = i;\n      bestD = d;";
/** As it was: each galaxy's meeting asked for by itself, each way worked out in full. */
const PLAIN = "  for (let i = 0; i < state.cycle.matter.n; i += 1) {\n    if (rails.matterIn[i] === 1 || (MEET.on && oneWith(state, i) !== i)) continue;\n    const met = MEET.on && inMeeting(state, i) ? dotAt(state, i, env) : null;\n    const d = met !== null ? Math.hypot(met.x - x, met.y - y) : Math.hypot(nearOn(rails.matterX[i] - at.x, W), nearOn(rails.matterY[i] - at.y, H)) * view.s;\n";
const PLANTS = { seam: ['const dx = nearOn(rails.matterX[i] - at.x, W);', 'const dx = rails.matterX[i] - at.x;'], far: ['if (Math.abs(dx) * view.s >= bestD) continue;', 'if (Math.abs(dx) * view.s >= bestD * 0.7) continue;'], alone: ['if (flags !== null && flags[i] !== 0) {', 'if (flags !== null && flags[i] === 9) {'], taken: ['    if (rails.matterIn[i] === 1) continue;\n    let d: number;', '    let d: number;'] };
const edit = (plain) => (file, text) => { if (!file.replace(/\\/g, '/').endsWith('cyclical/sim.ts')) return text; text = text.replace(/\r\n/g, '\n'); const own = text.indexOf(HERE), a = text.indexOf(FROM, own), b = text.indexOf(TILL, a); if (own < 0 || text.indexOf(HERE, own + 1) >= 0 || a < 0 || b < 0 || b - a > 1500) throw new Error('the search is no longer where it was'); if (plain) return text.slice(0, a) + PLAIN + text.slice(b); if (plant) { const [x, y] = PLANTS[plant], at = text.indexOf(x, a); if (at < 0 || at > b) throw new Error(`the place of ${plant} is not there`); return text.slice(0, at) + y + text.slice(at + x.length); } return text; };
const SCENES = [[3950, 0.566], [3950, 0.2], [3927, 0.51], [3927, 0.83], [505, 0.35], [505, 0.68]], [w, h] = [600, 323];
const open = (own, N, f) => { const env = { w, h, pointer: null, solids: [], random: L.random(7), ground: 0 }, values = own.values({ minutes: 10 }); own.clock.now = own.moment(N, f, 10); const state = own.V.surveyEngine.init(env, values); own.V.surveyEngine.step(state, values, env); return { own, env, state: state.cosmos }; };
// (Each engine opens all its skies before the next is made: what it fetches late it must still find among its own files.)
const [quick, old] = [false, true].map((plain) => { const own = L.engine(edit(plain)), skies = SCENES.map(([N, f]) => open(own, N, f)), met = own.lib('cyclical/pair-map.ts').inMeeting; return { own, skies, met }; });
const claims = {
  1() {
    const rnd = L.random(5); let asked = 0, found = 0, met = 0, pairs = 0;
    for (const [k, [N, f]] of SCENES.entries()) {
      const [a, b] = [quick.skies[k], old.skies[k]], home = 1 / quick.own.spreadAt(f);
      // (A third of the places at galaxies that are meeting one another: few, and the search goes another way for them.)
      const meeting = Array.from({ length: a.state.cycle.matter.n }, (_, i) => i).filter((i) => old.met(b.state, i)); pairs += meeting.length;
      for (const z of [home, home * 1.4, home * 2.2, 2.5, 4]) for (let n = 0; n < 120; n += 1) {
        const cam = { x: n % 6 === 0 ? 0.002 : rnd(), y: n % 7 === 0 ? 0.499 : rnd() * 0.5, z, lift: 0 }; for (const one of [a, b]) { one.state.root.cam = { ...cam }; one.state.root.camTo = { ...cam }; }
        // (Half of them right at a galaxy, or nothing would be near for the small reach.)
        const m = a.state.cycle.matter.n, i = n % 3 === 0 && meeting.length ? meeting[Math.floor(rnd() * meeting.length)] : Math.floor(rnd() * m); if (n % 3 === 0 && meeting.length) { const { x: cx, y: cy } = { x: a.state.rails.matterX[i], y: a.state.rails.matterY[i] }; for (const one of [a, b]) { Object.assign(one.state.root.cam, { x: cx, y: cy }); Object.assign(one.state.root.camTo, { x: cx, y: cy }); } }
        const at = n % 2 || n % 3 === 0 ? a.own.S.dotAt(a.state, i, a.env) : null, x = at && at.x > 0 && at.x < w ? at.x + rnd() * 3 : rnd() * w, y = at && at.y > 0 && at.y < h ? at.y + rnd() * 3 : rnd() * h, reach = [3, 12, 40, 400][n % 4];
        const [p, q] = [a, b].map((one) => one.own.S.dotUnder(one.state, x, y, one.env, reach)); asked += 1; if (q >= 0) found += 1; if (q >= 0 && old.met(b.state, q)) met += 1;
        assert.equal(p, q, `universe ${N} at ${f}, zoom ${z.toFixed(2)}, place ${x.toFixed(1)} ${y.toFixed(1)}, reach ${reach}: galaxy ${p}, the plain search says ${q}`);
      }
    }
    assert.ok(found > asked / 2 && met >= 100, `only ${found} found, ${met} of them in a meeting (${pairs} there are in the six skies)`); return `${asked} places, the plain search's answer at each; ${found} a galaxy, ${met} of them in a meeting`;
  },
};
if (argv.includes('--plants')) { let missed = 0; for (const name of Object.keys(PLANTS)) { const run = spawnSync(process.execPath, [__filename, '--plant', name, '--only', '1'], { encoding: 'utf8' }), why = run.stdout.match(/^RED.*$/m); if (run.status === 0 || !why) missed += 1; console.log(`${run.status !== 0 && why ? 'caught' : 'MISSED'} ${name}: ${(why?.[0] ?? run.stderr.slice(-200)).slice(0, 170)}`); } process.exit(missed ? 1 : 0); }
let red = 0; for (const n of (argv.includes('--only') ? argv[argv.indexOf('--only') + 1] : '1').split(',')) { try { console.log(`ok  ${n}: ${claims[n]()}`); } catch (e) { red += 1; console.log(`RED ${n}: ${e.code === 'ERR_ASSERTION' ? e.message.split('\n')[0] : e.stack.split('\n').slice(0, 3).join(' | ')}`); } } process.exit(red ? 1 : 0);
