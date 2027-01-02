/**
 * EVERY SPECK A SUN, the bench: the real engine in Node, in a spiral galaxy, on the way to one of its suns, at 600 x 323, DETAIL HIGH, CYCLE 10, near-black ground. `stand(which, { on, root })`: young, middle or old (`Temp/NEAR-WAYS/cast`).
 *   T.off(ly)          so many light-years from the sun, at rest       T.go(n)   n sixtieths of a second, a picture each
 * On GitHub's computers, never on SERVER.
 */
const fs = require('node:fs'), path = require('node:path'), { load } = require('../SPARKLE/kit.cjs');
const MINUTE = { young: 21, middle: 28, old: 42 }, CYCLE = 420, LY = 23, [W, H] = [600, 323];
function stand(which, { on = false, root, w = W, h = H, minutes = 10, turn = 0.35, pitch = -0.1, times = false, lay = [], dials = {} } = {}) {
  let tick = 1e6, r = 1; const real = process.hrtime.bigint.bind(process.hrtime);
  performance.now = () => (tick += 0.001); Date.now = () => Math.round(tick); Math.random = () => ((r = (Math.imul(r, 1664525) + 1013904223) >>> 0) / 4294967296);
  globalThis.__ms = () => Number(real()) / 1e6; globalThis.__crowd = [];
  // (`times`: where the crowd's own time goes: the dust, the dealing, the laying down, and carrying the picture there and back.)
  const TIMED = times ? [['cyclical/any-sun.ts', '  k.begin();\n  k.sky(w, h);\n', '  const __t = [globalThis.__ms()];\n  k.begin();\n  k.sky(w, h);\n  __t.push(globalThis.__ms());\n', '  const picture = new Uint32Array(k', '  __t.push(globalThis.__ms());\n  const picture = new Uint32Array(k', '  k.lay(w, h);\n  pixels.set(picture);\n', '  __t.push(globalThis.__ms());\n  k.lay(w, h);\n  __t.push(globalThis.__ms());\n  pixels.set(picture);\n  __t.push(globalThis.__ms());\n  globalThis.__crowd.push([__t[1] - __t[0], __t[2] - __t[1], __t[4] - __t[3], __t[3] - __t[2] + __t[5] - __t[4]]);\n']] : [];
  const K = load(root, 'now', null, [...TIMED, ...lay]), { S, C, D, E } = K;
  let A = null; try { A = K.at('cyclical/any-sun'); A.ANY_SUN.on = on; } catch (e) { if (on) throw e; }
  const St = K.at('starfieldplus/sim'), Wh = K.at('starfieldplus/whereabouts'), who = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'NEAR-WAYS', 'cast', `${which}.json`), 'utf8'));
  globalThis.__debaserDriveSeen = {};
  let now = C.CYCLE_EPOCH + (CYCLE + MINUTE[which] / 60) * minutes * 60_000, seed = 7;
  S.CYCLICAL_CLOCK.now = () => now;
  const ground = E.pixel(3, 7, 5), values = { ...K.at('cyclical/looks').OMEGA_DEFAULT, minutes, detail: 'high', cell: 4, ...dials };
  const env = { w, h, pointer: null, solids: [], random: () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296), ground, still: false };
  const HL = K.at('starfieldplus/nebula/helper'), said = [], heard = []; let it = null, hand = null;
  HL.nebulaThread.start = () => { hand = HL.makeHelper((m) => heard.push(m), () => (tick += 0.001)); return (it = { onmessage: null, onerror: null, onmessageerror: null, postMessage: (m) => said.push(structuredClone(m)), terminate: () => { said.length = 0; it = null; } }); };
  const pump = () => { while (said.length > 0) hand.take(said.shift()); while (hand !== null && hand.more()) hand.goOn(); while (heard.length > 0 && it !== null) it.onmessage?.({ data: heard.shift() }); };
  const took = []; if (A !== null) { const draw = A.drawCrowd; A.drawCrowd = (...a) => { const t = real(); draw(...a); took.push(Number(real() - t) / 1e6); }; }
  const pixels = new Uint32Array(w * h), state = D.omegaEngine.init(env, values);
  D.omegaEngine.step(state, values, env); D.dive(state, who.dot, values, env);
  for (let k = 0; k < 2000 && state.rung !== 'galaxy'; k += 1) { tick += 1000 / 60; D.omegaEngine.step(state, values, env); }
  if (state.rung !== 'galaxy') throw new Error('never in the galaxy');
  /* (STILL_SUN=disc: another sun of the same galaxy, the one nearest the disc's middle from 20,000 to 30,000 light-years out; =giant: its most swollen.) */
  if (process.env.STILL_SUN) { const all = state.galaxy.systems.map((s, k) => ({ k, up: Math.abs(s.y) * LY, out: Math.hypot(s.x, s.z) * LY, size: K.at('starfieldplus/sun-now').sunHere(state.galaxy, k)?.size ?? 1 })); who.sun = (process.env.STILL_SUN === 'giant' ? all.sort((a, b) => b.size - a.size) : all.filter((s) => s.out > 2e4 && s.out < 3e4).sort((a, b) => a.up - b.up))[0].k; }
  const g = state.galaxy, gv = () => D.galaxyValues(state, values), sun = g.systems[who.sun], yaw = Math.atan2(-sun.x, -sun.z) + turn;
  const T = { K, A, D, Wh, g, who, sun, env, values, pixels, took, w, h, ground,
    draw() { pixels.fill(0); D.omegaEngine.render(state, values, pixels, K.palette, env); pump(); },
    step() { now += 1000 / 60; tick += 1000 / 60; D.omegaEngine.step(state, values, env); },
    far() { const c = Wh.galaxyCameraOf(g); return Math.hypot(c.x - sun.x, c.y - sun.y, c.z - sun.z) * LY; },
    /** Held at so many light-years off: the zoom is set, by what the last one came to. */
    hold(ly) { const v = g.visit, z = (v.shown * ly) / T.far(); Object.assign(v, { zoom: z, shown: z, yaw, pitch }); },
    off(ly, n = 90) { for (let k = 0; k < n; k += 1) { T.hold(ly); T.step(); if (k % 3 === 0 || k > n - 4) T.draw(); } },
    go(n) { for (let k = 0; k < n; k += 1) { T.step(); T.draw(); } },
    /** The picture as the page shows it: what nothing was laid on is the ground. */
    shown() { const b = Buffer.alloc(w * h * 4), q = new Uint32Array(b.buffer, b.byteOffset, w * h); for (let i = 0; i < q.length; i += 1) q[i] = (pixels[i] || ground) | 0xff000000; return b; } };
  St.goTo(g, who.sun, gv()); for (let q = 0; q < 900 && g.visit.arrive < 1; q += 1) T.step();
  T.draw();
  return T;
}
module.exports = { stand, W, H, LY };
