/*
 * HOLD THE DRAWER in a real Chromium: SOFT LANDING's own ride (the site on a mock server, OMEGA's thread with its helpers), and every fifteenth picture of the fall right after a great clearing of memory
 * in the sky's own thread: does it take as long as its neighbours?
 *   node Temp/held-drawer/browser.cjs [rounds]      by turns: nothing held (that one line taken out of what the browser is given), and as it is
 */
const { open, serve, sleep } = require('../omega-laws/page.cjs');
// (The browser may clear its memory when asked.)
const here = globalThis.__lawsBrowser;
globalThis.__lawsBrowser = () => { const { chromium, chrome } = here(); return { chrome, chromium: { launch: async (o) => { const b = await chromium.launch({ ...o, args: [...(o.args ?? []), '--js-flags=--expose-gc'] }); globalThis.__version = b.version(); return b; } } }; };
const { said } = require('../soft-landing/lib.cjs');
const OLD = [[/held = \{(\s*)ts,/, 'held = null && {$1ts,']];
/** The universe by its number, and in it the galaxy and the world the first page found: the same for every page after. */
const CYCLE = 1200;
const AIRED = ['temperate', 'ocean', 'ice', 'desert'];
let same = null;
/** What kind a world is, asked till it is made (a slice at a time, so it takes a moment): null where there is no ground. */
const kindOf = (sky, to) => sky.ask(async ([k, p]) => {
  for (let n = 0; n < 400; n += 1) {
    const g = globalThis.__look.state.galaxy;
    const world = globalThis.__lookWorld?.(g, k, p) ?? null;
    if (world !== null || g.terrain.worlds.has(`${k}:${p}:-1`)) return world?.kind ?? null;
    await new Promise((r) => setTimeout(r, 12));
  }
  return null;
}, to);
async function once(base, old) {
  let put = 0;
  const count = (source) => source.replace(/const n = warmed;(\s*)warmed \+= 1;/, (all) => `${all} globalThis.__practised = (globalThis.__practised ?? 0) + 1;`);
  const sky = await open({ base, at: 0.4, cycle: CYCLE, cell: 5, more: (source) => count(old ? OLD.reduce((s, [from, to]) => { const t = s.replace(from, to); if (t !== s) put += 1; return t; }, source) : source) });
  // (Where each small picture fell.)
  try {
    if (old && put < OLD.length) throw new Error(`only ${put} of ${OLD.length} old lines put back`);
    const list = same !== null ? [{ i: same.dot }] : (await sky.galaxies({ stage: 'burning' })).filter((g) => g.kind !== 'dwarf');
    if (list.length === 0) throw new Error('no galaxy burning');
    await sky.into(list[0].i);
    // (The thread says which kinds its worlds are once it is asked to be seen.)
    await sky.ask(() => void (globalThis.__debaserDriveSeen ??= {}));
    await sleep(1500);
    let to = same?.to ?? null;
    if (to === null) for (const s of (await sky.worlds()).slice(0, 60)) {
      for (let p = 0; p < s.planets && to === null; p += 1) if ((await sky.ask((k) => globalThis.__lookSun?.(globalThis.__look.state.galaxy, k)?.state ?? 'shining', s.system)) === 'shining' && AIRED.includes(await kindOf(sky, [s.system, p]))) to = [s.system, p];
      if (to !== null) break;
    }
    if (to === null) throw new Error('no world with ground and air');
    const kind = await kindOf(sky, to);
    const seed = await sky.ask(([k, p]) => globalThis.__look.state.galaxy.systems[k]?.planets[p]?.seed ?? null, to);
    if (same !== null && (kind !== same.kind || seed !== same.seed)) throw new Error(`not the world it was: ${kind} ${seed}, it was ${same.kind} ${same.seed}`);
    same = { dot: list[0].i, to, kind, seed };
    await sky.fly(to[0], to[1], 1000);
    for (let n = 0; n < 60 && (await sky.see()).arrive < 1; n += 1) await sleep(250);
    // (Every picture's own time: from the step it begins with to the picture handed over; and the wheel, rolled by the thread itself.)
    await sky.ask(() => {
      const k = globalThis.__look;
      const now = () => performance.now();
      let from = 0;
      let state = k.state;
      Object.defineProperty(k, 'state', { get: () => state, set: (s) => { state = s; if (from === 0) from = now(); } });
      const orbit = [];
      const small = [];
      const fall = [];
      const wide = [];
      let last = 0;
      const pictures = 120;
      k.told = { small, orbit, fall, wide, done: false };
      k.onFrame = () => {
        const ms = now() - from;
        from = 0;
        const v = state.galaxy.visit;
        if (orbit.length < 150) { orbit.push(ms); small.push(globalThis.__practised ?? 0); k.first = v.shown; last = now(); return; }
        fall.push(ms);
        (k.told.after ??= []).push(k.cleared === true);
        k.cleared = fall.length % 15 === 0;
        if (k.cleared) globalThis.gc();
        wide.push(now() - last);
        last = now();
        const f = Math.min(1, fall.length / pictures);
        const c = v.terrain?.c;
        if (c) { k.top ??= [f, c.lh]; c.lhAim = k.top[1] + (Math.log(0.012) - k.top[1]) * Math.min(1, (f - k.top[0]) / (1 - k.top[0])); }
        else v.zoom = k.first * Math.exp(-3.2 * f);
        k.low = c ? Math.exp(c.lh) : null;
        if (fall.length >= pictures + 60) { k.told.done = true; k.onFrame = undefined; }
      };
    });
    for (let n = 0; n < 240; n += 1) { if (await sky.ask(() => globalThis.__look.told.done)) break; await sleep(500); }
    const told = await sky.ask(() => ({ ...globalThis.__look.told, low: globalThis.__look.low, w: globalThis.__look.w, h: globalThis.__look.h }));
    if (!told.done || !(told.low < 0.02)) throw new Error(`never stood below: ${told.fall.length} pictures, ${told.low}`);
    return { ...told, to: `${kind} ${to}`, errors: sky.errors };
  } finally {
    await sky.browser.close();
  }
}
(async () => {
  const server = await serve(process.env.LOOK_BASE);
  try {
    // (The first page has the server make its pages: not counted.)
    await once(server.base, false).catch((e) => console.log('(the first page, not counted:', e.message, ')'));
    for (let r = 0; r < Number(process.argv[2] ?? 2); r += 1) for (const old of r % 2 === 0 ? [true, false] : [false, true]) {
      const t = await once(server.base, old).catch((e) => e);
      if (t instanceof Error) { console.log(`${old ? 'before' : 'now   '} no fall: ${t.message}`); continue; }
      // (The first 45 left out: the code is learnt in them. And the four after a clearing.)
      const mid = (l) => [...l].sort((a, b) => a - b)[l.length >> 1], after = [], others = [];
      t.fall.forEach((ms, n) => { if (n < 45) return; if (t.after[n]) after.push(ms); else if (n % 15 > 4) others.push(ms); });
      console.log(`${old ? 'nothing held' : 'as it is    '} Chromium ${globalThis.__version}, world ${t.to} ${t.w} x ${t.h}, down to ${t.low.toFixed(4)}: after a clearing ${after.map((x) => x.toFixed(0)).join(' ')} (middle ${mid(after).toFixed(1)} ms); the others ${mid(others).toFixed(1)}: ${(mid(after) / mid(others)).toFixed(1)} times; errors ${t.errors.length}`);
    }
  } finally {
    server.stop();
  }
})().then(() => process.exit(0), (e) => { console.error(e); process.exit(1); });
